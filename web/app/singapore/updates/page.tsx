import Link from 'next/link';
import { loadUpdates } from '@/lib/singapore-updates';
import { PageNav, day, subMetadata } from '../parts';

export const dynamic = 'force-static';
export const metadata = subMetadata('Updates');

export default async function Updates() {
  const updates = await loadUpdates();
  return (
    <>
      <PageNav current="/singapore/updates" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Updates</h1>
      <ul className="mt-3 max-w-2xl">
        {updates.map((u) => (
          <li key={u.slug} className="mt-3 rounded-lg border border-[var(--line)] p-4">
            <h2 className="text-lg font-semibold"><Link className="underline" href={`/singapore/updates/${u.slug}`}>{u.title}</Link></h2>
            <p className="text-sm"><time dateTime={u.date}>{day(u.date)}</time></p>
            <p className="mt-2">{u.words.at(0)}</p>
          </li>
        ))}
      </ul>
      <PageNav current="/singapore/updates" />
    </>
  );
}
