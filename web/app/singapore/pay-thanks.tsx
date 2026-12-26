'use client';
import { useEffect, useRef, useState } from 'react';

const COLORS = ['#DC2626', '#FACC15', '#FFFFFF'];
const PIECES = Array.from({ length: 24 }, (_, i) => ({ left: `${(i * 37) % 100}vw`, backgroundColor: COLORS[i % 3], animationDelay: `${(i % 6) * 80}ms` }));

// Wraps the pay buttons. The links are ordinary links and work without this script.
export function PayThanks({ children }: { children: React.ReactNode }) {
  const [tapped, setTapped] = useState(false);
  const [burst, setBurst] = useState(false);
  const armed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    // The pay page opens in a new tab or app, so play when the reader comes back.
    const play = () => {
      if (!armed.current || document.visibilityState !== 'visible') return;
      armed.current = false;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      setBurst(true);
      timer.current = setTimeout(() => setBurst(false), 2600);
    };
    document.addEventListener('visibilitychange', play);
    return () => { document.removeEventListener('visibilitychange', play); clearTimeout(timer.current); };
  }, []);

  const onClick = (e: React.MouseEvent) => {
    if (tapped || !(e.target as Element).closest('a[href]')) return;
    armed.current = true;
    setTapped(true);
  };

  return (
    <div onClick={onClick}>
      {children}
      <p role="status" className="mt-2 max-w-2xl font-semibold">{tapped ? 'Thank you for thinking of me. If you send support, your payment app will confirm it.' : ''}</p>
      {burst && <div aria-hidden="true" className="sg-confetti">{PIECES.map((style, i) => <span key={i} style={style} />)}</div>}
    </div>
  );
}
