/**
 * The routing simulator: guest messages go to one of three desks. The model
 * of a real host reads the descriptions; here a desk matches when its
 * description shares a word with the message. Pure.
 */

import { nextSeed, pickIndex } from '@/lib/course/k8s/sims/random';

export type Desk = 'kitchen' | 'bookings' | 'orders';
export type Descriptions = 'specific' | 'vague';

export const DESKS: readonly Desk[] = ['kitchen', 'bookings', 'orders'];

export const DESCRIPTIONS: Readonly<Record<Descriptions, Readonly<Record<Desk, string>>>> = {
  specific: {
    kitchen:
      'dishes, ingredients, vegetarian and vegan options, allergens, wine, opening hours, cancellation policy, cancel fees',
    bookings: 'tables, availability, booking, reservation, party size',
    orders: 'delivery orders, driver location, late or cold food, refunds',
  },
  vague: {
    kitchen: 'helps guests',
    bookings: "helps with guests' plans",
    orders: 'helps with problems',
  },
};

export interface GuestMessage {
  text: string;
  /** The desk that can answer it. */
  desk: Desk;
}

export const MESSAGES: readonly GuestMessage[] = [
  { text: 'Is the risotto vegetarian?', desk: 'kitchen' },
  { text: 'Table for 4 on Friday?', desk: 'bookings' },
  { text: 'My order OR-5002 is cold', desk: 'orders' },
  { text: 'What wine goes with the hake?', desk: 'kitchen' },
  { text: 'Can I cancel for free?', desk: 'kitchen' },
  { text: 'Where is the driver?', desk: 'orders' },
];

export interface RouteEntry {
  text: string;
  path: string;
  desk: Desk;
  wanted: Desk;
  guessed: boolean;
}

export interface RouterState {
  descriptions: Descriptions;
  /** The desk that has the guest now, or null while Basil has them. */
  holder: Desk | null;
  right: number;
  total: number;
  /** The newest message first. */
  log: readonly RouteEntry[];
  seed: number;
}

const LOG_KEPT = 6;
/** Short words, and "with", say nothing about a desk. */
const MIN_WORD = 4;
const FILLER = 'with';

export function startRouter(descriptions: Descriptions, seed = 7): RouterState {
  return { descriptions, holder: null, right: 0, total: 0, log: [], seed };
}

/** How many words of the message the description of a desk shares. */
export function deskScore(descriptions: Descriptions, desk: Desk, text: string): number {
  const description = DESCRIPTIONS[descriptions][desk];
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  return words.filter(
    (word) => word.length >= MIN_WORD && word !== FILLER && description.includes(word),
  ).length;
}

/** Sends one message. The desk that has the guest keeps it when its description matches. */
export function sendMessage(state: RouterState, message: GuestMessage): RouterState {
  const score = (desk: Desk): number => deskScore(state.descriptions, desk, message.text);
  const { holder } = state;
  const seed = nextSeed(state.seed);

  let desk = DESKS.reduce((best, item) => (score(item) > score(best) ? item : best));
  const guessed = score(desk) === 0;
  if (guessed) desk = DESKS[pickIndex(seed, DESKS.length)] ?? 'kitchen';

  let path = `${holder ?? 'basil'}: transfer_to_agent(${desk})`;
  if (holder !== null && (score(holder) > 0 || desk === holder)) {
    desk = holder;
    path = `${holder} answers, no transfer`;
  }

  const entry: RouteEntry = { text: message.text, path, desk, wanted: message.desk, guessed };
  return {
    ...state,
    seed,
    holder: desk,
    right: state.right + (desk === message.desk ? 1 : 0),
    total: state.total + 1,
    log: [entry, ...state.log].slice(0, LOG_KEPT),
  };
}
