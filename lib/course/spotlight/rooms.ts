/**
 * The studio's practice rooms and the wins they award. Metadata only, so a
 * client component can read it without the lessons.
 *
 * A room is free to use as often as the learner likes. A win is the first
 * time the learner reaches a room's target, such as a Mic Lab score of 80.
 * It is saved once, as `studio:<win>`, for XP. Daily practice does not need
 * a win: the studio counts toward the streak through the study timer.
 */

import type { RoomId } from '@/types/spotlight';

export interface StudioRoom {
  id: RoomId;
  title: string;
  /** The act whose lesson opens the room. */
  act: string;
  /** One sentence on what the learner does. */
  blurb: string;
  /** The win the room awards once. */
  win: StudioWin;
}

export interface StudioWin {
  /** The id after `studio:`. Progress records store it: do not rename it. */
  id: string;
  /** What the learner does to earn it, for the room's foot. */
  target: string;
}

export const ROOMS: readonly StudioRoom[] = [
  {
    id: 'mic',
    title: 'Mic Lab',
    act: 'greenroom',
    blurb:
      'Speak or paste a take. Get your speed, fillers, hedges, India-only phrases and a score, keep your history, and ask the AI coach for a rewrite.',
    win: { id: 'mic-80', target: 'Score 80 or more on a take of at least 80 words.' },
  },
  {
    id: 'roulette',
    title: 'Topic Roulette',
    act: 'greenroom',
    blurb:
      'A random topic, 15 seconds to think, 60 to 120 seconds to speak, and a big button to count your fillers.',
    win: {
      id: 'roulette-clean',
      target: 'Speak for at least 55 seconds with 2 fillers a minute or fewer.',
    },
  },
  {
    id: 'shadow',
    title: 'Shadowing Studio',
    act: 'voice',
    blurb:
      'Read along at 110 to 150 words a minute, hear a model voice, then say the line and see how many words matched.',
    win: { id: 'shadow-90', target: 'Match 90% of the words of a line.' },
  },
  {
    id: 'stress',
    title: 'Stress Hunter',
    act: 'voice',
    blurb: 'Tap the stressed syllable in tech and business words. Ten words a round.',
    win: { id: 'stress-8', target: 'Get 8 or more right in one round.' },
  },
  {
    id: 'ladder',
    title: 'Essence Ladder',
    act: 'structure',
    blurb: 'Say one idea in 100, then 50, then 25 words. The last rung is your opening line.',
    win: { id: 'ladder-3', target: 'Get all three rungs into their word range.' },
  },
  {
    id: 'build',
    title: 'Talk Builder',
    act: 'structure',
    blurb:
      'Seven structures, from a CTO update to a keynote. Fill in the blanks and get a script with pause marks.',
    win: { id: 'build-own', target: 'Fill every blank, at least half of them in your own words.' },
  },
  {
    id: 'host',
    title: 'Host Desk',
    act: 'host',
    blurb:
      'Run a timed seven-minute show with a practice guest, or interview an AI guest who answers in character.',
    win: { id: 'host-show', target: 'Run a whole show, all seven segments.' },
  },
  {
    id: 'breath',
    title: 'Breath coach',
    act: 'keynote',
    blurb: "Four rounds of box breathing with a moving guide, then the 'I'm excited' reframe.",
    win: { id: 'breath-4', target: "Breathe four full rounds, then say 'I'm excited' out loud." },
  },
];

export function getRoom(id: string): StudioRoom | undefined {
  return ROOMS.find((room) => room.id === id);
}

export function studioWinId(win: string): string {
  return `studio:${win}`;
}

export function roomHref(id: RoomId): string {
  return `/spotlight/studio/${id}`;
}

/**
 * XP for a room's one-time win. It lives here, not in `catalog.ts`, because
 * the studio rooms are Client Components and the catalogue holds every act.
 */
export const STUDIO_WIN_XP = 25;
