"""HTTP layer for API v3 (``/api/v3/*``): signing, idempotency, retry policy, envelope parsing.

See docs/SDK_SPEC.md §2, §4–§6.
"""

from __future__ import annotations

import json
import logging
import random
import re
import time
import uuid
from dataclasses import dataclass
from typing import Any, Awaitable, Callable, Mapping, Optional, TypedDict, Union
from urllib.parse import quote

import httpx

from ..errors import (
    ChannelError,
    PlasgosApiError,
    RateLimitError,
    ServerError,
    ServiceUnavailableError,
    TransportError,
    error_from_v3,
)
from .response import ApiResponse, AsyncCursorPage, AsyncPage, CursorPage, Page, RateLimit
from .signature import signature_headers_v3

__all__ = ["ApiClient", "AsyncApiClient", "RequestOptions", "parse", "build_query", "segment", "QueryValue", "Query"]

QueryValue = Union[str, int, float, bool, None]
Query = Mapping[str, QueryValue]



class RequestOptions(TypedDict, total=False):
    """Per-call overrides (docs/SDK_SPEC.md §1.1). The idempotency key stays its own argument."""

    timeout: float
    """Seconds for each attempt of this call."""
    max_retries: int
    """Automatic retries for this call (§6)."""
    headers: Mapping[str, str]
    """Extra headers, e.g. tracing. Signing, ``Idempotency-Key``, ``Content-Type``, ``Accept`` and
    ``User-Agent`` stay with the SDK."""


# Headers the SDK owns: overriding them would break signing or idempotency.
_RESERVED_HEADERS = frozenset(
    {"accept", "user-agent", "plasgos-api-key", "plasgos-timestamp", "plasgos-signature", "idempotency-key", "content-type", "content-length", "host"}
)

PREFIX = "/api/v3"

# One DEBUG record per attempt (docs/SDK_SPEC.md §1.2): method, path without the query, status,
# duration, request id, error code and retry wait — never headers or bodies, so keys, signatures,
# phone numbers and message text cannot leak. The fields are also in ``record.plasgos_crm``.
logger = logging.getLogger("plasgos_crm")
_RETRY_BASE = 0.5
_RETRY_CAP = 8.0
_SCHEME_HOST = re.compile(r"^[a-z][a-z0-9+.-]*://[^/]+", re.IGNORECASE)


@dataclass(frozen=True)
class _Call:
    """One SDK call, prepared once and reused by every attempt."""

    method: str
    url: str
    request_target: str
    raw_body: bytes
    idempotency_key: Optional[str]
    options: RequestOptions
    max_retries: int
    log_path: str


