import { picSrc } from './claim-pic';

export type LiveClaim = { claimId: number; imageUrl: string | null; issuerAddress: string; farcasterHandle: string | null; title: string; description: string };
export type LiveBounty = { id: number; title: string; description: string; claims: LiveClaim[]; accepted: Set<number> };

// poidh renamed a claim's picture from imageUrl to uri between 7 and 8 Oct 2026.
// Read either, so the pics come back whichever one it serves.
export function claimImage(c: Record<string, unknown>): string | null {
  for (const k of ['imageUrl', 'uri']) if (typeof c[k] === 'string' && c[k]) return picSrc(c[k] as string);
  return null;
}

const UA = { 'User-Agent': 'poidhz.com (+https://poidhz.com)' };

export async function fetchLiveBounty(id: number, chainId: number, fetchImpl: typeof fetch = fetch): Promise<LiveBounty | null> {
  const chain = chainId === 8453 ? 'base' : chainId === 42161 ? 'arbitrum' : 'degen';
  try {
    const r = await fetchImpl(`https://poidh.xyz/${chain}/bounty/${id}/data`, { headers: UA, signal: AbortSignal.timeout(8000), next: { revalidate: 300 } } as RequestInit);
    if (!r.ok) return null;
    const d = await r.json();
    const accepted = new Set<number>();
    try {
      const input = encodeURIComponent(JSON.stringify({ 0: { json: { bountyId: id, chainId } } }));
      const t = await fetchImpl(`https://poidh.xyz/api/trpc/claims.fetchBountyClaims?batch=1&input=${input}`, { headers: UA, signal: AbortSignal.timeout(8000), next: { revalidate: 300 } } as RequestInit);
      const items = (await t.json())[0].result.data.json.items as { id: number; isAccepted: boolean }[];
      for (const c of items) if (c.isAccepted) accepted.add(c.id);
    } catch { /* acceptance unknown; winner comes from rounds-live instead */ }
    return { id: d.id, title: d.title, description: d.description, claims: (d.claims ?? []).map((c: Record<string, unknown>) => ({ ...c, imageUrl: claimImage(c) })), accepted };
  } catch {
    return null;
  }
}
