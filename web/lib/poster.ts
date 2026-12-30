import type { LeaderRow, Round } from './types';
import { picSrc } from './claim-pic';

// Pictures saved from the entries themselves (assets/poster), and a short line for the bounties
// whose title is a paragraph. A bounty that is not listed still gets a poster: its title, and
// the first pictures people entered.
const PICS: Record<number, string[]> = { 1643: ['1643-1', '1643-2'], 1536: ['1536-1'], 1640: ['1640-1'], 1637: ['1637-1'] };
const ASK: Record<number, string> = {
  1640: 'Edit my Singapore trip, my Day 1 clips', 1637: 'Make me stop scrolling', 1536: 'Help get Zaal to the World Zoroastrian Congress',
  1409: 'Make one piece of media for ZAOstock', 1410: 'Make one more piece of media for ZAOstock', 1412: 'Anything but a poster',
  1418: 'Make an ad, 30 seconds or less', 1460: 'Cut the radio session for Instagram', 1330: 'Best 60 second clip from the WaveWarZ stream',
  1180: 'Make the ZABAL GAMEZ ad', 1166: 'Best 60 second POIDH ad', 1151: 'Find your favorite clip from BCZ YapZ Ep 17', 1568: 'Design the Zoostr logo', 1453: 'Run a bounty for ZAOstock',
};
// [width / height, which part to keep]
const WON: Record<number, [number, string?]> = { 1460: [0.5625], 1409: [0.8], 1568: [1], 1151: [1.5], 1418: [1.79], 1410: [0.5625], 1166: [1.78], 1412: [1.24], 1180: [1.86], 1330: [1.66] };

export function askOf(r: Round): string {
  const own = ASK[r.bounty_id!];
  if (own) return own;
  const t = (r.bounty_title || r.title || `Bounty ${r.bounty_id}`).replace(/^(?:ZAOstock\s+)?Round \d+\s*[:-]\s*/i, '').trim();
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export const savedPics = (id: number) => (PICS[id] ?? []).map((p) => `/assets/poster/${p}.jpg`);
export const isPicture = (u: string | null): u is string => Boolean(u && (u.startsWith('/api/pic/') || /\.(?:png|jpe?g|webp|gif|avif)(?:\?|$)/i.test(u)));

export type Paid = { id: number; ask: string; by: string | null; pic: string; ratio: number; keep?: string };
type Snap = { claims: { bounty_id: unknown; issuer?: unknown; accepted?: unknown; image_url?: string | null }[] };

// Every paid bounty that has a picture of the winning entry. Winners picked later join on
// their own from the claims snapshot. Nobody is named by a wallet address.
export function paidWall(rounds: Round[], snapshot: Snap, board: LeaderRow[]): Paid[] {
  const names = new Map(board.filter((p) => p.farcaster_username).map((p) => [p.address.toLowerCase(), p.farcaster_username!]));
  const wall = rounds.flatMap((r): Paid[] => {
    const id = r.bounty_id!;
    const won = snapshot.claims.find((c) => Number(c.bounty_id) === id && (c.accepted === true || c.accepted === 'True'));
    const live = picSrc(won?.image_url ?? null);
    const saved = WON[id];
    const pic = saved ? `/assets/poster/${id}-won.jpg` : isPicture(live) ? live : null;
    if (!pic) return [];
    const by = r.winner?.handle ?? names.get(String(won?.issuer ?? '').toLowerCase()) ?? null;
    return [{ id, ask: askOf(r), by, pic, ratio: saved?.[0] ?? 1, keep: saved?.[1] }];
  });
  // The pictures we picked by hand hang first; the sort keeps newest first within each half.
  return wall.sort((a, b) => Number(b.id in WON) - Number(a.id in WON));
}
