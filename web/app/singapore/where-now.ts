// The one line that says where things are now, so an old email still opens to the right words.
// Chosen by the date in Singapore.
export function whereNow(now: Date = new Date()): string {
  const ymd = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Singapore' });
  if (ymd <= '2026-12-25') return "I'm on my way to Singapore.";
  if (ymd <= '2026-12-27') return "I'm in Singapore.";
  if (ymd <= '2026-12-30') return "I'm at the World Zoroastrian Congress in Singapore this week.";
  return "The Congress is over. Thank you for supporting the trip.";
}
