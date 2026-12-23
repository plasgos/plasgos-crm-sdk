<?php

declare(strict_types=1);

namespace Plasgos\CrmSdk;

/**
 * A list response walked with a cursor (docs/SDK_SPEC.md §4.2b): no page numbers or totals.
 *
 * ```php
 * foreach ($client->messages->list(['endpoint_id' => $endpointId])->autoPaging() as $message) { ... }
 * ```
 *
 * Items are typed per operation from OpenAPI, e.g. `CursorPage<ListMessagesItem>`.
 *
 * @template-covariant TItem
 * @implements \IteratorAggregate<int, TItem>
 */
final class CursorPage implements \IteratorAggregate, \Countable
{
    /** @var list<TItem> */
    public readonly array $items;

    /** Pass as `cursor` to continue later; null on the last page. */
    public readonly ?string $nextCursor;

    private readonly bool $more;

    /**
     * @param Response<mixed, array<string, mixed>> $response
     * @param \Closure(string): CursorPage<TItem> $fetchPage
     */
    public function __construct(public readonly Response $response, private readonly \Closure $fetchPage)
    {
        // A list response carries a JSON array of the operation's items (CursorPage<ListMessagesItem> …).
        /** @var list<TItem> $items */
        $items = is_array($response->data) ? array_values($response->data) : [];
        $this->items = $items;
        $p = is_array($response->meta['pagination'] ?? null) ? $response->meta['pagination'] : [];
        $cursor = $p['next_cursor'] ?? null;
        $this->nextCursor = is_string($cursor) && $cursor !== '' ? $cursor : null;
        $this->more = $this->nextCursor !== null && (bool) ($p['has_next_page'] ?? true);
    }

    public function hasNextPage(): bool
    {
        return $this->more;
    }

    /**
     * Same query with the next cursor; null on the last page.
     *
     * @return CursorPage<TItem>|null
     */
    public function nextPage(): ?self
    {
        return $this->more && $this->nextCursor !== null ? ($this->fetchPage)($this->nextCursor) : null;
    }

    /**
     * Every item of every page, fetching the next page lazily.
     *
     * @return \Generator<int, TItem>
     */
    public function autoPaging(): \Generator
    {
        for ($page = $this; $page !== null; $page = $page->nextPage()) {
            yield from $page->items;
        }
    }

    /** @return \Iterator<int, TItem> */
    public function getIterator(): \Iterator
    {
        return new \ArrayIterator($this->items);
    }

    public function count(): int
    {
        return count($this->items);
    }
}
