"""API v3 resources (docs/SDK_SPEC.md §3).

Inputs and outputs use the wire format (snake_case); the OpenAPI schemas
(``openapi/openapi-v3.json``) describe them. Query parameters may be given as a mapping, as keyword
arguments, or both (``client.contacts.list(per_page=100, tag="vip")``). Every method also takes a
keyword-only ``options`` (:class:`~plasgos_crm.v3.RequestOptions`: timeout, max_retries, headers).
"""

from __future__ import annotations

from typing import Any, List, Mapping, Optional

from . import types as _t
from ._api_client import ApiClient, QueryValue, RequestOptions, segment
from .response import ApiResponse, CursorPage, Page

__all__ = [
    "MeResource",
    "ChannelsResource",
    "EndpointsResource",
    "TemplateVariablesResource",
    "MessagesResource",
    "ContactsResource",
    "ContactGroupsResource",
    "PipelinesResource",
    "LeadsResource",
    "BroadcastsResource",
    "EmailBroadcastsResource",
    "CommentRulesResource",
    "FollowupsResource",
    "WebhooksResource",
]

def _path(*parts: str) -> str:
    """``("contacts", id)`` → ``contacts/<encoded id>``: every second part is an id."""
    return "/".join(segment(part) if i % 2 == 1 else part for i, part in enumerate(parts))


def _query(params: Optional[Mapping[str, Any]], extra: Mapping[str, QueryValue]) -> dict[str, QueryValue]:
    return {**(params or {}), **extra}


class _Resource:
    def __init__(self, http: ApiClient) -> None:
        self._http = http


class MeResource(_Resource):
    """``client.me`` — scope ``account:read``."""

    def get(self, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.GetMeData]:
        return self._http.request("GET", "/me", options=options)


