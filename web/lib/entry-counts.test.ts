import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { fetchClaimCount, fetchMissingClaimCounts, forgetFailures, FAILURE_TTL_MS } from './entry-counts';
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

  it('passes a numeric page marker back as a number', async () => {
    const sent: unknown[] = [];
    const f = (async (url: string) => {
      const { cursor } = JSON.parse(new URL(url).searchParams.get('input')!)[0].json;
      sent.push(cursor);
      return json(trpc(cursor === undefined ? { items: [{ id: 1 }], nextCursor: 4821 } : { items: [{ id: 2 }], nextCursor: null }));
    }) as unknown as typeof fetch;
    expect(await fetchClaimCount(1536, 8453, f)).toBe(2);
    expect(sent).toEqual([undefined, 4821]);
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
  beforeEach(forgetFailures);
  afterEach(() => { vi.useRealTimers(); });

  it('remembers a failure for a short time, then asks again', async () => {
    vi.useFakeTimers();
    let calls = 0;
    const down = (async () => { calls++; throw new Error('down'); }) as unknown as typeof fetch;
    await fetchMissingClaimCounts([round(null)], 8453, down);
    const again = await fetchMissingClaimCounts([round(null)], 8453, down);
    expect(calls).toBe(1);
    expect(again[0].claims).toBeNull();
    vi.advanceTimersByTime(FAILURE_TTL_MS + 1);
    const up = (async () => json(trpc({ items: [{ id: 1 }], nextCursor: null }))) as unknown as typeof fetch;
    expect((await fetchMissingClaimCounts([round(null)], 8453, up))[0].claims).toBe(1);
  });

  it('puts one deadline on the whole step, however many bounties are waiting', async () => {
    vi.useFakeTimers();
    let calls = 0;
    // Never answers and ignores the abort signal.
    const hung = (() => { calls++; return new Promise<Response>(() => {}); }) as unknown as typeof fetch;
    const rounds = Array.from({ length: 12 }, (_, i) => round(null, 100 + i));
    let out: Round[] | undefined;
    void fetchMissingClaimCounts(rounds, 8453, hung, 2000).then((r) => { out = r; });
    await vi.advanceTimersByTimeAsync(2000);
    expect(out?.map((r) => r.claims)).toEqual(Array(12).fill(null));
    expect(calls).toBe(4);
    await fetchMissingClaimCounts(rounds, 8453, hung, 2000);
    expect(calls).toBe(4);
  });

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
