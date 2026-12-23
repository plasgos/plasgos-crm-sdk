import { segment, type ApiClient, type KeyOrOptions, type RequestOptions } from "./api-client.js";
import type { ApiResponse, CursorPage, Page } from "./response.js";
import type { Operations } from "./types.gen.js";

/**
 * API v3 resources (docs/SDK_SPEC.md §3). Inputs and outputs use the wire format (snake_case);
 * the OpenAPI schemas (`openapi/openapi-v3.json`) describe them.
 */
type Op = keyof Operations;
/** Respons satu operasi: `data` & `meta` bertipe dari OpenAPI (`Types.Operations`). */
type Result<K extends Op> = Promise<ApiResponse<Operations[K]["data"], Operations[K]["meta"]>>;
/** Satu halaman daftar; item bertipe dari OpenAPI. */
type Listing<K extends Op> = Promise<Page<Operations[K] extends { item: infer I } ? I : unknown>>;
/** Satu halaman daftar ber-cursor; item bertipe dari OpenAPI. */
type CursorListing<K extends Op> = Promise<CursorPage<Operations[K] extends { item: infer I } ? I : unknown>>;
type QueryOf<K extends Op> = Operations[K]["query"];
type BodyOf<K extends Op> = Operations[K]["body"];
const path = (...parts: string[]): string => parts.map((part, i) => (i % 2 === 1 ? segment(part) : part)).join("/");

abstract class Resource {
  constructor(protected readonly http: ApiClient) {}
}

/** `client.me` — scope `account:read`. */
export class MeResource extends Resource {
  get(options?: RequestOptions): Result<"getMe"> {
    return this.http.request("GET", "/me", {}, undefined, options);
  }
}

/** `client.channels` — scopes `channels:read` / `channels:write` (connecting Instagram & Messenger). */
export class ChannelsResource extends Resource {
  list(options?: RequestOptions): Result<"listChannels"> {
    return this.http.request("GET", "/channels", {}, undefined, options);
  }

  /**
   * 201. Open `authorize_url` in the user's browser as a full page (not an iframe). They come back to `return_url`
   * with `meta_connected=1&endpoint_id=…`, with `meta_connected=1&meta_pending=select_account&accounts=<n>`
   * (then `pendingAccounts` → `selectAccount`), or with `meta_error`. The origin of `return_url` must be registered
   * → BadRequestError `return_url_not_allowed`; channel outside the plan → PlanError `not_entitled`.
   */
  connect(input: BodyOf<"connectChannel">, options?: KeyOrOptions): Result<"connectChannel"> {
    return this.http.request("POST", "/channels/connect", {}, input, options);
  }

  /** Accounts waiting to be picked after `meta_pending=select_account`; `accounts` is empty when none. */
  pendingAccounts(params: QueryOf<"listPendingChannelAccounts">, options?: RequestOptions): Result<"listPendingChannelAccounts"> {
    return this.http.request("GET", "/channels/connect/pending", params, undefined, options);
  }

  /**
   * 201 `{ endpoint }`. `account_id` must come from `pendingAccounts` → else ValidationError. Account limit reached →
   * ConflictError `channel_limit_reached`; Meta refused → ChannelError `channel_provider_error`.
   */
  selectAccount(input: BodyOf<"selectChannelAccount">, options?: KeyOrOptions): Result<"selectChannelAccount"> {
    return this.http.request("POST", "/channels/connect/select", {}, input, options);
  }
}

/** `client.endpoints` — sending endpoints (one per number/page/account). Scopes `channels:read` / `channels:write` (`disconnect`). */
export class EndpointsResource extends Resource {
  list(params: QueryOf<"listEndpoints"> = {}, options?: RequestOptions): Listing<"listEndpoints"> {
    return this.http.requestPage("/endpoints", params, options);
  }

  get(endpointId: string, options?: RequestOptions): Result<"getEndpoint"> {
    return this.http.request("GET", path("endpoints", endpointId), {}, undefined, options);
  }

  /** Approved WhatsApp templates of an official endpoint, with the variables to map. */
  templates(endpointId: string, params: QueryOf<"listEndpointTemplates"> = {}, options?: RequestOptions): Listing<"listEndpointTemplates"> {
    return this.http.requestPage(`${path("endpoints", endpointId)}/templates`, params, options);
  }

