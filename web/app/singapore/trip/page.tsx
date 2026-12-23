import { PageNav, subMetadata } from '../parts';

export const metadata = subMetadata('The trip and updates');

const START: [string, string, string][] = [
  ['Estimated travel cost', '$2,200', 'Flights already bought; this pays them back'],
  ['Set aside by me and my family', '$900', 'Not part of the goal'],
  ['Support before this fundraiser', '$200', 'Not part of the goal'],
  ['My POIDH seed', '$100', 'Not part of the goal; I fund it when I cast the bounty'],
  ['Goal, from the community', '$1,000', 'Counted as given; I cover the fees'],
];

export default function Trip() {
  return (
    <>
      <PageNav current="/singapore/trip" />
      <h1 className="mt-4 text-2xl font-bold tracking-tight">Where the trip stands</h1>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <tbody>
            {START.map(([item, amount, note]) => (
              <tr key={item} className="border-t border-[var(--line)] align-top">
                <td className="py-2 pr-3">{item}</td>
                <td className="py-2 pr-3 whitespace-nowrap font-semibold">{amount}</td>
                <td className="py-2 text-[var(--muted)]">{note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-8 text-xl font-semibold">Updates</h2>
      <p className="mt-2 max-w-2xl">While the fundraiser is open I&apos;ll update the total on this page each week. During the Congress I&apos;ll share as much content as I can, fueled by the questions people send me. I&apos;ll probably keep this open until even after the Congress, because I need the support to be able to take a trip like this.</p>
      <PageNav current="/singapore/trip" />
    </>
  );
}
