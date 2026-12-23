# Changelog

All notable changes to this package are documented here.
This project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added (CRM Channels: Instagram & Messenger)
- Connect accounts from your own product (every method below is sync & async): `client.channels.connect` (returns `authorize_url`), `channels.pending_accounts`, `channels.select_account`, and `client.endpoints.disconnect` (204, history stays). Scope `channels:write`.
- `client.comment_rules`: Instagram comment → automatic DM, with an optional public reply — `list`, `create`, `get`, `update`, `delete`. Scopes `automations:read` / `automations:write`.
- `client.endpoints.media`: posts of an Instagram account, to choose which ones a comment rule covers.
- `client.messages.list`: message history of one endpoint (`endpoint_id` required) across its conversations, oldest first, at most 30 days back.
- `CursorPage` / `AsyncCursorPage`: result of the lists above — `items`, `next_cursor`, `has_next_page()`, `next_page()`, `auto_paging()`.
- Webhook events `channel.connected`, `channel.disconnected`, `channel.frozen`, `channel.unfrozen`, `instagram.comment_replied`, `instagram.comment_reply_failed` in `WebhookEventType`; golden vectors `webhook[3]` and `webhook[4]` in `docs/vectors-v3.json`.

### API contract additions (CRM Channels)
- `Endpoint.frozen_at`, `Endpoint.picture_url`, `Endpoint.scopes`; a frozen account has `status: "not_ready"` and `status_detail: "frozen"`. `Message.customer` (`MessageCustomer`), `null` outside Instagram/Messenger.
- New error codes on the existing classes: `channel_frozen`, `channel_limit_reached`, `managed_by_plaslink` → `ConflictError`; `comment_rule_not_found` → `NotFoundError`; `limit_reached` → `PermissionError`; `return_url_not_allowed` → `BadRequestError`; `unsupported_channel` → `ValidationError`; `channel_provider_error` → `ChannelError`.

## [2.2.0] - 2026-12-22

### Added (email broadcast)
- `client.email_broadcasts` (sync & async): bulk email from a connected mailbox (`endpoint_id` `mbx_…`) to groups, labels, a segment, chosen contacts or everyone — `list`, `senders`, `estimate_audience`, `create`, `get`, `update`, `delete`, `send_test`, `send` (202), `unschedule`, `pause`, `resume`, `cancel`, `recipients`, `suppressions`, `suppress`, `unsuppress`. Scopes `broadcasts:read` / `broadcasts:write`; plan `broadcast.send`. Types `EmailBroadcast*` generated from the contract.
- Webhook events `email.broadcast.completed` (data `EmailBroadcast`) and `email.broadcast.unsubscribed` (data `EmailBroadcastUnsubscribed`, email domain only): `WebhookEventType.EMAIL_BROADCAST_COMPLETED` / `EMAIL_BROADCAST_UNSUBSCRIBED`; golden vector `webhook[2]` in `docs/vectors-v3.json`.
- Error codes `email_broadcast_*` in the catalog.
- Generated `types.py`: a nullable object schema (`MessageEmail`) is a class referenced as `Optional[...]`, no longer re-aliased onto itself (mypy `Cannot assign to a type`).

### API contract additions (email)
- Channel `email` (tenant email inboxes, `endpoint_id` `mbx_…`) in `ChannelName`: `{channel: "email", external_id: "<address>"}` is the same as `{email: "<address>"}` (not endpoint-scoped). Sending to an email inbox creates a new contact for an unknown address.
- `channel_options` on `messages.send`: `subject` (required for email — every send is a NEW email/thread), `cc`, `bcc`, `include_signature` (type `EmailChannelOptions`). Rule violations → `422 channel_options_invalid` with `fields` `channel_options.<field>`; suppressed address → `422 recipient_suppressed`. New error codes in the catalog: `channel_options_invalid`, `channel_options_unsupported`, `recipient_address_invalid`, `recipient_suppressed`.
- `Message.email` (`MessageEmail`: subject, thread_key, from, to, cc, sender_verified, auto_submitted) — `null` for other channels.
- Webhook event `email.message.bounced` (`WebhookEventType.EMAIL_MESSAGE_BOUNCED`), data `EmailMessageBounced`; golden vector `webhook[1]` in `docs/vectors-v3.json` (and a signed email send in `request[]`).
- Generated `types.py`: TypedDicts with a Python keyword field (`MessageEmail.from`) use the functional `TypedDict("…", {…})` form (generator fix).

## [2.1.0] - 2026-10-27

### Added (webchat)
- `Webchat.sign_identity(secret, identity, *, widget_id=None, ttl=3600)`: identity token (JWT HS256) for the website chat widget — the signed-in customer becomes a `verified` visitor. Claims in a fixed order so tokens are byte-identical across the three SDKs; golden vectors `webchat_identity[]` in `docs/vectors-v3.json`, cross-checked against the server verifier. `ttl` 1–86400 s (default 3600), random UUID `jti` (single use per visitor), optional `wid` binding. Optional `email_verified` (only `true`, only with `email`): the server links the visitor to an existing CRM contact by email only when the website itself verified the address.

