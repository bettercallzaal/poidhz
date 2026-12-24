import type { Round } from './types';
import { preferCount, verifiedCount } from './entries';

const UA = { 'User-Agent': 'poidhz.com (+https://poidhz.com)' };
const PAGE_LIMIT = 5;
// One limit for the whole count step, so a slow poidh cannot hold a page.
export const COUNT_DEADLINE_MS = 2500;
// How long a failed read is remembered before poidh is asked again.
export const FAILURE_TTL_MS = 60_000;

const failedUntil = new Map<string, number>();
export const forgetFailures = () => failedUntil.clear();

// poidh wants the page marker back exactly as it sent it: a number sent as
// text is answered with 400.
type Cursor = string | number;

type ClaimsPayload = { items?: unknown; nextCursor?: Cursor | null };

function pageOf(data: unknown): { items: unknown[] | null; next: Cursor | null } {
  if (Array.isArray(data)) return { items: data, next: null };
  if (!data || typeof data !== 'object') return { items: null, next: null };
  const body = data as ClaimsPayload;
  if (!Array.isArray(body.items)) return { items: null, next: null };
  return { items: body.items, next: body.nextCursor || null };
}

// Authoritative entry count for one bounty. 0 is an empty claims list.
// null means the read failed or a later page was missing: a short page is
// not reported as the total, and a failure is never reported as 0.
export async function fetchClaimCount(id: number, chainId: number, fetchImpl: typeof fetch = fetch, signal: AbortSignal = AbortSignal.timeout(COUNT_DEADLINE_MS)): Promise<number | null> {
  let cursor: Cursor | null = null;
  let total = 0;
  for (let page = 0; page < PAGE_LIMIT; page++) {
    const payload: Record<string, unknown> = { bountyId: id, chainId, limit: 100 };
    if (cursor) payload.cursor = cursor;
    const input = encodeURIComponent(JSON.stringify({ 0: { json: payload } }));
    try {
      const r = await fetchImpl(`https://poidh.xyz/api/trpc/claims.fetchBountyClaims?batch=1&input=${input}`, {
        headers: UA,
        signal,
        next: { revalidate: 300 },
      } as RequestInit);
      if (!r.ok) return null;
      const data = (await r.json())?.[0]?.result?.data?.json;
      const parsed = pageOf(data);
      if (!parsed.items) return null;
      total += parsed.items.length;
      if (!parsed.next) return total;
      cursor = parsed.next;
    } catch {
      return null;
    }
  }
  return null;
}

// Fills counts the list file could not. A bounty that already has a verified
// count, including 0, is left alone and is not fetched again.
export async function fetchMissingClaimCounts(rounds: Round[], chainId: number, fetchImpl: typeof fetch = fetch, deadlineMs: number = COUNT_DEADLINE_MS): Promise<Round[]> {
  const need = rounds.filter((r) => typeof r.bounty_id === 'number' && !verifiedCount(r.claims));
  if (!need.length) return rounds;
  const counts = new Map<number, number | null>();
  const key = (id: number) => `${chainId}:${id}`;
  const queue = need.filter((r) => !((failedUntil.get(key(r.bounty_id!)) ?? 0) > Date.now()));
  const deadline = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Resolves at the deadline even if a request ignores the abort signal.
  const expired = new Promise<null>((done) => {
    timer = setTimeout(() => { deadline.abort(); done(null); }, deadlineMs);
  });
  async function worker() {
    for (;;) {
      const r = queue.shift();
      if (!r || typeof r.bounty_id !== 'number') return;
      // Past the deadline nothing more is asked. The rest count as failed, so
      // the next visit does not wait on them again straight away.
      const n = deadline.signal.aborted ? null : await Promise.race([fetchClaimCount(r.bounty_id, chainId, fetchImpl, deadline.signal), expired]);
      if (n === null) failedUntil.set(key(r.bounty_id), Date.now() + FAILURE_TTL_MS);
      else counts.set(r.bounty_id, n);
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, queue.length) }, () => worker()));
  clearTimeout(timer);
  return rounds.map((r) => {
    if (typeof r.bounty_id !== 'number' || !counts.has(r.bounty_id)) return r;
    return { ...r, claims: preferCount(counts.get(r.bounty_id), r.claims) };
  });
}