class ChannelsResource(_Resource):
    """``client.channels`` — scopes ``channels:read`` / ``channels:write`` (connecting Instagram & Messenger)."""

    def list(self, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.ListChannelsData]:
        return self._http.request("GET", "/channels", options=options)

    def connect(self, connection: _t.ConnectChannelBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.ConnectChannelData]:
        """201. Open ``authorize_url`` in the user's browser as a full page (not an iframe).

        They come back to ``return_url`` with ``meta_connected=1&endpoint_id=…``, with
        ``meta_connected=1&meta_pending=select_account&accounts=<n>`` (then ``pending_accounts`` →
        ``select_account``), or with ``meta_error``. The origin of ``return_url`` must be registered →
        ``BadRequestError`` ``return_url_not_allowed``; channel outside the plan → ``PlanError`` ``not_entitled``.
        """
        return self._http.request("POST", "/channels/connect", None, connection, idempotency_key, options=options)

    def pending_accounts(self, params: Optional[_t.ListPendingChannelAccountsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> ApiResponse[_t.ListPendingChannelAccountsData]:
        """Accounts waiting to be picked after ``meta_pending=select_account``; ``accounts`` is empty when none."""
        return self._http.request("GET", "/channels/connect/pending", _query(params, kwargs), options=options)

    def select_account(self, selection: _t.SelectChannelAccountBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.SelectChannelAccountData]:
        """201 ``{"endpoint": …}``. ``account_id`` must come from ``pending_accounts`` → else ``ValidationError``.

        Account limit reached → ``ConflictError`` ``channel_limit_reached``; Meta refused → ``ChannelError``
        ``channel_provider_error``.
        """
        return self._http.request("POST", "/channels/connect/select", None, selection, idempotency_key, options=options)


class EndpointsResource(_Resource):
    """``client.endpoints`` — sending endpoints (one per number/page/account). Scopes ``channels:read`` / ``channels:write`` (``disconnect``)."""

    def list(self, params: Optional[_t.ListEndpointsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListEndpointsItem]:
        return self._http.request_page("/endpoints", _query(params, kwargs), options)

    def get(self, endpoint_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.GetEndpointData]:
        return self._http.request("GET", _path("endpoints", endpoint_id), options=options)

    def templates(self, endpoint_id: str, params: Optional[_t.ListEndpointTemplatesQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListEndpointTemplatesItem]:
        """Approved WhatsApp templates of an official endpoint, with the variables to map."""
        return self._http.request_page(f"{_path('endpoints', endpoint_id)}/templates", _query(params, kwargs), options)

    def media(self, endpoint_id: str, params: Optional[_t.ListEndpointMediaQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> CursorPage[_t.ListEndpointMediaItem]:
        """Posts of an Instagram account, newest first — pick ``media_ids`` for a comment rule.

        Other channels → ``ValidationError`` ``unsupported_channel``.
        """
        return self._http.request_cursor_page(f"{_path('endpoints', endpoint_id)}/media", _query(params, kwargs), options)

    def disconnect(self, endpoint_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.DisconnectEndpointData]:
        """204 (``data`` is ``None``). Disconnects an Instagram or Messenger account; conversation history stays.

        Other channels → ``ValidationError`` ``unsupported_channel``; account connected from Plaslink →
        ``ConflictError`` ``managed_by_plaslink``. An account shared by the CRM and Plaslink keeps running for the
        other side, without a ``channel.disconnected`` event.
        """
        return self._http.request("DELETE", _path("endpoints", endpoint_id), options=options)


class TemplateVariablesResource(_Resource):
    """``client.template_variables`` — global placeholders such as ``{{full_name}}``. Scope ``channels:read``."""

    def list(self, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.ListTemplateVariablesData]:
        return self._http.request("GET", "/template-variables", options=options)


class MessagesResource(_Resource):
    """``client.messages`` — omnichannel sending. Scopes ``messages:read`` / ``messages:write``."""

    def send_options(self, contact: Optional[_t.GetMessageSendOptionsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> ApiResponse[_t.GetMessageSendOptionsData]:
        """Endpoints that can reach this contact.

        Exactly one of ``contact_id``, ``phone_number``, ``channel`` + ``external_id``, or ``email`` (+ ``endpoint_id``).
        """
        return self._http.request("GET", "/messages/send-options", _query(contact, kwargs), options=options)

    def send(self, message: _t.SendMessageBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.SendMessageData]:
        """202. A message the channel rejected is still 202 with ``status = failed`` and ``error``."""
        return self._http.request("POST", "/messages", None, message, idempotency_key, options=options)

    def get(self, message_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.GetMessageData]:
        return self._http.request("GET", _path("messages", message_id), options=options)

    def list(self, params: Optional[_t.ListMessagesQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> CursorPage[_t.ListMessagesItem]:
        """Message history of one endpoint, oldest first, without internal notes.

        Useful to catch up after a freeze or a missed webhook. ``endpoint_id`` is required. ``since`` defaults to, and may go back at most, 30 days (older → ``ValidationError``). ``contact`` is
        ``<channel>:<external_id>``; an unknown contact gives an empty list.
        """
        return self._http.request_cursor_page("/messages", _query(params, kwargs), options)


class ContactsResource(_Resource):
    """``client.contacts`` — scopes ``contacts:read`` / ``contacts:write``."""

    def list(self, params: Optional[_t.ListContactsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListContactsItem]:
        return self._http.request_page("/contacts", _query(params, kwargs), options)

    def lookup(self, by: Optional[_t.LookupContactQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> ApiResponse[_t.LookupContactData]:
        """Exactly one of ``phone_number``, ``email``, or ``channel`` + ``external_id`` (+ ``endpoint_id``).

        Not found → :class:`~plasgos_crm.errors.NotFoundError`.
        """
        return self._http.request("GET", "/contacts/lookup", _query(by, kwargs), options=options)

    def create(self, contact: _t.CreateContactBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.CreateContactData]:
        """Existing phone/email → ``ConflictError`` ``identity_taken`` (``details["contact_id"]``)."""
        return self._http.request("POST", "/contacts", None, contact, idempotency_key, options=options)

    def upsert(self, contact: _t.UpsertContactBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.UpsertContactData]:
        """201 created / 200 updated (``meta["created"]``). Tags and group ids are ADDED; may include ``match_on``."""
        return self._http.request("POST", "/contacts/upsert", None, contact, idempotency_key, options=options)

    def get(self, contact_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.GetContactData]:
        """A merged (source) contact id returns the target contact with ``meta["redirected_from"]``."""
        return self._http.request("GET", _path("contacts", contact_id), options=options)

    def update(self, contact_id: str, changes: _t.UpdateContactBody, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.UpdateContactData]:
        """``tags`` / ``group_ids`` take ``{"add": [...], "remove": [...]}``."""
        return self._http.request("PATCH", _path("contacts", contact_id), None, changes, options=options)


class ContactGroupsResource(_Resource):
    """``client.contact_groups`` — broadcast audiences. Scope ``contacts:read``."""

    def list(self, params: Optional[_t.ListContactGroupsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListContactGroupsItem]:
        return self._http.request_page("/contact-groups", _query(params, kwargs), options)


class PipelinesResource(_Resource):
    """``client.pipelines`` — lead pipelines with their stages. Scope ``leads:read``."""

    def list(self, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.ListPipelinesData]:
        return self._http.request("GET", "/pipelines", options=options)


class LeadsResource(_Resource):
    """``client.leads`` — scopes ``leads:read`` / ``leads:write``."""

    def create(self, lead: _t.CreateLeadBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.CreateLeadData]:
        """201 new lead; 200 with ``meta["created"] is False`` when the contact already has an active lead."""
        return self._http.request("POST", "/leads", None, lead, idempotency_key, options=options)

    def get(self, lead_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.GetLeadData]:
        return self._http.request("GET", _path("leads", lead_id), options=options)


class BroadcastsResource(_Resource):
    """``client.broadcasts`` — official WhatsApp template broadcasts. Scopes ``broadcasts:read`` / ``broadcasts:write``."""

    def list(self, params: Optional[_t.ListBroadcastsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListBroadcastsItem]:
        return self._http.request_page("/broadcasts", _query(params, kwargs), options)

    def create(self, broadcast: _t.CreateBroadcastBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.CreateBroadcastData]:
        """202. Rejected recipients do not fail the request: see ``meta["rejected_recipients"]``."""
        return self._http.request("POST", "/broadcasts", None, broadcast, idempotency_key, options=options)

    def get(self, broadcast_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.GetBroadcastData]:
        return self._http.request("GET", _path("broadcasts", broadcast_id), options=options)

    def recipients(self, broadcast_id: str, params: Optional[_t.ListBroadcastRecipientsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListBroadcastRecipientsItem]:
        return self._http.request_page(f"{_path('broadcasts', broadcast_id)}/recipients", _query(params, kwargs), options)

    def cancel(self, broadcast_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.CancelBroadcastData]:
        """Completed/cancelled → ``ConflictError`` ``broadcast_not_cancellable``."""
        return self._http.request("POST", f"{_path('broadcasts', broadcast_id)}/cancel", None, {}, options=options)


class EmailBroadcastsResource(_Resource):
    """``client.email_broadcasts`` — bulk email from a connected mailbox (``endpoint_id`` = ``mbx_…``).

    Scopes ``broadcasts:read`` / ``broadcasts:write``; plan ``broadcast.send``. Flow: ``create`` a draft →
    ``send_test`` → ``send`` (now or ``scheduled_at``) → watch ``get`` / ``recipients`` or the
    ``email.broadcast.completed`` webhook. Unsubscribed, complained, hard-bounced, uncontactable and email-less
    contacts are skipped automatically.
    """

    def list(self, params: Optional[_t.ListEmailBroadcastsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListEmailBroadcastsItem]:
        """``meta["entitled"] is False`` = plan without broadcasts (empty list, not an error)."""
        return self._http.request_page("/email-broadcasts", _query(params, kwargs), options)

    def senders(self, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.ListEmailBroadcastSendersData]:
        """Mailboxes that may send, with eligibility (``eligible``, ``reason``) and sending limits."""
        return self._http.request("GET", "/email-broadcasts/senders", options=options)

    def estimate_audience(self, audience: _t.EmailBroadcastAudience, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.EstimateEmailBroadcastAudienceData]:
        """Contact count before filtering (missing/duplicate/unsubscribed emails are removed when sending)."""
        return self._http.request("POST", "/email-broadcasts/audience/estimate", None, {"audience": audience}, options=options)

    def create(self, draft: _t.CreateEmailBroadcastBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.CreateEmailBroadcastData]:
        """201 draft. ``name`` is required; everything else can be filled in later with ``update``."""
        return self._http.request("POST", "/email-broadcasts", None, draft, idempotency_key, options=options)

    def get(self, broadcast_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.GetEmailBroadcastData]:
        return self._http.request("GET", _path("email-broadcasts", broadcast_id), options=options)

    def update(self, broadcast_id: str, changes: _t.UpdateEmailBroadcastBody, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.UpdateEmailBroadcastData]:
        """Drafts and scheduled broadcasts only; otherwise ``ConflictError`` ``email_broadcast_not_editable``."""
        return self._http.request("PATCH", _path("email-broadcasts", broadcast_id), None, changes, options=options)

    def delete(self, broadcast_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.DeleteEmailBroadcastData]:
        """Drafts only."""
        return self._http.request("DELETE", _path("email-broadcasts", broadcast_id), options=options)

    def send_test(self, broadcast_id: str, emails: List[str], idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.SendEmailBroadcastTestData]:
        """Sends the current draft to 1–5 addresses now (sample merge data); not counted in the daily quota."""
        return self._http.request(
            "POST", f"{_path('email-broadcasts', broadcast_id)}/test", None, {"emails": list(emails)}, idempotency_key, options=options
        )

    def send(self, broadcast_id: str, body: Optional[_t.SendEmailBroadcastBody] = None, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.SendEmailBroadcastData]:
        """202. Without ``scheduled_at`` sending starts now; recipients are frozen and sent in the background."""
        return self._http.request(
            "POST", f"{_path('email-broadcasts', broadcast_id)}/send", None, dict(body or {}), idempotency_key, options=options
        )

    def unschedule(self, broadcast_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.UnscheduleEmailBroadcastData]:
        """Scheduled → draft."""
        return self._http.request("POST", f"{_path('email-broadcasts', broadcast_id)}/unschedule", None, {}, options=options)

    def pause(self, broadcast_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.PauseEmailBroadcastData]:
        return self._http.request("POST", f"{_path('email-broadcasts', broadcast_id)}/pause", None, {}, options=options)

    def resume(self, broadcast_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.ResumeEmailBroadcastData]:
        return self._http.request("POST", f"{_path('email-broadcasts', broadcast_id)}/resume", None, {}, options=options)

    def cancel(self, broadcast_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.CancelEmailBroadcastData]:
        """Stops sending; unsent recipients are skipped. Finished → ``ConflictError`` ``email_broadcast_invalid_transition``."""
        return self._http.request("POST", f"{_path('email-broadcasts', broadcast_id)}/cancel", None, {}, options=options)

    def recipients(self, broadcast_id: str, params: Optional[_t.ListEmailBroadcastRecipientsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListEmailBroadcastRecipientsItem]:
        """Per-recipient report: status, skip reason, opens and clicks."""
        return self._http.request_page(f"{_path('email-broadcasts', broadcast_id)}/recipients", _query(params, kwargs), options)

    def suppressions(self, params: Optional[_t.ListEmailBroadcastSuppressionsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListEmailBroadcastSuppressionsItem]:
        """Tenant marketing suppression list: addresses that never receive broadcast email (unsubscribe, complaint, manual). Hard bounces live in the platform block list and are skipped as `blocked`."""
        return self._http.request_page("/email-broadcasts/suppressions", _query(params, kwargs), options)

    def suppress(self, email: str, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.AddEmailBroadcastSuppressionData]:
        """201 added; 200 when the address is already listed."""
        return self._http.request("POST", "/email-broadcasts/suppressions", None, {"email": email}, idempotency_key, options=options)

    def unsuppress(self, suppression_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.RemoveEmailBroadcastSuppressionData]:
        """Lets the address receive broadcasts again — only at the request of its owner."""
        return self._http.request("DELETE", f"/email-broadcasts/suppressions/{segment(suppression_id)}", options=options)


class CommentRulesResource(_Resource):
    """``client.comment_rules`` — Instagram comment → automatic DM (and optional public reply).

    Scopes ``automations:read`` / ``automations:write``. A key only sees rules it issued. One DM per comment, within
    7 days of the comment; when several rules match, only the oldest runs. Results arrive as
    ``instagram.comment_replied`` / ``instagram.comment_reply_failed``.
    """

    def list(self, params: Optional[_t.ListCommentRulesQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> CursorPage[_t.ListCommentRulesItem]:
        """Newest first."""
        return self._http.request_cursor_page("/comment-rules", _query(params, kwargs), options)

    def create(self, rule: _t.CreateCommentRuleBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.CreateCommentRuleData]:
        """201. Active-rule limit of the plan → ``PermissionError`` ``limit_reached`` (``details["used"]``, ``details["limit"]``)."""
        return self._http.request("POST", "/comment-rules", None, rule, idempotency_key, options=options)

    def get(self, rule_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.GetCommentRuleData]:
        """Includes ``stats`` since the rule was created. Another issuer's rule → ``NotFoundError`` ``comment_rule_not_found``."""
        return self._http.request("GET", _path("comment-rules", rule_id), options=options)

    def update(self, rule_id: str, changes: _t.UpdateCommentRuleBody, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.UpdateCommentRuleData]:
        """``dm`` may be partial (``{"dm": {"button": None}}`` removes the button).

        ``keywords``, ``media_ids``, ``public_reply`` and ``metadata`` are replaced as a whole; ``endpoint_id`` cannot change.
        """
        return self._http.request("PATCH", _path("comment-rules", rule_id), None, changes, options=options)

    def delete(self, rule_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.DeleteCommentRuleData]:
        """204 (``data`` is ``None``). The rule stops immediately."""
        return self._http.request("DELETE", _path("comment-rules", rule_id), options=options)


class FollowupsResource(_Resource):
    """``client.followups`` — enrol contacts into sequences designed in the dashboard.

    Scopes ``followups:read`` / ``followups:write``.
    """

    def list(self, params: Optional[_t.ListFollowupsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListFollowupsItem]:
        return self._http.request_page("/followups", _query(params, kwargs), options)

    def get(self, followup_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.GetFollowupData]:
        return self._http.request("GET", _path("followups", followup_id), options=options)

    def enrollments(self, followup_id: str, params: Optional[_t.ListFollowupEnrollmentsQuery] = None, *, options: Optional[RequestOptions] = None, **kwargs: QueryValue) -> Page[_t.ListFollowupEnrollmentsItem]:
        return self._http.request_page(f"{_path('followups', followup_id)}/enrollments", _query(params, kwargs), options)

    def enroll(self, followup_id: str, enrollment: _t.EnrollFollowupBody, idempotency_key: Optional[str] = None, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.EnrollFollowupData]:
        """201 enrolled; 200 with ``meta["created"] is False`` when still actively enrolled."""
        return self._http.request(
            "POST", f"{_path('followups', followup_id)}/enrollments", None, enrollment, idempotency_key, options=options
        )

    def unenroll(self, followup_id: str, contact_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.UnenrollFollowupData]:
        """Stops the sequence for one contact (idempotent). Never enrolled → ``NotFoundError`` ``enrollment_not_found``."""
        return self._http.request("DELETE", f"{_path('followups', followup_id)}/enrollments/{segment(contact_id)}", options=options)


class WebhooksResource(_Resource):
    """``client.webhooks`` — subscriptions for this tenant. Scope ``webhooks:manage``."""

    def list(self, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.ListWebhooksData]:
        return self._http.request("GET", "/webhooks", options=options)

    def create(self, subscription: _t.CreateWebhookBody, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.CreateWebhookData]:
        """``data["signing_secret"]`` is returned ONLY here — store it. https + public URL, max 5."""
        return self._http.request("POST", "/webhooks", None, subscription, options=options)

    def update(self, webhook_id: str, changes: _t.UpdateWebhookBody, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.UpdateWebhookData]:
        return self._http.request("PATCH", _path("webhooks", webhook_id), None, changes, options=options)

    def delete(self, webhook_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.DeleteWebhookData]:
        return self._http.request("DELETE", _path("webhooks", webhook_id), options=options)

    def test(self, webhook_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.TestWebhookData]:
        """Ask the CRM to deliver a ``webhook.test`` event now."""
        return self._http.request("POST", f"{_path('webhooks', webhook_id)}/test", None, {}, options=options)

    def rotate_secret(self, webhook_id: str, *, options: Optional[RequestOptions] = None) -> ApiResponse[_t.RotateWebhookSecretData]:
        """New signing secret; the previous one stays valid for 24 hours (two signatures meanwhile)."""
        return self._http.request("POST", f"{_path('webhooks', webhook_id)}/rotate-secret", None, {}, options=options)
