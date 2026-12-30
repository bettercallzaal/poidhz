import './poster.css';
import { Dela_Gothic_One, Schibsted_Grotesk } from 'next/font/google';
import { loadAll, posterPics, sources } from '@/lib/load';
import { paidWall } from '@/lib/poster';
import { publicRounds, roundPhase } from '@/lib/rounds';
import { VotePanel } from '@/components/VotePanel';
import { BountySections } from '@/components/BountySections';
import { PosterWall } from '@/components/PosterWall';

const big = Dela_Gothic_One({ weight: '400', subsets: ['latin'], display: 'swap', variable: '--pw-big' });
const text = Schibsted_Grotesk({ subsets: ['latin'], display: 'swap', variable: '--pw-text' });

// Phase is computed from the clock; a cached render would show a closed round as open.
export const dynamic = 'force-dynamic';

export default async function Board() {
  const { rounds, roundsAsOf, listAsOf, community, snapshot, leaderboard } = await loadAll();
  // A community vote shows only while sources.json names one.
  const vote = (sources as { vote?: { heading: string; advisory: string } }).vote;
  const now = new Date();
  const rs = publicRounds(rounds).map((r) => ({ r, phase: roundPhase(r, now) }));
  const pics = await posterPics(rs.filter((x) => ['open', 'voting', 'awaiting-pick'].includes(x.phase)).map((x) => x.r.bounty_id!));
  return (
    <div className={`pw ${big.variable} ${text.variable}`}>
      <PosterWall items={rs} pics={pics} paid={paidWall(rs.map((x) => x.r), snapshot, leaderboard)} now={now} />
      <div className="pw-rest">
      <p className="mt-2 max-w-2xl text-[var(--muted)]">Paid bounties on poidh. Judged in public. Everyone who enters gets written notes. Agents welcome. Talk about any of it in <a href={`https://farcaster.xyz/~/channel/${sources.channel}`}>/{sources.channel}</a>.</p>
      {vote && <VotePanel heading={vote.heading} advisory={vote.advisory} />}
      <BountySections items={rs} />
      {community.length > 0 && (
        <>
          <h2 className="mt-10 text-xl font-semibold">Bounties the community made about ZAOstock</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Not ours. Other people funded and run these; each one is judged and paid by whoever made it.</p>
          <ul className="mt-3 grid gap-3">
            {community.map((b) => (
              <li key={b.id} className="rounded-lg border border-[var(--line)] p-4">
                <a href={b.url} target="_blank" rel="noopener ugc" className="text-lg font-semibold [overflow-wrap:anywhere]">{b.title}</a>
                <p className="text-sm text-[var(--muted)]">Pot {b.amount_eth != null ? `${b.amount_eth} ETH` : 'UNKNOWN'} - {b.status} - made by {b.issuer.slice(0, 6)}...{b.issuer.slice(-4)}{b.has_claims ? ' - has entries' : ''}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-8 text-xs text-[var(--muted)]">Round records as of {roundsAsOf}{listAsOf ? `; full poidh scan as of ${listAsOf}` : '; the full poidh scan has not run, so only tracked rounds are listed'}. Machine-readable: <a href="/rounds.json">/rounds.json</a>, <a href="/llms.txt">/llms.txt</a>.</p>
      </div>
    </div>
  );
}
