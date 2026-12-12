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
    {
      slug: 'four-voices',
      title: 'Four voices: volume, pitch and tone on purpose',
      pain: "Your update, your story and your ask all sound the same: same volume, same pitch, same speed. The room can't hear which part matters, so the ask at the end gets the same attention as the agenda slide.",
      fix: 'So you choose a **voice for the moment**: **Explain** (even and clear), **Decide** (lower, slower, falling), **Rally** (louder, wider, more energy) and **Connect** (softer and warmer). They are four settings of the same four dials: volume, pitch, pace and tone.',
      body: `
        The first lessons of this act made you easy to understand. This one makes the **meaning of each moment** easy to hear. Your voice has four dials:

        | Dial | Turn it up for | Turn it down for |
        |---|---|---|
        | Volume | The headline, a call to action | A key number, a personal story, a secret |
        | Pitch | Energy, a question, a list that goes on | A decision, a final point: end low |
        | Pace | Excitement, an easy list | A key point, a number, a hard truth |
        | Tone | A smile you can hear: warm and open | Neutral: facts, risk, bad news |

        ### Four voices for four moments

        | Voice | When | How it sounds |
        |---|---|---|
        | **Explain** | A design review, a demo, a walk-through | Even volume, natural pitch, a pause after each new term |
        | **Decide** | The ask, a decision, pushback, bad news | Lower, slower, every sentence falls at the end, then silence |
        | **Rally** | A launch, a vision, the opening and the close | Louder, a wider pitch range, a little faster, then a sudden stop |
        | **Connect** | A story, a 1:1, thanking the team, a guest | Softer, closer, a smile you can hear |

        Most of a tech talk is **Explain**. Switch on purpose where it matters: **Rally** to open and close, **Connect** for the story, **Decide** for the ask.

        ### Volume: three levels

        - **Room level**: the back row hears you without effort. On a call, a little louder than feels natural.
        - **Stage level**: one step up, for the headline and the call to action.
        - **Lean-in level**: one step **down**, for the one line you want remembered. A quieter line makes people lean in. A shouted line makes them lean back.

        > [!remember]
        > Change one dial at a time. The ear notices a clear change, not a big one.
      `,
      note: '**Where the popular story is off.** "A leader has a deep voice." In a 2012 study, Klofstad, Anderson and Peters found that listeners preferred lower-pitched recordings of one sentence for leadership. That is a lab result about pitch, not a reason to push your whole voice down. Keep your natural pitch, and let it fall at the end of a decision.',
      bridge: [
        ['One voice for the whole talk', 'A voice chosen for each moment'],
        [
          'Louder to sound confident',
          'Lower and slower to sound sure; softer to make them lean in',
        ],
        ['The ask goes up at the end, like a question', 'The ask falls at the end, then silence'],
      ],
      files: [
        {
          name: 'voice_map.txt',
          text: 'Voice map for my signature talk\nOpening: ____ (Rally)\nContext and tech: ____ (Explain)\nStory: ____ (Connect)\nThe ask: ____ (Decide)\nClose: ____ (Rally)',
        },
      ],
      lab: [
        {
          text: 'Say one line in all four voices. Record it and listen back.',
          script:
            'Explain:  We moved the reports / to six a.m. //\nDecide:   We moved the reports / to six a.m. //\nRally:    We moved the reports / to SIX a.m. //\nConnect:  We moved the reports / to six a.m. //',
          result:
            'Four different messages from the same seven words. If two sound the same, make a clearer change on one dial.',
          record: true,
        },
        {
          text: 'Volume ladder: say the three lines at three levels: room, stage, then lean-in.',
          script:
            'Room:     This quarter, / we cut the cloud bill. //\nStage:    This is the result. //\nLean-in:  Forty percent. // Every month. //',
          result: 'The quiet line is the one people remember.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Decide.',
          predict: {
            prompt: 'You ask the VP for two more engineers. Which voice do you use for the ask?',
            options: [
              'Decide: lower, slower, falling at the end, then stop',
              'Rally: louder and faster, to show energy',
              'Connect: soft and warm, so it feels friendly',
              'Explain: even, like the rest of the update',
            ],
            answers: [0],
            why: "An ask is a decision you want them to make. A steady, falling voice sounds sure. A rising or rushed one invites 'let's discuss it later'.",
          },
        },
        {
          text: 'Break it: say the ask with your pitch going up at the end, like a question. Then say it falling, and stop.',
          script:
            'So we need / two more engineers / by March? ↗\nSo we need / two more engineers / by March. ↘ //',
          result:
            'The rising version asks for permission. The falling version asks for a decision.',
          breakIt: true,
        },
        {
          text: 'Fill in the voice map above for your signature talk. Record it in the [Mic Lab](/spotlight/studio/mic) and listen for each switch.',
          result: 'At least three switches you can hear: Rally, Connect and Decide.',
          record: true,
        },
        {
          text: 'At work: in your next standup or review, use the Decide voice for one sentence, your ask or your decision.',
          result: 'Notice whether people answer the ask at once.',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'You want the room to remember one number. What do you do with your volume?',
          options: [
            'Drop it one level and slow down on the number',
            'Shout the number',
            'Keep it the same as everything else',
            'Speed up so the number sounds exciting',
          ],
          answers: [0],
          why: 'A quieter, slower line stands out against the rest, and people lean in to hear it.',
        },
        {
          type: 'choice',
          prompt: 'Which part of a talk usually needs the Connect voice?',
          options: [
            'The personal story',
            'The architecture diagram',
            'The budget ask',
            'The agenda',
          ],
          answers: [0],
          why: 'A story lands when it sounds like you are talking to one friend: softer, warmer and closer.',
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
      'Record your signature talk with a voice map: Rally, Explain, Connect, Decide',
    ],
    hint: 'If the Mic Lab shows more than 150 wpm, add a // after each key point and try again.',
    solution:
      "Sample marked script\nI'm ARJUN. / I build DATA pipelines. //\nThe BIGGEST one / moves FIFTY million rows / every NIGHT. //\nLast year, / it FAILED / twice a WEEK. //\nToday, / it hasn't missed a morning / in TWO years. //\nMic Lab: 168 → 134 wpm",
  },
  cooldown:
    'Act 2 cool-down\nMy speed now: ___ wpm (baseline ___)\nThree words whose stress I fixed: ___\nv/w words that are still hard: ___\nMy hardest voice to switch into: ___',
};
