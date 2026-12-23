import { createHash, createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  AuthenticationError,
  BadRequestError,
  ChannelError,
  Client,
  ConflictError,
  Content,
  CursorPage,
  NotFoundError,
  PermissionError,
  PlanError,
  PlasgosApiError,
  RateLimitError,
  ServerError,
  ServiceUnavailableError,
  SignatureExpiredError,
  TransportError,
  ValidationError,
  buildQuery,
  type Page,
  type Types,
  signV3,
  stringToSign,
} from "../src/index.js";

const vectors = JSON.parse(readFileSync(fileURLToPath(new URL("../../../docs/vectors-v3.json", import.meta.url)), "utf8"));

interface Recorded {
  url: string;
  method: string;
  headers: Record<string, string>;
  body: string;
}

/** fetch double: answers from a queue and records every request. */
function fakeFetch(responses: Array<{ status: number; body?: unknown; headers?: Record<string, string> } | Error>) {
  const requests: Recorded[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    requests.push({ url, method: String(init.method), headers: init.headers as Record<string, string>, body: (init.body as string) ?? "" });
    const next = responses.shift();
    if (!next) throw new Error("no more fake responses");
    if (next instanceof Error) throw next;
    const text = next.body === undefined ? "" : typeof next.body === "string" ? next.body : JSON.stringify(next.body);
    return new Response(text === "" ? null : text, { status: next.status, headers: next.headers });
  }) as unknown as typeof fetch;
  return { impl, requests };
}

const ok = (data: unknown = {}, meta: Record<string, unknown> = { request_id: "req_1" }) => ({ status: 200, body: { success: true, message: "OK", data, meta } });
const fail = (status: number, code: string, type = "invalid_request", extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) => ({
  status,
  headers,
  body: { success: false, message: `Galat ${code}`, error: { code, type, details: null, fields: [], doc_url: `https://docs/${code}`, ...extra }, meta: { request_id: "req_err" } },
});

function client(responses: Parameters<typeof fakeFetch>[0], options: Record<string, unknown> = {}) {
  const fake = fakeFetch(responses);
  const sleeps: number[] = [];
  let now = 1_700_000_000;
  const c = new Client("ak_test", "sk_test", {
    baseUrl: "https://crm.example",
    fetch: fake.impl,
    sleep: async (ms) => { sleeps.push(ms); now += 1; },
    clock: () => now,
    ...options,
  });
  return { client: c, requests: fake.requests, sleeps };
}

describe("signing (SDK_SPEC §2)", () => {
  it.each(vectors.request as any[])("matches golden vector $request_target", (v: any) => {
    expect(stringToSign(v.timestamp, v.method, v.request_target, v.body)).toBe(v.string_to_sign);
    expect(signV3(v.secret_key, v.timestamp, v.method, v.request_target, v.body)).toBe(v.signature);
  });

  it("signs method, path and the exact body bytes sent", async () => {
    const { client: c, requests } = client([{ status: 202, body: { success: true, message: "x", data: { id: "m1" }, meta: {} } }]);
    await c.messages.send({ endpoint_id: "e1", contact: { id: "c1" }, content: Content.text("Halo https://x/y ✓") }, "key-1");
    const r = requests[0]!;
    expect(r.url).toBe("https://crm.example/api/v3/messages");
    expect(r.body).toBe('{"endpoint_id":"e1","contact":{"id":"c1"},"content":{"type":"text","text":{"body":"Halo https://x/y ✓","preview_url":false}}}');
    const sts = `${r.headers["Plasgos-Timestamp"]}\nPOST\n/api/v3/messages\n${createHash("sha256").update(r.body).digest("hex")}`;
    expect(r.headers["Plasgos-Signature"]).toBe(`v1=${createHmac("sha256", "sk_test").update(sts).digest("hex")}`);
    expect(r.headers["Plasgos-Api-Key"]).toBe("ak_test");
    expect(r.headers["Idempotency-Key"]).toBe("key-1");
  });

  it("signs the query as sent (RFC 3986, nulls dropped, booleans)", async () => {
    const { client: c, requests } = client([ok([])]);
    // @ts-expect-error — sengaja di luar tipe: null & string kosong dibuang, kunci tak dikenal tetap dikirim apa adanya
    await c.contacts.list({ search: "budi santoso", tag: null, ready: true, page: 2, empty: "" });
    expect(requests[0]!.url).toBe("https://crm.example/api/v3/contacts?search=budi%20santoso&ready=true&page=2");
    expect(buildQuery({ q: "a!b*(c)'" })).toBe("q=a%21b%2A%28c%29%27");
  });

  it("encodes path segments so an id cannot alter the path", async () => {
    const { client: c, requests } = client([ok()]);
    await c.contacts.get("../webhooks?x=1");
    expect(requests[0]!.url).toBe("https://crm.example/api/v3/contacts/..%2Fwebhooks%3Fx%3D1");
  });

  it("an action POST without input sends {}", async () => {
    const { client: c, requests } = client([ok()]);
    await c.broadcasts.cancel("b1");
    expect(requests[0]!.body).toBe("{}");
  });
});

