import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

// Renders the page itself, with no network, and moves the goal so both sides of it are tested.
const set = vi.hoisted(() => ({ goal: 1 }));
vi.mock('@/lib/singapore-updates', () => ({ loadUpdates: async () => [] }));
vi.mock('@/lib/poidh-pot', async (original) => ({ ...(await original<typeof import('@/lib/poidh-pot')>()), loadPot: async () => null }));
vi.mock('@/app/singapore/tracker', async (original) => {
  const real = await original<typeof import('@/app/singapore/tracker')>();
  return { ...real, get GOAL_USD() { return set.goal; } };
});

const REACHED = 1;
const NOT_REACHED = 1_000_000;
const ZLZ = /<a [^>]*href="https:\/\/trysparkz\.com\/c\/zlz"[^>]*>ZAO Learns Zoroastrianism<\/a>/;
const page = async (goal: number) => {
  set.goal = goal;
  const { default: Singapore } = await import('@/app/singapore/page');
  return renderToStaticMarkup(await Singapore());
};
const paragraphs = (html: string) => [...html.matchAll(/<p[ >].*?<\/p>/g)].map((m) => m[0]);
const text = (html: string) => html.replace(/<[^>]*>/g, '').replaceAll('&#x27;', "'");
const NOW = 'Any more support now goes to ZAO Learns Zoroastrianism.';

describe('singapore support wording (ORD-2626)', () => {
  beforeEach(() => { set.goal = REACHED; });
  it('both thank-you lines link to ZAO Learns Zoroastrianism, and show only once the goal is reached', async () => {
    const lines = paragraphs(await page(REACHED)).filter((p) => p.includes('We reached the'));
    expect(lines).toHaveLength(2);
    for (const l of lines) {
      expect(l).toMatch(ZLZ);
      expect(l.replace(/<[^>]*>/g, '')).toBe('We reached the $1 goal. Thank you. Any more support now goes to ZAO Learns Zoroastrianism.');
    }
    expect(await page(NOT_REACHED)).not.toContain('We reached the');
  });
  it('the POIDH line shows once, after the pay buttons, with the POIDH button kept', async () => {
    const html = await page(REACHED);
    const line = 'The POIDH bounty is the original trip bounty. Money added there still goes to my travel.';
    expect(html.split(line)).toHaveLength(2);
    expect(html).toMatch(/<a href="https:\/\/poidh\.xyz\/base\/bounty\/1536"[^>]*>Back my travel on POIDH<\/a><\/div>/);
    expect(html).not.toContain('Back the POIDH bounty');
    expect(html.indexOf(line)).toBeGreaterThan(html.indexOf('Back my travel on POIDH'));
  });
  it('what it goes to links to ZAO Learns Zoroastrianism whether or not the goal is reached', async () => {
    for (const goal of [REACHED, NOT_REACHED]) {
      const p = paragraphs(await page(goal)).find((x) => x.includes('Your support helped pay back my flights.'));
      expect(p).toMatch(ZLZ);
      expect(text(p!)).toBe('Your support helped pay back my flights. My family and I are covering the rest of the trip. From December 27, any more support goes to ZAO Learns Zoroastrianism. It pays for bounties that help me share this content out. See the full table');
    }
  });
  it('the page description, used by search and link previews, says the goal is reached and where support goes', async () => {
    const { metadata } = await import('@/app/singapore/page');
    expect(metadata.description).toBe(`Zaal's community helped him get to the 13th World Zoroastrian Congress in Singapore as a youth delegate. The $1,000 goal is reached. ${NOW}`);
  });
  it('the line right above the Support button invites people to learn, and the dated update keeps the old words', async () => {
    const html = await page(REACHED);
    expect(html).toMatch(/<p[^>]*>Come learn about Zoroastrianism with me\.<\/p><p[^>]*><a href="#back"[^>]*>Support<\/a><\/p>/);
    expect(html).not.toContain('Help me bring my story onchain through POIDH.');
    const update = readFileSync(join(__dirname, '../../data/singapore-updates/2026-11-06-01-help-me-get-to-singapore.json'), 'utf8');
    expect(update).toContain('"Help me bring my story onchain through POIDH."');
  });
  it('the trip page flights row says support up to December 26 helped pay them back', async () => {
    const { default: Trip } = await import('@/app/singapore/trip/page');
    const html = renderToStaticMarkup(Trip());
    expect(html).toContain('>Flights already bought; support up to December 26 helped pay them back</td>');
    expect(html).not.toContain('this pays them back');
  });
  it('the trip page ends on where support goes now', async () => {
    const { default: Trip } = await import('@/app/singapore/trip/page');
    const html = renderToStaticMarkup(Trip());
    const last = paragraphs(html).at(-1)!;
    expect(last).toMatch(ZLZ);
    expect(text(last)).toMatch(/ fueled by the questions people send me\. Any more support now goes to ZAO Learns Zoroastrianism\.$/);
    expect(html).not.toContain('keep this open');
  });
  it('the story page says the fundraiser helped pay back the flights', async () => {
    const { default: Story } = await import('@/app/singapore/story/page');
    const html = text(renderToStaticMarkup(Story()));
    expect(html).toContain('The flights were around $2k, and this fundraiser helped pay them back. My family and friends are covering');
    expect(html).not.toContain('helps pay them back');
  });
  it('the Stripe email goes to the same address, with the new subject', async () => {
    const { STRIPE_REQUEST_URL } = await import('@/app/singapore/links');
    const url = new URL(STRIPE_REQUEST_URL);
    expect(url.protocol + url.pathname).toBe('mailto:zaal@thezao.com');
    expect([...url.searchParams]).toEqual([['subject', 'Stripe link to support ZAO Learns Zoroastrianism']]);
    expect(await page(REACHED)).toContain(`href="${STRIPE_REQUEST_URL}"`);
  });
});
