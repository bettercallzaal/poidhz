// Shared pieces of /singapore and its sub pages.
import Link from 'next/link';
import type { Metadata } from 'next';
import { STORY_BLOCKS, type StoryBlock } from './intro';
import type { Update } from '@/lib/singapore-updates';

// How many story paragraphs the front page shows; /singapore/story carries on from the next one.
export const FRONT_BLOCKS = 3;

// The sub pages, in reading order. Each links back to /singapore and on to the next; the last wraps.
export const PAGES = [
  { href: '/singapore/updates', label: 'Updates' },
  { href: '/singapore/story', label: 'My story' },
  { href: '/singapore/learn', label: 'Fun facts and questions' },
  { href: '/singapore/supporters', label: 'Supporters' },
  { href: '/singapore/trip', label: 'The trip' },
  { href: '/singapore/sources', label: 'Sources' },
];

export function subMetadata(label: string): Metadata {
  return { title: `${label} - Singapore Congress crowdfund - poidhz` };
}

// Where new support goes since December 27 (ORD-2626).
export const ZLZ = <a className="underline" href="https://trysparkz.com/c/zlz" target="_blank" rel="noopener">ZAO LearnZ Zoroastrianism</a>;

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

// The front page's photos come out of the story blocks, so each src, alt and the letter's date fix has one source.
const LETTER = STORY_BLOCKS.findIndex((b) => b.images?.some((i) => i.src.endsWith('/zyab-subsidy-letter.jpg')));
const LETTER_IMAGE = STORY_BLOCKS.at(LETTER)!.images![0];
const PHOTOS = STORY_BLOCKS.flatMap((b) => b.images ?? []).filter((i) => i !== LETTER_IMAGE);
const ARCHIVE = PHOTOS.filter((i) => i.src.startsWith('https://web.archive.org/'));
const HOUSE = PHOTOS.filter((i) => i.src.startsWith('/assets/singapore/'));
const PHOTO = 'aspect-[4/3] w-full rounded-lg border border-[var(--line)] text-xs';

// Every photo sits in a fixed 4:3 box, so a slow or missing archive.org image never moves the page.
export function FrontPhotos() {
  return (
    <div className="mt-4 max-w-2xl">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
        {ARCHIVE.map((im) => (
          <figure key={im.src} className="sm:col-span-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.src} alt={im.alt} width={400} height={300} loading="lazy" className={`${PHOTO} object-contain`} />
            <figcaption className="mt-1 text-sm text-[var(--muted)]">{im.alt}</figcaption>
          </figure>
        ))}
        {HOUSE.map((im, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={im.src} src={im.src} alt={im.alt} width={400} height={300} loading="lazy" className={`${PHOTO} object-cover sm:col-span-2 ${i === HOUSE.length - 1 ? 'col-span-2' : ''}`} />
        ))}
      </div>
      <div className="mt-2 flex items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={LETTER_IMAGE.src} alt={LETTER_IMAGE.alt} width={1179} height={1830} loading="lazy" className="h-auto w-28 shrink-0 rounded-lg border border-[var(--line)]" />
        <p className="text-sm text-[var(--muted)]">{STORY_BLOCKS.at(LETTER + 1)!.text}</p>
      </div>
    </div>
  );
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

export const day = (ymd: string) => new Date(`${ymd}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', dateStyle: 'medium' });

export function UpdateBody({ update: u }: { update: Update }) {
  return (
    <div className="max-w-2xl">
      {u.words.map((w) => <p key={w.slice(0, 40)} className="mt-3">{w}</p>)}
      {u.photos.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={p.src} src={p.src} alt={p.alt} width={p.width} height={p.height} loading="lazy" className="mt-3 h-auto w-full rounded-lg border border-[var(--line)]" />
      ))}
      {[u.video, ...u.links].map((l) => l && (
        <p key={l.href} className="mt-3">{l.href.startsWith('/') ? <Link className="underline" href={l.href}>{l.label}</Link> : <a className="underline" href={l.href} target="_blank" rel="noopener">{l.label}</a>}</p>
      ))}
    </div>
  );
}
