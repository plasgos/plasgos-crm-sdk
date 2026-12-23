# Changelog

All notable changes to this package are documented here.
This project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added (CRM Channels: Instagram & Messenger)
- Connect accounts from your own product: `client.channels.connect` (returns `authorize_url`), `channels.pendingAccounts`, `channels.selectAccount`, and `client.endpoints.disconnect` (204, history stays). Scope `channels:write`.
- `client.commentRules`: Instagram comment → automatic DM, with an optional public reply — `list`, `create`, `get`, `update`, `delete`. Scopes `automations:read` / `automations:write`.
- `client.endpoints.media`: posts of an Instagram account, to choose which ones a comment rule covers.
- `client.messages.list`: message history of one endpoint (`endpoint_id` required) across its conversations, oldest first, at most 30 days back.
- `CursorPage` (with `CursorPagination`): result of the lists above — `items`, `nextCursor`, `hasNextPage()`, `nextPage()`, `autoPaging()`.
- Webhook events `channel.connected`, `channel.disconnected`, `channel.frozen`, `channel.unfrozen`, `instagram.comment_replied`, `instagram.comment_reply_failed` in `WebhookEventType`; golden vectors `webhook[3]` and `webhook[4]` in `docs/vectors-v3.json`.

### API contract additions (CRM Channels)
- `Endpoint.frozen_at`, `Endpoint.picture_url`, `Endpoint.scopes`; a frozen account has `status: "not_ready"` and `status_detail: "frozen"`. `Message.customer` (`MessageCustomer`), `null` outside Instagram/Messenger.
- New error codes on the existing classes: `channel_frozen`, `channel_limit_reached`, `managed_by_plaslink` → `ConflictError`; `comment_rule_not_found` → `NotFoundError`; `limit_reached` → `PermissionError`; `return_url_not_allowed` → `BadRequestError`; `unsupported_channel` → `ValidationError`; `channel_provider_error` → `ChannelError`.

## [2.2.0] - 2026-12-22

### Added (email broadcast)
- `client.emailBroadcasts`: bulk email from a connected mailbox (`endpoint_id` `mbx_…`) to groups, labels, a segment, chosen contacts or everyone — `list`, `senders`, `estimateAudience`, `create`, `get`, `update`, `delete`, `sendTest`, `send` (202), `unschedule`, `pause`, `resume`, `cancel`, `recipients`, `suppressions`, `suppress`, `unsuppress`. Scopes `broadcasts:read` / `broadcasts:write`; plan `broadcast.send`. Types `EmailBroadcast*` generated from the contract.
- Webhook events `email.broadcast.completed` (data `EmailBroadcast`) and `email.broadcast.unsubscribed` (data `EmailBroadcastUnsubscribed`, email domain only): `WebhookEventType.EMAIL_BROADCAST_COMPLETED` / `EMAIL_BROADCAST_UNSUBSCRIBED`; golden vector `webhook[2]` in `docs/vectors-v3.json`.
- Error codes `email_broadcast_*` in the catalog.

### API contract additions (email)
- Channel `email` (tenant email inboxes, `endpoint_id` `mbx_…`) in `ChannelName`: `{channel: "email", external_id: "<address>"}` is the same as `{email: "<address>"}` (not endpoint-scoped). Sending to an email inbox creates a new contact for an unknown address.
- `channel_options` on `messages.send`: `subject` (required for email — every send is a NEW email/thread), `cc`, `bcc`, `include_signature` (type `EmailChannelOptions`). Rule violations → `422 channel_options_invalid` with `fields` `channel_options.<field>`; suppressed address → `422 recipient_suppressed`. New error codes in the catalog: `channel_options_invalid`, `channel_options_unsupported`, `recipient_address_invalid`, `recipient_suppressed`.
- `Message.email` (`MessageEmail`: subject, thread_key, from, to, cc, sender_verified, auto_submitted) — `null` for other channels.
- Webhook event `email.message.bounced` (`WebhookEventType.EMAIL_MESSAGE_BOUNCED`), data `EmailMessageBounced`; golden vector `webhook[1]` in `docs/vectors-v3.json` (and a signed email send in `request[]`).

## [2.1.0] - 2026-10-27

