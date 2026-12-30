// "Closes Tue Dec 29, 9 AM Eastern" is written in the bounty's own text and nowhere else, so
// a bounty with no record here read as Open long after it stopped taking entries. The year is
// not written: it is the first such date after the bounty was made. No match is null.
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function closingFrom(description: string, createdAt: string | null | undefined): string | null {
  const made = createdAt ? new Date(createdAt).getTime() : NaN;
  const m = /\bCloses\s+(?:[A-Z][a-z]+,?\s+)?([A-Z][a-z]{2,8})\.?\s+(\d{1,2})\b[^\n]*?(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s+Eastern/.exec(description);
  if (!m || Number.isNaN(made)) return null;
  const month = MONTHS.indexOf(m[1].slice(0, 3).toLowerCase());
  if (month < 0) return null;
  const hour = (Number(m[3]) % 12) + (m[5] === 'PM' ? 12 : 0);
  const first = new Date(made).getUTCFullYear();
  for (const year of [first, first + 1]) {
    const utc = Date.UTC(year, month, Number(m[2]), hour, Number(m[4] ?? 0));
    const there = new Date(`${new Date(utc).toLocaleString('en-US', { timeZone: 'America/New_York', hourCycle: 'h23' })} UTC`).getTime();
    const at = utc + (utc - there);
    if (at >= made) return new Date(at).toISOString();
  }
  return null;
}

export function timeLeft(closesAt: string, now: Date): string | null {
  const s = (new Date(closesAt).getTime() - now.getTime()) / 1000;
  if (s <= 0) return null;
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600);
  if (d) return `${d} day${d === 1 ? '' : 's'} left`;
  return h ? `${h} hour${h === 1 ? '' : 's'} left` : 'Under an hour left';
}
