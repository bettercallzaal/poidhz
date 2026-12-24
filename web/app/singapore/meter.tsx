// The support meter. Every word and number is plain text; the drawing repeats it and is hidden from screen readers.
// Inspired by CandyToyBox's design. No code copied.

const NAVY = '#0a0a20', YELLOW = '#FACC15';

export function Meter({ total, goal, sentence, children }: { total: number; goal: number; sentence: string; children?: React.ReactNode }) {
  const reached = total >= goal;
  const fill = Math.min(Math.max(total, 0), goal);
  return (
    <div className="mt-3 max-w-2xl border-2 border-white p-4 shadow-[6px_6px_0_#ffffff]" style={{ backgroundColor: NAVY }}>
      <p className="text-2xl font-bold">{sentence}</p>
      {reached && <p className="mt-1 font-semibold" style={{ color: YELLOW }}>We reached the goal. Thank you to everyone who supported me.</p>}
      {!reached && <p className="mt-1 font-semibold">Support is still open.</p>}
      <svg aria-hidden="true" focusable="false" viewBox={`0 0 ${goal} 10`} preserveAspectRatio="none" className="mt-3 block h-10 w-full border-2 border-white">
        <rect className="sg-grow-x" width={fill} height="10" fill={YELLOW} />
      </svg>
      {children}
    </div>
  );
}
