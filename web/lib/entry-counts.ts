import type { Round } from './types';
import { preferCount, verifiedCount } from './entries';

const UA = { 'User-Agent': 'poidhz.com (+https://poidhz.com)' };
const PAGE_LIMIT = 5;

type ClaimsPayload = { items?: unknown; nextCursor?: string | null };

function pageOf(data: unknown): { items: unknown[] | null; next: string | null } {
  if (Array.isArray(data)) return { items: data, next: null };
  if (!data || typeof data !== 'object') return { items: null, next: null };
  const body = data as ClaimsPayload;
  if (!Array.isArray(body.items)) return { items: null, next: null };
  return { items: body.items, next: body.nextCursor ? String(body.nextCursor) : null };
}

// Authoritative entry count for one bounty. 0 is an empty claims list.
// null means the read failed or a later page was missing: a short page is
// not reported as the total, and a failure is never reported as 0.
export async function fetchClaimCount(id: number, chainId: number, fetchImpl: typeof fetch = fetch): Promise<number | null> {
  let cursor: string | null = null;
  let total = 0;
  for (let page = 0; page < PAGE_LIMIT; page++) {
    const payload: Record<string, unknown> = { bountyId: id, chainId, limit: 100 };
    if (cursor) payload.cursor = cursor;
    const input = encodeURIComponent(JSON.stringify({ 0: { json: payload } }));
    try {
      const r = await fetchImpl(`https://poidh.xyz/api/trpc/claims.fetchBountyClaims?batch=1&input=${input}`, {
        headers: UA,
        signal: AbortSignal.timeout(8000),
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
export async function fetchMissingClaimCounts(rounds: Round[], chainId: number, fetchImpl: typeof fetch = fetch): Promise<Round[]> {
  const need = rounds.filter((r) => typeof r.bounty_id === 'number' && !verifiedCount(r.claims));
  if (!need.length) return rounds;
  const counts = new Map<number, number | null>();
  const queue = [...need];
  async function worker() {
    for (;;) {
      const r = queue.shift();
      if (!r || typeof r.bounty_id !== 'number') return;
      counts.set(r.bounty_id, await fetchClaimCount(r.bounty_id, chainId, fetchImpl));
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, need.length) }, () => worker()));
  return rounds.map((r) => {
    if (typeof r.bounty_id !== 'number' || !counts.has(r.bounty_id)) return r;
    return { ...r, claims: preferCount(counts.get(r.bounty_id), r.claims) };
  });
}
