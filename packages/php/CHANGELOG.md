# Changelog

All notable changes to this package are documented here.
This project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added (CRM Channels: Instagram & Messenger)
- Connect accounts from your own product: `$client->channels->connect` (returns `authorize_url`), `channels->pendingAccounts`, `channels->selectAccount`, and `$client->endpoints->disconnect` (204, history stays). Scope `channels:write`.
- `$client->commentRules` (`Resource\CommentRules`): Instagram comment → automatic DM, with an optional public reply — `list`, `create`, `get`, `update`, `delete`. Scopes `automations:read` / `automations:write`.
- `$client->endpoints->media`: posts of an Instagram account, to choose which ones a comment rule covers.
- `$client->messages->list`: message history of one endpoint (`endpoint_id` required) across its conversations, oldest first, at most 30 days back.
- `CursorPage`: result of the lists above — `items`, `nextCursor`, `hasNextPage()`, `nextPage()`, `autoPaging()`.
- Webhook events `channel.connected`, `channel.disconnected`, `channel.frozen`, `channel.unfrozen`, `instagram.comment_replied`, `instagram.comment_reply_failed` in `EventType`; golden vectors `webhook[3]` and `webhook[4]` in `docs/vectors-v3.json`.

### API contract additions (CRM Channels)
- `Endpoint.frozen_at`, `Endpoint.picture_url`, `Endpoint.scopes`; a frozen account has `status: "not_ready"` and `status_detail: "frozen"`. `Message.customer` (`MessageCustomer`), `null` outside Instagram/Messenger.
- New error codes on the existing classes: `channel_frozen`, `channel_limit_reached`, `managed_by_plaslink` → `ConflictException`; `comment_rule_not_found` → `NotFoundException`; `limit_reached` → `PermissionException`; `return_url_not_allowed` → `BadRequestException`; `unsupported_channel` → `ValidationException`; `channel_provider_error` → `ChannelException`.

## [2.2.0] - 2026-12-22

### Added (email broadcast)
- `$client->emailBroadcasts` (`Resource\EmailBroadcasts`): bulk email from a connected mailbox (`endpoint_id` `mbx_…`) to groups, labels, a segment, chosen contacts or everyone — `list`, `senders`, `estimateAudience`, `create`, `get`, `update`, `delete`, `sendTest`, `send` (202), `unschedule`, `pause`, `resume`, `cancel`, `recipients`, `suppressions`, `suppress`, `unsuppress`. Scopes `broadcasts:read` / `broadcasts:write`; plan `broadcast.send`. Types `EmailBroadcast*` generated from the contract.
- Webhook events `email.broadcast.completed` (data `EmailBroadcast`) and `email.broadcast.unsubscribed` (data `EmailBroadcastUnsubscribed`, email domain only): `EventType::EMAIL_BROADCAST_COMPLETED` / `EMAIL_BROADCAST_UNSUBSCRIBED`; golden vector `webhook[2]` in `docs/vectors-v3.json`.
- Error codes `email_broadcast_*` in the catalog.

### API contract additions (email)
- Channel `email` (tenant email inboxes, `endpoint_id` `mbx_…`) in `ChannelName`: `{channel: "email", external_id: "<address>"}` is the same as `{email: "<address>"}` (not endpoint-scoped). Sending to an email inbox creates a new contact for an unknown address.
- `channel_options` on `messages->send`, `Channel::Email`: `subject` (required for email — every send is a NEW email/thread), `cc`, `bcc`, `include_signature` (type `EmailChannelOptions`). Rule violations → `422 channel_options_invalid` with `fields` `channel_options.<field>`; suppressed address → `422 recipient_suppressed`. New error codes in the catalog: `channel_options_invalid`, `channel_options_unsupported`, `recipient_address_invalid`, `recipient_suppressed`.
- `Message.email` (`MessageEmail`: subject, thread_key, from, to, cc, sender_verified, auto_submitted) — `null` for other channels.
- Webhook event `email.message.bounced` (`EventType::EMAIL_MESSAGE_BOUNCED`), data `EmailMessageBounced`; golden vector `webhook[1]` in `docs/vectors-v3.json` (and a signed email send in `request[]`).

## [2.1.0] - 2026-10-27

### Added (webchat)
- `Webchat::signIdentity($secret, $identity, widgetId:, ttl:)`: identity token (JWT HS256) for the website chat widget — the signed-in customer becomes a `verified` visitor. Claims in a fixed order so tokens are byte-identical across the three SDKs; golden vectors `webchat_identity[]` in `docs/vectors-v3.json`, cross-checked against the server verifier. `ttl` 1–86400 s (default 3600), random UUID `jti` (single use per visitor), optional `wid` binding. Optional `email_verified` (only `true`, only with `email`): the server links the visitor to an existing CRM contact by email only when the website itself verified the address.

### API contract additions (webchat)
- Channel `webchat` (website chat widget) in `ChannelName`: contact references `{channel: "webchat", external_id: "vis_…"}` (visitor id, or `uid:<widget_id>:<sub>` for visitors signed in on the website) — scoped to the widget, so pass `endpoint_id` (`wgt_…`) when sending. Treat channel values you don't know as "other", never fail on them.
- Webhook event `webchat.visitor.identified` (`EventType::WEBCHAT_VISITOR_IDENTIFIED`, `Channel::Webchat`): a website visitor filled the pre-chat form (`trust_level: contact_provided`) or proved who they are via website sign-in / email code (`verified`). Data `WebchatVisitorIdentified` carries ids, trust level, method and the email **domain** only — fetch the contact for personal data.

## [2.0.0] - 2026-10-27

