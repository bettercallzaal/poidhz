import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { Meter } from '@/app/singapore/meter';
import { PayThanks } from '@/app/singapore/pay-thanks';

const html = (total: number) => renderToStaticMarkup(<Meter total={total} goal={40} sentence="THE SENTENCE" />);
const read = (f: string) => readFileSync(join(__dirname, '..', 'app', f), 'utf8');

describe('singapore support meter', () => {
  it('draws the total against the goal, and never past it or below zero', () => {
    expect(html(30)).toContain('width="30"');
    expect(html(55)).toContain('width="40"');
    expect(html(-5)).toContain('width="0"');
  });
  it('says the sentence in text, and hides the drawing from screen readers', () => {
    expect(html(30)).toContain('THE SENTENCE');
    expect(html(30)).toContain('<svg aria-hidden="true"');
  });
  it('says support is still open only while under the goal', () => {
    expect(html(39.99)).toContain('Support is still open.');
    expect(html(40)).not.toContain('Support is still open.');
  });
  it('credits CandyToyBox in one line at the bottom, not by the meter', () => {
    const page = read('singapore/page.tsx');
    expect(page.indexOf('Meter inspired by')).toBeGreaterThan(page.indexOf('>Read more<'));
    expect(page).toContain('href="https://candycookz.com/"');
    expect(html(30)).not.toContain('CandyToyBox');
  });
  it('leaves the thank-you to the front page, which says it near the top and by the pay buttons, only once reached', () => {
    expect(html(40)).not.toContain('We reached');
    const page = read('singapore/page.tsx');
    const lines = [...page.matchAll(/\{reached && <p[^>]*>We reached the/g)].map((m) => m.index);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toBeLessThan(page.indexOf('<Meter'));
    expect(lines[1]).toBeGreaterThan(page.indexOf('>How to back<'));
    expect(lines[1]).toBeLessThan(page.indexOf('<PayThanks>'));
    expect(page).toContain('const reached = total >= GOAL_USD;');
  });
  it('shows no percentage', () => { for (const n of [0, 30, 40]) expect(html(n)).not.toMatch(/%|percent/i); });
  it('the front page passes the computed total and the shared goal, and no typed number', () => {
    expect(read('singapore/page.tsx')).toContain('<Meter total={total} goal={GOAL_USD}');
  });
  it('the pay links are there without scripts, and the thank-you line starts empty and never says paid', () => {
    const out = renderToStaticMarkup(<PayThanks><a href="https://example.com">Pay</a></PayThanks>);
    expect(out).toContain('<a href="https://example.com">Pay</a>');
    expect(out).toMatch(/role="status"[^>]*><\/p>/);
    expect(read('singapore/pay-thanks.tsx')).not.toMatch(/received|went through|payment complete|thank you for your (gift|support|payment)/i);
  });
  it('motion lives only inside the no-preference block', () => {
    const css = read('globals.css');
    const at = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    expect(at).toBeGreaterThan(-1);
    expect(css.slice(0, at)).not.toMatch(/animation:/);
  });
});
