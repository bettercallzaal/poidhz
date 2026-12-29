import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RECEIPTS, TRACKER_OPENED, UPDATED, totals, type Receipt } from '@/app/singapore/tracker';

const DIR = join(__dirname, '..', 'app', 'singapore');
const read = (file: string) => readFileSync(join(DIR, file), 'utf8').replace(/\r\n/g, '\n');
// Every source file under /singapore, sub pages included.
const sourceFiles = () => (readdirSync(DIR, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => f.replace(/\\/g, '/'));
const PAGE_FILES = ['page.tsx', 'updates/page.tsx', 'story/page.tsx', 'learn/page.tsx', 'supporters/page.tsx', 'trip/page.tsx', 'sources/page.tsx'];

describe('singapore tracker', () => {
  it('the live totals: $1,209 given ($757 Venmo, $452 PayPal), $13.52 PayPal fees, updated 24 Dec, goal reached', () => {
    const live = totals(RECEIPTS);
    expect(live.total).toBe(1209);
    expect(live.byChannel.venmo).toBe(757);
    expect(live.byChannel.paypal).toBe(452);
    expect(live.feeByChannel.venmo).toBe(0);
    expect(live.feeByChannel.paypal).toBe(13.52);
    expect(live.fees).toBe(13.52);
    expect(live.remaining).toBe(0);
    expect(live.updated).toBe('2026-12-24');
  });

  it('the public data holds only per-channel totals: one row per payment type, no single gift, no per-gift date', () => {
    const channels = RECEIPTS.map((r) => r.channel);
    expect(new Set(channels).size).toBe(channels.length);
    expect(RECEIPTS.length).toBeLessThanOrEqual(5);
    expect(RECEIPTS.every((r) => r.date === UPDATED)).toBe(true);
    const src = readFileSync(join(__dirname, '..', 'app', 'singapore', 'tracker.ts'), 'utf8');
    expect(src).not.toMatch(/community backer/);
    expect(src).not.toMatch(/date:\s*'2026-1[0-2]-\d\d'/);
  });

  it('an empty list reads $0, dated the day it opened', () => {
    const t = totals([]);
    expect(t.total).toBe(0);
    expect(t.remaining).toBe(1000);
    expect(t.updated).toBe(TRACKER_OPENED);
  });

  it('sums per channel and overall, dated by the newest receipt', () => {
    const rows: Receipt[] = [
      { date: '2026-11-03', channel: 'stripe', net_usd: 24.1, note: '' },
      { date: '2026-11-05', channel: 'paypal', net_usd: 48.3, note: '' },
      { date: '2026-11-04', channel: 'stripe', net_usd: 0.2, note: '' },
    ];
    const t = totals(rows);
    expect(t.byChannel.stripe).toBe(24.3);
    expect(t.byChannel.paypal).toBe(48.3);
    expect(t.byChannel.poidh).toBe(0);
    expect(t.total).toBe(72.6);
    expect(t.remaining).toBe(927.4);
    expect(t.updated).toBe('2026-11-05');
  });
});

describe('owner seed sits on top of the goal (misc item 260)', () => {
  it('a $100 owner seed is shown apart and leaves the full $1,000 for the community', () => {
    const t = totals([{ date: '2026-11-06', channel: 'poidh', net_usd: 100, note: 'owner seed', ownerSeed: true }]);
    expect(t.seed).toBe(100);
    expect(t.total).toBe(0);
    expect(t.byChannel.poidh).toBe(0);
    expect(t.remaining).toBe(1000);
    expect(t.updated).toBe('2026-11-06');
  });
  it('the START table adds up to the trip: 1,000 + 200 + 1,000 = 2,200, his seed folded into the family row (ORD-2572)', () => {
    const page = read('trip/page.tsx');
    const rows = [...page.matchAll(/\['([^']+)', '\$([\d,]+)', '[^']*'\]/g)].map((m) => [m[1], Number(m[2].replace(',', ''))] as const);
    const trip = rows.find(([k]) => k === 'Estimated travel cost')![1];
    const parts = rows.filter(([k]) => k !== 'Estimated travel cost').reduce((a, [, v]) => a + v, 0);
    expect(trip).toBe(2200);
    expect(parts).toBe(2200);
    expect(page).not.toContain('Community support, part of the goal');
    expect(page).not.toContain('My POIDH seed');
    expect(rows.find(([k]) => k === 'Set aside by me and my family')![1]).toBe(1000);
  });
});