  /** Posts of an Instagram account, newest first — pick `media_ids` for a comment rule. Other channels → ValidationError `unsupported_channel`. */
  media(endpointId: string, params: QueryOf<"listEndpointMedia"> = {}, options?: RequestOptions): CursorListing<"listEndpointMedia"> {
    return this.http.requestCursorPage(`${path("endpoints", endpointId)}/media`, params, options);
  }

  /**
   * 204 (`data` null). Disconnects an Instagram or Messenger account; conversation history stays. Other channels →
   * ValidationError `unsupported_channel`; account connected from Plaslink → ConflictError `managed_by_plaslink`.
   * An account shared by the CRM and Plaslink keeps running for the other side, without a `channel.disconnected` event.
   */
  disconnect(endpointId: string, options?: RequestOptions): Result<"disconnectEndpoint"> {
    return this.http.request("DELETE", path("endpoints", endpointId), {}, undefined, options);
  }
}

/** `client.templateVariables` — global placeholders such as `{{full_name}}`. Scope `channels:read`. */
export class TemplateVariablesResource extends Resource {
  list(options?: RequestOptions): Result<"listTemplateVariables"> {
    return this.http.request("GET", "/template-variables", {}, undefined, options);
  }
}

/** `client.messages` — omnichannel sending. Scopes `messages:read` / `messages:write`. */
export class MessagesResource extends Resource {
  /** Endpoints that can reach this contact; exactly one of contact_id, phone_number, channel + external_id, or email (+ endpoint_id). */
  sendOptions(contact: QueryOf<"getMessageSendOptions">, options?: RequestOptions): Result<"getMessageSendOptions"> {
    return this.http.request("GET", "/messages/send-options", contact, undefined, options);
  }

  /** 202. A message the channel rejected is still 202 with `status = failed` and `error`. */
  send(input: BodyOf<"sendMessage">, options?: KeyOrOptions): Result<"sendMessage"> {
    return this.http.request("POST", "/messages", {}, input, options);
  }

  get(messageId: string, options?: RequestOptions): Result<"getMessage"> {
    return this.http.request("GET", path("messages", messageId), {}, undefined, options);
  }

  /**
   * Message history of one endpoint (`endpoint_id` is required), oldest first, without internal notes; useful to catch up after a freeze or a missed webhook.
   * `since` defaults to, and may go back at most, 30 days (older → ValidationError). `contact` is
   * `<channel>:<external_id>`; an unknown contact gives an empty list.
   */
  list(params: QueryOf<"listMessages">, options?: RequestOptions): CursorListing<"listMessages"> {
    return this.http.requestCursorPage("/messages", params, options);
  }
}

/** `client.contacts` — scopes `contacts:read` / `contacts:write`. */
export class ContactsResource extends Resource {
  list(params: QueryOf<"listContacts"> = {}, options?: RequestOptions): Listing<"listContacts"> {
    return this.http.requestPage("/contacts", params, options);
  }

  /** Exactly one of phone_number, email, or channel + external_id (+ endpoint_id). Not found → NotFoundError. */
  lookup(by: QueryOf<"lookupContact">, options?: RequestOptions): Result<"lookupContact"> {
    return this.http.request("GET", "/contacts/lookup", by, undefined, options);
  }

  /** Existing phone/email → ConflictError `identity_taken` (`details.contact_id`). */
  create(contact: BodyOf<"createContact">, options?: KeyOrOptions): Result<"createContact"> {
    return this.http.request("POST", "/contacts", {}, contact, options);
  }

  /** 201 created / 200 updated (`meta.created`). Tags and group ids are ADDED; may include `match_on`. */
  upsert(contact: BodyOf<"upsertContact">, options?: KeyOrOptions): Result<"upsertContact"> {
    return this.http.request("POST", "/contacts/upsert", {}, contact, options);
  }

  /** A merged (source) contact id returns the target contact with `meta.redirected_from`. */
  get(contactId: string, options?: RequestOptions): Result<"getContact"> {
    return this.http.request("GET", path("contacts", contactId), {}, undefined, options);
  }

  /** `tags` / `group_ids` take `{ add: [], remove: [] }`. */
  update(contactId: string, changes: BodyOf<"updateContact">, options?: RequestOptions): Result<"updateContact"> {
    return this.http.request("PATCH", path("contacts", contactId), {}, changes, options);
  }
}