describe("idempotency & retries (SDK_SPEC §6)", () => {
  it("POST gets one generated key reused across retries; timestamp recomputed", async () => {
    const { client: c, requests } = client([new TypeError("socket hang up"), fail(503, "service_unavailable", "service_unavailable"), ok()]);
    await c.contacts.upsert({ phone_number: "0812" });
    expect(requests).toHaveLength(3);
    const keys = new Set(requests.map((r) => r.headers["Idempotency-Key"]));
    expect(keys.size).toBe(1);
    expect([...keys][0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(new Set(requests.map((r) => r.headers["Plasgos-Timestamp"])).size).toBe(3);
  });

  it("rate_limited honours Retry-After within maxRetryWait", async () => {
    const { client: c, sleeps } = client([fail(429, "rate_limited", "rate_limit_error", {}, { "Retry-After": "2" }), ok()]);
    await c.me.get();
    expect(sleeps).toEqual([2000]);
  });

  it("a long Retry-After and daily_quota_exceeded are handed back", async () => {
    let { client: c } = client([fail(429, "rate_limited", "rate_limit_error", {}, { "Retry-After": "120" })]);
    await expect(c.me.get()).rejects.toMatchObject({ errorCode: "rate_limited", retryAfter: 120 });
    ({ client: c } = client([fail(429, "daily_quota_exceeded", "rate_limit_error")]));
    await expect(c.me.get()).rejects.toBeInstanceOf(RateLimitError);
  });

  it("409 idempotency_in_progress is retried with the same key; other 409s are not", async () => {
    const busy = client([fail(409, "idempotency_in_progress", "invalid_request_error"), ok()]);
    await busy.client.messages.send({ endpoint_id: "e", contact: { id: "c" }, content: { type: "text", text: { body: "x" } } }, "order-1");
    expect(busy.requests.map((r) => r.headers["Idempotency-Key"])).toEqual(["order-1", "order-1"]);
    expect(busy.sleeps).toHaveLength(1);
    const taken = client([fail(409, "identity_taken", "invalid_request_error", { contact_id: "c1" })]);
    await expect(taken.client.contacts.create({ phone_number: "0812" })).rejects.toMatchObject({ errorCode: "identity_taken" });
    expect(taken.requests).toHaveLength(1);
  });

  it("a plain 500 retries reads but not writes", async () => {
    const read = client([fail(500, "internal_error", "api_error"), ok()]);
    await read.client.me.get();
    expect(read.requests).toHaveLength(2);
    const write = client([fail(500, "internal_error", "api_error")]);
    await expect(write.client.leads.create({ contact: { id: "c" }, pipeline_id: "pl_1" })).rejects.toBeInstanceOf(ServerError);
    expect(write.requests).toHaveLength(1);
  });

  it("502 is retried for writes too; 4xx never", async () => {
    const channel = client([fail(502, "channel_provider_error", "channel_error"), ok()]);
    await channel.client.messages.send({ endpoint_id: "e1", contact: { id: "c1" }, content: Content.text("x") });
    expect(channel.requests).toHaveLength(2);
    const conflict = client([fail(409, "identity_taken", "conflict")]);
    await expect(conflict.client.contacts.create({})).rejects.toBeInstanceOf(ConflictError);
    expect(conflict.requests).toHaveLength(1);
  });

  it("gives up after maxRetries", async () => {
    const { client: c, requests } = client([new TypeError("x"), new TypeError("x"), new TypeError("x")], { maxRetries: 2 });
    await expect(c.me.get()).rejects.toMatchObject({ errorCode: "transport_error" });
    expect(requests).toHaveLength(3);
  });
});

describe("per-call options (SDK_SPEC §1.1)", () => {
  it("idempotencyKey, headers and maxRetries apply to this call only", async () => {
    const { client: c, requests } = client([new TypeError("x"), ok(), ok()], { maxRetries: 2 });
    await expect(c.contacts.upsert({ phone_number: "0812" }, { idempotencyKey: "wc-1", maxRetries: 0, headers: { "X-Trace": "t1" } })).rejects.toBeInstanceOf(TransportError);
    expect(requests).toHaveLength(1);
    expect(requests[0]!.headers["Idempotency-Key"]).toBe("wc-1");
    expect(requests[0]!.headers["X-Trace"]).toBe("t1");
    await c.me.get();
    expect(requests[1]!.headers["X-Trace"]).toBeUndefined();
  });

  it("headers owned by the SDK cannot be overridden", async () => {
    const { client: c, requests } = client([ok()]);
    await expect(c.me.get({ headers: { "plasgos-signature": "v1=forged" } })).rejects.toThrow(/set by the SDK/);
    await expect(c.messages.send({ endpoint_id: "e", contact: { id: "c" }, content: Content.text("x") }, { headers: { "Idempotency-Key": "k" } })).rejects.toBeInstanceOf(TypeError);
    expect(requests).toHaveLength(0);
  });

  it("timeout per call; next pages keep the options", async () => {
    const seen: Array<{ url: string; trace: string | undefined }> = [];
    const impl = (async (url: string, init: RequestInit) => {
      seen.push({ url, trace: (init.headers as Record<string, string>)["X-Trace"] });
      if (url.includes("/me")) {
        return new Promise<Response>((_, reject) => init.signal!.addEventListener("abort", () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }))));
      }
      const page = Number(new URL(url).searchParams.get("page") ?? 1);
      return new Response(JSON.stringify({ success: true, message: "OK", data: [{ id: page }], meta: { pagination: { page, has_next_page: page < 2 } } }), { status: 200 });
    }) as unknown as typeof fetch;
    const c = new Client("ak", "sk", { baseUrl: "https://crm.example", fetch: impl, maxRetries: 0, timeout: 60_000 });
    await expect(c.me.get({ timeout: 5 })).rejects.toThrow(/timed out after 5ms/);
    const all: unknown[] = [];
    for await (const item of (await c.contacts.list({}, { headers: { "X-Trace": "t2" } })).autoPaging()) all.push(item);
    expect(all).toEqual([{ id: 1 }, { id: 2 }]);
    expect(seen.slice(1).map((r) => r.trace)).toEqual(["t2", "t2"]);
  });

  it("AbortSignal cancels the call and pending retries with the caller's reason", async () => {
    const controller = new AbortController();
    const reason = new Error("user left");
    const { client: c, requests } = client([new TypeError("x"), ok()], {
      sleep: async () => controller.abort(reason),
    });
    await expect(c.me.get({ signal: controller.signal })).rejects.toBe(reason);
    expect(requests).toHaveLength(1);
    await expect(c.me.get({ signal: controller.signal })).rejects.toBe(reason);
    expect(requests).toHaveLength(1);
  });
});