class _BaseApiClient:
    """Signing, idempotency, retry policy and logging shared by the sync and async clients."""

    def __init__(
        self,
        *,
        base_url: str,
        api_key: str,
        secret_key: str,
        user_agent: str,
        max_retries: int,
        max_retry_wait: float,
        clock: Callable[[], int],
    ) -> None:
        self._base_url = base_url.rstrip("/")
        self._api_key = api_key
        self._secret_key = secret_key
        self._user_agent = user_agent
        self._max_retries = max_retries
        self._max_retry_wait = max_retry_wait
        self._clock = clock

    def _prepare(
        self,
        method: str,
        path: str,
        query: Optional[Query],
        body: Any,
        idempotency_key: Optional[str],
        options: Optional[RequestOptions],
    ) -> _Call:
        opts = _check_options(options)
        verb = method.upper()
        query_string = build_query(query or {})
        url = f"{self._base_url}{PREFIX}/{path.lstrip('/')}" + (f"?{query_string}" if query_string else "")
        # Path + query exactly as sent — including any sub-path of a custom base URL.
        request_target = _SCHEME_HOST.sub("", url) or "/"
        return _Call(
            method=verb,
            url=url,
            request_target=request_target,
            # Serialised ONCE: the exact bytes signed are the bytes sent.
            raw_body=b"" if body is None else _encode_body(body),
            # One key per intent: generated once here and reused by every retry.
            idempotency_key=idempotency_key if idempotency_key is not None else (str(uuid.uuid4()) if verb == "POST" else None),
            options=opts,
            max_retries=opts.get("max_retries", self._max_retries),
            log_path=request_target.split("?", 1)[0],
        )

    def _send_args(self, call: _Call) -> dict[str, Any]:
        """Keyword arguments for ``httpx.(Async)Client.request``; signed again on every attempt."""
        headers = {
            "Accept": "application/json",
            "User-Agent": self._user_agent,
            **call.options.get("headers", {}),
            **signature_headers_v3(self._api_key, self._secret_key, call.method, call.request_target, call.raw_body, self._clock()),
        }
        if call.idempotency_key is not None:
            headers["Idempotency-Key"] = call.idempotency_key
        if call.raw_body:
            headers["Content-Type"] = "application/json; charset=utf-8"
        args: dict[str, Any] = {"content": call.raw_body or None, "headers": headers}
        if "timeout" in call.options:
            args["timeout"] = call.options["timeout"]
        return args

    def _failed(self, call: _Call, attempt: int, started: float, error: PlasgosApiError) -> Optional[float]:
        """Log a failed attempt; seconds to wait before retrying, or ``None`` to raise."""
        wait = self._retry_wait(error, call.method, attempt, call.max_retries)
        _log_attempt(call.method, call.log_path, attempt, started, error.http_status or None, error.request_id, error.error_code, wait)
        return wait

    @staticmethod
    def _succeeded(call: _Call, attempt: int, started: float, response: ApiResponse[Any]) -> ApiResponse[Any]:
        _log_attempt(call.method, call.log_path, attempt, started, response.http_status, response.request_id, None, None)
        return response

    def _retry_wait(self, error: PlasgosApiError, method: str, attempt: int, max_retries: int) -> Optional[float]:
        """Seconds to wait before retrying, or ``None`` when this error is not retried (§6)."""
        if attempt >= max_retries:
            return None
        if isinstance(error, RateLimitError):
            # Daily quota does not recover in seconds — hand it back to the caller.
            if error.error_code != "rate_limited":
                return None
            if error.retry_after is not None:
                return float(error.retry_after) if error.retry_after <= self._max_retry_wait else None
            return _backoff(attempt)
        # The first request with this Idempotency-Key is still running (e.g. it timed out client-side);
        # retrying with the same key returns its stored answer once it finishes.
        if error.error_code == "idempotency_in_progress":
            return _backoff(attempt)
        transient = isinstance(error, (TransportError, ChannelError, ServiceUnavailableError))
        # A plain 500 may have partially executed; only reads are retried on it.
        if transient or (method == "GET" and isinstance(error, ServerError)):
            return _backoff(attempt)
        return None


class ApiClient(_BaseApiClient):
    def __init__(
        self,
        *,
        base_url: str,
        api_key: str,
        secret_key: str,
        user_agent: str,
        max_retries: int,
        max_retry_wait: float,
        timeout: float,
        sleeper: Callable[[float], None],
        clock: Callable[[], int],
        transport: Optional[httpx.BaseTransport] = None,
        http_client: Optional[httpx.Client] = None,
    ) -> None:
        super().__init__(
            base_url=base_url,
            api_key=api_key,
            secret_key=secret_key,
            user_agent=user_agent,
            max_retries=max_retries,
            max_retry_wait=max_retry_wait,
            clock=clock,
        )
        self._sleeper = sleeper
        self._owns_client = http_client is None
        self._client = http_client or httpx.Client(timeout=timeout, transport=transport, follow_redirects=False)

    def close(self) -> None:
        if self._owns_client:
            self._client.close()

    def request(
        self,
        method: str,
        path: str,
        query: Optional[Query] = None,
        body: Any = None,
        idempotency_key: Optional[str] = None,
        options: Optional[RequestOptions] = None,
    ) -> ApiResponse[Any]:
        call = self._prepare(method, path, query, body, idempotency_key, options)
        attempt = 0
        while True:
            started = time.monotonic()
            try:
                response = self._attempt(call)
            except PlasgosApiError as error:
                wait = self._failed(call, attempt, started, error)
                if wait is None:
                    raise
                self._sleeper(wait)
                attempt += 1
            else:
                return self._succeeded(call, attempt, started, response)

    def request_page(self, path: str, query: Optional[Query] = None, options: Optional[RequestOptions] = None) -> Page[Any]:
        params = dict(query or {})
        response = self.request("GET", path, params, options=options)
        return Page(response, lambda page: self.request_page(path, {**params, "page": page}, options))

    def request_cursor_page(self, path: str, query: Optional[Query] = None, options: Optional[RequestOptions] = None) -> CursorPage[Any]:
        params = dict(query or {})
        response = self.request("GET", path, params, options=options)
        return CursorPage(response, lambda cursor: self.request_cursor_page(path, {**params, "cursor": cursor}, options))

    def _attempt(self, call: _Call) -> ApiResponse[Any]:
        try:
            response = self._client.request(call.method, call.url, **self._send_args(call))
        except httpx.HTTPError as err:
            raise _transport_error(call.url, err) from err
        return _parse_response(response)


