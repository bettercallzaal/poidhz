import { CURIOUS, FUN_FACTS, FUN_FACTS_INTRO, INTERVIEW_INTRO, INTERVIEW_PARTS, WHAT_YOU_GET } from '../intro';
import { POIDH_BOUNTY_URL, QUESTION_URL } from '../links';
import { Button, Cited, PageNav, subMetadata } from '../parts';

export const metadata = subMetadata('Fun facts and questions');

export default function Learn() {
  return (
    <>
      <PageNav current="/singapore/learn" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Fun facts to get you asking</h1>
      <p className="mt-2 max-w-2xl"><Cited text={FUN_FACTS_INTRO} /></p>
      <ul className="mt-2 max-w-2xl list-disc pl-6">{FUN_FACTS.map((f) => <li key={f.slice(0, 40)} className="mt-1"><Cited text={f} /></li>)}</ul>
      <p className="mt-3 max-w-2xl"><Cited text={INTERVIEW_INTRO} /></p>
      <ul className="mt-1 max-w-2xl list-disc pl-6">{INTERVIEW_PARTS.map((x) => <li key={x.href}><a className="underline" href={x.href} target="_blank" rel="noopener">{x.label}</a></li>)}</ul>
      <p className="mt-3 max-w-2xl">{CURIOUS}</p>

      <h2 className="mt-8 text-xl font-semibold">What you get</h2>
      <p className="mt-2 max-w-2xl">{WHAT_YOU_GET}</p>
      {QUESTION_URL && <p className="mt-3"><Button href={QUESTION_URL}>Send a question</Button></p>}
      {POIDH_BOUNTY_URL && <p className="mt-3 max-w-2xl">If you have a suggestion, you can also comment it on the <a href={POIDH_BOUNTY_URL} target="_blank" rel="noopener">POIDH bounty</a>, and as long as it&apos;s reasonable I&apos;ll make sure to try and make it happen.</p>}
      <PageNav current="/singapore/learn" />
    </>
  );
}
