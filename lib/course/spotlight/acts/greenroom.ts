import type { SpotlightAct } from '@/types/spotlight';

/** Act 0: Green room. Baseline, honest verdict, daily workout. */
export const act: SpotlightAct = {
  slug: 'greenroom',
  number: 0,
  title: 'Green room',
  tag: 'Baseline, honest verdict, daily workout',
  hue: 1,
  story:
    "Before every big show, speakers wait in the green room. This is yours. You will record your first take, hear an honest review of the Speak Well course from a coach's point of view, and set up a 20-minute daily workout that fits around a full-time job.",
  lessons: [
    {
      slug: 'baseline-take',
      title: 'Record your baseline take',
      pain: "You have never heard yourself speak English for two minutes without stopping. So you don't know if your problem is speed, fillers, grammar or nerves. You try to fix everything at once, and nothing changes.",
      fix: 'So you record a **baseline take**: two minutes on one topic, measured. Every week you record again and compare. What you measure, you can improve.',
      body: `
        The Speak Well course put it in one line: **clarity = bad output × frequency**. You don't get better by watching videos. You get better by speaking, hearing it back, and speaking again.

        Your baseline measures five things. The Mic Lab below counts them for you:

        | Metric | What it tells you | Target for a global stage |
        |---|---|---|
        | Words per minute | Your speed | 120–150 (aim for 130) |
        | Fillers per minute | um, basically, actually, you know | under 2 |
        | Average sentence length | Can people follow you? | 10–16 words |
        | India-only phrases | Will a listener in London or Texas understand? | 0 |
        | Hedges | very, really, kind of, maybe | under 3 per 100 words |

        Topic for the baseline: **"Who I am and what I build."** Don't prepare. The point is to see where you are today, not to be good today.
      `,
      note: '**Honest limits of the Mic Lab.** Speech-to-text often deletes "um" and "uh", so it under-counts them, and it guesses the punctuation. Use it to compare yourself with yourself, week after week. For exact filler counts, listen to a recording and use the tap counter in Topic Roulette.',
      bridge: [
        ["'I think I'm improving'", "'I went from 168 to 134 words a minute'"],
        ['Practising whenever you feel like it', 'A fixed topic, recorded, compared weekly'],
      ],
      room: 'mic',
      files: [],
      lab: [
        {
          text: "Find a quiet room. Open the [Mic Lab](/spotlight/studio/mic) in the studio. If the mic button doesn't appear in your browser, record on your phone and paste the phone's transcript into the Mic Lab instead.",
          script:
            "Topic: Who I am and what I build\nTime: 2 minutes\nRule: don't stop, don't restart",
        },
        {
          text: 'Before you record, make a prediction.',
          result:
            'Typical first take: well above 150 words a minute, several fillers a minute, long sentences joined with "and", "so" and "basically".',
          predict: {
            prompt: 'In a nervous first take, which target do most speakers miss first?',
            options: [
              'Speed: nerves make people speak much faster',
              'Grammar: every sentence has a mistake',
              'Volume: they speak too quietly',
              'Length: they stop after 30 seconds',
            ],
            answers: [0],
            why: "Nerves speed you up. Fast speech plus an accent the listener isn't used to is the hardest combination to follow. That is why Act 2 starts with pace.",
          },
        },
        {
          text: 'Record your two minutes. Then press Analyse in the Mic Lab.',
          result:
            'Five numbers (words per minute, fillers per minute, sentence length, India-only phrases, hedges) and a score out of 100.',
          record: true,
        },
        {
          text: "Write your numbers in your phone notes. This is your 'before' photo.",
          script:
            'Baseline (date: ____)\nWords per minute: ____\nFillers per minute: ____\nScore: ____',
        },
        {
          text: "Listen to the whole recording once. Don't judge. Just notice.",
          script: 'One thing I liked: ____\nOne thing to fix first: ____',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Why record a baseline before learning any technique?',
          options: [
            'So you can measure progress against your own starting point',
            'Because the first recording is usually your best',
            'So you can memorise it',
            'To compare your accent with an American one',
          ],
          answers: [0],
          why: "Progress you can't see feels like no progress. A baseline turns 'I think I'm better' into real numbers.",
        },
      ],
    },
    {
      slug: 'coach-verdict',
      title: "The coach's verdict on Speak Well",
      pain: 'You watched two hours of excellent advice. But it was made for native English speakers. Some of it will slow you down: chasing rare words in a second language makes you pause, stumble and say more "um".',
      fix: "So you **keep** what works in any language, **change** what doesn't fit a second-language speaker, **drop** the weak claims, and **add** what a global tech stage needs.",
      body: `
        |   | What |
        |---|---|
        | **Keep** | Pause before you speak · mouth closed until you know your first words · record yourself often (output × frequency) · essence writing 100 → 50 → 25 · one idea per sentence · runway and takeoff · thought wrappers · "I don't know yet" · box breathing · cut fillers, hedges and weak endings · speak from your values |
        | **Change** | "Use uncommon words" → use **common, precise** words (numbers, names, examples, strong verbs) · a commonplace book of fancy phrases → a **chunk bank** of short phrases you can say smoothly · "writers make bad speakers" → for you, writing first is a bridge: write, cut, then speak · poetry for rhythm → poetry **and** shadowing tech talks · a custom "vocal ego" GPT → the Mic Lab's AI coach does the same job |
        | **Drop** | The repetition numbers (the course says both 38 and 200 uses) · the "Gen Z study" and restless-legs claims · "no carbs until 2 p.m." as a rule (one man's diary, not science) · the idea that society keeps people inarticulate on purpose |
        | **Add** | Word stress, pace and melody for global listeners (Act 2) · answer-first structure (Act 3) · stories and numbers (Act 4) · boardroom answers and Q&A (Act 5) · hosting (Act 6) · keynote, slides, stage presence and rehearsal (Act 7) |

        **Your role models.** Sundar Pichai (Alphabet) and Satya Nadella (Microsoft) both grew up in India and lead global tech companies with Indian accents. Listen to them: the power is not in rare words. It's in a calm pace, short sentences and a clear structure. That is exactly what this course trains.
      `,
      note: '**Where the popular story is off.** "Big words make you sound smart." Psychologist Daniel Oppenheimer tested this in 2006. Readers judged writers who used needlessly complex words as less intelligent, because hard text feels less clear. Simple and clear wins.',
      bridge: [
        ['Collect rare words to sound smart', 'Collect short phrases you can say without thinking'],
        ['Read poetry for rhythm', 'Also shadow tech talks: the rhythm you need at work'],
        ['Hide your accent', 'Keep your accent; fix pace, stress and pauses'],
      ],
      files: [],
      lab: [
        {
          text: "Read the table. In your notes, mark three 'Keep' habits you already have and three you never do.",
          script: 'Already do: 1) ____ 2) ____ 3) ____\nNever do: 1) ____ 2) ____ 3) ____',
        },
        {
          text: 'Before you try it, make a prediction.',
          script:
            "I don't need big words. / I need clear words, / said slowly, / in the right order. //",
          result: 'About 6 seconds each time you say it. If you finish in 3, you are rushing.',
          predict: {
            prompt:
              'You and a native speaker both want to sound articulate. Which change helps YOU more?',
            options: [
              'Common words, said slowly, with pauses',
              'Rare words from a thesaurus',
              'Faster speech to show confidence',
              'An American accent',
            ],
            answers: [0],
            why: "For a second-language speaker, rare words cost thinking time and pronunciation risk. Common words + pauses + structure give the same 'articulate' feeling with less risk.",
          },
        },
        {
          text: 'Say the line above three times, slowly, pausing at every slash.',
          result: 'It feels too slow to you. It sounds calm and confident to a listener.',
        },
        {
          text: 'Break it: say the same idea with big words, fast.',
          script:
            'Notwithstanding my limited lexical repertoire, I endeavour to articulate my cognitions with maximal perspicuity.',
          result:
            'You probably stumbled on "perspicuity". Your listeners would stumble too. That is the cost of rare words.',
          breakIt: true,
        },
        {
          text: 'In your next meeting, notice one person who sounds clear. Write down one phrase they used.',
          script: 'Clear speaker: ____\nA phrase they used: ____',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            'Which advice from the original course should a second-language speaker CHANGE rather than copy?',
          options: [
            'Aim for uncommon, sophisticated words',
            'Pause before you speak',
            'Record yourself often',
            "Cut weak endings like 'so yeah, that's it'",
          ],
          answers: [0],
          why: 'Pausing, recording and clean endings work in any language. Chasing rare words adds stumbles and fillers in a second language; precise common words do the job better.',
        },
      ],
    },
    {
      slug: 'daily-workout',
      title: 'Your 20-minute daily workout',
      pain: 'You plan to practise for two hours every Sunday. By the second Sunday, work wins and you stop. Speaking is a skill of the mouth and the nerves: once a week does very little.',
      fix: 'So you train **20 minutes a day**, in the same order, in the studio. Small and daily beats big and rare. The streak counter at the top keeps you honest.',
      body: `
        1. **Warm up, 2 min:** box breathing (in 4, hold 4, out 4, hold 4), then say "very well, very well" five times.
        2. **Shadow, 5 min:** Shadowing Studio. Hear a model line, then copy its pace and stress.
        3. **Game, 3 min:** one round of Stress Hunter or the Phrase sprint.
        4. **Speak, 7 min:** Topic Roulette. 15 seconds to think, 60–90 seconds to speak, twice. Tap the filler counter.
        5. **Review, 3 min:** run one take through the Mic Lab. Write one fix for tomorrow.

        **Every Sunday:** re-record your signature talk and compare it with your baseline, and read your whole chunk bank once. (The course says Benjamin Franklin reviewed his commonplace book every Sunday.)

        > [!remember]
        > daily goal 100 XP ≈ one lesson + one studio session
      `,
      bridge: [],
      room: 'roulette',
      files: [],
      lab: [
        {
          text: 'Aim for 100 XP a day. The ring on the course home page fills as you earn XP today. Then choose one practice slot you can keep every day.',
          script: 'Daily goal: 100 XP\nPractice slot: ____ (same time every day)',
        },
        {
          text: 'Pick your slot (before work, lunch, or after dinner) and put a repeating 20-minute event in your calendar.',
          script: 'Calendar: "Spotlight workout", 20 min, every day, reminder 5 min before',
          realWorld: true,
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Daily sessions win.',
          predict: {
            prompt:
              'Same total time each week: 7 sessions of 20 minutes, or 1 session of 140 minutes. Which builds speaking skill faster?',
            options: [
              'Seven daily sessions: more repetitions, with sleep in between',
              'One long session: deeper focus',
              'They are the same',
              'Neither: only real meetings count',
            ],
            answers: [0],
            why: 'Spaced practice (short sessions spread over days) is one of the most reliable findings in learning research. Speaking is a physical skill, so your mouth needs frequent reps.',
          },
        },
        {
          text: 'Do your first round of Topic Roulette (above): spin, think 15 seconds, speak 60 seconds, and tap the counter every time you hear yourself say um, basically or actually.',
          result:
            "Your fillers per minute appear at the end. Under 2 is the target. Many beginners start much higher, and that's fine: it's a baseline.",
          record: true,
        },
        {
          text: "Start your practice journal with today's entry.",
          script: "Today I practised: ____\nFillers per minute: ____\nTomorrow's one fix: ____",
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put the daily workout in order.',
          steps: [
            'Warm up: box breathing and the v/w drill',
            'Shadow model lines',
            'Play one game',
            'Speak on a random topic and count fillers',
            "Review one take and write tomorrow's fix",
          ],
          why: 'Body first, then copying, then a game, then your own speaking, then feedback. The same order every day makes it a habit.',
        },
      ],
    },
  ],
  mission: {
    title: 'Opening night prep',
    brief: 'Set up everything you need for the whole course. No step-by-step help this time.',
    tasks: [
      "Record a 2-minute baseline on 'Who I am and what I build' and keep the transcript",
      'Write down your baseline numbers: words per minute, fillers per minute, score',
      'Put a 20-minute daily slot in your calendar, and aim for 100 XP a day',
      'Finish one full Topic Roulette round and note your fillers per minute',
      "Choose three 'Keep' habits from the coach's verdict to start this week",
    ],
    hint: "The Mic Lab is in the Studio. If the mic button doesn't show, record on your phone, copy the phone's transcript, and paste it in.",
    solution:
      'Sample (yours will differ)\nBaseline: 168 wpm · 6.5 fillers/min · score 54\nSlot: 7:30–7:50 a.m., every day\nRoulette #1: "Explain an API to a child" · 60 s · 7 fillers\nStarting this week: pause before answers · mouth closed until my first words · record daily',
  },
  cooldown:
    'Act 0 cool-down\nBaseline: ___ wpm · ___ fillers/min · score ___\nWhat surprised me when I heard myself: ___\nMy practice slot: ___',
};
