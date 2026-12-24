import type { Phase } from './types';

// WCAG 2.2 relative luminance. hex is #rrggbb.
function channel(hex: string, i: number): number {
  const n = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}

export function contrastRatio(fg: string, bg: string): number {
  const L = (hex: string) => 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
  const lighter = Math.max(L(fg), L(bg));
  const darker = Math.min(L(fg), L(bg));
  return (lighter + 0.05) / (darker + 0.05);
}

// Filled poidh red (#f15e5f) with white text is about 3.2:1, under AA for
// this small type. These pairs are the ones the status pills and the entry
// button actually paint, and each clears 4.5:1.
export const ACCENT_FILL = '#b42318';
export const ON_ACCENT_FILL = '#ffffff';

export const STATUS_TEXT: Record<Phase, string> = {
  open: 'Open',
  voting: 'Voting',
  'awaiting-pick': 'Closed, awaiting pick',
  won: 'Winner picked',
  canceled: 'Canceled',
  closed: 'Closed',
};

export const STATUS_PAIRS: Record<Phase, { fg: string; bg: string }> = {
  open: { fg: ON_ACCENT_FILL, bg: ACCENT_FILL },
  voting: { fg: '#ffffff', bg: '#7c2d12' },
  'awaiting-pick': { fg: '#3f2e00', bg: '#fff4d6' },
  won: { fg: '#064e3b', bg: '#d9fbe8' },
  canceled: { fg: '#7f1d1d', bg: '#fde8e8' },
  closed: { fg: '#1e293b', bg: '#e8eef5' },
};

// Count chips use the same AA pairs as the closed and awaiting pills.
export const COUNT_PAIR = STATUS_PAIRS.closed;
export const UNAVAILABLE_PAIR = STATUS_PAIRS['awaiting-pick'];
