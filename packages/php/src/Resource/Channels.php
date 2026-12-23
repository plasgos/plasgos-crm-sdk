<?php

declare(strict_types=1);

namespace Plasgos\CrmSdk\Resource;

use Plasgos\CrmSdk\RequestOptions;
use Plasgos\CrmSdk\Response;
use Plasgos\CrmSdk\Types\ApiTypes;

/**
 * `$client->channels` — scopes `channels:read` / `channels:write` (connecting Instagram & Messenger).
 *
 * @phpstan-import-type ListChannelsData from ApiTypes
 * @phpstan-import-type ListChannelsMeta from ApiTypes
 * @phpstan-import-type ConnectChannelBody from ApiTypes
 * @phpstan-import-type ConnectChannelData from ApiTypes
 * @phpstan-import-type ConnectChannelMeta from ApiTypes
 * @phpstan-import-type ListPendingChannelAccountsQuery from ApiTypes
 * @phpstan-import-type ListPendingChannelAccountsData from ApiTypes
 * @phpstan-import-type ListPendingChannelAccountsMeta from ApiTypes
 * @phpstan-import-type SelectChannelAccountBody from ApiTypes
 * @phpstan-import-type SelectChannelAccountData from ApiTypes
 * @phpstan-import-type SelectChannelAccountMeta from ApiTypes
 */
final class Channels extends AbstractResource
{
    /**
     * Known channels and whether the tenant's plan includes each.
     *
     * @return Response<ListChannelsData, ListChannelsMeta>
     */
    public function list(?RequestOptions $options = null): Response
    {
        /** @var Response<ListChannelsData, ListChannelsMeta> $response */
        $response = $this->http->request('GET', '/channels', options: $options);
        return $response;
    }

    /**
     * Created (201). Open `authorize_url` in the user's browser as a full page (not an iframe). They come back to
     * `return_url` with `meta_connected=1&endpoint_id=…`, with `meta_connected=1&meta_pending=select_account&accounts=<n>`
     * (then `pendingAccounts()` → `selectAccount()`), or with `meta_error`. The origin of `return_url` must be registered
     * → BadRequestException `return_url_not_allowed`; channel outside the plan → PlanException `not_entitled`.
     *
     * @param ConnectChannelBody $input
     * @return Response<ConnectChannelData, ConnectChannelMeta>
     */
    public function connect(array $input, ?string $idempotencyKey = null, ?RequestOptions $options = null): Response
    {
        /** @var Response<ConnectChannelData, ConnectChannelMeta> $response */
        $response = $this->http->request('POST', '/channels/connect', body: $input, idempotencyKey: $idempotencyKey, options: $options);
        return $response;
    }

    /**
     * Accounts waiting to be picked after `meta_pending=select_account`; `accounts` is empty when none.
     *
     * @param ListPendingChannelAccountsQuery $params
     * @return Response<ListPendingChannelAccountsData, ListPendingChannelAccountsMeta>
     */
    public function pendingAccounts(array $params, ?RequestOptions $options = null): Response
    {
        /** @var Response<ListPendingChannelAccountsData, ListPendingChannelAccountsMeta> $response */
        $response = $this->http->request('GET', '/channels/connect/pending', $params, options: $options);
        return $response;
    }

    /**
     * Created (201) `['endpoint' => …]`. `account_id` must come from `pendingAccounts()` → else ValidationException.
     * Account limit reached → ConflictException `channel_limit_reached`; Meta refused → ChannelException `channel_provider_error`.
     *
     * @param SelectChannelAccountBody $input
     * @return Response<SelectChannelAccountData, SelectChannelAccountMeta>
     */
    public function selectAccount(array $input, ?string $idempotencyKey = null, ?RequestOptions $options = null): Response
    {
        /** @var Response<SelectChannelAccountData, SelectChannelAccountMeta> $response */
        $response = $this->http->request('POST', '/channels/connect/select', body: $input, idempotencyKey: $idempotencyKey, options: $options);
        return $response;
    }
}
