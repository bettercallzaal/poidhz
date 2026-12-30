import { resolvePic } from '@/lib/claim-pic';

// An entrant writes the record, so the address in it is theirs to choose. This answers only
// when a page asks for a picture: opened as a link it would send people anywhere.
export async function GET(req: Request, { params }: { params: Promise<{ cid: string }> }) {
  const dest = req.headers.get('sec-fetch-dest');
  const to = dest && dest !== 'image' ? null : await resolvePic((await params).cid);
  if (!to) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=60', Vary: 'Sec-Fetch-Dest' } });
  return new Response(null, {
    status: 302,
    headers: { Location: to, 'Cache-Control': 'public, max-age=86400, s-maxage=604800', Vary: 'Sec-Fetch-Dest' },
  });
}