describe('singapore page', () => {
  const src = read('page.tsx');
  it('renders a button only for a non-empty link and carries no placeholder text', () => {
    expect(src).toContain('.filter((b) => b.href)');
    expect(read('learn/page.tsx')).toContain('QUESTION_URL &&');
    expect(src).toContain('zaal.eth');
    expect(src).toContain('href={STRIPE_REQUEST_URL}');
    for (const f of [...PAGE_FILES, 'parts.tsx']) expect(read(f), f).not.toMatch(/coming soon|TODO|TBD|\[[A-Z ]+\]/i);
  });
});

describe('singapore story', () => {
  it('is plain voice: no dashes', async () => {
    const { STORY, STORY_HEADING } = await import('@/app/singapore/story');
    const all = [STORY_HEADING, ...STORY].join('\n');
    expect(STORY.length).toBeGreaterThan(0);
    expect(all).not.toMatch(/[\u2013\u2014]| - /);
  });
});

describe('singapore story blocks (bounty v19b order and words)', () => {
  const page = read('page.tsx');
  it('is plain voice and names no family member', async () => {
    const { PITCH, STORY_BLOCKS, FUN_FACTS, FUN_FACTS_INTRO } = await import('@/app/singapore/intro');
    const all = [PITCH, ...STORY_BLOCKS.map((b) => b.text), FUN_FACTS_INTRO, ...FUN_FACTS].join('\n');
    expect(all).not.toMatch(/[‒-―]| - /);
    expect(FUN_FACTS).toHaveLength(6);
  });
  it('opens with the v19b hook up to "here\'s how I got here", then tells the story in time order, and ends on the ask', async () => {
    const { STORY_BLOCKS } = await import('@/app/singapore/intro');
    expect(STORY_BLOCKS[0].text.startsWith("I've been a Zoroastrian priest since I was 12.")).toBe(true);
    expect(STORY_BLOCKS[1].text).toContain('to help cover my travel');
    expect(STORY_BLOCKS[2].text.startsWith('Back this bounty and send me your questions')).toBe(true);
    expect(STORY_BLOCKS[3].text).toBe("And as always, POIDH (pics or it didn't happen), so here's how I got here.");
    expect(STORY_BLOCKS[4].text.startsWith("I'm Zaal.")).toBe(true);
    expect(STORY_BLOCKS.at(-1)!.text).toContain("I'd love that.");
    const order = ['Before I became a priest, I had my Navjote', "Pluralism Project's page", 'Becoming a priest started years before India', "Here's my Navar", 'Zoroastrian kid at Catholic school', 'That 2016 college essay opened with', 'Congress in New York', 'congress in London', 'house warming jashan in my own home', 'Which brings me to Singapore', 'full subsidy from ZYAB', 'flights were around $2k'];
    const idx = order.map((k) => STORY_BLOCKS.findIndex((b) => b.text.includes(k)));
    for (let i = 1; i < idx.length; i++) expect(idx[i]).toBeGreaterThan(idx[i - 1]);
  });
  it('carries the money facts, item 259 wording, and his 6 Nov answers', async () => {
    const { STORY_BLOCKS } = await import('@/app/singapore/intro');
    const all = STORY_BLOCKS.map((b) => b.text).join(' ');
    for (const k of ['28 to 30 December 2026', 'covers my hotel, registration and meals, but not the flight', 'The flights were around $2k, and this fundraiser helped pay them back.', 'the extra hotel night the day before', 'death penalty', 'my version of art', 'The ZAO', 'first $100 on POIDH myself']) expect(all).toContain(k);
    expect(all).not.toContain('shuffl');
    expect(read('trip/page.tsx')).toContain("'Flights already bought; support up to December 26 helped pay them back'");
  });
  it('photos: two archive images, three house warming photos and the subsidy letter, all present', async () => {
    const { STORY_BLOCKS } = await import('@/app/singapore/intro');
    const imgs = STORY_BLOCKS.flatMap((b) => b.images ?? []);
    expect(imgs.filter((i) => i.src.startsWith('https://web.archive.org/'))).toHaveLength(2);
    const local = imgs.filter((i) => i.src.startsWith('/assets/singapore/'));
    expect(local.map((i) => i.src).sort()).toEqual(['/assets/singapore/housewarming-1.jpg', '/assets/singapore/housewarming-2.jpg', '/assets/singapore/housewarming-3.jpg', '/assets/singapore/zyab-subsidy-letter.jpg']);
    for (const i of local) expect(readFileSync(join(__dirname, '../..', i.src)).length).toBeGreaterThan(100000);
  });
  it('the front page shows every story photo once, in order, the first two captioned and the letter last with its date fix', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { FrontPhotos } = await import('@/app/singapore/parts');
    const html = renderToStaticMarkup(FrontPhotos());
const { STORY_BLOCKS } = await import('@/app/singapore/intro');
    const imgs = [...html.matchAll(/<img [^>]*>/g)].map((m) => m[0]);
    const srcs = imgs.map((t) => t.match(/src="([^"]+)"/)![1].replaceAll('&amp;', '&'));
    expect(srcs).toEqual(STORY_BLOCKS.flatMap((b) => b.images ?? []).map((i) => i.src));
    expect(srcs.map((x) => x.match(/navjote|Dec20|housewarming-\d|zyab/)?.[0])).toEqual(['navjote', 'Dec20', 'housewarming-1', 'housewarming-2', 'housewarming-3', 'zyab']);
    // A reserved box for each, so a slow or missing image never moves the page.
    for (const t of imgs) expect(t).toMatch(/(?=.* width="\d+")(?=.* height="\d+")(?=.*loading="lazy")(?=.* alt="[^"]+")/);
    expect([...html.matchAll(/<figcaption[^>]*>([^<]+)</g)].map((m) => m[1])).toEqual(['My Navjote', 'My Navar, 20 December 2010']);
    expect(html).toContain('The hotel dates should read 27 to 31 December 2026');
    expect(page.match(/<FrontPhotos \/>/g)).toHaveLength(1);
    expect(page.match(/<Blocks /g)).toHaveLength(1);
  });
  it('the headline says the community helped', () => {
    expect(page).toContain('>My community helped me get to the World Zoroastrian Congress</h1>');
  });
  it('his articles are listed once, newest first, between the story and the newest update', async () => {
    const { ARTICLES } = await import('@/app/singapore/articles');
    const dates = ARTICLES.map((a) => a.date);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(new Set(ARTICLES.map((a) => a.href)).size).toBe(ARTICLES.length);
    for (const a of ARTICLES) {
      expect(a.date).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.href).toMatch(/^https:\/\/paragraph\.com\/@thezao\//);
    }
    expect(page.match(/ARTICLES\.map/g)).toHaveLength(1);
    expect(page.indexOf('>My articles<')).toBeGreaterThan(page.indexOf('<FrontPhotos'));
    expect(page.indexOf('>My articles<')).toBeLessThan(page.indexOf('<UpdateBody'));
  });
  it('How to back sits under Given so far, before Where the trip stands, with the POIDH placeholder', () => {
    const raised = page.indexOf('>Given so far<'), back = page.indexOf('>How to back<'), links = page.indexOf('{PAGES.map');
    // Zaal, 25 Dec: the story and photos come first, then the newest update, then support.
    expect(raised).toBeGreaterThan(page.indexOf('<UpdateBody'));
    expect(page.indexOf('<Blocks')).toBeGreaterThan(page.indexOf('{PITCH}'));
    expect(page.indexOf('<FrontPhotos')).toBeGreaterThan(page.indexOf('<Blocks'));
    expect(page.indexOf('<FrontPhotos')).toBeLessThan(page.indexOf('<UpdateBody'));
    // A support link stays near the top, and lands on How to back.
    expect(page.indexOf('href="#back"')).toBeLessThan(page.indexOf('<Blocks'));
    expect(page).toContain('<h2 id="back"');
    expect(raised).toBeLessThan(back);
    // Where the trip stands is its own page now, reached from the links below How to back.
    expect(back).toBeLessThan(links);
    expect(page).not.toContain('>Where the trip stands<');
    expect(read('trip/page.tsx')).toContain('>Where the trip stands<');
    expect(page).toContain('{!POIDH_BOUNTY_URL && <p className="mt-3 max-w-2xl">The POIDH bounty link goes here when it is live.</p>}');
  });
  it('the story section keeps only what the main story does not tell', async () => {
    const { STORY } = await import('@/app/singapore/story');
    expect(STORY).toHaveLength(3);
  });
});

