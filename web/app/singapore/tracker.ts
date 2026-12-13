// Money tracker for the Singapore Congress crowdfund, across every platform.
// One row per SETTLED receipt, at what the backer gave: Zaal covers the fees (his ruling 2026-11-11),
// refunds come off. net_usd keeps its name. Aggregates only: never a name, email,
// payment id, transaction hash or wallet. Add rows by PR; the page totals them.

export type Channel = 'poidh' | 'stripe' | 'paypal' | 'venmo' | 'other';

export type Receipt = {
  date: string; // YYYY-MM-DD, the day the receipt settled
  channel: Channel;
  net_usd: number;
  fee_usd?: number; // what the platform took from this gift, when known; Zaal covers it (ORD-2058)
  note: string;
  ownerSeed?: true; // Zaal's own POIDH seed: shown, but never counted toward the goal (item 260)
};

// Zaal's own $100 POIDH seed sits ON TOP of the goal (misc item 260, supersedes item 124): once
// funded it is a row { date, channel: 'poidh', net_usd: 100, note: 'owner seed', ownerSeed: true },
// shown apart and left out of the total. The community gives the full $1,000.
export const GOAL_USD = 1000;

// The day the tracker opened; shown as the "updated" date until the first receipt lands.
export const TRACKER_OPENED = '2026-11-02';

export const RECEIPTS: Receipt[] = [
  // 11 settled gifts: the first 9 confirmed by Zaal (2026-12-10, ORD-2058), 2 more added 2026-12-13 (ORD-2344). Aggregates only: never names or IDs.
  // Nov 8 PayPal ($101 sent, $97.98 net, $3.02 fee) replaces the earlier Nov 11 $100 rounded placeholder (same gift).
  { date: '2026-11-08', channel: 'paypal', net_usd: 101, fee_usd: 3.02, note: 'community backer' },
  { date: '2026-11-19', channel: 'venmo', net_usd: 150, fee_usd: 0, note: 'community backer' },
  { date: '2026-12-06', channel: 'venmo', net_usd: 101, fee_usd: 0, note: 'community backer' },
  { date: '2026-12-08', channel: 'paypal', net_usd: 100, fee_usd: 2.99, note: 'community backer' },
  { date: '2026-12-08', channel: 'paypal', net_usd: 101, fee_usd: 3.02, note: 'community backer' },
  { date: '2026-12-08', channel: 'venmo', net_usd: 101, fee_usd: 0, note: 'community backer' },
  { date: '2026-12-08', channel: 'venmo', net_usd: 25, fee_usd: 0, note: 'community backer' },
  { date: '2026-12-09', channel: 'paypal', net_usd: 100, fee_usd: 2.99, note: 'community backer' },
  { date: '2026-12-09', channel: 'venmo', net_usd: 50, fee_usd: 0, note: 'community backer' },
  { date: '2026-12-10', channel: 'venmo', net_usd: 30, fee_usd: 0, note: 'community backer' },
  { date: '2026-12-12', channel: 'venmo', net_usd: 50, fee_usd: 0, note: 'community backer' },
];

export const CHANNELS: { id: Channel; label: string }[] = [
  { id: 'poidh', label: 'POIDH' },
  { id: 'stripe', label: 'Stripe' },
  { id: 'paypal', label: 'PayPal' },
  { id: 'venmo', label: 'Venmo' },
  { id: 'other', label: 'Other' },
];

const cents = (n: number) => Math.round(n * 100);

export function totals(receipts: Receipt[] = RECEIPTS) {
  const byChannel: Record<Channel, number> = { poidh: 0, stripe: 0, paypal: 0, venmo: 0, other: 0 };
  const feeByChannel: Record<Channel, number> = { poidh: 0, stripe: 0, paypal: 0, venmo: 0, other: 0 };
  let seed = 0;
  for (const r of receipts) {
    if (r.ownerSeed) seed += cents(r.net_usd);
    else {
      byChannel[r.channel] += cents(r.net_usd);
      feeByChannel[r.channel] += cents(r.fee_usd ?? 0);
    }
  }
  const fees = Object.values(feeByChannel).reduce((a, b) => a + b, 0);
  const total = Object.values(byChannel).reduce((a, b) => a + b, 0);
  const updated = receipts.reduce((d, r) => (r.date > d ? r.date : d), TRACKER_OPENED);
  return {
    byChannel: Object.fromEntries(Object.entries(byChannel).map(([k, v]) => [k, v / 100])) as Record<Channel, number>,
    feeByChannel: Object.fromEntries(Object.entries(feeByChannel).map(([k, v]) => [k, v / 100])) as Record<Channel, number>,
    total: total / 100,
    fees: fees / 100,
    seed: seed / 100,
    remaining: Math.max(0, GOAL_USD - total / 100),
    updated,
  };
}
