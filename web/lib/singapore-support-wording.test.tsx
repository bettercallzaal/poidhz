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
    expect(html).toContain('Back the POIDH bounty</a></div>');
    expect(html.indexOf(line)).toBeGreaterThan(html.indexOf('Back the POIDH bounty'));
  });
  it('what it goes to links to ZAO Learns Zoroastrianism whether or not the goal is reached', async () => {
    for (const goal of [REACHED, NOT_REACHED]) {
      const p = paragraphs(await page(goal)).find((x) => x.includes('Your support helped pay back my flights.'));
      expect(p).toMatch(ZLZ);
    }
  });
});
