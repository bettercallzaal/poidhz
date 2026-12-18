import { describe, it, expect } from 'vitest';
import { countFromList, poidhBountyUrl, preferCount, verifiedCount } from './entries';

describe('verified entry counts', () => {
  it('accepts zero and rejects anything that is not a whole count', () => {
    expect(verifiedCount(0)).toBe(true);
    expect(verifiedCount(39)).toBe(true);
    expect(verifiedCount(null)).toBe(false);
    expect(verifiedCount(undefined)).toBe(false);
    expect(verifiedCount(-1)).toBe(false);
    expect(verifiedCount(1.5)).toBe(false);
    expect(verifiedCount(Number.NaN)).toBe(false);
  });

  it('uses a numeric list count, including a verified zero', () => {
    expect(countFromList({ claims: 39, has_claims: true })).toBe(39);
    expect(countFromList({ claims: 0, has_claims: true })).toBe(0);
  });

  it('does not turn an explicit failed read into zero', () => {
    expect(countFromList({ claims: null, has_claims: false })).toBeNull();
    expect(countFromList({ claims: null, has_claims: true })).toBeNull();
    expect(countFromList({ claims: 1.5, has_claims: false })).toBeNull();
  });

  it('legacy rows with only the boolean keep a verified zero and an unknown positive', () => {
    expect(countFromList({ has_claims: false })).toBe(0);
    expect(countFromList({ has_claims: true })).toBeNull();
    expect(countFromList({})).toBeNull();
  });

  it('prefers a live count and never substitutes zero for a failed read', () => {
    expect(preferCount(16, null)).toBe(16);
    expect(preferCount(0, null)).toBe(0);
    expect(preferCount(null, 12)).toBe(12);
    expect(preferCount(null, null)).toBeNull();
    expect(preferCount(undefined, undefined)).toBeNull();
    expect(preferCount(0, 12)).toBe(0);
  });

  it('links a bounty to its poidh page', () => {
    expect(poidhBountyUrl({ url: 'https://poidh.xyz/base/bounty/1588', bounty_id: 1588 })).toBe('https://poidh.xyz/base/bounty/1588');
    expect(poidhBountyUrl({ bounty_id: 1536 })).toBe('https://poidh.xyz/base/bounty/1536');
    expect(poidhBountyUrl({})).toBeNull();
  });
});