/** `client.contactGroups` — broadcast audiences. Scope `contacts:read`. */
export class ContactGroupsResource extends Resource {
  list(params: QueryOf<"listContactGroups"> = {}, options?: RequestOptions): Listing<"listContactGroups"> {
    return this.http.requestPage("/contact-groups", params, options);
  }
}

/** `client.pipelines` — lead pipelines with their stages. Scope `leads:read`. */
export class PipelinesResource extends Resource {
  list(options?: RequestOptions): Result<"listPipelines"> {
    return this.http.request("GET", "/pipelines", {}, undefined, options);
  }
}

/** `client.leads` — scopes `leads:read` / `leads:write`. */
export class LeadsResource extends Resource {
  /** 201 new lead; 200 with `meta.created === false` when the contact already has an active lead. */
  create(lead: BodyOf<"createLead">, options?: KeyOrOptions): Result<"createLead"> {
    return this.http.request("POST", "/leads", {}, lead, options);
  }

  get(leadId: string, options?: RequestOptions): Result<"getLead"> {
    return this.http.request("GET", path("leads", leadId), {}, undefined, options);
  }
}

/** `client.broadcasts` — official WhatsApp template broadcasts. Scopes `broadcasts:read` / `broadcasts:write`. */
export class BroadcastsResource extends Resource {
  list(params: QueryOf<"listBroadcasts"> = {}, options?: RequestOptions): Listing<"listBroadcasts"> {
    return this.http.requestPage("/broadcasts", params, options);
  }

  /** 202. Rejected recipients do not fail the request: see `meta.rejected_recipients`. */
  create(broadcast: BodyOf<"createBroadcast">, options?: KeyOrOptions): Result<"createBroadcast"> {
    return this.http.request("POST", "/broadcasts", {}, broadcast, options);
  }

  get(broadcastId: string, options?: RequestOptions): Result<"getBroadcast"> {
    return this.http.request("GET", path("broadcasts", broadcastId), {}, undefined, options);
  }

  recipients(broadcastId: string, params: QueryOf<"listBroadcastRecipients"> = {}, options?: RequestOptions): Listing<"listBroadcastRecipients"> {
    return this.http.requestPage(`${path("broadcasts", broadcastId)}/recipients`, params, options);
  }

  /** Completed/cancelled → ConflictError `broadcast_not_cancellable`. */
  cancel(broadcastId: string, options?: RequestOptions): Result<"cancelBroadcast"> {
    return this.http.request("POST", `${path("broadcasts", broadcastId)}/cancel`, {}, {}, options);
  }
}

/**
 * `client.emailBroadcasts` — bulk email from a connected mailbox (`endpoint_id` = `mbx_…`) to groups, labels, a
 * segment, chosen contacts, or everyone. Scopes `broadcasts:read` / `broadcasts:write`; plan `broadcast.send`.
 * Flow: `create` a draft → `sendTest` → `send` (now or `scheduled_at`) → watch `get` / `recipients` or the
 * `email.broadcast.completed` webhook. Unsubscribed, complained, hard-bounced, uncontactable and email-less
 * contacts are skipped automatically.
 */
export class EmailBroadcastsResource extends Resource {
  /** `meta.entitled === false` = plan without broadcasts (empty list, not an error). */
  list(params: QueryOf<"listEmailBroadcasts"> = {}, options?: RequestOptions): Listing<"listEmailBroadcasts"> {
    return this.http.requestPage("/email-broadcasts", params, options);
  }

  /** Mailboxes that may send, with eligibility (`eligible`, `reason`) and sending limits. */
  senders(options?: RequestOptions): Result<"listEmailBroadcastSenders"> {
    return this.http.request("GET", "/email-broadcasts/senders", {}, undefined, options);
  }

  /** Contact count before filtering (missing/duplicate/unsubscribed emails are removed when sending). */
  estimateAudience(audience: BodyOf<"estimateEmailBroadcastAudience">["audience"], options?: RequestOptions): Result<"estimateEmailBroadcastAudience"> {
    return this.http.request("POST", "/email-broadcasts/audience/estimate", {}, { audience }, options);
  }

  /** 201 draft. `name` is required; everything else can be filled in later with `update`. */
  create(draft: BodyOf<"createEmailBroadcast">, options?: KeyOrOptions): Result<"createEmailBroadcast"> {
    return this.http.request("POST", "/email-broadcasts", {}, draft, options);
  }

  get(broadcastId: string, options?: RequestOptions): Result<"getEmailBroadcast"> {
    return this.http.request("GET", path("email-broadcasts", broadcastId), {}, undefined, options);
  }

