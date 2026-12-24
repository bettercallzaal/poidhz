import { describe, it, expect } from 'vitest';
import { mergeBounties } from './zao';
import type { Round } from './types';

const rounds: Round[] = [
  { round: 'daily-04', label: 'Daily 4', bounty_id: 1418, closes_at: '2026-09-27T17:00:00-04:00', status: 'OPEN', claims: 6, amount_usd: 13.3 },
  { round: '7', status: 'DRAFT' },
];
const list = { ours: [
  { id: 1446, title: 'Zaostock event', issuer: '0x2805e9dbce2839c5feae858723f9499f15fd88cf', amount_eth: 0.0115, created_at: '2026-09-27T20:11:51+00:00', status: 'open', has_claims: false, url: 'https://poidh.xyz/base/bounty/1446' },
  { id: 1418, title: 'ZAOstock Round 4', issuer: '0x7234', amount_eth: 0.005, created_at: '2026-09-26T00:00:00+00:00', status: 'open', has_claims: true, url: 'https://poidh.xyz/base/bounty/1418' },
  { id: 1151, title: 'Old round', issuer: '0x7234', amount_eth: 0.0105, created_at: '2026-04-01T00:00:00+00:00', status: 'closed', has_claims: true, url: 'https://poidh.xyz/base/bounty/1151' },
] };
const names = { '0x2805e9dbce2839c5feae858723f9499f15fd88cf': 'presdency.eth' };
const m = mergeBounties(rounds, list, names);
const by = (id: number) => m.find((r) => r.bounty_id === id)!;

describe('mergeBounties', () => {
  it('lists every ZAO bounty once, newest first, and no drafts', () => expect(m.map((r) => r.bounty_id)).toEqual([1446, 1418, 1151]));
  it('a round we track keeps its record', () => expect(by(1418)).toMatchObject({ label: 'Daily 4', claims: 6, closes_at: '2026-09-27T17:00:00-04:00' }));
  it('a bounty only on the list is still a full entry', () => expect(by(1446)).toMatchObject({ title: 'Zaostock event', status: 'OPEN', claims: 0, cast_by: 'presdency.eth' }));
  it('a closed list-only bounty is closed, not open', () => expect(by(1151).status).toBe('CLOSED'));
  it('a list-only bounty with entries has an unknown count, not zero', () => expect(by(1151).claims).toBeNull());
  it('with no list file the tracked rounds still show', () => expect(mergeBounties(rounds, null, {}).map((r) => r.bounty_id)).toEqual([1418]));
  it('a numeric list count is the count, including zero', () => {
    const row = { ...list.ours[2], claims: 11 };
    expect(mergeBounties([], { ours: [row] }, {}).find((r) => r.bounty_id === 1151)!.claims).toBe(11);
    const empty = { ...list.ours[0], id: 1500, claims: 0, has_claims: true };
    expect(mergeBounties([], { ours: [empty] }, {})[0].claims).toBe(0);
  });
  it('an explicit null count stays null even when the boolean says there are none', () => {
    const row = { ...list.ours[0], claims: null, has_claims: false };
    expect(mergeBounties([], { ours: [row] }, {})[0].claims).toBeNull();
  });
  it('a failed tracked refresh takes the list count instead of inventing zero', () => {
    const tracked: Round[] = [{ round: 'x', bounty_id: 1151, status: 'UNKNOWN' }];
    expect(mergeBounties(tracked, { ours: [{ ...list.ours[2], claims: 11 }] }, {})[0].claims).toBe(11);
    expect(mergeBounties(tracked, { ours: [{ ...list.ours[2], claims: null }] }, {})[0].claims).toBeNull();
  });
  it('an accepted claim on the list is a picked winner', () => {
    const row = { ...list.ours[2], status: 'closed', claims: 62, winner_set: true };
    expect(mergeBounties([], { ours: [row] }, {})[0].status).toBe('WINNER SET');
  });
  it('a failed winner read does not invent one', () => {
    const row = { ...list.ours[2], status: 'closed', claims: null, winner_set: null };
    const r = mergeBounties([], { ours: [row] }, {})[0];
    expect(r.status).toBe('CLOSED');
    expect(r.claims).toBeNull();
  });
  it('voting stays voting', () => {
    const row = { ...list.ours[0], id: 1600, status: 'voting' };
    expect(mergeBounties([], { ours: [row] }, {})[0].status).toBe('VOTING');
  });
});
