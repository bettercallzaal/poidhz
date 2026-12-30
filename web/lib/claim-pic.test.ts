import { describe, it, expect, vi } from 'vitest';
import { picSrc, resolvePic } from './claim-pic';
import { GET } from '@/app/api/pic/[cid]/route';

const CID = 'QmNPmi3dAv6nY7ibc2USqBs3sD52M7zH32X8soNZk4kX9c';
const answer = (body: unknown, type = 'application/json') =>
  vi.fn().mockResolvedValue(new Response(type.includes('json') ? JSON.stringify(body) : 'x', { headers: { 'content-type': type } })) as any;

describe('picSrc', () => {
  it('sends a bare IPFS address through the lookup and leaves the rest alone', () => {
    expect(picSrc(`https://beige-impossible-dragon-883.mypinata.cloud/ipfs/${CID}`)).toBe(`/api/pic/${CID}`);
    expect(picSrc(`ipfs://${CID}`)).toBe(`/api/pic/${CID}`);
    for (const u of ['https://i.example/a.png', `https://ipfs.io/ipfs/${CID}/a.png`, null]) expect(picSrc(u)).toBe(u);
  });
});

describe('resolvePic', () => {
  it('reads the picture out of the record', async () => {
    expect(await resolvePic(CID, answer({ image: 'https://i.example/a.png' }))).toBe('https://i.example/a.png');
    expect(await resolvePic(CID, answer({ image: `ipfs://${CID}` }))).toMatch(new RegExp(`^https://.*/ipfs/${CID}$`));
  });
  it('keeps an address that already is a picture', async () => {
    expect(await resolvePic(CID, answer(null, 'image/png'))).toMatch(new RegExp(`/ipfs/${CID}$`));
  });
  it('gives nothing for a bad address, a record with no picture, or a picture that is not https', async () => {
    const f = answer({ image: 'x' });
    expect(await resolvePic('../../etc', f)).toBeNull();
    expect(f).not.toHaveBeenCalled();
    for (const r of [null, {}, { image: 7 }, { image: 'http://i.example/a.png' }, { image: 'javascript:alert(1)' }]) {
      expect(await resolvePic(CID, answer(r))).toBeNull();
    }
  });
});

describe('GET /api/pic', () => {
  it('will not send someone who opens it as a link anywhere', async () => {
    const r = await GET(new Request('https://poidhz.com/api/pic/x', { headers: { 'sec-fetch-dest': 'document' } }), { params: Promise.resolve({ cid: CID }) });
    expect(r.status).toBe(404);
  });
});
