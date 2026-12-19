import { describe, it, expect } from 'vitest';
import { fetchClaimCount, fetchMissingClaimCounts } from './entry-counts';
import type { Round } from './types';

const json = (body: unknown, ok = true) => ({ ok, json: async () => body }) as Response;
const trpc = (data: unknown) => [{ result: { data: { json: data } } }];

describe('fetchClaimCount', () => {
  it('reads a page, and an empty page is a verified zero', async () => {
    const f = (async () => json(trpc({ items: [{ id: 1 }, { id: 2 }, { id: 3 }], nextCursor: null }))) as unknown as typeof fetch;
    expect(await fetchClaimCount(1588, 8453, f)).toBe(3);
    const empty = (async () => json(trpc({ items: [], nextCursor: null }))) as unknown as typeof fetch;
    expect(await fetchClaimCount(1, 8453, empty)).toBe(0);
  });

  it('sums later pages', async () => {
    const f = (async (url: string) => {
      const cursor = new URL(url).searchParams.get('input');
      const second = cursor?.includes('p2');
      return json(trpc(second ? { items: [{ id: 3 }], nextCursor: null } : { items: [{ id: 1 }, { id: 2 }], nextCursor: 'p2' }));
    }) as unknown as typeof fetch;
    expect(await fetchClaimCount(1536, 8453, f)).toBe(3);
  });

  it('a failed, unreadable, or unfinished read is null, never zero', async () => {
    expect(await fetchClaimCount(1, 8453, (async () => { throw new Error('down'); }) as unknown as typeof fetch)).toBeNull();
    expect(await fetchClaimCount(1, 8453, (async () => json(trpc({ items: [] }), false)) as unknown as typeof fetch)).toBeNull();
    expect(await fetchClaimCount(1, 8453, (async () => json(trpc({ nope: true }))) as unknown as typeof fetch)).toBeNull();
    const stuck = (async () => json(trpc({ items: [{ id: 1 }], nextCursor: 'again' }))) as unknown as typeof fetch;
    expect(await fetchClaimCount(1, 8453, stuck)).toBeNull();
  });
});

describe('fetchMissingClaimCounts', () => {
  const round = (claims: number | null, id = 1588): Round => ({ round: '#', bounty_id: id, status: 'OPEN', claims });

  it('fills a missing count from poidh', async () => {
    const f = (async () => json(trpc({ items: Array.from({ length: 39 }, (_, i) => ({ id: i })), nextCursor: null }))) as unknown as typeof fetch;
    const out = await fetchMissingClaimCounts([round(null)], 8453, f);
    expect(out[0].claims).toBe(39);
  });

  it('keeps the count unavailable when poidh does not answer', async () => {
    const f = (async () => { throw new Error('down'); }) as unknown as typeof fetch;
    const out = await fetchMissingClaimCounts([round(null, 1536)], 8453, f);
    expect(out[0].claims).toBeNull();
  });

  it('does not refetch or replace a verified zero', async () => {
    let called = false;
    const f = (async () => { called = true; throw new Error('should not fetch'); }) as unknown as typeof fetch;
    const out = await fetchMissingClaimCounts([round(0, 8)], 8453, f);
    expect(called).toBe(false);
    expect(out[0].claims).toBe(0);
  });
});
