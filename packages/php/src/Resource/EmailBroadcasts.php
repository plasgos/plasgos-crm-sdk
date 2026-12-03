<?php

declare(strict_types=1);

namespace Plasgos\CrmSdk\Resource;

use Plasgos\CrmSdk\Page;
use Plasgos\CrmSdk\RequestOptions;
use Plasgos\CrmSdk\Response;
use Plasgos\CrmSdk\Types\ApiTypes;

/**
 * `$client->emailBroadcasts` — bulk email from a connected mailbox (`endpoint_id` = `mbx_…`) to groups, labels,
 * a segment, chosen contacts, or everyone. Scopes `broadcasts:read` / `broadcasts:write`; plan `broadcast.send`.
 * Flow: `create()` a draft → `sendTest()` → `send()` (now or `scheduled_at`) → watch `get()` / `recipients()` or
 * the `email.broadcast.completed` webhook. Unsubscribed, complained, hard-bounced, uncontactable and email-less
 * contacts are skipped automatically.
 *
 * @phpstan-import-type EmailBroadcastAudience from ApiTypes
 * @phpstan-import-type ListEmailBroadcastsQuery from ApiTypes
 * @phpstan-import-type ListEmailBroadcastsItem from ApiTypes
 * @phpstan-import-type ListEmailBroadcastSendersData from ApiTypes
 * @phpstan-import-type ListEmailBroadcastSendersMeta from ApiTypes
 * @phpstan-import-type EstimateEmailBroadcastAudienceData from ApiTypes
 * @phpstan-import-type EstimateEmailBroadcastAudienceMeta from ApiTypes
 * @phpstan-import-type CreateEmailBroadcastBody from ApiTypes
 * @phpstan-import-type CreateEmailBroadcastData from ApiTypes
 * @phpstan-import-type CreateEmailBroadcastMeta from ApiTypes
 * @phpstan-import-type GetEmailBroadcastData from ApiTypes
 * @phpstan-import-type GetEmailBroadcastMeta from ApiTypes
 * @phpstan-import-type UpdateEmailBroadcastBody from ApiTypes
 * @phpstan-import-type UpdateEmailBroadcastData from ApiTypes
 * @phpstan-import-type UpdateEmailBroadcastMeta from ApiTypes
 * @phpstan-import-type DeleteEmailBroadcastData from ApiTypes
 * @phpstan-import-type DeleteEmailBroadcastMeta from ApiTypes
 * @phpstan-import-type SendEmailBroadcastTestData from ApiTypes
 * @phpstan-import-type SendEmailBroadcastTestMeta from ApiTypes
 * @phpstan-import-type SendEmailBroadcastBody from ApiTypes
 * @phpstan-import-type SendEmailBroadcastData from ApiTypes
 * @phpstan-import-type SendEmailBroadcastMeta from ApiTypes
 * @phpstan-import-type UnscheduleEmailBroadcastData from ApiTypes
 * @phpstan-import-type UnscheduleEmailBroadcastMeta from ApiTypes
 * @phpstan-import-type PauseEmailBroadcastData from ApiTypes
 * @phpstan-import-type PauseEmailBroadcastMeta from ApiTypes
 * @phpstan-import-type ResumeEmailBroadcastData from ApiTypes
 * @phpstan-import-type ResumeEmailBroadcastMeta from ApiTypes
 * @phpstan-import-type CancelEmailBroadcastData from ApiTypes
 * @phpstan-import-type CancelEmailBroadcastMeta from ApiTypes
 * @phpstan-import-type ListEmailBroadcastRecipientsQuery from ApiTypes
 * @phpstan-import-type ListEmailBroadcastRecipientsItem from ApiTypes
 * @phpstan-import-type ListEmailBroadcastSuppressionsQuery from ApiTypes
 * @phpstan-import-type ListEmailBroadcastSuppressionsItem from ApiTypes
 * @phpstan-import-type AddEmailBroadcastSuppressionData from ApiTypes
 * @phpstan-import-type AddEmailBroadcastSuppressionMeta from ApiTypes
 * @phpstan-import-type RemoveEmailBroadcastSuppressionData from ApiTypes
 * @phpstan-import-type RemoveEmailBroadcastSuppressionMeta from ApiTypes
 */
final class EmailBroadcasts extends AbstractResource
{
    /**
     * `meta['entitled'] === false` = plan without broadcasts (empty list, not an error).
     *
     * @param ListEmailBroadcastsQuery $params
     * @return Page<ListEmailBroadcastsItem>
     */
    public function list(array $params = [], ?RequestOptions $options = null): Page
    {
        /** @var Page<ListEmailBroadcastsItem> $page */
        $page = $this->http->requestPage('/email-broadcasts', $params, $options);
        return $page;
    }

