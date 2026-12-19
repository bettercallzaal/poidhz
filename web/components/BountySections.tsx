import Link from 'next/link';
import type { Phase, Round } from '@/lib/types';
import { canEnter } from '@/lib/rounds';
import { potText, roundName } from '@/lib/format';
import { poidhBountyUrl, verifiedCount } from '@/lib/entries';
import { ACCENT_FILL, COUNT_PAIR, UNAVAILABLE_PAIR } from '@/lib/contrast';
import { PhaseBadge } from '@/components/PhaseBadge';

export type BoardItem = { r: Round; phase: Phase };

const et = (iso: string, opts: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', ...opts });

const chip = 'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold';

export function EntryCount({ count, labeled = false }: { count: number | null | undefined; labeled?: boolean }) {
  if (!verifiedCount(count)) {
    return <span aria-label="Entry count unavailable" className={chip} style={{ backgroundColor: UNAVAILABLE_PAIR.bg, color: UNAVAILABLE_PAIR.fg }}>Unavailable</span>;
  }
  const text = labeled ? `${count} ${count === 1 ? 'entry' : 'entries'}` : String(count);
  return <span className={chip} style={{ backgroundColor: COUNT_PAIR.bg, color: COUNT_PAIR.fg }}>{text}</span>;
}

function PoidhLink({ item }: { item: BoardItem }) {
  const href = poidhBountyUrl(item.r);
  if (!href) return null;
  const title = item.r.bounty_title || item.r.title || `Bounty ${item.r.bounty_id}`;
  const id = item.r.bounty_id;
  if (canEnter(item.phase)) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener"
        aria-label={`Enter bounty ${id}, ${title}, on poidh`}
        className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-semibold no-underline sm:w-auto"
        style={{ backgroundColor: ACCENT_FILL, color: '#ffffff' }}
      >
        Enter on poidh
      </a>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener" aria-label={`View bounty ${id}, ${title}, on poidh`} className="inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold no-underline" style={{ backgroundColor: COUNT_PAIR.bg, color: COUNT_PAIR.fg }}>
      View on poidh
    </a>
  );
}

function Title({ item, className }: { item: BoardItem; className: string }) {
  const title = item.r.bounty_title || item.r.title;
  return <Link href={`/b/${item.r.bounty_id}`} className={className}>{title}</Link>;
}

function Meta({ item }: { item: BoardItem }) {
  const { r } = item;
  return (
    <p className="text-sm text-[var(--muted)] [overflow-wrap:anywhere]">
      Pot {potText(r)}
      {' - '}
      <EntryCount count={r.claims} labeled />
      {r.closes_at ? ` - closes ${et(r.closes_at, { dateStyle: 'medium', timeStyle: 'short' })} ET` : ''}
      {r.winner?.handle ? ` - won by @${r.winner.handle}` : ''}
    </p>
  );
}

function Card({ item }: { item: BoardItem }) {
  const { r } = item;
  return (
    <li className="min-w-0 rounded-lg border border-[var(--line)] p-4">
      <div className="flex flex-wrap items-center gap-2">
        <PhaseBadge phase={item.phase} />
        <span className="text-sm text-[var(--muted)]">{roundName(r)}{r.cast_by && r.cast_by !== 'bettercallzaal' ? ` - cast by @${r.cast_by}` : ''}</span>
      </div>
      <Title item={item} className="mt-1 block text-lg font-semibold [overflow-wrap:anywhere]" />
      <Meta item={item} />
      <div className="mt-3"><PoidhLink item={item} /></div>
    </li>
  );
}

export function BountySections({ items }: { items: BoardItem[] }) {
  const open = items.filter((x) => canEnter(x.phase));
  const waiting = items.filter((x) => x.phase === 'awaiting-pick');
  const paid = items.filter((x) => x.phase === 'won').length;
  return (
    <>
      <h2 className="mt-8 text-xl font-semibold">Open now</h2>
      {open.length ? <ul className="mt-3 grid min-w-0 gap-3">{open.map((x) => <Card key={x.r.bounty_id} item={x} />)}</ul> : <p className="mt-2">Nothing open right now.</p>}
      {waiting.length > 0 && (
        <>
          <h2 className="mt-8 text-xl font-semibold">Closed, being judged</h2>
          <ul className="mt-3 grid min-w-0 gap-3">{waiting.map((x) => <Card key={x.r.bounty_id} item={x} />)}</ul>
        </>
      )}
      <h2 className="mt-10 text-xl font-semibold">Every ZAO bounty</h2>
      <p className="mt-1 text-sm text-[var(--muted)]">{items.length} bounties on poidh so far, {paid} with a winner picked. Newest first.</p>
      <ul data-board="mobile" className="mt-3 grid min-w-0 gap-3 sm:hidden">
        {items.map((x) => <Card key={x.r.bounty_id} item={x} />)}
      </ul>
      <div data-board="desktop" className="mt-3 hidden max-w-full sm:block">
        <table className="w-full text-left text-sm">
          <thead className="text-[var(--muted)]">
            <tr>
              <th className="py-2 pr-3 font-medium">Cast</th>
              <th className="py-2 pr-3 font-medium">Bounty</th>
              <th className="py-2 pr-3 font-medium">Pot</th>
              <th className="py-2 pr-3 font-medium">Entries</th>
              <th className="py-2 pr-3 font-medium">Status</th>
              <th className="py-2 font-medium"><span className="sr-only">Action</span></th>
            </tr>
          </thead>
          <tbody>
            {items.map((x) => (
              <tr key={x.r.bounty_id} className="border-t border-[var(--line)] align-top">
                <td className="py-2 pr-3 whitespace-nowrap text-[var(--muted)]">{x.r.created_at ? et(x.r.created_at, { dateStyle: 'medium' }) : 'UNKNOWN'}</td>
                <td className="py-2 pr-3 [overflow-wrap:anywhere]">
                  <Title item={x} className="font-medium [overflow-wrap:anywhere]" />
                  {x.r.cast_by && x.r.cast_by !== 'bettercallzaal' ? <span className="text-[var(--muted)]"> - @{x.r.cast_by}</span> : null}
                  {x.r.winner?.handle ? <span className="text-[var(--muted)]"> - won by @{x.r.winner.handle}</span> : null}
                </td>
                <td className="py-2 pr-3 whitespace-nowrap">{potText(x.r)}</td>
                <td className="py-2 pr-3"><EntryCount count={x.r.claims} /></td>
                <td className="py-2 pr-3"><PhaseBadge phase={x.phase} /></td>
                <td className="py-2"><PoidhLink item={x} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
