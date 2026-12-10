// Supporters of the Singapore Congress trip, shown on /singapore.
// Names and their own words only: never an amount, a payment id, an email or a handle.
// Each row is here on Zaal's word (Agent orders ORD-2029, 2026-12-09). The words are copied
// as the supporter wrote them; a supporter who left no note has no words. Add rows by PR.

export type Supporter = {
  name: string;
  words?: string; // the supporter's own note, unedited
};

export const SUPPORTERS_HEADING = 'Thank you to these supporters';

export const SUPPORTERS: Supporter[] = [
  { name: 'Yasmin Bhumgara', words: 'Z Conf.' },
  { name: 'Kirina Sirohi', words: 'GL' },
  { name: 'Jimmy Daruwala', words: 'Congress Trip' },
  { name: 'Perhaad Mistry', words: 'Travel' },
  { name: 'Jamshed Dubash' },
  { name: 'Aspi and Anaheet Gazder', words: 'Thank you for representing our community, Zaal!' },
  { name: 'Pria Sarma and Firoz Antia', words: 'Zaal, enjoyed reading about your experiences and plans. Enjoy the congress in Singapore.' },
  { name: 'Amol Mandalaywala', words: 'Good Luck Zaal! I am sure you will enlighten us all with wonderful news from the Congress.' },
  { name: 'Teresa Nakra and Jangoo Kaka', words: 'Best wishes for the Congress experience! Much love.' },
];
