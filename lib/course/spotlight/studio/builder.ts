/**
 * The Talk Builder's structures. The learner fills in the blanks in plain
 * words and gets a script with pause marks: "/" for a short pause and "//"
 * for a long one. Pure.
 */

export interface BuilderField {
  key: string;
  label: string;
  /** A hint on how to fill it. */
  hint: string;
  example: string;
}

export interface TalkTemplate {
  id: string;
  name: string;
  /** When to use it. */
  use: string;
  fields: readonly BuilderField[];
  /** The script from the filled values. A blank value arrives as "[label]". */
  build: (values: Readonly<Record<string, string>>) => string;
}

function field(key: string, label: string, hint: string, example: string): BuilderField {
  return { key, label, hint, example };
}

/** Reads a value, or an empty string for a key the template does not have. */
function at(values: Readonly<Record<string, string>>, key: string): string {
  return values[key] ?? '';
}

function noQuestionMark(text: string): string {
  return text.replace(/\?+$/, '');
}

export const TEMPLATES: readonly TalkTemplate[] = [
  {
    id: 'www',
    name: 'What? So what? Now what?',
    use: 'An incident update, or any quick status.',
    fields: [
      field('what', 'What happened', 'Facts only', "Last night's reports were two hours late"),
      field(
        'sowhat',
        'So what',
        'Impact on people, time or money',
        "Leaders started their meeting without yesterday's numbers; no data was lost",
      ),
      field(
        'nowwhat',
        'Now what',
        "What you're doing next",
        "We've fixed the cause and added an alert that fires within ten minutes",
      ),
      field('when', 'Next update', "When they'll hear from you", 'by Friday, with the full review'),
    ],
    build: (v) =>
      `Here's what happened: / ${at(v, 'what')}. //\nWhy it matters: / ${at(v, 'sowhat')}. //\nWhat we're doing next: / ${at(v, 'nowwhat')}. //\nI'll update you ${at(v, 'when')}. //`,
  },
  {
    id: 'prep',
    name: 'PREP answer (30 seconds)',
    use: 'Any question from a leader, interviewer or audience.',
    fields: [
      field('point', 'Point', 'The answer, first', "Yes, we'll finish by March 15"),
      field('reason', 'Reason', 'Why', 'the two big risks are already closed'),
      field(
        'example',
        'Example',
        'One proof',
        'last week we moved our largest table, two billion rows, with zero errors',
      ),
    ],
    build: (v) =>
      `${at(v, 'point')}. //\nThe reason: / ${at(v, 'reason')}. //\nFor example, / ${at(v, 'example')}. //\nSo: / ${at(v, 'point')}. //`,
  },
  {
    id: 'cto',
    name: 'CTO update (90 seconds)',
    use: 'A leadership review or a weekly update to your manager.',
    fields: [
      field(
        'headline',
        'Headline',
        'Status in one line',
        'The data platform is on track for the March launch',
      ),
      field(
        'progress',
        'Progress',
        'One number',
        "We've moved 34 of 40 sources, and the last six are small",
      ),
      field('risk', 'Risk', 'The one that matters', "the vendor's new API could slip a week"),
      field('fallback', 'Fallback', 'Your plan B', "we've built a fallback on the old API"),
      field(
        'ask',
        'The ask',
        'The decision you need',
        'approve the second region, about $8,000 a month',
      ),
      field('next', 'Next milestone', 'A date', 'full launch on March 15'),
    ],
    build: (v) =>
      `${at(v, 'headline')}. //\nProgress: / ${at(v, 'progress')}. //\nOne risk: / ${at(v, 'risk')}. / Our fallback: / ${at(v, 'fallback')}. //\nI need one decision today: / ${at(v, 'ask')}. //\nNext milestone: / ${at(v, 'next')}. //\nTo sum up: / on track, / one risk covered, / one decision needed. / Thank you. //`,
  },
  {
    id: 'scqa',
    name: 'SCQA proposal',
    use: 'Asking for a decision, budget or people.',
    fields: [
      field('s', 'Situation', 'What everyone agrees on', 'Every team builds its own reports'),
      field(
        'c',
        'Complication',
        'What changed or hurts',
        'the same number now has three different values in three meetings',
      ),
      field('q', 'Question', 'The question this raises', 'How do we get one trusted number'),
      field('a', 'Answer', 'Your recommendation', 'build one shared metrics layer this quarter'),
      field('r1', 'Reason one', 'Short', 'leaders stop arguing about whose number is right'),
      field('r2', 'Reason two', 'Short', 'each team saves about a day a week'),
      field('next', 'Next step', 'The ask', 'give us two engineers for eight weeks'),
    ],
    build: (v) =>
      `${at(v, 's')}. //\nBut ${at(v, 'c')}. //\nSo the question is: / ${noQuestionMark(at(v, 'q'))}? //\nMy recommendation: / ${at(v, 'a')}. //\nTwo reasons. / First, / ${at(v, 'r1')}. / Second, / ${at(v, 'r2')}. //\nThe next step: / ${at(v, 'next')}. //`,
  },
  {
    id: 'story',
    name: '60-second story',
    use: 'Make a lesson memorable, at the start of a talk or in an interview.',
    fields: [
      field(
        'sit',
        'Situation',
        'A time and a place',
        "It was a Friday night in March, and our biggest client's dashboard went blank",
      ),
      field(
        'prob',
        'Problem',
        'What was at stake',
        'their CEO had a board meeting at nine the next morning',
      ),
      field('str', 'Struggle', 'What you tried', 'we tried three fixes, and each one failed'),
      field(
        'turn',
        'Turn',
        'One line someone said',
        'our newest engineer asked: what changed this week?',
      ),
      field(
        'res',
        'Result',
        'In human terms',
        'one line in a config file; fixed at 2:40, and the CEO never knew',
      ),
      field(
        'les',
        'Lesson',
        'What you do now',
        'in every incident, our first question is: what changed?',
      ),
    ],
    build: (v) =>
      `${at(v, 'sit')}. //\n${at(v, 'prob')}. //\n${at(v, 'str')}. //\nThen ${at(v, 'turn')} //\n${at(v, 'res')}. //\nNow, / ${at(v, 'les')} //`,
  },
  {
    id: 'intro',
    name: 'Host: open the show and introduce a guest',
    use: 'A podcast, fireside chat or panel.',
    fields: [
      field(
        'hook',
        'Hook question',
        'A question or a moment',
        'What do you do when the cloud goes down for nine hours',
      ),
      field('name', 'Guest name', 'Say it correctly', 'Meera Iyer'),
      field('role', 'Role', 'One line', 'She leads site reliability at a payments company'),
      field(
        'spec',
        'One impressive detail',
        'Specific',
        'Last year, her team kept payments running through a nine-hour outage',
      ),
      field(
        'why',
        'Why today',
        'Why this guest, now',
        'We launch in two new regions next month, so I wanted her advice',
      ),
      field(
        'first',
        'First question',
        'Open and specific',
        'Take us back to the first hour. What did you see',
      ),
    ],
    build: (v) =>
      `${noQuestionMark(at(v, 'hook'))}? //\nMy guest today is ${at(v, 'name')}. / ${at(v, 'role')}. //\n${at(v, 'spec')}. //\n${at(v, 'why')}. //\n${at(v, 'name')}, / welcome. //\nLet's start here: / ${noQuestionMark(at(v, 'first'))}? //`,
  },
  {
    id: 'apple',
    name: 'Product launch (keynote skeleton)',
    use: 'A product launch, a demo day, or the backbone of your keynote.',
    fields: [
      field(
        'headline',
        'Headline',
        'Your talk in one line, under 15 words',
        "Every leader gets yesterday's numbers by 6 a.m.",
      ),
      field(
        'villain',
        'Villain: the problem',
        'Make it vivid',
        'Our reports arrived at lunch, after the decisions were made at breakfast',
      ),
      field('hero', 'Hero: what you built', 'Plain words', 'a pipeline that repairs itself'),
      field('p1', 'Part one', 'Short', 'It restarts from the last checkpoint, not from zero'),
      field('p2', 'Part two', 'Short', 'It checks every number before leaders see it'),
      field('p3', 'Part three', 'Short', 'It tells us what broke, in plain English'),
      field(
        'proof',
        'Proof: one number people can feel',
        'Rounded and human',
        'Two failures a week, down to zero in six months',
      ),
      field(
        'demo',
        'Demo',
        "What you'll show",
        "I'll stop a server right now, and you'll watch it recover",
      ),
      field('surprise', 'One more thing', 'A surprise', "from today, it's open to every team"),
      field(
        'action',
        'What the audience should do',
        'A clear ask',
        'Talk to us on Monday and get your numbers by 6 a.m. too',
      ),
    ],
    build: (v) =>
      `Today, / I want to talk about one thing: / ${at(v, 'headline')}. //\nHere's the problem. / ${at(v, 'villain')}. //\nSo we built ${at(v, 'hero')}. //\nIt does three things. / First, / ${at(v, 'p1')}. / Second, / ${at(v, 'p2')}. / Third, / ${at(v, 'p3')}. //\nWhat does that mean? / ${at(v, 'proof')}. //\nLet me show you. / ${at(v, 'demo')}. //\nAnd one more thing: / ${at(v, 'surprise')}. //\nSo remember: / ${at(v, 'headline')}. / ${at(v, 'action')}. //`,
  },
];

