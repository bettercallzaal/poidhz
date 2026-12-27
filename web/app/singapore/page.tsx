import type { Metadata } from 'next';
import Link from 'next/link';
import { PAYPAL_LINK, POIDH_BOUNTY_ID, POIDH_BOUNTY_URL, POIDH_LAST_KNOWN, POIDH_SEED_ETH, STRIPE_LINK, STRIPE_REQUEST_URL, VENMO_LINK } from './links';
import { communityShare, loadPot } from '@/lib/poidh-pot';
import { ARTICLES } from './articles';
import { PITCH, STORY_BLOCKS } from './intro';
import { Meter } from './meter';
import { PayThanks } from './pay-thanks';
import { Blocks, Button, FRONT_BLOCKS, FrontPhotos, PAGES, UpdateBody, day } from './parts';
import { loadUpdates } from '@/lib/singapore-updates';
import { whereNow } from './where-now';
import { CHANNELS, GOAL_USD, totals } from './tracker';

export const metadata: Metadata = {
  title: 'Singapore Congress crowdfund - poidhz',
  description: 'Support Zaal\'s trip to the 13th World Zoroastrian Congress in Singapore as a youth delegate. $1,000 goal, tracked across every platform.',
};

export const revalidate = 300;

// Where new support goes since December 27 (ORD-2626).
const ZLZ = <a className="underline" href="https://trysparkz.com/c/zlz" target="_blank" rel="noopener">ZAO Learns Zoroastrianism</a>;

const usd = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;