### Added (webchat)
- `Webchat.signIdentity(secret, identity, { widgetId?, ttl? })`: identity token (JWT HS256) for the website chat widget — the signed-in customer becomes a `verified` visitor. Claims in a fixed order so tokens are byte-identical across the three SDKs; golden vectors `webchat_identity[]` in `docs/vectors-v3.json`, cross-checked against the server verifier. `ttl` 1–86400 s (default 3600), random UUID `jti` (single use per visitor), optional `wid` binding. Optional `email_verified` (only `true`, only with `email`): the server links the visitor to an existing CRM contact by email only when the website itself verified the address.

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

### Added
- `logger` option (docs/SDK_SPEC.md §1.2): one event per attempt with method, path (no query), status, duration, request id, error code and retry wait; never headers or bodies.
- Per-call options (`RequestOptions`, docs/SDK_SPEC.md §1.1) as the last argument of every resource method and `client.request()`: `idempotencyKey` (a bare string still works), `timeout`, `maxRetries`, `headers`, and `signal` (`AbortSignal`, also cancels pending retries). Next pages of `autoPaging()` keep them. Headers the SDK owns (signing, `Idempotency-Key`, `Content-Type`, …) are rejected.
- Types generated from `openapi/openapi-v3.json` (`scripts/generate-types.mjs`, checked in CI): `export type * as Types` with every schema and `Types.Operations[operationId]` (`query`, `body`, `data`, `meta`, `item`); every resource method is typed (`ApiResponse<data, meta>`, `Page<item>`), `content` also accepts the `TemplateContent` builder.
- `Client` for **API Integrasi v3** (`/api/v3`), same contract as the PHP SDK 2.0 (docs/SDK_SPEC.md):
  - Resources: `me`, `channels`, `endpoints` (including templates), `templateVariables`, `messages`
    (omnichannel), `contacts` (including upsert and lookup), `contactGroups`, `pipelines`, `leads`,
    `broadcasts`, `followups` (enrol and unenrol), `webhooks`, plus `client.request()`.
  - Request signing covers the method, path, query and body (`Plasgos-*` headers); exported as
    `signV3`, `signatureHeadersV3`, `stringToSign`.
  - An automatic `Idempotency-Key` on POST, reused across retries; retry policy of §6
    (`maxRetries`, `maxRetryWait`, injectable `sleep`/`clock`).
  - `ApiResponse` and `Page` (`autoPaging()` async iterator).
  - `Content` / `TemplateContent` builders (`location()` for LOCATION-header templates).
  - `Webhook.verify()` (HMAC, secret rotation with two signatures) and `WebhookEventType`.
- `ChannelError` (502) and `ServiceUnavailableError` (503), both `ServerError`.
- v3 error fields on every error: `errorCode`, `errorType`, `details`, `fields`, `docUrl`, `retryAfter`;
  `errorFromV3()`.
- Optional live test (`test/live.test.ts`, `PLASGOS_LIVE_*`).

### Changed (breaking)
- The v1 client is now `LegacyClient` (`PlasgosCrmClient` stays as a deprecated alias until 3.0);
  its documentation moved to `LEGACY_V1.md`.
- `SignatureExpiredError` now extends `AuthenticationError` (v3 reports clock skew as 401).
- The legacy `x-hub-token` helpers `verifyWebhook` / `plasgosWebhook` are deprecated
  (aliases `verifyLegacyWebhook` / `legacyWebhookMiddleware`); v3 deliveries use `Webhook.verify()`.

## [1.0.2] - 2026-09-03

First release published to npm. `1.0.0` and `1.0.1` were unpublished
pre-release iterations; their notes are folded in below.

## [1.0.1] - 2026-09-03

### Changed
- Package renamed to the unscoped name `plasgos-crm-sdk`
  (`npm install plasgos-crm-sdk`).
- Added `publishConfig` (`access: public`) and a tag-triggered release workflow.
- Hardened dual-format packaging: per-condition `exports` for ESM (`import` →
  `dist/index.js`) and CommonJS (`require` → `dist/index.cjs`), with matching
  `.d.ts` / `.d.cts` type declarations for `node16`/`nodenext`/`bundler`
  resolution; added `sideEffects: false` and a `smoke` script that installs the
  packed tarball and verifies both `require()` and `import` (also run in CI).

## [1.0.0] - 2026-09-03

### Added
- Initial release: signed API client, credential-management client, webhook
  verification, typed errors, normalised response envelope.
