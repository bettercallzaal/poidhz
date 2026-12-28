import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { FirstGrades } from '@/components/FirstGrades';
import { gradesFrom, GRADES_ASK, GRADES_LINE, GRADES_TITLE, type Grades } from './grades';

vi.mock('server-only', () => ({}));

const file: Grades = {
  bounty_id: 9, bounty_url: 'https://poidh.xyz/base/bounty/9', graded_on: '2026-12-28', watched_by: 'Model A', graded_by: 'Model B',
  entries: [
    { claim: 30, title: 'Third', grade: 9, works: 'w3', next: 'n3' },
    { claim: 10, also: [11], title: 'First', grade: 5.5, works: 'w1', next: 'n1' },
    { claim: 20, title: 'Second', grade: null, reason: 'No video link in the claim.', next: 'n2' },
  ],
};
const show = (g: Grades | null) => renderToStaticMarkup(createElement(FirstGrades, { grades: g }));

describe('first grades', () => {
  it('shows nothing for a bounty with no grades', () => {
    expect(gradesFrom(null, 9)).toBeNull();
    expect(gradesFrom(file, 8)).toBeNull();
    expect(show(null)).toBe('');
  });

  it('lists by claim number, not by grade', () => {
    expect(gradesFrom(file, 9)!.entries.map((e) => e.claim)).toEqual([10, 20, 30]);
  });

  it('says whose grades they are, names the models and links to poidh', () => {
    const html = show(gradesFrom(file, 9)).replaceAll('&#x27;', "'");
    for (const s of [GRADES_TITLE, GRADES_LINE, GRADES_ASK, 'Model A', 'Model B', file.bounty_url, '/feedback/9']) expect(html).toContain(s);
  });

  it('shows one entry for two claims, and why an entry has no grade', () => {
    const html = show(gradesFrom(file, 9));
    expect(html).toContain('Claims 10 and 11');
    expect(html).toContain('5.5 out of 10');
    expect(html).toContain('Not graded yet');
    expect(html).toContain('No video link in the claim.');
  });

  it('bounty 1637 has 11427 and 11428 as one entry', async () => {
    const raw = JSON.parse(await readFile(join(process.cwd(), '..', 'data', 'grades', '1637.json'), 'utf8'));
    const g = gradesFrom(raw, 1637)!;
    expect(g.entries.find((e) => e.claim === 11427)?.also).toEqual([11428]);
    expect(g.entries.some((e) => e.claim === 11428)).toBe(false);
    expect(raw.entries).toEqual(g.entries);
  });

  it('a file of the wrong shape shows no section', () => {
    for (const bad of [{ ...file, entries: {} }, { ...file, entries: [{ ...file.entries[0], also: 7 }] }, { ...file, entries: [null] }]) {
      expect(gradesFrom(bad as never, 9)).toBeNull();
    }
  });

  it('a bounty with no grades file still loads, without the section', async () => {
    const { loadGrades } = await import('./load');
    expect(await loadGrades(999999)).toBeNull();
  });
});
