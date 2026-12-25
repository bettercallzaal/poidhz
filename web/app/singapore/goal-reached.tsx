// Shown on the front page only once the counted total reaches the goal. Zaal's words of 25 Dec 2026, in two parts:
// the thanks is the loud part, the optional line stays plain and second. No amount is typed here.

export const GOAL_REACHED_THANKS = 'We reached our Singapore goal! Thank you for making this journey possible.';
export const GOAL_REACHED_OPTIONAL = "No more donations are needed. If you'd still like to chip in, it'll help cover some of my meals in Singapore.";
export const GOAL_REACHED_CLOSE = "I'm excited to share the journey with you guys!";

const NAVY = '#0a0a20', YELLOW = '#FACC15';

export function GoalReached() {
  return (
    <section aria-labelledby="goal-reached" className="mt-4 max-w-2xl border-2 border-white p-4 shadow-[6px_6px_0_#ffffff] sm:p-6" style={{ backgroundColor: YELLOW, color: NAVY }}>
      <h2 id="goal-reached" className="text-3xl font-black uppercase tracking-tight sm:text-5xl">Goal reached</h2>
      <p className="mt-2 text-xl font-bold sm:text-2xl">{GOAL_REACHED_THANKS}</p>
      <p className="mt-3">{GOAL_REACHED_OPTIONAL}</p>
      <p className="mt-3 font-semibold">{GOAL_REACHED_CLOSE}</p>
    </section>
  );
}
