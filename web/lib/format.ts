import type { Round } from './types';
import { verifiedCount } from './entries';
// A missing entry count is Unavailable. 0 is a real count and is printed as 0.
export const countText = (n: number | null | undefined) => (verifiedCount(n) ? String(n) : 'Unavailable');
export const shortAddr = (a: string) => `${a.slice(0, 6)}...${a.slice(-4)}`;
export const usd = (n: number | null | undefined) => (n === null || n === undefined ? 'UNKNOWN' : `$${n.toFixed(2)}`);
export const potText = (r: Round) => (r.amount_usd != null ? usd(r.amount_usd) : r.amount_eth != null ? `${r.amount_eth} ETH` : 'UNKNOWN');
export const roundName = (r: Round) => r.label || (typeof r.round === 'number' || /^\d+$/.test(String(r.round)) ? `Round ${r.round}` : String(r.round));
