// Supporters of the Singapore Congress trip, shown on /singapore.
// First names and their own words only (Zaal 10:52 Dec 10, ORD-2058: full name only if they say yes),
// plus how they gave. Never an amount, a payment id, an email or a handle.
// Each row is here on Zaal's word (Agent orders ORD-2029, 2026-12-09, and ORD-2572, 2026-12-24). The words are copied
// as the supporter wrote them; a supporter who left no note has no words. Add rows by PR.

export type Supporter = {
  name: string;
  words?: string; // the supporter's own note, unedited
  via?: 'Venmo' | 'PayPal' | 'POIDH'; // how they gave, shown beside the name (Zaal 10:54 Dec 10)
};

export const SUPPORTERS_HEADING = 'Thank you to everyone who has supported me';

// Newest first.

export const SUPPORTERS: Supporter[] = [
  { name: 'Farokh', via: 'Venmo' },
  { name: 'Vishal', via: 'Venmo', words: 'Zoroastrian Congress - Singapore' },
  { name: 'Shiavax', via: 'Venmo', words: 'Best wishes Zaal, safe travels.' },
  { name: 'Kayanush', via: 'Venmo', words: 'WZC Travel to Singapore' },
  { name: 'Rashna', via: 'PayPal', words: 'Have a successful trip Zaal.' },
  { name: 'Persis', via: 'Venmo', words: 'Go spread Zoroastrianism!' },
  { name: 'Perhaad', via: 'Venmo', words: 'Travel' },
  { name: 'Aspi and Anaheet', via: 'PayPal', words: 'Thank you for representing our community, Zaal!' },
  { name: 'Kirina', via: 'Venmo', words: 'GL' },
  { name: 'Jimmy', via: 'Venmo', words: 'Congress Trip' },
  { name: 'Pria and Firoz', via: 'PayPal', words: 'Zaal, enjoyed reading about your experiences and plans. Enjoy the congress in Singapore.' },
  { name: 'Amol', via: 'PayPal', words: 'Good Luck Zaal! I am sure you will enlighten us all with wonderful news from the Congress.' },
  { name: 'Jamshed', via: 'Venmo' },
  { name: 'Yasmin', via: 'Venmo', words: 'Z Conf.' },
  { name: 'Teresa and Jangoo', via: 'PayPal', words: 'Best wishes for the Congress experience! Much love.' },
];