### API contract 3.0.0-rc.2
- One `contact` object names "who" in `messages.send`, `leads.create` and `followups.enroll`: `{id}` | `{phone_number, …profile}` | `{channel, external_id}` | `{email}` (replaces `recipient` + `identity` + `create_contact`, and `contact_id` | `contact`). Profile fields only fill a NEW contact. `send-options` / `lookup` queries use the same keys (`send-options` also accepts `email`).
- `meta.created` everywhere (contact upsert: replaces `meta.operation`; message send: `true`).
- Malformed `contact` → `422 validation_failed` with field code `invalid_contact`. Error catalog: `components.x-error-codes` in `openapi/openapi-v3.json`.

### Fixed
- `contactGroups->list()` with `RequestOptions` no longer fails with a `TypeError` (missing import; found by PHPStan).
- `LegacyClient`: an error response whose `status` is not an int or string (e.g. `true`) raised a PHP `TypeError` instead of the SDK exception.
- `409 idempotency_in_progress` is retried with the same Idempotency-Key (the first request is still running, e.g. after a client-side timeout); other 409s such as `identity_taken` are still raised.
- An empty `custom_fields` (PHP decodes `{}` as `[]`) is sent as a JSON object, so `contacts->update($id, ['custom_fields' => $contact->data['custom_fields']])` no longer fails with 422.

### Added
- Types generated from `openapi/openapi-v3.json` (`scripts/generate-types.mjs`, checked in CI) as PHPStan/Psalm array shapes: `Plasgos\CrmSdk\Types\ApiTypes` holds one `@phpstan-type` per schema plus `…Query`, `…Body`, `…Data`, `…Item`, `…Meta` per operation. `Response` and `Page` are generic (`Response<GetContactData, GetContactMeta>`, `Page<ListContactsItem>`); every resource method is typed. `Content` / `TemplateContent` builders return literal shapes (`type: 'text'`, …) that match those types.
- PHPStan at level max in CI (`composer analyse`), including `tests/Types` where type assertions check what integrators see.
- `ClientConfig(logger:)` takes a PSR-3 logger (docs/SDK_SPEC.md §1.2; new dependency `psr/log`, interfaces only): one `debug` record per attempt with method, path (no query), status, duration, request id, error code and retry wait; never headers or bodies.
- Per-call options (`RequestOptions`, docs/SDK_SPEC.md §1.1) as the last argument of every resource method and `$client->request()`: `timeout` (default Guzzle transport; a custom PSR-18 client gets a `LogicException`), `maxRetries`, `headers`. Next pages of `autoPaging()` keep them. Headers the SDK owns (signing, `Idempotency-Key`, `Content-Type`, …) are rejected.
- `Client` for **API Integrasi v3** (`/api/v3`).
  - Resources: `me`, `channels`, `endpoints` (including templates), `templateVariables`, `messages`
    (omnichannel), `contacts` (including upsert and lookup), `contactGroups`, `pipelines`, `leads`,
    `broadcasts`, `followups` (enrol and unenrol), `webhooks`.
  - Request signing covers the method, path, query and body (`Plasgos-*` headers).
  - An automatic `Idempotency-Key` on POST, reused across retries.
  - `Response` and `Page` (`autoPaging()`) types.
  - `Content` and `TemplateContent` builders.
  - `Webhook\Webhook` HMAC verification with secret rotation, plus `Webhook\EventType`.
  - Shared golden vectors in `docs/vectors-v3.json`.
- `ChannelException` (502) and `ServiceUnavailableException` (503), both `ServerException`.
- v3 error fields on every exception: `errorCode`, `errorType`, `details`, `fields`, `docUrl` and
  `retryAfter`.
- `ClientConfig::$maxRetryWait`, and the `sleeper` and `clock` test hooks.

### Aligned with the server (API v3 phase V2)
- `TemplateContent::location()` for templates with a LOCATION header. There is no header-media
  override: media headers always use the approved template's media.
- `messages->sendOptions()` accepts `endpoint_id` (Instagram/Messenger identities).
- `messages->list()` is not part of v3.0; it returns when the server ships `GET /messages`.
- Message objects carry `status` + `timestamp`; there are no per-status timestamps in v3.0.

### Aligned with the server (API v3 phase V3)
- Duplicate phone/email is `identity_taken` (409, `details['contact_id']`), not `contact_exists`.
- `contacts->lookup()` accepts `endpoint_id`; merged contacts resolve to their target (`meta['redirected_from']`).
- `leads->create()`: whether a lead was created is `meta['created']` (plus `meta['contact_created']`);
  `data` is always the lead. One active lead per contact across all pipelines.

### Aligned with the server (API v3 phase V4)
- `broadcasts->create()`: official WhatsApp templates only in v3.0; audience max 1000 recipients;
  no per-recipient variables and no `sending` options.
- `followups->enroll()`: no per-enrollment `variables` in v3.0; `meta['created']` tells whether it
  was a new enrollment. `unenroll()` of a never-enrolled contact → `enrollment_not_found`.

### Aligned with the server (API v3 phase V5)
- Webhook deliveries: 8 retries over ~24 h with the same `Plasgos-Webhook-Id` and body; subscriptions
  failing for 3 days are disabled (`disabled_reason: too_many_failures`, re-enable with `update(['enabled' => true])`).
- During the 24 h after `rotateSecret()` the signature header carries two `v1=` values.

### Changed (breaking)
- The v1 client is renamed to `LegacyClient`, and its types moved to `Plasgos\CrmSdk\Legacy\*`.
  See UPGRADING.md.
- `SignatureExpiredException` now extends `AuthenticationException`.
- The default `User-Agent` now includes the PHP version.

### Deprecated
- `LegacyClient` and the `Legacy\*` namespace. They will be removed in 3.0.

## [1.0.0] - 2026-09-03

### Added
- Initial release: signed API client, credential-management client, webhook
  verification, typed errors, normalised response envelope.
