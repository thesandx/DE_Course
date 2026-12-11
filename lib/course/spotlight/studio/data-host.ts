/** The Host Desk: invented practice guests, the follow-up ladder, transitions, quick-fire questions and the run of show. */

export interface PracticeGuest {
  name: string;
  role: string;
  /** What the guest did, after "who". */
  story: string;
  facts: readonly string[];
}

export const GUESTS: readonly PracticeGuest[] = [
  {
    name: 'Meera Iyer',
    role: 'Head of site reliability at a payments company',
    story: 'kept payments running through a nine-hour cloud outage',
    facts: [
      "Her team runs 'failure Fridays' to practise outages",
      'She started her career in customer support',
      'She once rolled back a release from an airport lounge',
    ],
  },
  {
    name: 'Daniel Okafor',
    role: 'Founder of a health-data startup',
    story: 'turned hospital data into staffing forecasts used by 40 hospitals',
    facts: [
      'His first product failed after eight months',
      'He hires for curiosity over experience',
      'He writes every product memo in under one page',
    ],
  },
  {
    name: 'Lena Fischer',
    role: 'Product manager at a travel app',
    story: 'cancelled a feature after five user tests, and saved the team three months',
    facts: [
      'She tests every idea with five users first',
      'She learned English at 19',
      'She keeps a notebook of her mistakes',
    ],
  },
  {
    name: 'Ravi Menon',
    role: 'Open-source maintainer',
    story: 'built a data library that millions of developers now download every week',
    facts: [
      'He reviews about 30 pull requests a week',
      'He almost quit because of burnout',
      'He now leads a team of 12 volunteers',
    ],
  },
  {
    name: 'Aiko Tanaka',
    role: 'Voice-assistant designer',
    story: 'designed a voice assistant for people over 70',
    facts: [
      'She spent a month living with her users',
      'Her rule: no sentence longer than 12 words',
      'She speaks four languages',
    ],
  },
  {
    name: 'Carlos Ruiz',
    role: 'CFO of a logistics company',
    story: 'moved the company to the cloud and cut its IT costs by a third',
    facts: [
      'He reads every incident report',
      'He was a teacher before he worked in finance',
      'He asks engineers for one-page answers',
    ],
  },
  {
    name: 'Fatima Al-Sayed',
    role: 'Security engineer',
    story: 'caught a data breach at 3 a.m. from one strange line in a log',
    facts: [
      'She trains new hires with capture-the-flag games',
      'She grew up repairing radios',
      'She believes every engineer is a security engineer',
    ],
  },
  {
    name: 'Neha Kapoor',
    role: 'CTO of a fintech startup',
    story: 'went from data engineer to CTO in eight years',
    facts: [
      'She was scared of public speaking until she was 30',
      'Her first talk was five minutes at a meetup',
      'She rehearses every talk five times',
    ],
  },
];

export const FOLLOW_UP_LADDER: ReadonlyArray<readonly [string, string]> = [
  ['Echo', 'Repeat their last key words as a question, then wait.'],
  ['Expand', '"Say more about that."'],
  ['Picture', '"What did that look like? Walk us through it."'],
  ['Feeling', '"How did that feel in the moment?"'],
  ['Lesson', '"What would you tell someone facing that today?"'],
];

export const TRANSITIONS: readonly string[] = [
  '"That\'s a great segue to…"',
  '"Let\'s shift gears."',
  '"I want to make sure we get to your team, so…"',
  '"Let me take that in a different direction."',
];

export const QUICK_FIRE: readonly string[] = [
  'One book every engineer should read?',
  'The best advice you ever got?',
  "A tool you can't live without?",
  'Morning person or night person?',
  "One thing you'd tell your 22-year-old self?",
  'The biggest myth in our industry?',
  'Coffee or chai?',
  'One word for your team?',
];

/** The segments of a seven-minute show, with a target length in seconds. */
export const SEGMENTS: ReadonlyArray<readonly [string, number]> = [
  ['Cold open', 30],
  ['Introduce the guest', 45],
  ['Big opening question', 120],
  ['Follow-up ladder', 120],
  ['Transition', 15],
  ['Quick-fire round', 60],
  ['Close and thanks', 30],
];
