import type { SpotlightAct } from '@/types/spotlight';

/** Act 0: Green room. Baseline, honest verdict, daily workout. */
export const act: SpotlightAct = {
  slug: 'greenroom',
  number: 0,
  title: 'Green room',
  tag: 'Baseline, honest verdict, daily workout',
  hue: 1,
  story:
    "Before every big show, speakers wait in the green room. This is yours. You will record your first take, hear an honest review of the Speak Well course from a coach's point of view, and set up a 20-minute daily workout that fits around a full-time job. Then you learn two habits that keep you talking: breaking the perfection loop, and recovering when your mind goes blank.",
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
    {
      slug: 'perfection-loop',
      title: 'Break the perfection loop',
      pain: 'You know the answer in the meeting. But you wait for the perfect sentence, the perfect grammar and the perfect moment. The moment passes. Someone else says your idea, worse, and gets the credit.',
      fix: 'So you use the **good-enough rule**: say the idea at 70% polish, inside the first two minutes of the topic. Clear beats perfect, and early beats clear-but-late.',
      body: `
        ### How the loop works

        1. You have an idea.
        2. You build the sentence in your head and check the grammar.
        3. You find a small problem, so you start again.
        4. The topic moves on. You stay silent, and you feel worse.
        5. Next time, the fear is bigger, so the checking takes longer.

        Each turn of the loop makes the next one stronger. Silence feels safe, but in a meeting silence reads as "no opinion".

        ### What listeners really notice

        | You worry about | They notice |
        |---|---|
        | A wrong article ("a" or "the") | Almost never |
        | Your accent | Only when you speak too fast |
        | A small grammar slip | Rarely, and they forget it in seconds |
        | Whether you had an idea | Always |
        | Whether you said it in time | Always |

        > [!remember]
        > **Idea** → **first sentence in 5 words** → **say it** → **fix it in the next sentence if needed**

        ### Three tools that stop the loop

        - **The 5-word start.** Begin with a short chunk you already own: "One idea here." "Quick point." "I see a risk." Once you are speaking, the rest comes.
        - **The two-minute rule.** Speak inside the first two minutes of a topic. After that, the cost of entering grows every minute.
        - **Repair, don't restart.** If a sentence goes wrong, add "Let me say that better" and say it again. Native speakers do this all the time.

        ### Perfect is a practice tool, not a meeting tool

        Aim for perfect in the studio: in the Mic Lab, in the dojo, in your rehearsals. In the meeting, aim for clear and on time. The studio work raises your 70% every month.
      `,
      note: 'Preparation is not the loop. Preparing three key points before a meeting is smart. The loop is polishing a sentence while the meeting moves on without you.',
      bridge: [
        ['Wait until the sentence is perfect', 'Say it at 70%, then repair it out loud'],
        ['Stay silent so you make no mistake', 'Speak in the first two minutes of the topic'],
      ],
      files: [
        {
          name: 'five_word_starts.txt',
          text: 'One idea here.\nQuick point.\nI see a risk.\nCan I add something?\nI have a question.\nHere is another option.\nLet me build on that.\nI see it differently.',
        },
      ],
      lab: [
        {
          text: 'Say each five-word start out loud three times, until it comes out without thinking.',
          script:
            'One idea here. //\nQuick point. //\nI see a risk. //\nCan I add something? //\nLet me build on that. //',
          result: 'Each start comes out in under two seconds, with no "um" before it.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'The idea on time wins.',
          predict: {
            prompt:
              'In a design review, which leaves the stronger impression on a senior engineer?',
            options: [
              'A useful idea said early, with one small grammar slip',
              'A perfect sentence said ten minutes after the topic closed',
              'Silence, because you were not sure of the grammar',
              'A long, careful message in the chat after the meeting',
            ],
            answers: [0],
            why: 'People remember who moved the discussion forward. A small slip fades in seconds; a missed moment does not come back.',
          },
        },
        {
          text: 'Spin [Topic Roulette](/spotlight/studio/roulette). Give yourself only 3 seconds to think, not 15. Start with a five-word start and keep going for 45 seconds.',
          result:
            'You will make small mistakes. Count them, then notice that the message still came through.',
          record: true,
        },
        {
          text: 'Break it: take the same topic, and stop and restart every time you hear a mistake. Compare the two takes.',
          result:
            'The restart take is slower, has more fillers and sounds less sure, even though it has fewer slips.',
          breakIt: true,
        },
        {
          text: 'In your next meeting, speak inside the first two minutes of one topic. Use a five-word start.',
          script:
            'Meeting: ____\nMy five-word start: ____\nDid I speak in the first two minutes? yes / no',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            'Halfway through your sentence in a meeting, you hear a grammar mistake. What do you do?',
          options: [
            "Keep going, or say 'Let me say that better' and repair it",
            'Stop and apologise for your English',
            'Stop talking and let someone else continue',
            'Start the whole sentence again from the first word',
          ],
          answers: [0],
          why: 'A repair is normal speech. An apology and a silence both make the slip bigger than it was.',
        },
      ],
    },
    {
      slug: 'mind-goes-blank',
      title: 'When your mind goes blank',
      pain: 'You are in the middle of your update. A director looks up from her laptop. Suddenly, there is nothing in your head. Three seconds feel like a minute. You say "um, so, basically, um" and your face goes hot.',
      fix: 'So you use the **blank-mind kit**: stop, breathe, then use one of three bridges: **repeat your last point**, **say where you are going**, or **ask a question**. Then prevent the next blank with a three-word map.',
      body: `
        ### Why it happens

        Stress hormones make it hard to pull words out of memory. Your knowledge is still there. The way to it is blocked for a few seconds. When you fight it with fillers, you stay stressed and the block lasts longer. When you breathe, it clears faster.

        ### The kit: stop, breathe, bridge

        1. **Stop.** Close your mouth. No filler. A silent pause looks like thinking.
        2. **Breathe.** One slow breath out through your mouth. It takes about three seconds.
        3. **Bridge.** Use one of these:

        | Bridge | Say | Why it works |
        |---|---|---|
        | Repeat | "So, the key point again: the launch is on track." | Saying it out loud often brings back the next point. |
        | Signpost | "That's the status. Now, the risk." | Your map tells you what comes next. |
        | Question | "Before I go on, any questions on the status?" | It gives you ten seconds and looks generous. |

        If nothing comes back, say it honestly and calmly: "I've lost my next point. Let me check my notes." Then look at them. Nobody minds. People mind panic, not notes.

        ### Prevention: the three-word map

        Before every talk or update, write three words on a sticky note or the top of your slide notes: for example **status · risk · ask**. If your mind goes blank, your eyes go to the map, and the next word gives you the next sentence.

        > [!remember]
        > **Stop** → **Breathe** → **Bridge** (repeat · signpost · question) → **Map**

        ### Practise the blank

        A pilot trains for engine failure on purpose. Do the same: in the studio, stop yourself in the middle of a take and use a bridge. After a few rounds, a real blank feels familiar, not frightening. The [breath coach](/spotlight/studio/breath) trains the breathing part.
      `,
      bridge: [
        ["Fill the blank with 'um, so, basically'", 'Stop, breathe out, then bridge'],
        ['Hope you will remember everything', 'Keep a three-word map in sight'],
      ],
      files: [
        {
          name: 'blank_mind_kit.txt',
          text: 'STOP. Close mouth. No filler.\nBREATHE. One slow breath out.\nBRIDGE:\n  Repeat: "So, the key point again: ____."\n  Signpost: "That\'s ____. Now, ____."\n  Question: "Before I go on, any questions on ____?"\n  Honest: "I\'ve lost my next point. Let me check my notes."\nMAP for today: ____ · ____ · ____',
        },
      ],
      lab: [
        {
          text: 'Learn the three bridges until you can say each one without thinking.',
          script:
            "So, / the key point again: / the launch is on track. //\nThat's the status. / Now, / the risk. //\nBefore I go on, / any questions on the status? //",
          result: 'Calm and slow. Each bridge sounds planned, not rescued.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'The silent pause wins.',
          predict: {
            prompt:
              'Your mind goes blank for three seconds. Which looks more confident to the room?',
            options: [
              'Three seconds of calm silence, then a bridge',
              "Three seconds of 'um, so, basically'",
              'An apology for being nervous',
              'Talking faster to cover the gap',
            ],
            answers: [0],
            why: 'Silence reads as thinking. Fillers and apologies show the panic that the room otherwise would not see.',
          },
        },
        {
          text: 'Write a three-word map for a 2-minute update on your current project. Record the update in the [Mic Lab](/spotlight/studio/mic). Halfway through, stop on purpose, breathe, and use a bridge.',
          script: 'Map: ____ · ____ · ____',
          result: 'In the playback, the planned blank sounds like a pause, not a problem.',
          record: true,
        },
        {
          text: 'Ask a friend to clap at a random moment while you speak. When they clap, stop and use the kit.',
          result: 'After three or four claps, you can restart in under five seconds.',
          partner: true,
        },
        {
          text: 'Break it: when the friend claps, fill the gap with fillers until you remember. Listen to both versions.',
          result:
            'The filler version sounds lost. The kit version sounds like a speaker who chose to pause.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put the blank-mind kit in order.',
          steps: [
            'Stop and close your mouth',
            'Breathe out slowly',
            'Use a bridge: repeat, signpost or question',
            'Look at your three-word map for the next point',
          ],
          why: 'Stop the fillers first, calm the body second, then use words that buy time and lead you back to the map.',
        },
        {
          type: 'choice',
          prompt: 'What is the best way to prevent a blank in a 5-minute update?',
          options: [
            'A three-word map you can see while you speak',
            'Memorise the full script word for word',
            'Speak faster so there is no time to forget',
            'Read every word from the slides',
          ],
          answers: [0],
          why: 'A full script breaks when one word is lost. A three-word map always shows you the next point.',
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
      'Write your five-word starts and a three-word map for your next update',
    ],
    hint: "The Mic Lab is in the Studio. If the mic button doesn't show, record on your phone, copy the phone's transcript, and paste it in.",
    solution:
      'Sample (yours will differ)\nBaseline: 168 wpm · 6.5 fillers/min · score 54\nSlot: 7:30–7:50 a.m., every day\nRoulette #1: "Explain an API to a child" · 60 s · 7 fillers\nStarting this week: pause before answers · mouth closed until my first words · record daily',
  },
  cooldown:
    'Act 0 cool-down\nBaseline: ___ wpm · ___ fillers/min · score ___\nWhat surprised me when I heard myself: ___\nMy practice slot: ___',
};
