// The support meter. Every word and number is plain text; the drawing repeats it and is hidden from screen readers.
// The look follows the ZABAL badge and gift button in Candy's build (CandyToyBox/Zaal-s-Birthday). No code copied.
export type Look = 'bar' | 'gift';

const NAVY = '#0a0a20', YELLOW = '#FACC15', RED = '#DC2626';

export function Meter({ total, goal, sentence, look = 'bar', children }: { total: number; goal: number; sentence: string; look?: Look; children?: React.ReactNode }) {
  const reached = total >= goal;
  const fill = Math.min(Math.max(total, 0), goal);
  return (
    <div className="mt-3 max-w-2xl border-2 border-white p-4 shadow-[6px_6px_0_#ffffff]" style={{ backgroundColor: NAVY }}>
      <p className="text-2xl font-bold">{sentence}</p>
      {reached && <p className="mt-1 font-semibold" style={{ color: YELLOW }}>We reached the goal. Thank you to everyone who supported me.</p>}
      {look === 'bar' ? (
        <svg aria-hidden="true" focusable="false" viewBox={`0 0 ${goal} 10`} preserveAspectRatio="none" className="mt-3 block h-10 w-full border-2 border-white">
          <rect className="sg-grow-x" width={fill} height="10" fill={YELLOW} />
        </svg>
      ) : (
        <svg aria-hidden="true" focusable="false" viewBox="0 0 200 200" className="mx-auto mt-3 block h-44 w-44">
          <svg x="20" y="60" width="160" height="130" viewBox={`0 0 10 ${goal}`} preserveAspectRatio="none">
            <rect className="sg-grow-y" y={goal - fill} width="10" height={fill} fill={YELLOW} />
          </svg>
          <path d="M100 60V190M20 125H180" stroke={RED} strokeWidth="14" />
          <path d="M100 58C60 58 50 14 78 18C94 20 100 42 100 58C100 42 106 20 122 18C150 14 140 58 100 58Z" fill={RED} stroke="#fff" strokeWidth="4" />
          <rect x="20" y="60" width="160" height="130" fill="none" stroke="#fff" strokeWidth="4" />
        </svg>
      )}
      {children}
      <p className="mt-3 text-xs">Design by <a href="https://github.com/CandyToyBox" target="_blank" rel="noopener">Samantha &apos;Candy&apos;, CandyToyBox</a></p>
    </div>
  );
}
