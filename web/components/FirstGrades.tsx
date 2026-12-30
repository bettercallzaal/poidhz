import { claimText, gradeText, GRADES_ASK, GRADES_LINE, GRADES_TITLE, type Grades } from '@/lib/grades';

export function FirstGrades({ grades }: { grades: Grades | null }) {
  if (!grades) return null;
  return (
    <section aria-labelledby="first-grades" className="mt-10">
      <h2 id="first-grades" className="text-xl font-semibold">{GRADES_TITLE}</h2>
      <p className="mt-2 max-w-prose">{GRADES_LINE}</p>
      <p className="mt-2 text-sm text-[var(--muted)]">Watched in full by {grades.watched_by}. Graded by {grades.graded_by}. Listed by claim number, not by grade.</p>
      <p className="mt-2"><a href={grades.bounty_url} target="_blank" rel="noopener">{GRADES_ASK}</a></p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {grades.entries.map((g) => (
          <li key={g.claim} className="rounded-lg border border-[var(--line)] p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-sm text-[var(--muted)]">{claimText(g)}</span>
              <span className="font-semibold">{gradeText(g)}</span>
            </div>
            <h3 className="mt-1 font-medium [overflow-wrap:anywhere]">{g.title}</h3>
            {g.reason && <p className="mt-2 text-sm">{g.reason}</p>}
            {g.works && <p className="mt-2 text-sm"><strong>What works:</strong> {g.works}</p>}
            <p className="mt-2 text-sm"><strong>Try next:</strong> {g.next}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm"><a href={`/feedback/${grades.bounty_id}`}>Open these grades on their own page</a></p>
    </section>
  );
}