  /** Drafts and scheduled broadcasts only; otherwise ConflictError `email_broadcast_not_editable`. */
  update(broadcastId: string, changes: BodyOf<"updateEmailBroadcast">, options?: RequestOptions): Result<"updateEmailBroadcast"> {
    return this.http.request("PATCH", path("email-broadcasts", broadcastId), {}, changes, options);
  }

  /** Drafts only. */
  delete(broadcastId: string, options?: RequestOptions): Result<"deleteEmailBroadcast"> {
    return this.http.request("DELETE", path("email-broadcasts", broadcastId), {}, undefined, options);
  }

  /** Sends the current draft to 1–5 addresses now (sample merge data); does not count towards the daily quota. */
  sendTest(broadcastId: string, emails: string[], options?: KeyOrOptions): Result<"sendEmailBroadcastTest"> {
    return this.http.request("POST", `${path("email-broadcasts", broadcastId)}/test`, {}, { emails }, options);
  }

  /** 202. Without `scheduled_at` sending starts now; recipients are frozen and sent in the background. */
  send(broadcastId: string, input: BodyOf<"sendEmailBroadcast"> = {}, options?: KeyOrOptions): Result<"sendEmailBroadcast"> {
    return this.http.request("POST", `${path("email-broadcasts", broadcastId)}/send`, {}, input, options);
  }

  /** Scheduled → draft. */
  unschedule(broadcastId: string, options?: RequestOptions): Result<"unscheduleEmailBroadcast"> {
    return this.http.request("POST", `${path("email-broadcasts", broadcastId)}/unschedule`, {}, {}, options);
  }

  pause(broadcastId: string, options?: RequestOptions): Result<"pauseEmailBroadcast"> {
    return this.http.request("POST", `${path("email-broadcasts", broadcastId)}/pause`, {}, {}, options);
  }

  resume(broadcastId: string, options?: RequestOptions): Result<"resumeEmailBroadcast"> {
    return this.http.request("POST", `${path("email-broadcasts", broadcastId)}/resume`, {}, {}, options);
  }

  /** Stops sending; recipients not sent yet are skipped. Finished → ConflictError `email_broadcast_invalid_transition`. */
  cancel(broadcastId: string, options?: RequestOptions): Result<"cancelEmailBroadcast"> {
    return this.http.request("POST", `${path("email-broadcasts", broadcastId)}/cancel`, {}, {}, options);
  }

  /** Per-recipient report: status, skip reason, opens and clicks. */
  recipients(broadcastId: string, params: QueryOf<"listEmailBroadcastRecipients"> = {}, options?: RequestOptions): Listing<"listEmailBroadcastRecipients"> {
    return this.http.requestPage(`${path("email-broadcasts", broadcastId)}/recipients`, params, options);
  }

  /** Tenant marketing suppression list: addresses that never receive broadcast email (unsubscribe, complaint, manual). Hard bounces live in the platform block list and are skipped as `blocked`. */
  suppressions(params: QueryOf<"listEmailBroadcastSuppressions"> = {}, options?: RequestOptions): Listing<"listEmailBroadcastSuppressions"> {
    return this.http.requestPage("/email-broadcasts/suppressions", params, options);
  }

  /** 201 added; 200 when the address is already listed. */
  suppress(email: string, options?: KeyOrOptions): Result<"addEmailBroadcastSuppression"> {
    return this.http.request("POST", "/email-broadcasts/suppressions", {}, { email }, options);
  }

  /** Lets the address receive broadcasts again — only at the request of its owner. */
  unsuppress(suppressionId: string, options?: RequestOptions): Result<"removeEmailBroadcastSuppression"> {
    return this.http.request("DELETE", `/email-broadcasts/suppressions/${segment(suppressionId)}`, {}, undefined, options);
  }
}

/**
 * `client.commentRules` — Instagram comment → automatic DM (and optional public reply). Scopes `automations:read` /
 * `automations:write`. A key only sees rules it issued. One DM per comment, within 7 days of the comment; when several
 * rules match, only the oldest runs. Results arrive as `instagram.comment_replied` / `instagram.comment_reply_failed`.
 */
export class CommentRulesResource extends Resource {
  /** Newest first. */
  list(params: QueryOf<"listCommentRules"> = {}, options?: RequestOptions): CursorListing<"listCommentRules"> {
    return this.http.requestCursorPage("/comment-rules", params, options);
  }

