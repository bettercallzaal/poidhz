// Shared pieces of /singapore and its sub pages.
import Link from 'next/link';
import type { Metadata } from 'next';
import type { StoryBlock } from './intro';

// How many story paragraphs the front page shows; /singapore/story carries on from the next one.
export const FRONT_BLOCKS = 3;

// The sub pages, in reading order. Each links back to /singapore and on to the next; the last wraps.
export const PAGES = [
  { href: '/singapore/story', label: 'My story' },
  { href: '/singapore/learn', label: 'Fun facts and questions' },
  { href: '/singapore/supporters', label: 'Supporters' },
  { href: '/singapore/trip', label: 'The trip and updates' },
  { href: '/singapore/sources', label: 'Sources' },
];

export function subMetadata(label: string): Metadata {
  return { title: `${label} - Singapore Congress crowdfund - poidhz` };
}

export function Button({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={href} target="_blank" rel="noopener" className="inline-block rounded-lg bg-[var(--accent)] px-4 py-2 font-semibold text-[var(--on-accent)] no-underline">{children}</a>;
}

// Text with each numbered source mark linked to that entry on the sources page. The words are unchanged.
export function Cited({ text }: { text: string }) {
  return text.split(/(\[\d+\])/).map((part, i) => {
    const mark = part.match(/^\[(\d+)\]$/);
    return mark ? <a key={i} className="underline" href={`/singapore/sources#s${mark[1]}`}>{part}</a> : part;
  });
}

export function Blocks({ blocks }: { blocks: StoryBlock[] }) {
  return blocks.map((m) => (
    <div key={m.text.slice(0, 40)} className="mt-4 max-w-2xl">
      <p><Cited text={m.text} />{m.link && <> <a className="underline" href={m.link.href} target="_blank" rel="noopener">{m.link.label}</a></>}</p>
      {m.images && (
        <div className={`mt-2 grid gap-2 ${m.images.length > 1 ? 'grid-cols-1 sm:grid-cols-3' : 'max-w-sm grid-cols-1'}`}>
          {m.images.map((im) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={im.src} src={im.src} alt={im.alt} loading="lazy" className="w-full rounded-lg border border-[var(--line)]" />
          ))}
        </div>
      )}
    </div>
  ));
}

export function PageNav({ current }: { current: string }) {
  const next = PAGES[(PAGES.findIndex((p) => p.href === current) + 1) % PAGES.length];
  return (
    <nav className="mt-6 flex flex-wrap justify-between gap-3 text-sm">
      <Link className="underline" href="/singapore">Back to the Singapore page</Link>
      <Link className="underline" href={next.href}>Next: {next.label}</Link>
    </nav>
  );
}