export function getTemplate(id: string): TalkTemplate | undefined {
  return TEMPLATES.find((template) => template.id === id);
}

export interface BuiltScript {
  script: string;
  /** Blanks with a value. */
  filled: number;
  /** Blanks filled with the learner's own words, not the example. */
  own: number;
  /** Spoken words, without the blanks still open. */
  words: number;
  /** About how long the script takes at 130 words a minute, with a second per long pause. */
  seconds: number;
}

/** The script for the values. An empty blank shows as "[label]". */
export function buildScript(
  template: TalkTemplate,
  values: Readonly<Record<string, string>>,
): BuiltScript {
  const clean: Record<string, string> = {};
  let filled = 0;
  let own = 0;
  for (const item of template.fields) {
    const value = (values[item.key] ?? '').trim().replace(/[.!]+$/, '');
    if (value === '') {
      clean[item.key] = `[${item.label.toLowerCase()}]`;
    } else {
      clean[item.key] = value;
      filled += 1;
      if (value !== item.example.replace(/[.!]+$/, '')) own += 1;
    }
  }
  const script = template.build(clean);
  const words = script.replace(/\[[^\]]*\]/g, '').match(/[A-Za-z0-9'’-]+/g)?.length ?? 0;
  const longPauses = script.split('//').length - 1;
  return { script, filled, own, words, seconds: (words / 130) * 60 + longPauses };
}

/** The builder's win: every blank filled, and at least half in the learner's own words. */
export function isOwnScript(template: TalkTemplate, built: BuiltScript): boolean {
  return built.filled === template.fields.length && built.own * 2 >= template.fields.length;
}

/** The script as a voice reads it: blanks dropped, long pauses as full stops, short ones as commas. */
export function speakable(script: string): string {
  return script
    .replace(/\[[^\]]*\]/g, '')
    .replace(/\s*\/\/\s*/g, '. ')
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\.\s*\./g, '.')
    .trim();
}
