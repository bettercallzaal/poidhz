// Entry counts come from poidh's claims.fetchBountyClaims (the same counter
// refresh-rounds.py and pull-past-bounty-claims.py trust). bounties.fetchAll
// only carries a hasClaims boolean, which is not a count.
//
// A verified count is a non-negative integer, and 0 is one of those.
// null means the counter could not be read. Nothing in here may turn that into 0.

export function verifiedCount(n: number | null | undefined): n is number {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0;
}

export type CountRow = { claims?: number | null; has_claims?: boolean };

// Numeric `claims` wins, including 0. An explicit null is a failed read and
// stays null even when has_claims is false. Only a legacy row that never
// stored a count may treat has_claims: false as a verified zero: that flag
// is poidh's own "no entries" boolean, not a guess we invented.
export function countFromList(row: CountRow): number | null {
  if (row.claims === null) return null;
  if (verifiedCount(row.claims)) return row.claims;
  if (row.claims !== undefined) return null;
  if (row.has_claims === false) return 0;
  return null;
}

// A failed live read (null) keeps a count we already verified. It never fills
// the gap with 0. A live 0 is real and replaces a missing stored count.
export function preferCount(primary: number | null | undefined, fallback: number | null | undefined): number | null {
  if (verifiedCount(primary)) return primary;
  if (verifiedCount(fallback)) return fallback;
  return null;
}

export function poidhBountyUrl(r: { url?: string | null; bounty_id?: number | null }): string | null {
  if (r.url) return r.url;
  if (typeof r.bounty_id === 'number') return `https://poidh.xyz/base/bounty/${r.bounty_id}`;
  return null;
}
