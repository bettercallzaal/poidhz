import type { Phase } from '@/lib/types';
import { STATUS_PAIRS, STATUS_TEXT } from '@/lib/contrast';

export function PhaseBadge({ phase }: { phase: Phase }) {
  const pair = STATUS_PAIRS[phase];
  return (
    <span
      aria-label={`Status: ${STATUS_TEXT[phase]}`}
      className="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold"
      style={{ backgroundColor: pair.bg, color: pair.fg }}
    >
      {STATUS_TEXT[phase]}
    </span>
  );
}
