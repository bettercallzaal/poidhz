import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadUpdates, parseUpdate } from './singapore-updates';

const ROOT = join(__dirname, '..', '..');
const DIR = join(ROOT, 'data', 'singapore-updates');
const good = { title: 'T', date: '2026-12-28', words: ['One.'] };
const parse = (over: object, file = '2026-12-28-01-first-day.json') => parseUpdate(file, JSON.stringify({ ...good, ...over }));

// The only dollar figures an update may carry: the public goal, and the public total said against it.
const stripPublicFigures = (s: string) => s.replace(/about \$\d{1,3}(,\d{3})* of the \$1,000 goal/g, '').replace(/\$1,000\b/g, '');

describe('singapore updates', () => {
  it('every real update parses, newest first, with a page address of its own', async () => {
    const all = await loadUpdates(DIR);
    expect(all.length).toBeGreaterThan(1);
    const slugs = all.map((u) => u.slug);
    expect(slugs).toEqual([...slugs].sort().reverse());
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toContain('2026-11-06-01-help-me-get-to-singapore');
    expect(slugs).toContain('2026-12-24-01-on-our-way');
  });
  it('plain voice, no amount but the public total and goal, no percentage, no raise or investment words', async () => {
    for (const u of await loadUpdates(DIR)) {
      const words = [u.title, ...u.words, ...u.photos.map((p) => p.alt), ...u.links.map((l) => l.label), u.video?.label ?? ''].join('\n');
      expect(stripPublicFigures(words), u.slug).not.toMatch(/[\u2012-\u2015]| - |[$%]|percent|\brais(e|ed|ing)\b|invest|sent me|dispatch|livestream|one recap/i);
    }
  });
  it('the dollar allowance does not let a single gift through', () => {
    expect(stripPublicFigures('about $900 of the $1,000 goal')).not.toContain('$');
    expect(stripPublicFigures('a supporter gave $50')).toContain('$');
    expect(stripPublicFigures('about $50 from a supporter')).toContain('$');
  });
  it('every photo exists, is under 500 KB, and carries no EXIF, so no location', async () => {
    for (const p of (await loadUpdates(DIR)).flatMap((u) => u.photos)) {
      const file = join(ROOT, p.src);
      expect(existsSync(file), p.src).toBe(true);
      const bytes = readFileSync(file);
      expect(bytes.length, p.src).toBeLessThan(500_000);
      expect(bytes.includes('Exif\0\0'), `${p.src} still has EXIF`).toBe(false);
    }
  });
  it('refuses a bad file and names it', () => {
    expect(parse({}).slug).toBe('2026-12-28-01-first-day');
    expect(() => parse({ date: '2026-12-29' })).toThrow('2026-12-28-01-first-day.json');
    expect(() => parse({}, 'First day.json')).toThrow('name must be');
    expect(() => parse({ words: [] })).toThrow('words');
    expect(() => parse({ photos: [{ src: '/assets/singapore/updates/x/1.jpg' }] })).toThrow('photo');
    expect(() => parse({ links: [{ href: 'javascript:alert(1)', label: 'x' }] })).toThrow('link');
  });
});
