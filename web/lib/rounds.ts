import type { Phase, Round } from './types';
export function roundPhase(r: Round, now: Date): Phase {
  if (r.status === 'CANCELED') return 'canceled';
  if (r.winner || r.status === 'WINNER SET') return 'won';
  if (r.status === 'CLOSED') return 'closed';
  // poidh's voting flag is not "open". Entries may still be accepted (the site
  // checker treats VOTING as submittable) but the pill must not say Open.
  if (r.status === 'VOTING') return 'voting';
  if (r.closes_at && new Date(r.closes_at).getTime() <= now.getTime()) return 'awaiting-pick';
  return 'open';
}
export const canEnter = (phase: Phase) => phase === 'open' || phase === 'voting';
// Every public round, canceled included: entrants of a canceled round still made work and keep a page.
export const personBountyIds = (rs: Round[]) => publicRounds(rs).map((r) => r.bounty_id!);
export const publicRounds = (rs: Round[]) => rs.filter((r) => typeof r.bounty_id === 'number');