    /**
     * Mailboxes that may send, with eligibility (`eligible`, `reason`) and sending limits.
     *
     * @return Response<ListEmailBroadcastSendersData, ListEmailBroadcastSendersMeta>
     */
    public function senders(?RequestOptions $options = null): Response
    {
        /** @var Response<ListEmailBroadcastSendersData, ListEmailBroadcastSendersMeta> $response */
        $response = $this->http->request('GET', '/email-broadcasts/senders', options: $options);
        return $response;
    }

    /**
     * Contact count before filtering (missing/duplicate/unsubscribed emails are removed when sending).
     *
     * @param EmailBroadcastAudience $audience
     * @return Response<EstimateEmailBroadcastAudienceData, EstimateEmailBroadcastAudienceMeta>
     */
    public function estimateAudience(array $audience, ?RequestOptions $options = null): Response
    {
        /** @var Response<EstimateEmailBroadcastAudienceData, EstimateEmailBroadcastAudienceMeta> $response */
        $response = $this->http->request('POST', '/email-broadcasts/audience/estimate', body: ['audience' => $audience], options: $options);
        return $response;
    }

    /**
     * Created (201) as a draft. `name` is required; fill in the rest later with `update()`.
     *
     * @param CreateEmailBroadcastBody $draft name, endpoint_id, subject, preheader, body, audience, tracking
     * @return Response<CreateEmailBroadcastData, CreateEmailBroadcastMeta>
     */
    public function create(array $draft, ?string $idempotencyKey = null, ?RequestOptions $options = null): Response
    {
        /** @var Response<CreateEmailBroadcastData, CreateEmailBroadcastMeta> $response */
        $response = $this->http->request('POST', '/email-broadcasts', body: $draft, idempotencyKey: $idempotencyKey, options: $options);
        return $response;
    }

    /**
     * @return Response<GetEmailBroadcastData, GetEmailBroadcastMeta>
     */
    public function get(string $broadcastId, ?RequestOptions $options = null): Response
    {
        /** @var Response<GetEmailBroadcastData, GetEmailBroadcastMeta> $response */
        $response = $this->http->request('GET', self::path('email-broadcasts', $broadcastId), options: $options);
        return $response;
    }

    /**
     * Drafts and scheduled broadcasts only; otherwise ConflictException `email_broadcast_not_editable`.
     *
     * @param UpdateEmailBroadcastBody $changes
     * @return Response<UpdateEmailBroadcastData, UpdateEmailBroadcastMeta>
     */
    public function update(string $broadcastId, array $changes, ?RequestOptions $options = null): Response
    {
        /** @var Response<UpdateEmailBroadcastData, UpdateEmailBroadcastMeta> $response */
        $response = $this->http->request('PATCH', self::path('email-broadcasts', $broadcastId), body: $changes, options: $options);
        return $response;
    }

    /**
     * Drafts only.
     *
     * @return Response<DeleteEmailBroadcastData, DeleteEmailBroadcastMeta>
     */
    public function delete(string $broadcastId, ?RequestOptions $options = null): Response
    {
        /** @var Response<DeleteEmailBroadcastData, DeleteEmailBroadcastMeta> $response */
        $response = $this->http->request('DELETE', self::path('email-broadcasts', $broadcastId), options: $options);
        return $response;
    }

    /**
     * Sends the current draft to 1–5 addresses now (sample merge data); not counted in the daily quota.
     *
     * @param list<string> $emails
     * @return Response<SendEmailBroadcastTestData, SendEmailBroadcastTestMeta>
     */
    public function sendTest(string $broadcastId, array $emails, ?string $idempotencyKey = null, ?RequestOptions $options = null): Response
    {
        /** @var Response<SendEmailBroadcastTestData, SendEmailBroadcastTestMeta> $response */
        $response = $this->http->request('POST', self::path('email-broadcasts', $broadcastId, 'test'), body: ['emails' => $emails], idempotencyKey: $idempotencyKey, options: $options);
        return $response;
    }

    /**
     * Accepted (202). Without `scheduled_at` sending starts now; recipients are frozen and sent in the background.
     *
     * @param SendEmailBroadcastBody $body `['scheduled_at' => ISO 8601 with offset]` or empty
     * @return Response<SendEmailBroadcastData, SendEmailBroadcastMeta>
     */
    public function send(string $broadcastId, array $body = [], ?string $idempotencyKey = null, ?RequestOptions $options = null): Response
    {
        /** @var Response<SendEmailBroadcastData, SendEmailBroadcastMeta> $response */
        $response = $this->http->request('POST', self::path('email-broadcasts', $broadcastId, 'send'), body: $body === [] ? new \stdClass() : $body, idempotencyKey: $idempotencyKey, options: $options);
        return $response;
    }

