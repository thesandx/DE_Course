import type { SpotlightAct } from '@/types/spotlight';

/** Act 4: Campfire. Stories and numbers that stick. */
export const act: SpotlightAct = {
  slug: 'story',
  number: 4,
  title: 'Campfire',
  tag: 'Stories and numbers that stick',
  hue: 4,
  story:
    'Your talks are clear and well structured now. But a week later, nobody remembers them. People forget lists. They remember stories, faces, feelings and one good number. Today you learn the 60-second story.',
  lessons: [
    {
      slug: 'sixty-second-story',
      title: 'The 60-second story',
      pain: 'You share the lessons from a failed launch as five bullet points. People nod. A week later, nobody remembers a single one.',
      fix: 'So you tell it as a **story**: situation, problem, struggle, turn, result, lesson. Sixty seconds, one moment, simple past tense.',
      body: `
        > [!remember]
        > **Situation** → **Problem** → **Struggle** → **Turn** → **Result** → **Lesson**

        | Part | Time | Example |
        |---|---|---|
        | Situation | 10 s | "It was a Friday night in March. Our biggest client's dashboard went blank." |
        | Problem | 10 s | "Their CEO had a board meeting at nine the next morning." |
        | Struggle | 15 s | "We tried three fixes. Each one failed. At 2 a.m., we were out of ideas." |
        | Turn | 10 s | "Then our newest engineer asked: 'What changed this week?'" |
        | Result | 10 s | "One line in a config file. Fixed at 2:40. The CEO never knew." |
        | Lesson | 5 s | "Now, in every incident, our first question is: what changed?" |

        Story rules for a second-language speaker:

        - **Simple past tense** all the way: went, tried, failed, asked. Not "I am going", not "what happens is".
        - **One specific moment**, with a time and a place. "Friday, 2 a.m." beats "once".
        - **One line of dialogue**: something a person actually said. Dialogue wakes people up.
        - **Stop after the lesson.** No "so yeah, that's my story".

        The Speak Well course calls this "filling in the outline": use your own life to make the picture sharp.
      `,
      bridge: [],
      files: [
        {
          name: 'story_outage.txt',
          text: 'It was a Friday night in March. /\nOur biggest client\'s dashboard / went blank. //\nTheir CEO had a board meeting / at nine the next morning. //\nWe tried three fixes. / Each one failed. /\nAt two a.m., / we were out of ideas. //\nThen our newest engineer, Priya, / asked one question: /\n"What changed this week?" //\nOne line in a config file. / Fixed at two-forty. /\nThe CEO never knew. //\nNow, / in every incident, / our first question is: / what changed?',
        },
      ],
      lab: [
        {
          text: 'Read story_outage.txt (above) aloud twice, with the pauses.',
          result: 'About 45–60 seconds each time.',
        },
        {
          text: "Write your own: 'a time something broke, and what I learned', using the six parts.",
          script:
            'Situation (time + place): ____\nProblem (what was at stake): ____\nStruggle (what you tried): ____\nTurn (one line of dialogue): ____\nResult: ____\nLesson: ____',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Time + place + problem.',
          predict: {
            prompt: 'Which opening line pulls an audience into a story fastest?',
            options: [
              "'It was 2 a.m. on a Friday, and our biggest client's dashboard was blank.'",
              "'I want to talk about the importance of change management.'",
              "'So basically, what happened is, there was one issue.'",
              "'Incidents are a part of every engineer's life.'",
            ],
            answers: [0],
            why: 'A time, a place and a problem. The others are lectures or blue-sky language.',
          },
        },
        {
          text: "Record your story. Target 60–75 seconds. In the Mic Lab, look for 'what happens is' and present-tense slips.",
          result: 'Simple past tense, under 75 seconds, ending on the lesson.',
          record: true,
        },
        {
          text: 'Tell your story to one person at lunch this week, without notes.',
          script: 'Who I told: ____\nTheir reaction: ____',
          partner: true,
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put the story spine in order.',
          steps: [
            'Situation: a time and a place',
            'Problem: what was at stake',
            'Struggle: what you tried',
            'Turn: the moment it changed',
            'Result: what happened',
            'Lesson: what you do differently now',
          ],
          why: 'Six parts, about 60 seconds. The turn is where the audience leans in.',
        },
      ],
    },
    {
      slug: 'make-them-feel',
      title: 'Make them feel it',
      pain: 'You say: "It was a very stressful week." The audience hears a fact, not a feeling. Your story is accurate and completely flat.',
      fix: 'So you **show the feeling** with one physical detail, or build an **emotional bridge**: ask the audience to remember their own version of that feeling.',
      body: `
        Two tools from the Speak Well course, made simple:

        ### 1. One physical detail

        | Tell | Show |
        |---|---|
        | I was nervous. | My hands were shaking so much I couldn't type the password. |
        | It was a long night. | We ordered breakfast before we went home. |
        | The client was angry. | The client stopped saying "please". |

        Use **one sense**: what you saw, heard or felt in your body. One is enough. (The course's TAKES list: time, audio, kinesthetic, eyes, smell.)

        ### 2. Emotional bridge

        "Think of the last time your phone died right when you needed a map. That's how our users felt every morning." The audience brings the feeling from their own life.

        ### 3. Light humour, safely

        Laugh at yourself, never at a group. Situational humour travels across countries. Wordplay and cricket jokes usually don't.
      `,
      bridge: [
        ["'It was very stressful.'", "'I read the error message four times before I believed it.'"],
        ['Jokes about people', 'A small mistake of your own, told with a smile'],
      ],
      files: [],
      lab: [
        {
          text: "Turn each 'tell' into 'show', aloud.",
          script: 'I was very tired.\nThe meeting was boring.\nThe customer was happy.',
          result:
            'Examples: "I fell asleep on the bus and missed my stop." / "Three people were checking email." / "She sent us a thank-you note and a box of sweets."',
        },
        {
          text: 'Write one emotional bridge for the main problem your product solves.',
          script: "Think of the last time you ____. / That's how our ____ felt / every ____. //",
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Laugh at yourself.',
          predict: {
            prompt: 'For a global audience, which opener is safest and still warm?',
            options: [
              'A small mistake you made, told with a smile',
              "A joke about another country's accent",
              'A cricket pun',
              'A long quote from a famous person',
            ],
            answers: [0],
            why: "Self-directed, situational humour works everywhere. Accent jokes and local sports puns don't.",
          },
        },
        {
          text: "Add one 'show' detail and one bridge to your outage story, then record it again.",
          result: 'Same story, but now people lean in at the detail.',
          record: true,
        },
        {
          text: 'Break it: tell the story using only abstract words: stressful, challenging, difficult. Compare the two recordings.',
          result: 'The abstract version sounds like a report, not a story.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Which line SHOWS a feeling instead of telling it?',
          options: [
            "'I read the error message four times before I believed it.'",
            "'I was extremely shocked.'",
            "'It was a very emotional moment.'",
            "'I felt many feelings.'",
          ],
          answers: [0],
          why: 'An action the audience can picture. They supply the shock themselves.',
        },
      ],
    },
    {
      slug: 'numbers-that-land',
      title: 'Numbers that land',
      pain: 'You say: "We processed 12.4 crore records with 99.95 percent availability and reduced p95 latency by 37.6 percent." Three numbers in one breath, one of them in crore. Nobody remembers any of them.',
      fix: 'So you **round, convert and compare**: one big number per point, said slowly, turned into something people can feel.',
      body: `
        | Move | Before | After |
        |---|---|---|
        | Round | 37.6% | "almost 40 percent" |
        | Convert | 12.4 crore records | "124 million records" |
        | Compare | 99.95% availability | "less than four and a half hours of downtime a year" |
        | Per second / per person | 3 million queries a day | "about 35 every second" |

        - **One number per sentence.** Two at most on a slide.
        - **Pause before and after** the number: "We cut costs by / forty percent. //"
        - **Say big numbers slowly and in full**: "one hundred and twenty-four million", not "124M".
        - **Use the audience's units**: dollars or euros for a global room; rupees too, if it helps.
      `,
      note: '**Check your maths out loud.** 1 lakh = 100,000 · 1 crore = 10 million · 100 crore = 1 billion. A wrong conversion on stage costs more credibility than any accent.',
      bridge: [],
      files: [],
      lab: [
        {
          text: 'Convert aloud.',
          script: '4.6 crore rows per day\n85 lakh users\n2 crore rupees saved per year',
          result:
            "46 million rows a day\n8.5 million users\n20 million rupees a year (for a global room, convert to dollars at today's rate)",
        },
        {
          text: "Make one metric from your work human with 'per second' or 'per person'.",
          script: 'Metric: ____\nPer second / per person / per day: ____',
          result: 'Example: "3 million queries a day" = "about 35 every second".',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: '26 million.',
          predict: {
            prompt: "'2.6 crore' in international numbers is…",
            options: ['26 million', '2.6 million', '260 million', '26 billion'],
            answers: [0],
            why: '1 crore = 10 million, so 2.6 crore = 26 million.',
          },
        },
        {
          text: 'Say your three most important numbers with a pause before and after each. Record and listen: can you hear every number clearly?',
          script: 'We cut costs by / ____. //\nWe now serve / ____. //\nEvery ____, / we ____. //',
          record: true,
        },
        {
          text: 'Watch any recent product launch (Apple, Google, Microsoft) and write down how the speaker said one big number.',
          script: 'Speaker: ____\nThe number, as they said it: ____',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: "What's the best way to present a speed gain on a slide and out loud?",
          options: [
            "One big rounded number, said slowly: 'Twice as fast.'",
            "Three decimals: 'A 107.4% improvement in p95.'",
            'A table of twelve latency figures',
            "'Significantly faster in most cases.'",
          ],
          answers: [0],
          why: 'One rounded, comparative number lands. The details can go in an appendix.',
        },
      ],
    },
  ],
  mission: {
    title: 'Campfire night',
    brief: 'Make your signature talk memorable.',
    tasks: [
      'Write and record two 60-second stories: one failure, one win',
      'Add one physical detail and one emotional bridge to each story',
      'Convert every lakh and crore number in your talk, and round every decimal',
      'Put one story inside your signature talk, right after the problem',
      'Tell one story to a colleague without notes',
    ],
    hint: 'A failure story where you learned something builds more trust than a win story.',
    solution:
      'Sample talk skeleton\nMap: the problem, what we built, what\'s next\nProblem + story: "It was 2 a.m. on a Friday..."\nWhat we built: a self-healing pipeline (analogy: a save point in a video game)\nNumber: "Two failures a week, to zero in six months."\nNext: the ask',
  },
  cooldown:
    "Act 4 cool-down\nMy best story, in one line: ___\nThe number I'll always say slowly: ___\nThe detail that made people lean in: ___",
};