class AsyncApiClient(_BaseApiClient):
    """The same contract as :class:`ApiClient` over ``httpx.AsyncClient``."""

    def __init__(
        self,
        *,
        base_url: str,
        api_key: str,
        secret_key: str,
        user_agent: str,
        max_retries: int,
        max_retry_wait: float,
        timeout: float,
        sleeper: Callable[[float], Awaitable[None]],
        clock: Callable[[], int],
        transport: Optional[httpx.AsyncBaseTransport] = None,
        http_client: Optional[httpx.AsyncClient] = None,
    ) -> None:
        super().__init__(
            base_url=base_url,
            api_key=api_key,
            secret_key=secret_key,
            user_agent=user_agent,
            max_retries=max_retries,
            max_retry_wait=max_retry_wait,
            clock=clock,
        )
        self._sleeper = sleeper
        self._owns_client = http_client is None
        self._client = http_client or httpx.AsyncClient(timeout=timeout, transport=transport, follow_redirects=False)

    async def aclose(self) -> None:
        if self._owns_client:
            await self._client.aclose()

    async def request(
        self,
        method: str,
        path: str,
        query: Optional[Query] = None,
        body: Any = None,
        idempotency_key: Optional[str] = None,
        options: Optional[RequestOptions] = None,
    ) -> ApiResponse[Any]:
        call = self._prepare(method, path, query, body, idempotency_key, options)
        attempt = 0
        while True:
            started = time.monotonic()
            try:
                response = await self._attempt(call)
            except PlasgosApiError as error:
                wait = self._failed(call, attempt, started, error)
                if wait is None:
                    raise
                await self._sleeper(wait)
                attempt += 1
            else:
                return self._succeeded(call, attempt, started, response)

    async def request_page(
        self, path: str, query: Optional[Query] = None, options: Optional[RequestOptions] = None
    ) -> AsyncPage[Any]:
        params = dict(query or {})
        response = await self.request("GET", path, params, options=options)
        return AsyncPage(response, lambda page: self.request_page(path, {**params, "page": page}, options))

    async def request_cursor_page(
        self, path: str, query: Optional[Query] = None, options: Optional[RequestOptions] = None
    ) -> AsyncCursorPage[Any]:
        params = dict(query or {})
        response = await self.request("GET", path, params, options=options)
        return AsyncCursorPage(response, lambda cursor: self.request_cursor_page(path, {**params, "cursor": cursor}, options))

    async def _attempt(self, call: _Call) -> ApiResponse[Any]:
        try:
            response = await self._client.request(call.method, call.url, **self._send_args(call))
        except httpx.HTTPError as err:
            raise _transport_error(call.url, err) from err
        return _parse_response(response)


def _transport_error(url: str, err: httpx.HTTPError) -> TransportError:
    if isinstance(err, httpx.TimeoutException):
        return TransportError(f"Request to {url} timed out", raw=err)
    return TransportError(f"Network error requesting {url}: {err}", raw=err)


def _parse_response(response: httpx.Response) -> ApiResponse[Any]:
    return parse(response.status_code, {k.lower(): v for k, v in response.headers.items()}, response.text)


