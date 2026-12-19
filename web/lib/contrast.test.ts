import { describe, it, expect } from 'vitest';
import { ACCENT_FILL, COUNT_PAIR, ON_ACCENT_FILL, STATUS_PAIRS, UNAVAILABLE_PAIR, contrastRatio } from './contrast';
import type { Phase } from './types';

const PHASES: Phase[] = ['open', 'voting', 'awaiting-pick', 'won', 'canceled', 'closed'];

describe('status and entry colors', () => {
  it('every status pill clears WCAG AA for normal text', () => {
    for (const phase of PHASES) {
      const pair = STATUS_PAIRS[phase];
      expect(contrastRatio(pair.fg, pair.bg), phase).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('the entry button and the count chips clear WCAG AA', () => {
    expect(contrastRatio(ON_ACCENT_FILL, ACCENT_FILL)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(COUNT_PAIR.fg, COUNT_PAIR.bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(UNAVAILABLE_PAIR.fg, UNAVAILABLE_PAIR.bg)).toBeGreaterThanOrEqual(4.5);
  });

  it('the old filled brand red does not, which is why the button uses accent-fill', () => {
    expect(contrastRatio('#ffffff', '#f15e5f')).toBeLessThan(4.5);
  });
});