describe("logging (SDK_SPEC §1.2)", () => {
  it("one event per attempt, without headers, query or body", async () => {
    const events: any[] = [];
    const { client: c } = client([fail(503, "service_unavailable", "service_unavailable"), ok({ id: "c1" }, { request_id: "req_ok" })], {
      logger: (e: unknown) => events.push(e),
    });
    await c.contacts.list({ search: "0812345" });
    expect(events).toEqual([
      { method: "GET", path: "/api/v3/contacts", attempt: 1, status: 503, durationMs: expect.any(Number), requestId: "req_err", errorCode: "service_unavailable", retryInMs: expect.any(Number) },
      { method: "GET", path: "/api/v3/contacts", attempt: 2, status: 200, durationMs: expect.any(Number), requestId: "req_ok", errorCode: null, retryInMs: null },
    ]);
    const text = JSON.stringify(events);
    for (const secret of ["ak_test", "sk_test", "0812345", "v1="]) expect(text).not.toContain(secret);
  });

  it("transport errors have no status; a throwing logger does not break the call", async () => {
    const events: any[] = [];
    const { client: c } = client([new TypeError("down")], { maxRetries: 0, logger: (e: unknown) => events.push(e) });
    await expect(c.me.get()).rejects.toBeInstanceOf(TransportError);
    expect(events[0]).toMatchObject({ status: null, errorCode: "transport_error", retryInMs: null });
    const broken = client([ok()], { logger: () => { throw new Error("log sink down"); } });
    await expect(broken.client.me.get()).resolves.toMatchObject({ httpStatus: 200 });
  });
});

