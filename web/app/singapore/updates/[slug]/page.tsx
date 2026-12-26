import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { loadUpdates } from '@/lib/singapore-updates';
import { PageNav, UpdateBody, day } from '../../parts';

export const dynamic = 'force-static';
export const dynamicParams = false;
const SITE = 'https://poidhz.com';

type Props = { params: Promise<{ slug: string }> };
const find = async (slug: string) => (await loadUpdates()).find((u) => u.slug === slug);

export async function generateStaticParams() {
  return (await loadUpdates()).map((u) => ({ slug: u.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const u = await find((await params).slug);
  if (!u) return {};
  const url = `${SITE}/singapore/updates/${u.slug}`;
  const description = u.words.at(0)?.slice(0, 200);
  const photo = u.photos.at(0);
  return {
    title: `${u.title} - Zaal in Singapore - poidhz`,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'article', title: u.title, description, url, publishedTime: u.date, ...(photo && { images: [{ url: SITE + photo.src, width: photo.width, height: photo.height, alt: photo.alt }] }) },
    twitter: { card: photo ? 'summary_large_image' : 'summary', title: u.title, description },
  };
}

export default async function UpdatePage({ params }: Props) {
  const u = await find((await params).slug);
  if (!u) notFound();
  return (
    <>
      <PageNav current="/singapore/updates" />
      <article>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">{u.title}</h1>
        <p className="mt-1 text-sm"><time dateTime={u.date}>{day(u.date)}</time></p>
        <UpdateBody update={u} />
      </article>
      <p className="mt-6"><Link className="underline" href="/singapore/updates">All updates</Link></p>
      <PageNav current="/singapore/updates" />
    </>
  );
}