export default async function Singapore() {
  const t = totals();
  const latest = (await loadUpdates()).at(0);
  const pot = await loadPot(POIDH_BOUNTY_ID, POIDH_LAST_KNOWN);
  // The live pot includes Zaal's own seed, which sits on top of the goal (misc item 260): subtract it.
  const seedEth = POIDH_SEED_ETH ?? 0;
  const share = pot ? communityShare(pot, seedEth) : null;
  const communityEth = share?.eth ?? 0;
  const poidhUsd = share?.usd ?? null;
  const total = poidhUsd != null ? Math.round((t.total - t.byChannel.poidh + poidhUsd) * 100) / 100 : t.total;
  const reached = total >= GOAL_USD;
  const tile = (id: string) =>
    id === 'poidh' && pot ? `${communityEth.toFixed(4)} ETH${poidhUsd != null ? ` (about ${usd(poidhUsd)})` : ''}` : usd(t.byChannel[id as keyof typeof t.byChannel]);
  const fee = (id: string) => t.feeByChannel[id as keyof typeof t.feeByChannel];
  const pay = [
    { href: STRIPE_LINK, label: 'Back with card (Stripe)' },
    { href: PAYPAL_LINK, label: 'Back with PayPal' },
    { href: VENMO_LINK, label: 'Back with Venmo' },
    { href: POIDH_BOUNTY_URL, label: 'Back the POIDH bounty' },
  ].filter((b) => b.href);
  return (
    <>
      <h1 className="mt-6 text-3xl font-bold tracking-tight">My community helped me get to the World Zoroastrian Congress</h1>
      {latest && <p className="mt-2 text-sm text-[var(--muted)]">Last updated <time dateTime={latest.date}>{day(latest.date)}</time></p>}
      <p className="mt-3 max-w-2xl text-xl font-bold">{whereNow()}</p>
      {reached && <p className="mt-2 max-w-2xl text-lg font-bold">We reached the {usd(GOAL_USD)} goal. Thank you. Any more support now goes to {ZLZ}.</p>}
      <p className="mt-3 max-w-2xl text-lg font-semibold">{PITCH}</p>
      <p className="mt-4"><a href="#back" className="inline-block rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)] no-underline">Support</a></p>

      <h2 className="mt-8 text-xl font-semibold">My story</h2>
      <Blocks blocks={STORY_BLOCKS.slice(0, FRONT_BLOCKS)} />
      <FrontPhotos />
      <p className="mt-3"><Link className="underline" href="/singapore/story">Read the full story</Link></p>

      <h2 className="mt-8 text-xl font-semibold">My articles</h2>
      <ul className="mt-2 max-w-2xl">
        {ARTICLES.map((a) => (
          <li key={a.href} className="mt-2"><a className="underline" href={a.href} target="_blank" rel="noopener">{a.title}</a> <time className="whitespace-nowrap text-sm text-[var(--muted)]" dateTime={a.date}>{day(a.date)}</time></li>
        ))}
      </ul>

      {latest && (
        <section aria-labelledby="latest" className="mt-8 max-w-2xl rounded-lg border border-[var(--line)] p-4">
          <h2 id="latest" className="text-xl font-semibold"><Link className="underline" href={`/singapore/updates/${latest.slug}`}>{latest.title}</Link></h2>
          <p className="text-sm"><time dateTime={latest.date}>{day(latest.date)}</time></p>
          <UpdateBody update={latest} />
          <p className="mt-3"><Link className="underline" href="/singapore/updates">All updates</Link></p>
        </section>
      )}
      <h2 className="mt-8 text-xl font-semibold">Given so far</h2>
      <Meter total={total} goal={GOAL_USD} sentence={`Given so far: ${poidhUsd != null ? 'about ' : ''}${usd(total)} of the ${usd(GOAL_USD)} goal`}>
        <h3 className="mt-4 font-semibold">What it goes to</h3>
        <p className="mt-1">Your support helped pay back my flights. My family and I are covering the rest of the trip. From December 27, any more support goes to {ZLZ}. It pays for bounties that help me share this content out. <Link className="underline" href="/singapore/trip">See the full table</Link></p>
      </Meter>
      {pot && seedEth > 0 && <p className="mt-4 text-sm text-[var(--muted)]">Plus my own {seedEth} ETH POIDH seed, on top of the goal and not counted in it.</p>}
      {!pot && t.seed > 0 && <p className="text-sm text-[var(--muted)]">Plus my own {usd(t.seed)} POIDH seed, on top of the goal.</p>}
      <p className="text-sm text-[var(--muted)]">Money total last updated {day(t.updated)}. Support across every platform, counted as people gave it. I cover the fees myself{t.fees > 0 ? `: ${usd(t.fees)} so far` : ''}.</p>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {CHANNELS.map((c) => (
          <li key={c.id} className="rounded-lg border border-[var(--line)] p-3"><span className="block text-sm text-[var(--muted)]">{c.label}</span><span className="font-semibold">{tile(c.id)}</span>{fee(c.id) > 0 && <span className="block text-xs text-[var(--muted)]">Fee {usd(fee(c.id))}, I cover it</span>}</li>
        ))}
      </ul>
      {pot && (
        <p className="mt-2 text-sm text-[var(--muted)]">
          {pot.source === 'live' ? 'POIDH updates on its own from the live bounty.' : `POIDH as last seen on ${day(pot.asOf!)}; the live bounty could not be read.`}
          {pot.usd != null && ' Its dollar figure is approximate, at the current ETH price.'}
        </p>
      )}

      <h2 id="back" className="mt-8 scroll-mt-4 text-xl font-semibold">How to back</h2>
      {reached && <p className="mt-2 max-w-2xl font-semibold">We reached the {usd(GOAL_USD)} goal. Thank you. Any more support now goes to {ZLZ}.</p>}
      <p className="mt-2 max-w-2xl">Give $25, $50, $100, or another amount. These are examples, not reward tiers.</p>
      <PayThanks>
        {pay.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{pay.map((b) => <Button key={b.label} href={b.href}>{b.label}</Button>)}</div>}
        <p className="mt-3 max-w-2xl text-sm">The POIDH bounty is the original trip bounty. Money added there still goes to my travel.</p>
        <p className="mt-2 text-xs text-[var(--muted)]">This is personal support. Contributions are not tax-deductible.</p>
      </PayThanks>
      {!POIDH_BOUNTY_URL && <p className="mt-3 max-w-2xl">The POIDH bounty link goes here when it is live.</p>}
      <p className="mt-3 max-w-2xl">You can also send crypto directly to <span className="font-mono">zaal.eth</span>.</p>
      <p className="mt-3 max-w-2xl">If you need a Stripe link, I can provide one. <a className="underline" href={STRIPE_REQUEST_URL}>Email me</a> and I&apos;ll send it.</p>

      <h2 className="mt-8 text-xl font-semibold">Read more</h2>
      <ul className="mt-3 max-w-2xl">
        {PAGES.map((p) => (
          <li key={p.href} className="border-t border-[var(--line)]"><Link className="block py-2 underline" href={p.href}>{p.label}</Link></li>
        ))}
      </ul>
      <p className="mt-10 text-xs text-[var(--muted)]">Meter inspired by <a className="underline" href="https://candycookz.com/" target="_blank" rel="noopener">CandyToyBox</a></p>
    </>
  );
}