describe("errors (SDK_SPEC §5)", () => {
  it("maps the v3 envelope onto every field", async () => {
    const { client: c } = client([
      { status: 422, body: { success: false, message: "Isi permintaan tidak sesuai format", error: { code: "validation_failed", type: "invalid_request", details: { a: 1 }, fields: [{ field: "contact.phone_number", code: "required", message: "Wajib diisi" }], doc_url: "https://docs/x" }, meta: { request_id: "req_9" } } },
    ]);
    const error = (await c.contacts.create({}).catch((e) => e)) as ValidationError;
    expect(error).toBeInstanceOf(ValidationError);
    expect(error).toMatchObject({ message: "Isi permintaan tidak sesuai format", httpStatus: 422, errorCode: "validation_failed", errorType: "invalid_request", details: { a: 1 }, docUrl: "https://docs/x", requestId: "req_9" });
    expect(error.fields).toEqual([{ field: "contact.phone_number", code: "required", message: "Wajib diisi" }]);
    expect(error.errors).toEqual([{ message: "Wajib diisi", path: ["contact", "phone_number"] }]);
  });

  it.each([
    [401, "api_key_invalid", AuthenticationError],
    [401, "signature_expired", SignatureExpiredError],
    [403, "not_entitled", PlanError],
    [403, "scope_missing", PermissionError],
    [404, "contact_not_found", NotFoundError],
    [409, "identity_taken", ConflictError],
    [400, "malformed_json", BadRequestError],
    [413, "payload_too_large", ValidationError],
    [429, "daily_quota_exceeded", RateLimitError],
    [502, "graph_error", ChannelError],
    [503, "service_unavailable", ServiceUnavailableError],
  ])("%i %s → %o", async (status, code, type) => {
    const { client: c } = client([fail(status as number, code as string)], { maxRetries: 0 });
    const error = await c.contacts.create({}).catch((e) => e);
    expect(error).toBeInstanceOf(type);
    expect(error.errorCode).toBe(code);
  });

  it("signature_expired is also an AuthenticationError; 502/503 are ServerErrors", () => {
    expect(new SignatureExpiredError({ message: "x", httpStatus: 401 })).toBeInstanceOf(AuthenticationError);
    expect(new ChannelError({ message: "x", httpStatus: 502 })).toBeInstanceOf(ServerError);
  });

  it("non-envelope responses raise unexpected_response", async () => {
    let { client: c } = client([{ status: 200, body: "<html>" }]);
    await expect(c.me.get()).rejects.toMatchObject({ errorCode: "unexpected_response" });
    ({ client: c } = client([{ status: 500, body: "<html>" }], { maxRetries: 0 }));
    const error = await c.me.get().catch((e) => e);
    expect(error).toBeInstanceOf(ServerError);
    expect(error.errorCode).toBe("unexpected_response");
    ({ client: c } = client([{ status: 200 }]));
    expect((await c.me.get()).data).toBeNull();
  });

  it("network failures are TransportErrors", async () => {
    const { client: c } = client([new TypeError("ECONNREFUSED")], { maxRetries: 0 });
    const error = await c.me.get().catch((e) => e);
    expect(error).toBeInstanceOf(TransportError);
    expect(error).toBeInstanceOf(PlasgosApiError);
  });
});

