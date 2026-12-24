import { describe, it, expect, vi, afterEach } from 'vitest';
import { loadAll } from './load';
import { forgetFailures } from './entry-counts';

vi.mock('server-only', () => ({}));
// loadAll reads the synced copies under public/data. These stand in for them.
vi.mock('node:fs/promises', () => {
  const files: Record<string, unknown> = {
    'rounds-live.json': { generated_at: '2026-01-01T00:00:00Z', rounds: [] },
    'claims.json': { bounties: [] },
    'zao-bounties.json': { ours: [{ id: 1588, title: 't', issuer: '0xabc', amount_eth: null, created_at: null, status: 'open', has_claims: true, url: 'u' }] },
    'leaderboard.json': [],
  };
  const readFile = async (path: string) => JSON.stringify(files[String(path).split(/[\\/]/).pop()!]);
  const readdir = async () => [];
  return { readFile, readdir, default: { readFile, readdir } };
});

afterEach(() => { vi.unstubAllGlobals(); forgetFailures(); });

describe('loadAll', () => {
  it('fills the counts the list file does not have', async () => {
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => [{ result: { data: { json: { items: [{}, {}, {}], nextCursor: null } } } }] }));
    const { rounds } = await loadAll();
    expect(rounds.find((r) => r.bounty_id === 1588)?.claims).toBe(3);
  });
});
