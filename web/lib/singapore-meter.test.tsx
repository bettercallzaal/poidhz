import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { GoalReached } from '@/app/singapore/goal-reached';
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
    const banner = page.indexOf('{reached && <GoalReached />}');
    expect(banner).toBeGreaterThan(-1);
    expect(banner).toBeLessThan(page.indexOf('{PITCH}'));
    const optional = page.indexOf('{reached ? <p className="mt-2 max-w-2xl">{GOAL_REACHED_OPTIONAL}</p>');
    expect(optional).toBeGreaterThan(page.indexOf('<h2 id="back"'));
    expect(optional).toBeLessThan(page.indexOf('<PayThanks>'));
    expect(page).toContain('const reached = total >= GOAL_USD;');
  });
  it('goal reached: the banner says it loudly in Zaal\'s words, with the thanks before the optional line', () => {
    const out = renderToStaticMarkup(<GoalReached />).replace(/&#x27;/g, "'");
    expect(out).toMatch(/<h2[^>]*>Goal reached<\/h2>/);
    const said = out.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    expect(said).toContain("We reached our Singapore goal! Thank you for making this journey possible. No more donations are needed. If you'd still like to chip in, it'll help cover some of my meals in Singapore. I'm excited to share the journey with you guys!");
    // No figure, name or pay link in the banner: the total stays with the meter, the links with the pay buttons.
    expect(said).not.toMatch(/\$|\d/);
    expect(out).not.toContain('href=');
  });
  it('goal reached: the meter is labelled, and the page drops the appeal words', () => {
    expect(html(40)).toContain('Goal reached');
    expect(html(39.99)).not.toContain('Goal reached');
    const page = read('singapore/page.tsx');
    // The top Support button and the suggested amounts show only while under the goal; the pay section is renamed.
    expect(page).toContain('{!reached && <p className="mt-4"><a href="#back"');
    expect(page).toContain("{reached ? 'Optional support' : 'How to back'}");
    expect(page).toMatch(/\{reached \? <p[^>]*>\{GOAL_REACHED_OPTIONAL\}<\/p> : <p[^>]*>Give \$25/);
    expect(page).not.toContain('Support is still open');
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