describe("responses (SDK_SPEC §4)", () => {
  it("exposes meta, request id, rate limit, replay and headers", async () => {
    const { client: c } = client([{ status: 201, body: { success: true, message: "Kontak dibuat", data: { id: "c1" }, meta: { request_id: "req_7", created: true } }, headers: { "RateLimit-Limit": "120", "RateLimit-Remaining": "119", "RateLimit-Reset": "30", "Idempotent-Replayed": "true", "X-Request-Id": "req_hdr" } }]);
    const r = await c.contacts.upsert({ phone_number: "0812" });
    expect(r.httpStatus).toBe(201);
    expect(r.message).toBe("Kontak dibuat");
    expect(r.data).toEqual({ id: "c1" });
    expect(r.meta.created).toBe(true);
    expect(r.requestId).toBe("req_7");
    expect(r.rateLimit).toEqual({ limit: 120, remaining: 119, reset: 30 });
    expect(r.replayed).toBe(true);
    expect(r.header("x-request-id")).toBe("req_hdr");
  });

  it("autoPaging walks every page with the same query", async () => {
    const page = (n: number, items: unknown[], next: boolean) => ok(items, { request_id: "r", pagination: { page: n, per_page: 2, total: 3, total_pages: 2, has_next_page: next, has_prev_page: n > 1 } });
    const { client: c, requests } = client([page(1, [{ id: 1 }, { id: 2 }], true), page(2, [{ id: 3 }], false)]);
    const first = await c.contacts.list({ tag: "vip", per_page: 2 });
    expect(first.length).toBe(2);
    expect([...first].map((x: any) => x.id)).toEqual([1, 2]);
    const all: unknown[] = [];
    for await (const contact of first.autoPaging()) all.push(contact);
    expect(all).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    expect(requests[1]!.url).toBe("https://crm.example/api/v3/contacts?tag=vip&per_page=2&page=2");
  });
});

describe("Content builders (SDK_SPEC §3.4)", () => {
  it("text, media and template shapes", () => {
    expect(Content.text("Halo")).toEqual({ type: "text", text: { body: "Halo", preview_url: false } });
    expect(Content.document("https://x/inv.pdf", "inv.pdf")).toEqual({ type: "document", media: { url: "https://x/inv.pdf", caption: null, file_name: "inv.pdf", mime_type: null } });
    expect(() => Content.media("template" as any, "https://x")).toThrow(TypeError);
    const template = Content.template("tpl").dynamic("name", "{{full_name}}").custom("order", "INV-1").custom("name", "Budi").location(-6.2, 106.8, "Toko");
    expect(JSON.parse(JSON.stringify(template))).toEqual({
      type: "template",
      template: {
        template_id: "tpl",
        variables: [{ param: "name", type: "custom", value: "Budi" }, { param: "order", type: "custom", value: "INV-1" }],
        location: { latitude: -6.2, longitude: 106.8, name: "Toko", address: null },
      },
    });
  });
});

describe("construction", () => {
  it("rejects missing credentials", () => {
    expect(() => new Client("", "s")).toThrow(TypeError);
    expect(() => new Client("k", "")).toThrow(TypeError);
  });
});

