import { describe, it, expect, vi } from 'vitest';
import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { BoardItem } from '@/components/BountySections';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children?: ReactNode }) => createElement('a', { href, ...rest }, children),
}));

const { BountySections } = await import('@/components/BountySections');

const items: BoardItem[] = [
  { r: { round: '#1588', bounty_id: 1588, title: 'Best idea for DJ ZAO and $DJZAO', bounty_title: 'Best idea for DJ ZAO and $DJZAO', url: 'https://poidh.xyz/base/bounty/1588', status: 'OPEN', claims: 39, amount_eth: 0.0035, created_at: '2026-12-09T21:12:13+00:00' }, phase: 'open' },
  { r: { round: '#1568', bounty_id: 1568, title: 'Design the Zoostr logo. Best one wins.', url: 'https://poidh.xyz/base/bounty/1568', status: 'CLOSED', claims: 62, amount_eth: 0.0127, created_at: '2026-11-26T01:22:39+00:00' }, phase: 'closed' },
  { r: { round: '#9', bounty_id: 9, title: 'Count not read', url: 'https://poidh.xyz/base/bounty/9', status: 'OPEN', claims: null, amount_eth: 0.01, created_at: '2026-12-01T00:00:00+00:00' }, phase: 'open' },
  { r: { round: '#8', bounty_id: 8, title: 'Nobody yet', url: 'https://poidh.xyz/base/bounty/8', status: 'OPEN', claims: 0, amount_eth: 0.01, created_at: '2026-12-02T00:00:00+00:00' }, phase: 'open' },
  { r: { round: '8', bounty_id: 1460, title: 'ZAOstock Round 8', url: 'https://poidh.xyz/base/bounty/1460', status: 'WINNER SET', claims: 12, amount_usd: 32.04, created_at: '2026-10-01T15:30:11+00:00', winner: { claim_id: 1, handle: 'assay', wallet: '0x1' } }, phase: 'won' },
];

const html = renderToStaticMarkup(createElement(BountySections, { items }));
const mobile = html.slice(html.indexOf('data-board="mobile"'), html.indexOf('data-board="desktop"'));
const desktop = html.slice(html.indexOf('data-board="desktop"'));

describe('bounty board rendering', () => {
  it('prints an authoritative count and a verified zero', () => {
    expect(html).toContain('39 entries');
    expect(html).toContain('0 entries');
    expect(desktop).toContain('>39<');
    expect(desktop).toContain('>0<');
  });

  it('does not substitute 0 or UNKNOWN when the count was not read', () => {
    expect(html).toContain('aria-label="Entry count unavailable"');
    expect(html).toContain('>Unavailable<');
    expect(html).not.toContain('UNKNOWN');
    const card = mobile.slice(mobile.indexOf('Count not read') - 200, mobile.indexOf('Count not read') + 400);
    expect(card).toContain('Unavailable');
    expect(card).not.toContain('0 entries');
    expect(card).not.toContain('UNKNOWN');
  });

  it('names status and only offers the entry CTA on bounties that can be entered', () => {
    expect(html).toContain('aria-label="Status: Open"');
    expect(html).toContain('aria-label="Status: Closed"');
    expect(html).toContain('aria-label="Status: Winner picked"');
    expect(html).toContain('aria-label="Enter bounty 1588, Best idea for DJ ZAO and $DJZAO, on poidh"');
    expect(html).toContain('href="https://poidh.xyz/base/bounty/1588"');
    expect(html).not.toContain('Enter bounty 1568');
    expect(html).not.toContain('Enter bounty 1460');
    expect(html).toContain('aria-label="View bounty 1568, Design the Zoostr logo. Best one wins., on poidh"');
    expect(html).toContain('won by @assay');
  });

  it('renders cards below sm and a table from sm up, without a horizontal scroller', () => {
    expect(mobile).toContain('sm:hidden');
    expect(mobile).toContain('Best idea for DJ ZAO and $DJZAO');
    expect(mobile).toContain('Enter bounty 1588');
    expect(desktop).toContain('hidden max-w-full sm:block');
    expect(desktop).toContain('<table');
    expect(desktop).toContain('Best idea for DJ ZAO and $DJZAO');
    expect(html).not.toContain('overflow-x-auto');
  });
});
