<?php

declare(strict_types=1);

namespace Plasgos\CrmSdk\Resource;

use Plasgos\CrmSdk\CursorPage;
use Plasgos\CrmSdk\RequestOptions;
use Plasgos\CrmSdk\Response;
use Plasgos\CrmSdk\Types\ApiTypes;

/**
 * `$client->commentRules` — Instagram comment → automatic DM (and optional public reply). Scopes `automations:read` /
 * `automations:write`. A key only sees rules it issued. One DM per comment, within 7 days of the comment; when several
 * rules match, only the oldest runs. Results arrive as `instagram.comment_replied` / `instagram.comment_reply_failed`.
 *
 * @phpstan-import-type ListCommentRulesQuery from ApiTypes
 * @phpstan-import-type ListCommentRulesItem from ApiTypes
 * @phpstan-import-type CreateCommentRuleBody from ApiTypes
 * @phpstan-import-type CreateCommentRuleData from ApiTypes
 * @phpstan-import-type CreateCommentRuleMeta from ApiTypes
 * @phpstan-import-type GetCommentRuleData from ApiTypes
 * @phpstan-import-type GetCommentRuleMeta from ApiTypes
 * @phpstan-import-type UpdateCommentRuleBody from ApiTypes
 * @phpstan-import-type UpdateCommentRuleData from ApiTypes
 * @phpstan-import-type UpdateCommentRuleMeta from ApiTypes
 * @phpstan-import-type DeleteCommentRuleData from ApiTypes
 * @phpstan-import-type DeleteCommentRuleMeta from ApiTypes
 */
final class CommentRules extends AbstractResource
{
    /**
     * Newest first.
     *
     * @param ListCommentRulesQuery $params
     * @return CursorPage<ListCommentRulesItem>
     */
    public function list(array $params = [], ?RequestOptions $options = null): CursorPage
    {
        /** @var CursorPage<ListCommentRulesItem> $page */
        $page = $this->http->requestCursorPage('/comment-rules', $params, $options);
        return $page;
    }

    /**
     * Created (201). Active-rule limit of the plan → PermissionException `limit_reached` (`details['used']`, `details['limit']`).
     *
     * @param CreateCommentRuleBody $rule
     * @return Response<CreateCommentRuleData, CreateCommentRuleMeta>
     */
    public function create(array $rule, ?string $idempotencyKey = null, ?RequestOptions $options = null): Response
    {
        /** @var Response<CreateCommentRuleData, CreateCommentRuleMeta> $response */
        $response = $this->http->request('POST', '/comment-rules', body: $rule, idempotencyKey: $idempotencyKey, options: $options);
        return $response;
    }

    /**
     * Includes `stats` since the rule was created. Another issuer's rule → NotFoundException `comment_rule_not_found`.
     *
     * @return Response<GetCommentRuleData, GetCommentRuleMeta>
     */
    public function get(string $ruleId, ?RequestOptions $options = null): Response
    {
        /** @var Response<GetCommentRuleData, GetCommentRuleMeta> $response */
        $response = $this->http->request('GET', self::path('comment-rules', $ruleId), options: $options);
        return $response;
    }

    /**
     * `dm` may be partial (`['dm' => ['button' => null]]` removes the button); `keywords`, `media_ids`, `public_reply`
     * and `metadata` are replaced as a whole. `endpoint_id` cannot change.
     *
     * @param UpdateCommentRuleBody $changes
     * @return Response<UpdateCommentRuleData, UpdateCommentRuleMeta>
     */
    public function update(string $ruleId, array $changes, ?RequestOptions $options = null): Response
    {
        /** @var Response<UpdateCommentRuleData, UpdateCommentRuleMeta> $response */
        $response = $this->http->request('PATCH', self::path('comment-rules', $ruleId), body: $changes, options: $options);
        return $response;
    }

    /**
     * 204 (`data` null). The rule stops immediately.
     *
     * @return Response<DeleteCommentRuleData, DeleteCommentRuleMeta>
     */
    public function delete(string $ruleId, ?RequestOptions $options = null): Response
    {
        /** @var Response<DeleteCommentRuleData, DeleteCommentRuleMeta> $response */
        $response = $this->http->request('DELETE', self::path('comment-rules', $ruleId), options: $options);
        return $response;
    }
}