describe("emailBroadcasts (SDK_SPEC §3)", () => {
  const B = "https://crm.example/api/v3/email-broadcasts";
  const calls: Array<[string, (c: Client) => Promise<unknown>, string, string, string | null]> = [
    ["list", (c) => c.emailBroadcasts.list({ status: "sending", per_page: 5 }), "GET", `${B}?status=sending&per_page=5`, null],
    ["senders", (c) => c.emailBroadcasts.senders(), "GET", `${B}/senders`, null],
    ["estimateAudience", (c) => c.emailBroadcasts.estimateAudience({ type: "all" }), "POST", `${B}/audience/estimate`, '{"audience":{"type":"all"}}'],
    ["create", (c) => c.emailBroadcasts.create({ name: "Promo", endpoint_id: "mbx_1" }, "eb-1"), "POST", B, '{"name":"Promo","endpoint_id":"mbx_1"}'],
    ["get", (c) => c.emailBroadcasts.get("eb1"), "GET", `${B}/eb1`, null],
    ["update", (c) => c.emailBroadcasts.update("eb1", { subject: "Halo" }), "PATCH", `${B}/eb1`, '{"subject":"Halo"}'],
    ["delete", (c) => c.emailBroadcasts.delete("eb1"), "DELETE", `${B}/eb1`, null],
    ["sendTest", (c) => c.emailBroadcasts.sendTest("eb1", ["a@contoh.id"]), "POST", `${B}/eb1/test`, '{"emails":["a@contoh.id"]}'],
    ["send now", (c) => c.emailBroadcasts.send("eb1"), "POST", `${B}/eb1/send`, "{}"],
    ["send scheduled", (c) => c.emailBroadcasts.send("eb1", { scheduled_at: "2026-12-10T09:00:00+07:00" }), "POST", `${B}/eb1/send`, '{"scheduled_at":"2026-12-10T09:00:00+07:00"}'],
    ["unschedule", (c) => c.emailBroadcasts.unschedule("eb1"), "POST", `${B}/eb1/unschedule`, "{}"],
    ["pause", (c) => c.emailBroadcasts.pause("eb1"), "POST", `${B}/eb1/pause`, "{}"],
    ["resume", (c) => c.emailBroadcasts.resume("eb1"), "POST", `${B}/eb1/resume`, "{}"],
    ["cancel", (c) => c.emailBroadcasts.cancel("eb1"), "POST", `${B}/eb1/cancel`, "{}"],
    ["recipients", (c) => c.emailBroadcasts.recipients("eb1", { status: "bounced" }), "GET", `${B}/eb1/recipients?status=bounced`, null],
    ["suppressions", (c) => c.emailBroadcasts.suppressions({ search: "contoh" }), "GET", `${B}/suppressions?search=contoh`, null],
    ["suppress", (c) => c.emailBroadcasts.suppress("a@contoh.id"), "POST", `${B}/suppressions`, '{"email":"a@contoh.id"}'],
    ["unsuppress", (c) => c.emailBroadcasts.unsuppress("s/1"), "DELETE", `${B}/suppressions/s%2F1`, null],
  ];

  it.each(calls)("%s → method, path & body", async (_name, call, method, url, body) => {
    const { client: c, requests } = client([ok([])]);
    await call(c);
    expect([requests[0]!.method, requests[0]!.url]).toEqual([method, url]);
    expect(requests[0]!.body || null).toBe(body);
  });

  it("create & send carry the idempotency key; a finished broadcast cannot be cancelled", async () => {
    const { client: c, requests } = client([
      { status: 202, body: { success: true, message: "Broadcast email mulai dikirim", data: { id: "eb1", status: "sending" }, meta: {} } },
      fail(409, "email_broadcast_invalid_transition", "conflict"),
    ]);
    const sent = await c.emailBroadcasts.send("eb1", {}, "eb-send-1");
    expect([sent.httpStatus, sent.data.status, requests[0]!.headers["Idempotency-Key"]]).toEqual([202, "sending", "eb-send-1"]);
    const error = await c.emailBroadcasts.cancel("eb1").catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConflictError);
    expect(error).toMatchObject({ errorCode: "email_broadcast_invalid_transition" });
  });
});

