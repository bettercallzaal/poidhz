// Money tracker for the Singapore Congress crowdfund, across every platform.
// Totals per payment type of SETTLED receipts, at what the backers gave: Zaal covers the fees (his ruling 2026-11-11),
// refunds come off. net_usd keeps its name. Aggregates only: never a name, email,
// payment id, transaction hash or wallet. Update a channel total by PR; the page adds them up.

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

// ORD-2344 (Zaal, 2026-12-13): the public data holds ONLY the total and the fees for each payment type.
// No single gift, no per-gift date, no per-person amount. A new gift is added into its channel's total
// by PR (and UPDATED moves to that day); the gift itself stays in the private finance record.
export type ChannelTotal = { channel: Channel; net_usd: number; fee_usd: number };

export const CHANNEL_TOTALS: ChannelTotal[] = [
  { channel: 'venmo', net_usd: 757, fee_usd: 0 },
  { channel: 'paypal', net_usd: 452, fee_usd: 13.52 },
];

// The day these totals were last brought up to date.
export const UPDATED = '2026-12-24';

// One row per payment type, dated by the page update, never by a gift.
export const RECEIPTS: Receipt[] = CHANNEL_TOTALS.map((c) => ({
  date: UPDATED,
  channel: c.channel,
  net_usd: c.net_usd,
  fee_usd: c.fee_usd,
  note: 'channel total',
}));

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
