<?php

declare(strict_types=1);

namespace Plasgos\CrmSdk\Resource;

use Plasgos\CrmSdk\CursorPage;
use Plasgos\CrmSdk\Page;
use Plasgos\CrmSdk\RequestOptions;
use Plasgos\CrmSdk\Response;
use Plasgos\CrmSdk\Types\ApiTypes;

/**
 * `$client->endpoints` — the tenant's sending accounts on every channel. Scopes `channels:read` / `channels:write` (`disconnect`).
 *
 * @phpstan-import-type ListEndpointsQuery from ApiTypes
 * @phpstan-import-type ListEndpointsItem from ApiTypes
 * @phpstan-import-type GetEndpointData from ApiTypes
 * @phpstan-import-type GetEndpointMeta from ApiTypes
 * @phpstan-import-type ListEndpointTemplatesQuery from ApiTypes
 * @phpstan-import-type ListEndpointTemplatesItem from ApiTypes
 * @phpstan-import-type ListEndpointMediaQuery from ApiTypes
 * @phpstan-import-type ListEndpointMediaItem from ApiTypes
 * @phpstan-import-type DisconnectEndpointData from ApiTypes
 * @phpstan-import-type DisconnectEndpointMeta from ApiTypes
 */
final class Endpoints extends AbstractResource
{
    /**
     * @param ListEndpointsQuery $params
     * @return Page<ListEndpointsItem>
     */
    public function list(array $params = [], ?RequestOptions $options = null): Page
    {
        /** @var Page<ListEndpointsItem> $page */
        $page = $this->http->requestPage('/endpoints', $params, $options);
        return $page;
    }

    /**
     * @return Response<GetEndpointData, GetEndpointMeta>
     */
    public function get(string $endpointId, ?RequestOptions $options = null): Response
    {
        /** @var Response<GetEndpointData, GetEndpointMeta> $response */
        $response = $this->http->request('GET', self::path('endpoints', $endpointId), options: $options);
        return $response;
    }

    /**
     * Approved WhatsApp templates of an official (WABA) endpoint.
     *
     * @param ListEndpointTemplatesQuery $params
     * @return Page<ListEndpointTemplatesItem>
     */
    public function templates(string $endpointId, array $params = [], ?RequestOptions $options = null): Page
    {
        /** @var Page<ListEndpointTemplatesItem> $page */
        $page = $this->http->requestPage(self::path('endpoints', $endpointId, 'templates'), $params, $options);
        return $page;
    }

    /**
     * Posts of an Instagram account, newest first — pick `media_ids` for a comment rule. Other channels →
     * ValidationException `unsupported_channel`.
     *
     * @param ListEndpointMediaQuery $params
     * @return CursorPage<ListEndpointMediaItem>
     */
    public function media(string $endpointId, array $params = [], ?RequestOptions $options = null): CursorPage
    {
        /** @var CursorPage<ListEndpointMediaItem> $page */
        $page = $this->http->requestCursorPage(self::path('endpoints', $endpointId, 'media'), $params, $options);
        return $page;
    }

    /**
     * 204 (`data` null). Disconnects an Instagram or Messenger account; conversation history stays. Other channels →
     * ValidationException `unsupported_channel`; account connected from Plaslink → ConflictException `managed_by_plaslink`.
     * An account shared by the CRM and Plaslink keeps running for the other side, without a `channel.disconnected` event.
     *
     * @return Response<DisconnectEndpointData, DisconnectEndpointMeta>
     */
    public function disconnect(string $endpointId, ?RequestOptions $options = null): Response
    {
        /** @var Response<DisconnectEndpointData, DisconnectEndpointMeta> $response */
        $response = $this->http->request('DELETE', self::path('endpoints', $endpointId), options: $options);
        return $response;
    }
}