def _log_attempt(
    method: str,
    path: str,
    attempt: int,
    started: float,
    status: Optional[int],
    request_id: Optional[str],
    error_code: Optional[str],
    retry_in: Optional[float],
) -> None:
    if not logger.isEnabledFor(logging.DEBUG):
        return
    event = {
        "method": method,
        "path": path,
        "attempt": attempt + 1,
        "status": status,
        "duration_ms": round((time.monotonic() - started) * 1000),
        "request_id": request_id,
        "error_code": error_code,
        "retry_in_ms": None if retry_in is None else round(retry_in * 1000),
    }
    logger.debug(
        "%s %s attempt %d -> %s in %d ms%s",
        method,
        path,
        event["attempt"],
        status if status is not None else error_code,
        event["duration_ms"],
        "" if retry_in is None else f", retrying in {event['retry_in_ms']} ms",
        extra={"plasgos_crm": event},
    )


def _check_options(options: Optional[RequestOptions]) -> RequestOptions:
    opts: RequestOptions = options or {}
    for name in opts.get("headers", {}):
        if name.lower() in _RESERVED_HEADERS:
            raise ValueError(f'RequestOptions headers: "{name}" is set by the SDK')
    return opts


def parse(status: int, headers: Mapping[str, str], text: str) -> ApiResponse[Any]:
    """Parse a v3 response or raise a typed error (§4, §5). ``headers`` keys are lower-case."""
    request_id = headers.get("x-request-id")
    body: Optional[dict[str, Any]] = None
    if text != "":
        try:
            decoded = json.loads(text)
            body = decoded if isinstance(decoded, dict) else None
        except ValueError:
            body = None

    if status < 200 or status >= 300:
        retry_after_header = headers.get("retry-after", "")
        retry_after = int(retry_after_header) if retry_after_header.isdigit() else None
        raise error_from_v3(http_status=status, body=body, request_id=request_id, retry_after=retry_after)
    if text != "" and (body is None or "data" not in body):
        raise PlasgosApiError(
            "Plasgos CRM response is not an API v3 envelope",
            http_status=status,
            raw=text,
            request_id=request_id,
            error_code="unexpected_response",
            error_type="api_error",
        )

    meta = body.get("meta") if body is not None and isinstance(body.get("meta"), dict) else {}
    assert isinstance(meta, dict)
    message = body.get("message") if body is not None else None
    return ApiResponse(
        http_status=status,
        message=message if isinstance(message, str) else "",
        data=body.get("data") if body is not None else None,
        meta=meta,
        request_id=meta["request_id"] if isinstance(meta.get("request_id"), str) else request_id,
        rate_limit=RateLimit(
            limit=_int(headers.get("ratelimit-limit")),
            remaining=_int(headers.get("ratelimit-remaining")),
            reset=_int(headers.get("ratelimit-reset")),
        ),
        replayed=headers.get("idempotent-replayed", "").lower() == "true",
        headers=dict(headers),
    )


def build_query(query: Query) -> str:
    """RFC 3986 query: ``None``/``""`` dropped, booleans as ``true``/``false``, spaces as ``%20`` (§2)."""
    parts = []
    for key, value in query.items():
        if value is None or value == "":
            continue
        text = ("true" if value else "false") if isinstance(value, bool) else str(value)
        parts.append(f"{quote(str(key), safe='')}={quote(text, safe='')}")
    return "&".join(parts)


def segment(value: str) -> str:
    """Path segment, URL-encoded so an id can never alter the path."""
    return quote(str(value), safe="")


def _encode_body(body: Any) -> bytes:
    return json.dumps(body, ensure_ascii=False, separators=(",", ":"), default=_json_default).encode("utf-8")


def _json_default(value: Any) -> Any:
    to_dict = getattr(value, "to_dict", None)
    if callable(to_dict):
        return to_dict()
    raise TypeError(f"Object of type {type(value).__name__} is not JSON serializable")


def _int(value: Optional[str]) -> Optional[int]:
    if value is None or value == "":
        return None
    try:
        return int(value)
    except ValueError:
        return None


def _backoff(attempt: int) -> float:
    cap = min(_RETRY_CAP, _RETRY_BASE * (2**attempt))
    return random.uniform(0, cap)  # full jitter