    /**
     * Scheduled → draft.
     *
     * @return Response<UnscheduleEmailBroadcastData, UnscheduleEmailBroadcastMeta>
     */
    public function unschedule(string $broadcastId, ?RequestOptions $options = null): Response
    {
        /** @var Response<UnscheduleEmailBroadcastData, UnscheduleEmailBroadcastMeta> $response */
        $response = $this->http->request('POST', self::path('email-broadcasts', $broadcastId, 'unschedule'), body: new \stdClass(), options: $options);
        return $response;
    }

    /**
     * @return Response<PauseEmailBroadcastData, PauseEmailBroadcastMeta>
     */
    public function pause(string $broadcastId, ?RequestOptions $options = null): Response
    {
        /** @var Response<PauseEmailBroadcastData, PauseEmailBroadcastMeta> $response */
        $response = $this->http->request('POST', self::path('email-broadcasts', $broadcastId, 'pause'), body: new \stdClass(), options: $options);
        return $response;
    }

    /**
     * @return Response<ResumeEmailBroadcastData, ResumeEmailBroadcastMeta>
     */
    public function resume(string $broadcastId, ?RequestOptions $options = null): Response
    {
        /** @var Response<ResumeEmailBroadcastData, ResumeEmailBroadcastMeta> $response */
        $response = $this->http->request('POST', self::path('email-broadcasts', $broadcastId, 'resume'), body: new \stdClass(), options: $options);
        return $response;
    }

    /**
     * Stops sending; unsent recipients are skipped. Finished → ConflictException `email_broadcast_invalid_transition`.
     *
     * @return Response<CancelEmailBroadcastData, CancelEmailBroadcastMeta>
     */
    public function cancel(string $broadcastId, ?RequestOptions $options = null): Response
    {
        /** @var Response<CancelEmailBroadcastData, CancelEmailBroadcastMeta> $response */
        $response = $this->http->request('POST', self::path('email-broadcasts', $broadcastId, 'cancel'), body: new \stdClass(), options: $options);
        return $response;
    }

    /**
     * Per-recipient report: status, skip reason, opens and clicks.
     *
     * @param ListEmailBroadcastRecipientsQuery $params
     * @return Page<ListEmailBroadcastRecipientsItem>
     */
    public function recipients(string $broadcastId, array $params = [], ?RequestOptions $options = null): Page
    {
        /** @var Page<ListEmailBroadcastRecipientsItem> $page */
        $page = $this->http->requestPage(self::path('email-broadcasts', $broadcastId, 'recipients'), $params, $options);
        return $page;
    }

    /**
     * Tenant marketing suppression list: addresses that never receive broadcast email (unsubscribe, complaint, manual). Hard bounces live in the platform block list and are skipped as `blocked`.
     *
     * @param ListEmailBroadcastSuppressionsQuery $params
     * @return Page<ListEmailBroadcastSuppressionsItem>
     */
    public function suppressions(array $params = [], ?RequestOptions $options = null): Page
    {
        /** @var Page<ListEmailBroadcastSuppressionsItem> $page */
        $page = $this->http->requestPage('/email-broadcasts/suppressions', $params, $options);
        return $page;
    }

    /**
     * Created (201) when added; 200 when the address is already listed.
     *
     * @return Response<AddEmailBroadcastSuppressionData, AddEmailBroadcastSuppressionMeta>
     */
    public function suppress(string $email, ?string $idempotencyKey = null, ?RequestOptions $options = null): Response
    {
        /** @var Response<AddEmailBroadcastSuppressionData, AddEmailBroadcastSuppressionMeta> $response */
        $response = $this->http->request('POST', '/email-broadcasts/suppressions', body: ['email' => $email], idempotencyKey: $idempotencyKey, options: $options);
        return $response;
    }

    /**
     * Lets the address receive broadcasts again — only at the request of its owner.
     *
     * @return Response<RemoveEmailBroadcastSuppressionData, RemoveEmailBroadcastSuppressionMeta>
     */
    public function unsuppress(string $suppressionId, ?RequestOptions $options = null): Response
    {
        /** @var Response<RemoveEmailBroadcastSuppressionData, RemoveEmailBroadcastSuppressionMeta> $response */
        $response = $this->http->request('DELETE', self::path('email-broadcasts', 'suppressions', $suppressionId), options: $options);
        return $response;
    }
}
