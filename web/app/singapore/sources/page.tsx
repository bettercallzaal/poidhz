import { SOURCES, SOURCES_NOTE } from '../intro';
import { PageNav, subMetadata } from '../parts';

export const metadata = subMetadata('Sources');

// "[3] Panthaki ..." is the entry for mark [3]; the "[1] to [4]" heading row is not an entry.
const anchor = (text: string) => {
  const n = text.match(/^\[(\d+)\] (?!to )/)?.[1];
  return n ? `s${n}` : undefined;
};

export default function Sources() {
  return (
    <>
      <PageNav current="/singapore/sources" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Sources</h1>
      <p className="mt-2 max-w-2xl text-sm">{SOURCES_NOTE}</p>
      <ul className="mt-2 max-w-2xl text-sm">{SOURCES.map((s) => <li key={s.text.slice(0, 24)} id={anchor(s.text)} className="mt-1 scroll-mt-4 target:font-semibold">{s.text}{s.href && <> <a className="underline break-all" href={s.href} target="_blank" rel="noopener">{s.href}</a></>}</li>)}</ul>
      <PageNav current="/singapore/sources" />
    </>
  );
}
