import { describe, expect, it } from 'vitest';
import { closingFrom, timeLeft } from './closing';
import { askOf, isPicture, paidWall } from './poster';
import type { Round } from './types';

const r = (o: Partial<Round>): Round => ({ round: 'x', status: 'OPEN', ...o });

describe('closing dates written in the bounty text', () => {
  it('reads both ways Zaal writes them, on New York time', () => {
    expect(closingFrom('Closes Tue Dec 29, 9 AM Eastern (10 PM Singapore). A bigger one comes next.', '2026-12-28T09:40:31+00:00')).toBe('2026-12-29T14:00:00.000Z');
    expect(closingFrom("Closes Monday, January 4, 10 PM Singapore, 9 AM Eastern. I'll pick my favorite.", '2026-12-30T10:38:13+00:00')).toBe('2027-01-04T14:00:00.000Z');
    expect(closingFrom('Closes Mon Jul 6, 5 PM Eastern', '2026-07-01T00:00:00+00:00')).toBe('2026-07-06T21:00:00.000Z');
  });
  it('is null when nothing is written', () => {
    expect(closingFrom("I'll pick it after this closes.", '2026-12-28T00:00:00Z')).toBeNull();
    expect(closingFrom('Closes Tue Dec 29, 9 AM Eastern', null)).toBeNull();
  });
  it('counts down, then stops', () => {
    expect(timeLeft('2027-01-04T14:00:00Z', new Date('2026-12-30T15:00:00Z'))).toBe('4 days left');
    expect(timeLeft('2027-01-04T14:00:00Z', new Date('2027-01-04T12:30:00Z'))).toBe('1 hour left');
    expect(timeLeft('2027-01-04T14:00:00Z', new Date('2027-01-04T14:00:00Z'))).toBeNull();
  });
});

describe('posters', () => {
  it('drops the round number from a title', () => {
    expect(askOf(r({ bounty_id: 1643, title: "Round 3: make the recap I'll post on my Instagram" }))).toBe("Make the recap I'll post on my Instagram");
  });
  it('knows a picture from a link', () => {
    expect(isPicture('/api/pic/Qm123')).toBe(true);
    expect(isPicture('https://x.y/a.PNG?v=2')).toBe(true);
    expect(isPicture('https://github.com/x/y/pull/4')).toBe(false);
    expect(isPicture(null)).toBe(false);
  });
  it('hangs winners with a picture, and never names a wallet', () => {
    const snap = { claims: [
      { bounty_id: 5, issuer: '0xAB', accepted: 'True', image_url: 'https://x.y/a.png' },
      { bounty_id: 6, issuer: '0xCD', accepted: true, image_url: 'https://x.y/b.png' },
      { bounty_id: 7, issuer: '0xCD', accepted: true, image_url: 'https://github.com/x' },
      { bounty_id: 8, issuer: '0xCD', accepted: false, image_url: 'https://x.y/c.png' },
    ] };
    const wall = paidWall([5, 6, 7, 8].map((id) => r({ bounty_id: id, title: `T${id}` })), snap, [{ address: '0xab', farcaster_username: 'ana' }]);
    expect(wall.map((w) => [w.id, w.by])).toEqual([[5, 'ana'], [6, null]]);
  });
});