// Family-names guard (misc item 261). The names live only in a gitignored local file, one per line,
// so this public repo never lists them. Without the file the check is skipped, and says so loudly.
const NAMES_FILE = join(__dirname, '..', '.private-names.txt');
const privateNames = existsSync(NAMES_FILE)
  ? readFileSync(NAMES_FILE, 'utf8').split('\n').map((l) => l.trim()).filter(Boolean)
  : [];
if (privateNames.length === 0) console.warn(`SKIPPED family-names guard: ${NAMES_FILE} is absent or empty, so /singapore was NOT checked for family names.`);

describe.skipIf(privateNames.length === 0)('singapore names no family member (private list)', () => {
  it('no name from the private list appears in any /singapore source file', () => {
    for (const f of sourceFiles()) {
      const text = read(f);
      for (const n of privateNames) expect(text.includes(n), `${f} contains a private name`).toBe(false);
    }
  });
  it('the private list is not tracked by git', () => {
    expect(readFileSync(join(__dirname, '..', '.gitignore'), 'utf8')).toContain('/.private-names.txt');
  });
});

describe('singapore v15c (items 263 to 265)', () => {
  it('makes no fixed content promise anywhere on the page', () => {
    for (const f of sourceFiles()) expect(read(f), f).not.toMatch(/dispatch|livestream|one recap/i);
  });
  it('carries his essay paragraphs, the explained terms, the corrections, and the interview links', async () => {
    const m = await import('@/app/singapore/intro');
    const all = m.STORY_BLOCKS.map((b) => b.text).join(' ');
    for (const k of ['one of the first Zoroastrian priests born and brought up in our Boston community', '24 days at a Zoroastrian temple in Mumbai', 'humata, hukhta, hvarshta', 'daena, also means conscience', 'with my fiance and her family there with us', 'my mom was vice president and later president', 'Iranian Zoroastrians are the ones who stayed', 'as much content as I can from the Congress, fueled by the questions', 'including the Vakhshoori Foundation']) expect(all).toContain(k);
    const letter = m.STORY_BLOCKS.findIndex((b) => b.images?.some((i) => i.src.endsWith('zyab-subsidy-letter.jpg')));
    expect(m.STORY_BLOCKS[letter + 1].text).toBe('The hotel dates should read 27 to 31 December 2026, five nights. ZYAB corrected this after sending.');
    expect(m.INTERVIEW_PARTS.map((p) => p.label)).toEqual(['Part 1', 'Part 2', 'Part 3']);
    for (const p of m.INTERVIEW_PARTS) expect(p.href).toMatch(/^https:\/\/projectinterfaith\.blogspot\.com\/2014\//);
    expect(m.WHAT_YOU_GET).toContain('I have your questions with me');
    expect(m.WHAT_YOU_GET).not.toContain('poidhz.com');
  });
});

describe('singapore v15d (item 266)', () => {
  it('the scholarships paragraph sits directly before New York 2022', async () => {
    const { STORY_BLOCKS } = await import('@/app/singapore/intro');
    const i = STORY_BLOCKS.findIndex((b) => b.text.startsWith('My Zoroastrian community backed me in college too.'));
    expect(i).toBeGreaterThan(-1);
    expect(STORY_BLOCKS[i + 1].text.startsWith('Then in 2022 I went to the World Zoroastrian Congress in New York.')).toBe(true);
  });
});

describe('singapore v16 (item 267)', () => {
  it('carries his picks and his own past writing, quoted', async () => {
    const { STORY_BLOCKS, FUN_FACTS } = await import('@/app/singapore/intro');
    const all = [...STORY_BLOCKS.map((b) => b.text), ...FUN_FACTS].join(' ');
    for (const k of ['Priesthood runs in families', 'pocket of merit', 'one for each of the 72 chapters of the Yasna', 'In America the two streams come back together', 'That 2016 college essay opened with', 'needs to be known about more in the US']) expect(all).toContain(k);
    expect(FUN_FACTS.join(' ')).toMatch(/sugar/i);
  });
});

describe('singapore v17g (items 268 to 275)', () => {
  it('matches the v17g wording, puts each photo after its line, and drops the old president wording', async () => {
    const { STORY_BLOCKS } = await import('@/app/singapore/intro');
    const all = STORY_BLOCKS.map((b) => b.text).join(' ');
    expect(all).not.toContain("she's the president now");
    expect(all).not.toContain('In 6th grade I went to India for a month to become a mobed');
    const nav = STORY_BLOCKS.find((b) => b.text.startsWith("Here's my Navar"))!;
    expect(nav.images?.[0].src).toContain('zagba.org/Dec20.JPG');
    const plu = STORY_BLOCKS.find((b) => b.text.includes("Pluralism Project's page"))!;
    expect(plu.link?.href).toBe('https://pluralism.org/zoroastrianism');
    expect(plu.images?.[0].alt).toBe('My Navjote');
    for (const b of STORY_BLOCKS) expect(b.text).not.toMatch(/https?:/);
  });
});

describe('singapore v19b, the cast text (items 279 to 297)', () => {
  it('links the live bounty 1536, seeds 0.045 ETH, and carries his episode quotes and the sources', async () => {
    const links = await import('@/app/singapore/links');
    expect(links.POIDH_BOUNTY_URL).toBe('https://poidh.xyz/base/bounty/1536');
    expect(links.POIDH_BOUNTY_ID).toBe(1536);
    expect(links.POIDH_SEED_ETH).toBe(0.045);
    expect(links.POIDH_LAST_KNOWN).toMatchObject({ eth: 0.070588, date: '2026-12-24' });
    const m = await import('@/app/singapore/intro');
    const all = m.STORY_BLOCKS.map((b) => b.text).join(' ');
    for (const k of ['one of the first monotheistic religions [1]', 'I could count on two or three hands', 'Very similar to a crypto event, ironically enough', 'onboarded through a religion', 'We just learned more about each other']) expect(all).toContain(k);
    expect(all).not.toContain('100k to 200k');
    expect(m.INTERVIEW_INTRO).toContain("We don't have a pope or any central figure");
    expect(m.SOURCES.map((s) => s.text.match(/^\[(\d+)\]/)?.[1]).filter(Boolean)).toEqual(['1', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14']);
    expect(m.SOURCES.find((s) => s.text.startsWith('[11]'))!.text).toContain('Antia, Kersey H.');
    const cited = new Set([...all.matchAll(/\[(\d+)\]/g)].map((x) => x[1]));
    for (const n of cited) expect(m.SOURCES.some((s) => s.text.startsWith(`[${n}]`)), `[${n}] has a source`).toBe(true);
  });
});

describe('singapore supporters (ORD-2029)', () => {
  const src = readFileSync(join(__dirname, '..', 'app', 'singapore', 'supporters.ts'), 'utf8');
  const page = read('supporters/page.tsx');
  it('lists each supporter once, by name, with their own words or none', async () => {
    const { SUPPORTERS } = await import('@/app/singapore/supporters');
    expect(SUPPORTERS).toHaveLength(15);
    expect(new Set(SUPPORTERS.map((s) => s.name)).size).toBe(SUPPORTERS.length);
    for (const s of SUPPORTERS) {
      expect(s.name.trim()).toBe(s.name);
      expect(s.name.length).toBeGreaterThan(0);
      if (s.via !== undefined) expect(['Venmo', 'PayPal', 'POIDH']).toContain(s.via);
      if (s.words !== undefined) expect(s.words.trim().length).toBeGreaterThan(0);
    }
    expect(SUPPORTERS.find((s) => s.name === 'Jamshed')?.words).toBeUndefined();
  });
  it('renders every row, and a row without a payment app shows only the name and words', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const { SUPPORTERS } = await import('@/app/singapore/supporters');
    const { default: Page } = await import('@/app/singapore/supporters/page');
    const rows = renderToStaticMarkup(Page()).match(/<li .*?<\/li>/g)!;
    expect(rows).toHaveLength(SUPPORTERS.length);
    SUPPORTERS.forEach((s, i) => {
      if (s.via) expect(rows[i]).toContain(` via ${s.via}<`);
      else expect(rows[i]).not.toMatch(/ via |undefined|Venmo|PayPal|POIDH/);
    });
  });
  it('carries no amount: no dollar sign, currency word or digit in any name or note', async () => {
    const { SUPPORTERS } = await import('@/app/singapore/supporters');
    for (const s of SUPPORTERS) {
      const text = `${s.name} ${s.words ?? ''}`;
      expect(text, s.name).not.toMatch(/[$0-9]|usd|dollar|eth\b/i);
    }
    expect(src).not.toMatch(/\$\s?\d|net_usd|amount:/);
  });
  it('sits after How to back and before Where the trip stands, and only when there is someone to thank', async () => {
    const { PAGES } = await import('@/app/singapore/parts');
    const front = read('page.tsx');
    expect(front.indexOf('>How to back<')).toBeLessThan(front.indexOf('{PAGES.map'));
    const at = (href: string) => PAGES.findIndex((p) => p.href === href);
    expect(at('/singapore/supporters')).toBeGreaterThan(-1);
    expect(at('/singapore/supporters')).toBeLessThan(at('/singapore/trip'));
    expect(page).toContain('{SUPPORTERS_HEADING}');
    expect(page).toContain('{SUPPORTERS.length > 0 && (');
  });
});

describe('singapore transparency (ORD-2058)', () => {
  it('counts Venmo as its own channel and sums each channel fee apart from what was given', () => {
    const t = totals([
      { date: '2026-11-03', channel: 'venmo', net_usd: 50, fee_usd: 0, note: 'fixture' },
      { date: '2026-11-03', channel: 'paypal', net_usd: 40, fee_usd: 1.89, note: 'fixture' },
      { date: '2026-11-04', channel: 'paypal', net_usd: 10, fee_usd: 0.84, note: 'fixture' },
    ]);
    expect(t.byChannel.venmo).toBe(50);
    expect(t.byChannel.paypal).toBe(50);
    expect(t.total).toBe(100);
    expect(t.feeByChannel.paypal).toBe(2.73);
    expect(t.fees).toBe(2.73);
    expect(t.updated).toBe('2026-11-04');
  });
  it('uses support wording: no raise language and no percentages on the page', async () => {
    for (const f of [...PAGE_FILES, 'parts.tsx', 'intro.ts', 'supporters.ts']) {
      const text = read(f);
      expect(text, f).not.toMatch(/\brais(e|ed|ing)\b/i);
      expect(text, f).not.toMatch(/\d\s?%|percent/i);
    }
  });
});

describe('singapore split into pages (ORD-2532)', () => {
  it('has a page for every link, and each sub page carries the nav back and on', async () => {
    const { PAGES } = await import('@/app/singapore/parts');
    expect(PAGES.map((p) => `${p.href.replace('/singapore/', '')}/page.tsx`)).toEqual(PAGE_FILES.slice(1));
    for (const p of PAGES) expect(read(`${p.href.replace('/singapore/', '')}/page.tsx`)).toContain(`<PageNav current="${p.href}" />`);
    expect(read('parts.tsx')).toContain('href="/singapore">');
    expect(read('parts.tsx')).toContain('href={next.href}');
  });
  it('the front page and the story page split the story blocks with none lost or repeated', async () => {
    const { FRONT_BLOCKS } = await import('@/app/singapore/parts');
    const { STORY_BLOCKS } = await import('@/app/singapore/intro');
    expect(FRONT_BLOCKS).toBe(3);
    expect(read('page.tsx')).toContain('STORY_BLOCKS.slice(0, FRONT_BLOCKS)');
    expect(read('story/page.tsx')).toContain('STORY_BLOCKS.slice(FRONT_BLOCKS)');
    expect(STORY_BLOCKS[FRONT_BLOCKS].text).toContain("here's how I got here");
  });
  it('the POIDH line sits directly under the pay buttons, then the not tax-deductible line', () => {
    expect(read('page.tsx')).toMatch(/\{b\.label\}<\/Button>\)\}<\/div>\}\n\s*<p[^>]*>The POIDH bounty is the original trip bounty\. Money added there still goes to my travel\.<\/p>\n\s*<p[^>]*>This is personal support\. Contributions are not tax-deductible\.<\/p>/);
  });
});
