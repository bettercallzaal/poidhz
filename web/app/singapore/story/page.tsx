import { STORY_BLOCKS } from '../intro';
import { STORY, STORY_HEADING } from '../story';
import { Blocks, Cited, FRONT_BLOCKS, PageNav, subMetadata } from '../parts';

export const metadata = subMetadata('My story');

export default function Story() {
  return (
    <>
      <PageNav current="/singapore/story" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">My story</h1>
      <Blocks blocks={STORY_BLOCKS.slice(FRONT_BLOCKS)} />

      <h2 className="mt-8 text-xl font-semibold">{STORY_HEADING}</h2>
      {STORY.map((p) => <p key={p.slice(0, 40)} className="mt-3 max-w-2xl"><Cited text={p} /></p>)}
      <PageNav current="/singapore/story" />
    </>
  );
}