describe("CRM Channels (SDK_SPEC §3)", () => {
  const A = "https://crm.example/api/v3";
  const returnUrl = "https://plaslink.me/admin/integrations/plasgos-crm/selesai?attempt=a1";
  const rule: Types.CommentRuleInput = {
    endpoint_id: "ep1",
    name: "Katalog",
    keywords: [{ keyword: "mau", match: "contains" }],
    dm: { text: "Ini link nya ya kak", button: { title: "Buka", url: "https://plaslink.me/toko" } },
  };
  const calls: Array<[string, (c: Client) => Promise<unknown>, string, string, string | null]> = [
    ["connect", (c) => c.channels.connect({ flow: "instagram", return_url: returnUrl }), "POST", `${A}/channels/connect`, `{"flow":"instagram","return_url":"${returnUrl}"}`],
    ["pendingAccounts", (c) => c.channels.pendingAccounts({ flow: "messenger" }), "GET", `${A}/channels/connect/pending?flow=messenger`, null],
    ["selectAccount", (c) => c.channels.selectAccount({ flow: "messenger", account_id: "pg_1" }), "POST", `${A}/channels/connect/select`, '{"flow":"messenger","account_id":"pg_1"}'],
    ["endpoints.disconnect", (c) => c.endpoints.disconnect("ep/1"), "DELETE", `${A}/endpoints/ep%2F1`, null],
    ["endpoints.media", (c) => c.endpoints.media("ep1", { limit: 25 }), "GET", `${A}/endpoints/ep1/media?limit=25`, null],
    ["commentRules.list", (c) => c.commentRules.list({ endpoint_id: "ep1", limit: 50 }), "GET", `${A}/comment-rules?endpoint_id=ep1&limit=50`, null],
    ["commentRules.create", (c) => c.commentRules.create(rule), "POST", `${A}/comment-rules`, JSON.stringify(rule)],
    ["commentRules.get", (c) => c.commentRules.get("cr1"), "GET", `${A}/comment-rules/cr1`, null],
    ["commentRules.update", (c) => c.commentRules.update("cr1", { enabled: false }), "PATCH", `${A}/comment-rules/cr1`, '{"enabled":false}'],
    ["commentRules.update removes the button", (c) => c.commentRules.update("cr1", { dm: { button: null } }), "PATCH", `${A}/comment-rules/cr1`, '{"dm":{"button":null}}'],
    ["commentRules.delete", (c) => c.commentRules.delete("cr 1"), "DELETE", `${A}/comment-rules/cr%201`, null],
    ["messages.list", (c) => c.messages.list({ endpoint_id: "ep1", contact: "instagram:178", since: "2026-12-01T00:00:00Z", limit: 100 }), "GET", `${A}/messages?endpoint_id=ep1&contact=instagram%3A178&since=2026-12-01T00%3A00%3A00Z&limit=100`, null],
  ];

  it.each(calls)("%s → method, path & body", async (_name, call, method, url, body) => {
    const { client: c, requests } = client([ok([])]);
    await call(c);
    expect([requests[0]!.method, requests[0]!.url]).toEqual([method, url]);
    expect(requests[0]!.body || null).toBe(body);
  });

  it("connect, selectAccount & create carry the idempotency key; GETs send none", async () => {
    const { client: c, requests } = client([ok(), ok(), ok(), ok()]);
    await c.channels.connect({ flow: "instagram", return_url: returnUrl }, "con-1");
    await c.channels.selectAccount({ flow: "messenger", account_id: "pg_1" }, "sel-1");
    await c.commentRules.create(rule, "cr-1");
    await c.channels.pendingAccounts({ flow: "messenger" });
    expect(requests.map((r) => r.headers["Idempotency-Key"])).toEqual(["con-1", "sel-1", "cr-1", undefined]);
  });

  it("disconnect & delete: 204 without body → data null", async () => {
    const { client: c } = client([{ status: 204 }, { status: 204 }]);
    const gone = await c.endpoints.disconnect("ep1");
    expect([gone.httpStatus, gone.data]).toEqual([204, null]);
    expect((await c.commentRules.delete("cr1")).data).toBeNull();
  });

  it("cursor pages: nextPage re-sends the query with cursor; autoPaging walks all", async () => {
    const first = ok([{ id: "m1" }, { id: "m2" }], { pagination: { next_cursor: "c+2/=", has_next_page: true } });
    const last = ok([{ id: "m3" }], { pagination: { next_cursor: null, has_next_page: false } });
    const { client: c, requests } = client([first, last, first, last]);
    const page = await c.messages.list({ endpoint_id: "ep1", limit: 2 });
    expect(page).toBeInstanceOf(CursorPage);
    expect([page.length, page.nextCursor, page.hasNextPage(), [...page].map((m) => m.id)]).toEqual([2, "c+2/=", true, ["m1", "m2"]]);
    const next = (await page.nextPage())!;
    expect(requests[1]!.url).toBe(`${A}/messages?endpoint_id=ep1&limit=2&cursor=c%2B2%2F%3D`);
    expect([next.nextCursor, next.hasNextPage(), await next.nextPage()]).toEqual([null, false, null]);

    const ids: string[] = [];
    for await (const message of (await c.messages.list({ endpoint_id: "ep1", limit: 2 })).autoPaging()) ids.push(message.id);
    expect(ids).toEqual(["m1", "m2", "m3"]);
    expect(requests).toHaveLength(4);
  });

  it("a response without pagination is the last page", async () => {
    const { client: c } = client([ok([{ id: "m1" }], {})]);
    expect(await (await c.messages.list({ endpoint_id: "ep1" })).nextPage()).toBeNull();
  });

  it.each([
    [409, "channel_frozen", ConflictError],
    [409, "channel_limit_reached", ConflictError],
    [409, "managed_by_plaslink", ConflictError],
    [404, "comment_rule_not_found", NotFoundError],
    [403, "limit_reached", PermissionError],
    [400, "return_url_not_allowed", BadRequestError],
    [422, "unsupported_channel", ValidationError],
    [502, "channel_provider_error", ChannelError],
  ] as const)("%s %s maps onto the existing class", async (status, code, kind) => {
    const { client: c } = client([fail(status, code)], { maxRetries: 0 });
    const error = await c.commentRules.create(rule).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(kind);
    expect(error).not.toBeInstanceOf(PlanError);
    expect(error).toMatchObject({ errorCode: code });
  });

  it("a frozen channel is not retried", async () => {
    const { client: c, requests } = client([fail(409, "channel_frozen", "conflict")]);
    await expect(c.messages.send({ endpoint_id: "ep1", contact: { channel: "instagram", external_id: "178" }, content: Content.text("Halo") })).rejects.toBeInstanceOf(ConflictError);
    expect(requests).toHaveLength(1);
  });
});

