import { describe, expect, it } from 'vitest';
import { whereNow } from '@/app/singapore/where-now';

const at = (iso: string) => whereNow(new Date(iso));

describe('singapore where-now line', () => {
  it('says on my way through 25 Dec, Singapore time', () => {
    expect(at('2026-12-24T12:00:00-05:00')).toBe("I'm on my way to Singapore.");
    expect(at('2026-12-25T23:59:00+08:00')).toContain('on my way');
  });
  it('says in Singapore on 26 and 27 Dec, Singapore time', () => {
    expect(at('2026-12-26T00:00:00+08:00')).toBe("I'm in Singapore.");
    expect(at('2026-12-27T23:59:00+08:00')).toBe("I'm in Singapore.");
  });
  it('says at the Congress from 28 to 30 Dec, Singapore time', () => {
    expect(at('2026-12-28T00:00:00+08:00')).toContain('this week');
    expect(at('2026-12-30T23:59:00+08:00')).toContain('this week');
  });
  it('says it is over from 31 Dec, and still says so in February', () => {
    expect(at('2026-12-31T00:00:00+08:00')).toContain('The Congress is over');
    expect(at('2027-02-10T12:00:00Z')).toContain('The Congress is over');
  });
});
