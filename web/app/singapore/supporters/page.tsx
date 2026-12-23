import { SUPPORTERS, SUPPORTERS_HEADING } from '../supporters';
import { PageNav, subMetadata } from '../parts';

export const metadata = subMetadata('Supporters');

export default function Supporters() {
  return (
    <>
      <PageNav current="/singapore/supporters" />
      {SUPPORTERS.length > 0 && (
        <>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">{SUPPORTERS_HEADING}</h1>
          <ul className="mt-3 max-w-2xl">
            {SUPPORTERS.map((s) => (
              <li key={s.name} className="mt-2 border-t border-[var(--line)] pt-2">
                <span className="font-semibold">{s.name}</span>{s.via && <span className="text-sm text-[var(--muted)]"> via {s.via}</span>}
                {s.words && <span className="block text-[var(--muted)]">&ldquo;{s.words}&rdquo;</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      <PageNav current="/singapore/supporters" />
    </>
  );
}