describe("tipe mengikuti OpenAPI (diperiksa tsc)", () => {
  it("data, meta, item halaman, query & body bertipe per operasi", () => {
    const c = new Client("ak", "sk", { baseUrl: "https://crm.example" });
    type Data<F extends (...args: any[]) => Promise<{ data: unknown }>> = Awaited<ReturnType<F>>["data"];
    type MetaOf<F extends (...args: any[]) => Promise<{ meta: unknown }>> = Awaited<ReturnType<F>>["meta"];
    expectTypeOf<Data<typeof c.messages.send>["status"]>().toEqualTypeOf<Types.MessageStatus>();
    expectTypeOf<MetaOf<typeof c.messages.send>["contact_created"]>().toEqualTypeOf<boolean>();
    expectTypeOf<MetaOf<typeof c.contacts.upsert>["created"]>().toEqualTypeOf<boolean>();
    expectTypeOf<Awaited<ReturnType<typeof c.contacts.list>>>().toEqualTypeOf<Page<Types.Contact>>();
    expectTypeOf<Data<typeof c.me.get>["scopes"]>().toEqualTypeOf<Types.Scope[]>();
    expectTypeOf<Parameters<typeof c.messages.send>[0]["contact"]>().toEqualTypeOf<Types.ContactRef>();
    // Builder template diterima di body pesan & broadcast.
    expectTypeOf(Content.template("tpl")).toMatchTypeOf<Parameters<typeof c.messages.send>[0]["content"]>();
    expectTypeOf(Content.template("tpl")).toMatchTypeOf<Parameters<typeof c.broadcasts.create>[0]["content"]>();
    expectTypeOf<Data<typeof c.emailBroadcasts.get>["status"]>().toEqualTypeOf<Types.EmailBroadcastStatus | undefined>();
    expectTypeOf<Awaited<ReturnType<typeof c.emailBroadcasts.recipients>>>().toEqualTypeOf<Page<Types.EmailBroadcastRecipient>>();
    expectTypeOf<Parameters<typeof c.emailBroadcasts.estimateAudience>[0]>().toEqualTypeOf<Types.EmailBroadcastAudience>();
    expectTypeOf<Awaited<ReturnType<typeof c.messages.list>>>().toEqualTypeOf<CursorPage<Types.Message>>();
    expectTypeOf<Awaited<ReturnType<typeof c.commentRules.list>>>().toEqualTypeOf<CursorPage<Types.CommentRule>>();
    expectTypeOf<Awaited<ReturnType<typeof c.endpoints.media>>>().toEqualTypeOf<CursorPage<Types.MediaItem>>();
    expectTypeOf<Data<typeof c.endpoints.get>["scopes"]>().toEqualTypeOf<Types.Endpoint["scopes"]>();
    expectTypeOf<Parameters<typeof c.channels.connect>[0]>().toEqualTypeOf<Types.ChannelConnectRequest>();
  });
});
