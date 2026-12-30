import Link from 'next/link';
import type { BoardItem } from './BountySections';
import { canEnter } from '@/lib/rounds';
import { potText } from '@/lib/format';
import { poidhBountyUrl } from '@/lib/entries';
import { timeLeft } from '@/lib/closing';
import { askOf, type Paid } from '@/lib/poster';

// Torn-off tabs: which ones are gone, by poster.
const GONE = [[5], [3], [1, 2], [2, 4]];

function Poster({ item, pics, i, now }: { item: BoardItem; pics: string[]; i: number; now: Date }) {
  const { r, phase } = item;
  const enter = canEnter(phase);
  const word = enter ? 'Enter' : 'Look';
  const when = !enter ? (r.cast_by && r.cast_by !== 'bettercallzaal' ? 'Waiting for the pick' : "Waiting for Zaal's pick") : phase === 'voting' ? 'Vote in progress' : (r.closes_at && timeLeft(r.closes_at, now)) || 'Open now';
  const body = (
    <>
      <div className="pw-ph" data-n={pics.length}>{pics.map((p) => <img key={p} src={p} alt="" />)}</div>
      <div className="pw-tx">
        <h2>{askOf(r)}</h2>
        <p><b>{potText(r)}</b><span>{when}</span></p>
      </div>
      <div className="pw-tabs" data-enter={enter} aria-hidden="true">
        {Array.from({ length: i ? 5 : 7 }, (_, k) => <span key={k} className={GONE[i % 4].includes(k) ? 'pw-gone' : undefined}>{word}</span>)}
      </div>
    </>
  );
  const href = poidhBountyUrl(r);
  return enter && href
    ? <a className="pw-f" data-t={i % 4} href={href} target="_blank" rel="noopener" aria-label={`Enter bounty ${r.bounty_id}, ${askOf(r)}, on poidh. ${potText(r)}. ${when}`}>{body}</a>
    : <Link className="pw-f" data-t={i % 4} href={`/b/${r.bounty_id}`} aria-label={`See the entries for ${askOf(r)}. ${potText(r)}. ${when}`}>{body}</Link>;
}

export function PosterWall({ items, pics, paid, now }: { items: BoardItem[]; pics: Map<number, string[]>; paid: Paid[]; now: Date }) {
  const up = [...items.filter((x) => canEnter(x.phase)), ...items.filter((x) => x.phase === 'awaiting-pick')];
  const pot = new Map(items.map((x) => [x.r.bounty_id!, potText(x.r)]));
  return (
    <>
      <section className="pw-top">
        <h1>Pics or it didn&apos;t happen.</h1>
        <p className="pw-lead">Do the job. Post the proof. Get paid.</p>
        {up.length ? (
          <div className="pw-fly" data-many={up.length > 1}>{up.map((x, i) => <Poster key={x.r.bounty_id} item={x} pics={pics.get(x.r.bounty_id!) ?? []} i={i} now={now} />)}</div>
        ) : <p className="pw-none">Nothing open right now. The next one goes up here.</p>}
      </section>
      {paid.length > 0 && (
        <section className="pw-paid">
          <h2>It happened. They got paid.</h2>
          <div className="pw-wall">
            {paid.map((d, i) => (
              <Link key={d.id} className="pw-w" data-t={i % 5} href={`/b/${d.id}`}>
                <img loading="lazy" src={d.pic} alt="" style={{ aspectRatio: d.ratio, objectPosition: d.keep }} />
                <b>{pot.get(d.id)}</b>
                <p>{d.by && <i>@{d.by.replace(/^@/, '')}</i>} {d.ask}</p>
              </Link>
            ))}
          </div>
          <p className="pw-note">Each sticker shows that bounty&apos;s pot.</p>
        </section>
      )}
    </>
  );
}
