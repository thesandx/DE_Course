import type { SpotlightAct } from '@/types/spotlight';

/** Act 2: Voice booth. Be understood the first time. */
export const act: SpotlightAct = {
  slug: 'voice',
  number: 2,
  title: 'Voice booth',
  tag: 'Be understood the first time',
  hue: 7,
  story:
    "Your words are simple and clear now. But on a video call with Seattle, people still ask you to repeat yourself. The problem isn't your accent. It's speed, stress and rhythm. Today you tune your instrument.",
  lessons: [
    {
      slug: 'pace-and-pause',
      title: 'Pace and pause: slow is smooth',
      pain: "You're nervous, so you speak at 190 words a minute. Your accent plus that speed means a listener in Seattle catches every second sentence. After two minutes, they stop trying.",
      fix: 'So you speak in **thought groups**: 4–9 words, then a short pause. Aim for about 130 words a minute. Pauses give the listener time to adjust to your accent, and give you time to find the next chunk.',
      body: `
        The course treated the pause as a superpower. For a second-language speaker it does two jobs: it gives **you** time to pick the next chunk, and it gives the **listener** time to process your accent. Coaches usually suggest 120–150 words a minute for talks. Start at the slow end.

        Mark your script the way a musician marks music:

        > [!remember]
        > / = short pause (half a second) · // = long pause (one second, after a key point)

        "Last year, / our reports were late / three days a week. // This year, / they arrive at six / every morning. //"

        - Pause **before** a key number, and **after** it.
        - Pause at every comma and full stop, even if it feels too slow. To the audience, it never sounds too slow.
        - Never fill a pause with "um". Close your mouth instead.
      `,
      bridge: [
        ['Speed up when nervous', 'Slow down and pause when nervous'],
        ["Fill silence with 'um' or 'basically'", 'Close your mouth; silence sounds confident'],
      ],
      room: 'shadow',
      files: [],
      lab: [
        {
          text: "In the Shadowing Studio above, choose 'Keynote openers', set 130 wpm and press Play pace. Read along with the moving highlight.",
          result:
            'The pauses will feel too long. That feeling is normal; it fades within a week or two.',
        },
        {
          text: 'Mark the pauses in your own text, then read it aloud.',
          script:
            "Our team moves data / from 40 sources / into one warehouse. //\nEvery morning at six, / leaders see / yesterday's numbers. //",
          result: 'Short groups, and a long pause after each complete idea.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Pauses.',
          predict: {
            prompt: "Your audience isn't used to your accent. What helps them understand you most?",
            options: [
              'Shorter thought groups with clear pauses',
              'Speaking faster to sound fluent',
              'Speaking louder',
              'Copying an American accent',
            ],
            answers: [0],
            why: 'Listeners adapt to a new accent quickly if they have time. Pauses give them that time. Speed takes it away.',
          },
        },
        {
          text: 'Record your 2-minute signature talk at about 130 wpm using your marked script. Check your speed in the Mic Lab.',
          result: '120–145 words per minute is the target zone.',
          record: true,
        },
        {
          text: 'Break it: read the same text as fast as you can, then listen back.',
          result:
            'Notice where words blur together: usually at the ends of sentences and on numbers.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Where should a long pause (//) go?',
          options: [
            'Right after a key point or number, so it lands',
            "In the middle of a short phrase like 'data / warehouse'",
            'Only at the very end of the talk',
            'Nowhere: long pauses look nervous',
          ],
          answers: [0],
          why: 'A pause after a key point is a spotlight. It tells the audience: that mattered.',
        },
      ],
    },
    {
      slug: 'word-stress',
      title: 'Word stress: the beat inside a word',
      pain: 'You say "DE-vel-op-ment" and "TECH-nol-o-gy". The listener knows these words, but hears the beat in the wrong place and needs half a second to recognise each one. In a fast meeting, those half-seconds add up.',
      fix: 'So you learn **where the stress falls** in the 40 words you say most at work. A stressed syllable is louder, longer and higher. Get the beat right and your accent stops getting in the way.',
      body: `
        Most English words have one strong syllable. Hindi doesn't work that way, so many Indian speakers give every syllable the same weight, or put the beat on the first one. Native listeners use the stress pattern to recognise a word, often before they hear all of it.

        | Word | Stress | Common slip |
        |---|---|---|
        | development | de-**VEL**-op-ment | DE-vel-op-ment |
        | technology | tech-**NOL**-o-gy | TECH-nol-o-gy |
        | analytics | an-a-**LYT**-ics | AN-a-lyt-ics |
        | architecture | **AR**-chi-tec-ture | ar-chi-TEC-ture |
        | infrastructure | **IN**-fra-struc-ture | in-fra-STRUC-ture |
        | determine | de-**TER**-mine | de-ter-MINE (like "mine") |
        | interesting | **IN**-ter-est-ing | in-ter-EST-ing |
        | career | ca-**REER** | CA-reer |

        **The stress moves when the word grows.** Learn the families together:

        > [!remember]
        > AN-a-lyze → a-NAL-y-sis → an-a-LYT-ics
        > re-LI-a-ble → re-li-a-BIL-i-ty · SCAL-a-ble → scal-a-BIL-i-ty
        > PRO-duct → pro-DUC-tive → pro-duc-TIV-i-ty

        Some words change with their job: a **RE**cord (noun) but to re**CORD** (verb); an **IN**crease but to in**CREASE**; a **PRES**ent but to pre**SENT**.
      `,
      note: '**Accent vs. stress.** You don\'t need an American or British accent. Your "r", "t" and "th" are fine for being understood. Stress, pace and pauses do far more for clarity than any accent change.',
      bridge: [],
      room: 'stress',
      files: [],
      lab: [
        {
          text: 'Play one round of Stress Hunter above (10 words). Press Hear it after each answer.',
          result: '8 or more out of 10 earns the puzzle XP.',
        },
        {
          text: 'Say each family out loud, clapping once on the stressed syllable.',
          script:
            'AN-a-lyze · a-NAL-y-sis · an-a-LYT-ics\nre-LI-a-ble · re-li-a-BIL-i-ty\nPRO-duct · pro-DUC-tive · pro-duc-TIV-i-ty',
          result: 'One clap per word, on the capital letters.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 're-CORD.',
          predict: {
            prompt: "Which stress is correct for the verb in 'We need to record the demo'?",
            options: ['re-CORD', 'RE-cord', 'Both are the same', 'Equal stress on both'],
            answers: [0],
            why: 'Noun: stress first (a RE-cord). Verb: stress second (to re-CORD).',
          },
        },
        {
          text: 'List ten words from your own work (tools, product names, team words). Look each one up in a dictionary with audio and mark the stressed syllable.',
          script: '1. ____ (stress: ____)\n2. ____ (stress: ____)\n3. ____ (stress: ____)',
        },
        {
          text: 'Record yourself saying your ten words inside sentences. Listen for the beat.',
          script: 'We moved our an-a-LYT-ics / to a new AR-chi-tec-ture. //',
          result: 'The stressed syllables should be easy to hear when you play it back.',
          record: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: "Where is the stress in 'analytics'?",
          options: ['an-a-LYT-ics', 'AN-a-lyt-ics', 'an-A-lyt-ics', 'an-a-lyt-ICS'],
          answers: [0],
          why: 'Third syllable. Compare AN-a-lyze and a-NAL-y-sis: the beat moves as the word grows.',
        },
      ],
    },
    {
      slug: 'sentence-stress',
      title: 'Sentence stress, melody and v/w',
      pain: 'You give every word in a sentence the same weight: "WE. REDUCED. THE. COST. BY. FORTY. PERCENT." Nothing stands out, so your best number sounds like every other word.',
      fix: 'So you **stress the one or two words that carry the meaning** and let small words go soft and quick. English is a melody of strong and weak beats.',
      body: `
        Content words (numbers, nouns, main verbs, adjectives) get the beat. Function words (the, a, of, to, and, is) get squeezed. Move the stress and you change the meaning:

        > [!remember]
        > We reduced the cost by FORTY percent. → the size of the change is the news
        > We reduced the COST by forty percent. → cost, not time, was the target

        ### Melody

        - Statements go **down** at the end: "We shipped on time." ↘
        - Yes/no questions go **up**: "Are you ready?" ↗
        - Lists go up, up, then down: "Faster ↗, cheaper ↗, and safer ↘."

        Ending a statement with a rise makes you sound unsure. Let the last word of a key point fall.

        ### v and w

        Many Hindi speakers use one sound for both v and w. For global ears, separate them: **v** = top teeth touch the bottom lip ("very", "value", "version"); **w** = round lips, no teeth ("we", "work", "well").

        The course's advice to read poetry aloud trains this melody. Shadowing tech talks trains it for work.
      `,
      bridge: [],
      files: [],
      lab: [
        {
          text: 'Say the same sentence three times, moving the stress. Notice how the meaning changes.',
          script:
            'WE shipped it on Friday.   (not another team)\nWe SHIPPED it on Friday.   (not just built it)\nWe shipped it on FRIDAY.   (not Monday)',
          result: 'Three different messages from one sentence.',
        },
        {
          text: 'Mark the stressed words in capitals, then say them.',
          script:
            'Our reports used to be THREE days late. //\nNow they arrive at SIX a.m. // EVERY day. //',
          result: 'The numbers and the new fact carry the beat.',
        },
        {
          text: 'v/w drill: slowly, then faster, five times.',
          script:
            "Very well. / We value our work. //\nVersion one / works very well. //\nWe've won / a very wide view. //",
          result: 'Teeth on lip for every v. Round lips for every w.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: '↗ ↗ ↘',
          predict: {
            prompt:
              "A list in a keynote: 'faster, cheaper, safer'. Which melody sounds finished and confident?",
            options: [
              "Up on 'faster', up on 'cheaper', down on 'safer'",
              'Down on all three',
              'Up on all three',
              'Flat on all three',
            ],
            answers: [0],
            why: "Rising tones say 'more is coming'. The final fall says 'done'.",
          },
        },
        {
          text: "In the [Shadowing Studio](/spotlight/studio/shadow), pick the 'v/w and stress' track. Press Hear it, then Say it, and match the underlined words.",
          result: 'Aim for 90% word match.',
          record: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            "'We cut costs by 40 percent.' The VP asks: 'Did you cut costs, or time?' Which word do you stress in your answer?",
          options: ['costs', 'we', 'by', 'percent'],
          answers: [0],
          why: 'Stress the word that answers the question: COSTS, not time.',
        },
      ],
    },
  ],
  mission: {
    title: 'Voice check',
    brief: 'Make your signature talk easy to follow for any accent.',
    tasks: [
      'Mark your 2-minute script with / and // pauses and CAPITAL stress words',
      'Score 8/10 or better in Stress Hunter twice',
      'Shadow ten lines in the Shadowing Studio with at least 85% match',
      'Record your signature talk at 120–145 words per minute',
      'Do the v/w drill every day for a week',
    ],
    hint: 'If the Mic Lab shows more than 150 wpm, add a // after each key point and try again.',
    solution:
      "Sample marked script\nI'm ARJUN. / I build DATA pipelines. //\nThe BIGGEST one / moves FIFTY million rows / every NIGHT. //\nLast year, / it FAILED / twice a WEEK. //\nToday, / it hasn't missed a morning / in TWO years. //\nMic Lab: 168 → 134 wpm",
  },
  cooldown:
    'Act 2 cool-down\nMy speed now: ___ wpm (baseline ___)\nThree words whose stress I fixed: ___\nv/w words that are still hard: ___',
};
