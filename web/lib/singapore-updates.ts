// Trip updates shown on /singapore and /singapore/updates. One update is one JSON file.
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

export type UpdatePhoto = { src: string; alt: string; width: number; height: number };
export type UpdateLink = { href: string; label: string };
export type Update = { slug: string; title: string; date: string; words: string[]; photos: UpdatePhoto[]; video?: UpdateLink; links: UpdateLink[] };

// public/data is copied from the repo's data folder by scripts/sync.mjs, and next.config.ts ships it with the functions.
const DIR = join(process.cwd(), 'public', 'data', 'singapore-updates');
const FILE = /^(\d{4}-\d{2}-\d{2})-\d{2}-[a-z0-9]+(-[a-z0-9]+)*\.json$/;
const text = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;
const link = (v: unknown): v is UpdateLink => {
  const l = v as UpdateLink;
  return !!l && text(l.label) && text(l.href) && (/^https:\/\//.test(l.href) || /^\/singapore(\/|#|$)/.test(l.href));
};

/** One update from its file name and text. Throws, naming the file, on anything wrong. */
export function parseUpdate(file: string, raw: string): Update {
  const bad = (why: string): never => { throw new Error(`singapore update ${file}: ${why}`); };
  const day = file.match(FILE)?.[1] ?? bad('name must be YYYY-MM-DD-NN-short-title.json');
  const u = JSON.parse(raw);
  if (u.date !== day) bad('date must match the file name');
  if (!text(u.title)) bad('title is missing');
  if (!Array.isArray(u.words) || u.words.length === 0 || !u.words.every(text)) bad('words must be a list of paragraphs');
  const photos: UpdatePhoto[] = u.photos ?? [];
  for (const p of photos) if (!/^\/assets\/singapore\/updates\/[a-z0-9-]+\/[a-z0-9-]+\.jpg$/.test(p.src) || !text(p.alt) || !(p.width > 0) || !(p.height > 0)) bad('a photo needs src, alt, width and height');
  if (u.video !== undefined && !link(u.video)) bad('video needs href and label');
  const links: UpdateLink[] = u.links ?? [];
  if (!links.every(link)) bad('each link needs href and label');
  return { slug: file.replace(/\.json$/, ''), title: u.title, date: u.date, words: u.words, photos, video: u.video, links };
}

/** Every update, newest first. The name starts with the day and a two digit count, so name order is time order. */
export async function loadUpdates(dir: string = DIR): Promise<Update[]> {
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort().reverse();
  return Promise.all(files.map(async (f) => parseUpdate(f, await readFile(join(dir, f), 'utf8'))));
}