### API contract additions (webchat)
- Channel `webchat` (website chat widget) in `ChannelName`: contact references `{channel: "webchat", external_id: "vis_…"}` (visitor id, or `uid:<widget_id>:<sub>` for visitors signed in on the website) — scoped to the widget, so pass `endpoint_id` (`wgt_…`) when sending. Treat channel values you don't know as "other", never fail on them.
- Webhook event `webchat.visitor.identified` (`WebhookEventType.WEBCHAT_VISITOR_IDENTIFIED`): a website visitor filled the pre-chat form (`trust_level: contact_provided`) or proved who they are via website sign-in / email code (`verified`). Data `WebchatVisitorIdentified` carries ids, trust level, method and the email **domain** only — fetch the contact for personal data.

## [2.0.0] - 2026-10-27

### API contract 3.0.0-rc.2
- One `contact` object names "who" in `messages.send`, `leads.create` and `followups.enroll`: `{id}` | `{phone_number, …profile}` | `{channel, external_id}` | `{email}` (replaces `recipient` + `identity` + `create_contact`, and `contact_id` | `contact`). Profile fields only fill a NEW contact. `send-options` / `lookup` queries use the same keys (`send-options` also accepts `email`).
- `meta.created` everywhere (contact upsert: replaces `meta.operation`; message send: `true`).
- Malformed `contact` → `422 validation_failed` with field code `invalid_contact`. Error catalog: `components.x-error-codes` in `openapi/openapi-v3.json`.

### Fixed
- `409 idempotency_in_progress` is retried with the same Idempotency-Key (the first request is still running, e.g. after a client-side timeout); other 409s such as `identity_taken` are still raised.
- Lint rules pinned explicitly (`[tool.ruff.lint] select`): newer ruff versions widened the default rule set and broke CI without any code change.

### Added
- `AsyncClient` for `asyncio` (`httpx.AsyncClient`): same resources, methods and parameters as `Client` (checked by a parity test), `AsyncPage` with `await next_page()` and `async for … in auto_paging()`, `async with` / `aclose()`. Signing, idempotency, retry policy and logging are shared with the sync client.
- DEBUG logging on the `plasgos_crm` stdlib logger (docs/SDK_SPEC.md §1.2): one record per attempt with method, path (no query), status, duration, request id, error code and retry wait (also in `record.plasgos_crm`); never headers or bodies.
- Per-call options (`options=RequestOptions`, docs/SDK_SPEC.md §1.1), keyword-only on every resource method and `client.request()`: `timeout`, `max_retries`, `headers`. Next pages of `auto_paging()` keep them. Headers the SDK owns (signing, `Idempotency-Key`, `Content-Type`, …) are rejected.
- Types generated from `openapi/openapi-v3.json` (`scripts/generate-types.mjs`, checked in CI): `plasgos_crm.v3.types` (`TypedDict` per schema, plus `…Body`, `…Query`, `…Data`, `…Item`, `…Meta` per operation); `ApiResponse` is generic (`ApiResponse[Contact]`), every resource method is typed, and `Content.text()` / `media()` / `TemplateContent.to_dict()` return the matching `TypedDict`.
- `Client` for **API Integrasi v3** (`/api/v3`), same contract as the PHP and Node SDK 2.0
  (docs/SDK_SPEC.md):
  - Resources: `me`, `channels`, `endpoints` (including templates), `template_variables`,
    `messages` (omnichannel, `send_options`), `contacts` (including upsert and lookup),
    `contact_groups`, `pipelines`, `leads`, `broadcasts`, `followups` (enrol and unenrol),
    `webhooks` (including `rotate_secret`), plus `client.request()`.
  - Request signing covers the method, path, query and body (`Plasgos-*` headers); exported as
    `sign_v3`, `signature_headers_v3`, `string_to_sign`.
  - An automatic `Idempotency-Key` on POST, reused across retries; retry policy of §6
    (`max_retries`, `max_retry_wait`, injectable `sleeper`/`clock`).
  - `ApiResponse`, `RateLimit` and `Page` (`auto_paging()` generator).
  - `Content` / `TemplateContent` builders (`location()` for LOCATION-header templates).
  - `Webhook.verify()` (HMAC, secret rotation with two signatures; any header mapping including
    WSGI `environ`) and `WebhookEventType`.
- `ChannelError` (502) and `ServiceUnavailableError` (503), both `ServerError`.
- v3 error fields on every error: `error_code`, `error_type`, `details`, `fields`, `doc_url`,
  `retry_after`; `error_from_v3()`.
- Optional live test (`tests/test_v3_live.py`, `PLASGOS_LIVE_*`).

### Changed (breaking)
- The v1 client is now `LegacyClient` (`PlasgosCrmClient` stays as a deprecated alias until 3.0)
  and emits a `DeprecationWarning` when constructed; its documentation moved to `LEGACY_V1.md`.
- `SignatureExpiredError` now extends `AuthenticationError` (v3 reports clock skew as 401).
- The legacy `x-hub-token` helper `verify_webhook` is v1-only; v3 deliveries use `Webhook.verify()`.

## [1.0.0] - 2026-09-03

### Added
- Initial release: signed API client, credential-management client, webhook
  verification, typed errors, normalised response envelope.