  /** 201. Active-rule limit of the plan → PermissionError `limit_reached` (`details.used`, `details.limit`). */
  create(rule: BodyOf<"createCommentRule">, options?: KeyOrOptions): Result<"createCommentRule"> {
    return this.http.request("POST", "/comment-rules", {}, rule, options);
  }

  /** Includes `stats` since the rule was created. Another issuer's rule → NotFoundError `comment_rule_not_found`. */
  get(ruleId: string, options?: RequestOptions): Result<"getCommentRule"> {
    return this.http.request("GET", path("comment-rules", ruleId), {}, undefined, options);
  }

  /**
   * `dm` may be partial (`{ dm: { button: null } }` removes the button); `keywords`, `media_ids`, `public_reply` and
   * `metadata` are replaced as a whole. `endpoint_id` cannot change.
   */
  update(ruleId: string, changes: BodyOf<"updateCommentRule">, options?: RequestOptions): Result<"updateCommentRule"> {
    return this.http.request("PATCH", path("comment-rules", ruleId), {}, changes, options);
  }

  /** 204 (`data` null). The rule stops immediately. */
  delete(ruleId: string, options?: RequestOptions): Result<"deleteCommentRule"> {
    return this.http.request("DELETE", path("comment-rules", ruleId), {}, undefined, options);
  }
}

/** `client.followups` — enrol contacts into sequences designed in the dashboard. Scopes `followups:read` / `followups:write`. */
export class FollowupsResource extends Resource {
  list(params: QueryOf<"listFollowups"> = {}, options?: RequestOptions): Listing<"listFollowups"> {
    return this.http.requestPage("/followups", params, options);
  }

  get(followupId: string, options?: RequestOptions): Result<"getFollowup"> {
    return this.http.request("GET", path("followups", followupId), {}, undefined, options);
  }

  enrollments(followupId: string, params: QueryOf<"listFollowupEnrollments"> = {}, options?: RequestOptions): Listing<"listFollowupEnrollments"> {
    return this.http.requestPage(`${path("followups", followupId)}/enrollments`, params, options);
  }

  /** 201 enrolled; 200 with `meta.created === false` when still actively enrolled. */
  enroll(followupId: string, enrollment: BodyOf<"enrollFollowup">, options?: KeyOrOptions): Result<"enrollFollowup"> {
    return this.http.request("POST", `${path("followups", followupId)}/enrollments`, {}, enrollment, options);
  }

  /** Stops the sequence for one contact (idempotent). Never enrolled → NotFoundError `enrollment_not_found`. */
  unenroll(followupId: string, contactId: string, options?: RequestOptions): Result<"unenrollFollowup"> {
    return this.http.request("DELETE", `${path("followups", followupId)}/enrollments/${segment(contactId)}`, {}, undefined, options);
  }
}

/** `client.webhooks` — subscriptions for this tenant. Scope `webhooks:manage`. */
export class WebhooksResource extends Resource {
  list(options?: RequestOptions): Result<"listWebhooks"> {
    return this.http.request("GET", "/webhooks", {}, undefined, options);
  }

  /** `data.signing_secret` is returned ONLY here — store it. https + public URL, max 5. */
  create(subscription: BodyOf<"createWebhook">, options?: RequestOptions): Result<"createWebhook"> {
    return this.http.request("POST", "/webhooks", {}, subscription, options);
  }

  update(webhookId: string, changes: BodyOf<"updateWebhook">, options?: RequestOptions): Result<"updateWebhook"> {
    return this.http.request("PATCH", path("webhooks", webhookId), {}, changes, options);
  }

  delete(webhookId: string, options?: RequestOptions): Result<"deleteWebhook"> {
    return this.http.request("DELETE", path("webhooks", webhookId), {}, undefined, options);
  }

  /** Ask the CRM to deliver a `webhook.test` event now. */
  test(webhookId: string, options?: RequestOptions): Result<"testWebhook"> {
    return this.http.request("POST", `${path("webhooks", webhookId)}/test`, {}, {}, options);
  }

  /** New signing secret; the previous one stays valid for 24 hours (two signatures meanwhile). */
  rotateSecret(webhookId: string, options?: RequestOptions): Result<"rotateWebhookSecret"> {
    return this.http.request("POST", `${path("webhooks", webhookId)}/rotate-secret`, {}, {}, options);
  }
}
