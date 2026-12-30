// poidh's `uri` for a claim is often not a picture. It is an IPFS address of a small JSON
// record, and the picture is that record's `image` field. Used as an <img src> it shows
// nothing (measured 2026-12-30: 87 pictures on /gallery). So an IPFS address goes through
// /api/pic/<cid>, which reads the record and sends the browser on to the picture.
const GATEWAY = 'https://beige-impossible-dragon-883.mypinata.cloud/ipfs/';
const CID = /^(?:Qm[1-9A-HJ-NP-Za-km-z]{44}|baf[a-z2-7]{50,70})$/;
const BARE = /^(?:ipfs:\/\/|https:\/\/[^/]+\/ipfs\/)([A-Za-z0-9]+)\/?$/;

export function picSrc(url: string | null): string | null {
  const cid = url ? BARE.exec(url)?.[1] : null;
  return cid && CID.test(cid) ? `/api/pic/${cid}` : url;
}

/** Where the picture for this address really is, or null. Only our one gateway is ever fetched. */
export async function resolvePic(cid: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  if (!CID.test(cid)) return null;
  try {
    const r = await fetchImpl(GATEWAY + cid, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    if (!(r.headers.get('content-type') ?? '').includes('json')) {
      await r.body?.cancel();
      return GATEWAY + cid;
    }
    const image = ((await r.json()) as { image?: unknown } | null)?.image;
    if (typeof image !== 'string') return null;
    if (image.startsWith('ipfs://')) return GATEWAY + image.slice(7).replace(/^ipfs\//, '');
    return new URL(image).protocol === 'https:' ? image : null;
  } catch {
    return null;
  }
}
