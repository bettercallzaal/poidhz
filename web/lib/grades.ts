// First grades from an AI agent, one file per bounty: data/grades/<bounty id>.json.
// To add the section to another bounty, add its file and run scripts/build-grade-pages.py.

export type Grade = {
  claim: number;
  // Other claims that hold the same video. They share this grade.
  also?: number[];
  title: string;
  // null means nobody could watch it yet, and `reason` says why.
  grade: number | null;
  reason?: string;
  works?: string;
  next: string;
};

export type Grades = {
  bounty_id: number;
  bounty_url: string;
  graded_on: string;
  watched_by: string;
  graded_by: string;
  entries: Grade[];
};

export const GRADES_TITLE = 'First grades, by an AI agent';
export const GRADES_LINE = "These are first grades from an AI agent. They aren't Zaal's pick, and they don't decide who wins. Zaal and the people who funded the bounty decide that.";
export const GRADES_ASK = 'Want more feedback? Tell Zaal where to send it';

export const gradeText = (g: Grade) => (g.grade === null ? 'Not graded yet' : `${g.grade} out of 10`);
export const claimText = (g: Grade) => (g.also?.length ? `Claims ${[g.claim, ...g.also].join(' and ')}` : `Claim ${g.claim}`);

// Always claim number order, whatever order the file is in, so the list never reads as a ranking.
export function gradesFrom(raw: Grades | null, bountyId: number): Grades | null {
  if (!raw || raw.bounty_id !== bountyId || !Array.isArray(raw.entries) || !raw.entries.length) return null;
  // A file of the wrong shape shows no section. It must never break the bounty page.
  if (raw.entries.some((e) => typeof e?.claim !== 'number' || (e.also !== undefined && !Array.isArray(e.also)))) return null;
  return { ...raw, entries: [...raw.entries].sort((a, b) => a.claim - b.claim) };
}
