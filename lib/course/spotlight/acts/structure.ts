import type { SpotlightAct } from '@/types/spotlight';

/** Act 3: Whiteboard room. Answer first, then explain. */
export const act: SpotlightAct = {
  slug: 'structure',
  number: 3,
  title: 'Whiteboard room',
  tag: 'Answer first, then explain',
  hue: 13,
  story:
    'Thursday. A VP asks you a simple question in the corridor, and you answer with the whole history of the project. She says: "So… is that a yes?" Today you learn the structures senior speakers use without thinking, including the one that calms an angry customer.',
  lessons: [
    {
      slug: 'answer-first',
      title: 'Answer first',
      pain: 'The VP asks: "Will the migration finish by March?" You start: "So basically, in October we started, and then the vendor…" After 40 seconds she cuts in: "Yes or no?"',
      fix: 'So you **put the answer first**, then give two or three reasons, then stop. Details only if they ask. Consultants call it the pyramid principle; the military calls it BLUF: bottom line up front.',
      body: `
        Senior people listen for the answer. Until they hear it, everything else is noise. Give it in your first sentence.

        > [!remember]
        > **Answer** → because → **2–3 reasons** → if asked → **Details**

        For any question, use **PREP**:

        | Step | Say | Example |
        |---|---|---|
        | Point | the answer, in one sentence | "Yes, we'll finish by March 15." |
        | Reason | why | "The two big risks are already closed." |
        | Example | one proof | "Last week we moved the largest table, two billion rows, with zero errors." |
        | Point | the answer again | "So March 15 is safe." |

        The Speak Well course trains the same muscle with **essence writing**: write the idea in 100 words, then 50, then 25. Your 25-word version is your first sentence.
      `,
      bridge: [
        ['Start with history and background', 'Start with the answer'],
        ['Explain everything you know', 'Give 2–3 reasons, then stop'],
      ],
      room: 'ladder',
      files: [],
      lab: [
        {
          text: 'Run the Essence Ladder above on your project: 100 → 50 → 25 words.',
          result:
            'Your 25-word version is what you say when someone senior asks "What are you working on?"',
        },
        {
          text: 'Answer each question aloud with PREP, in under 30 seconds.',
          script:
            "Q1. Is the new dashboard ready?\nQ2. Why did last night's job fail?\nQ3. Do we need more people on your team?",
          result: 'Each answer starts with yes, no, or a number.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Answer + reason + new date, in one breath.',
          predict: {
            prompt: "'Why is the project late?' Which first sentence is best?",
            options: [
              "'We're two weeks late because the vendor API changed; we'll finish on the 20th.'",
              "'So basically, when we started in October...'",
              "'There are many reasons; it's a complex situation.'",
              "'Actually, it's not fully our fault.'",
            ],
            answers: [0],
            why: 'The answer, the reason and the new date, all in sentence one. Everything else is optional.',
          },
        },
        {
          text: 'Break it: answer Q1 with the full history first and record it. Then answer with PREP. Compare the lengths.',
          result:
            "The history version is usually three or four times longer, and still doesn't answer the question.",
          record: true,
          breakIt: true,
        },
        {
          text: 'In your next standup, give your update as one sentence of result and one sentence of blocker.',
          script: 'Done: ____\nBlocked by: ____',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put PREP in order.',
          steps: [
            'Point: the answer in one sentence',
            'Reason: why',
            'Example: one proof',
            'Point: the answer again',
          ],
          why: "Answer, reason, proof, answer. Under 30 seconds, and the listener never has to ask 'so is that a yes?'",
        },
      ],
    },
    {
      slug: 'maps-and-signposts',
      title: 'Maps and signposts',
      pain: "Your 10-minute talk is one long river of sentences. Halfway through, the audience can't tell if you are starting, in the middle, or almost done. They stop listening and pick up their phones.",
      fix: 'So you **give a map** at the start ("Three things: the problem, what we built, what\'s next") and **signpost** every turn ("That was the problem. Now, what we built.").',
      body: `
        A map plus signposts is the biggest clarity upgrade for a second-language speaker. If a listener misses one sentence because of your accent, the next signpost puts them back on track.

        ### The rule of three

        Three points feel complete and are easy to remember. Two feels thin; five feels like a shopping list. Carmine Gallo shows how often Steve Jobs used it.

        ### Ready-made structures

        | Structure | Use it for | Shape |
        |---|---|---|
        | What? So what? Now what? | updates, incidents | what happened → why it matters → what we do next |
        | SCQA | proposals | situation → complication → question → answer |
        | Problem, solution, benefit | demos, launches | the pain → what we built → what you get |
        | Past, present, future | team or project stories | where we were → where we are → where we're going |

        ### Signposts and runway

        "Let's start with…" · "That's the first point. The second is…" · "Here's where it gets interesting." · "Let me pull that together." The course's **runway and takeoff** works as a signpost too: end one sentence with the words that start the next.
      `,
      bridge: [],
      room: 'build',
      files: [],
      lab: [
        {
          text: "In the Talk Builder above, pick 'What? So what? Now what?' and build a 90-second update on your project.",
          result: 'A script of about 150–200 words, ready to read aloud.',
        },
        {
          text: 'Write a three-part map for your signature talk and say it as your second sentence.',
          script: "I'll cover three things: ____, ____, and ____. //",
          result: 'Now the audience knows the length and the shape of your talk.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Three groups.',
          predict: {
            prompt: 'You have five points for a 5-minute talk. Best move?',
            options: [
              'Group them into three',
              'Present all five, quickly',
              'Cut down to one',
              'Put them on one slide and read it',
            ],
            answers: [0],
            why: 'Three groups are easy to follow and remember. Merge the related points.',
          },
        },
        {
          text: 'Record your signature talk again, with the map and a signpost at every turn.',
          script: "First, ____. // That's the problem. / Now, ____. // Finally, ____. //",
          result: 'Play it back: can you hear exactly where each part starts?',
          record: true,
        },
        {
          text: 'Say this runway-and-takeoff chain aloud.',
          script:
            'We built a new pipeline. /\nThe new pipeline cut our costs. /\nThose savings paid for two more engineers. /\nThose engineers are building our next product. //',
          result: 'Each sentence starts where the last one ended.',
        },
      ],
      checks: [
        {
          type: 'match',
          prompt: 'Match each structure to the moment it fits best.',
          pairs: [
            ['What? So what? Now what?', 'A quick incident update'],
            ['SCQA', 'A proposal that asks for a decision'],
            ['Problem, solution, benefit', 'A product demo'],
            ['Past, present, future', 'The story of your team'],
          ],
          why: 'Pick the structure before you pick the words. The structure does half the work.',
        },
      ],
    },
    {
      slug: 'explain-to-non-tech',
      title: 'Explain tech to non-tech people',
      pain: "The CFO asks why the reports were late. You explain checkpoint offsets and CDC backfills. He nods politely and checks his phone. He still doesn't know whether to worry.",
      fix: 'So you translate every technical fact into **one analogy plus its business impact**: time, money, risk or customers. Tech is the "how". Leaders buy the "so what".',
      body: `
        Use the **so-what ladder**: say the tech fact, then climb until you reach something a leader cares about.

        > [!remember]
        > **Tech fact** → so what? → **Effect** → so what? → **Business impact**
        > "The job restarts from a checkpoint" → "A crash at 3 a.m. costs 10 minutes, not 6 hours" → "Leaders always have numbers by 9 a.m."

        ### Analogies

        Formula: **"X is like Y, because Z."** Take Y from everyday life in any country (kitchens, traffic, post offices, libraries). Avoid cricket or Bollywood when the room is global.

        | Tech | Analogy |
        |---|---|
        | API | A waiter: you don't walk into the kitchen; you ask the waiter, who brings back what you ordered. |
        | Cache | Keeping today's files on your desk instead of walking to the store room each time. |
        | Checkpoint | A save point in a video game: a crash sends you back a few minutes, not to the start. |
        | Data warehouse | One library where every department's books sit on shared shelves with one catalogue. |
        | Latency | The delay between pressing a doorbell and someone opening the door. |

        ### Numbers people can feel

        Steve Jobs introduced the first iPod not as "5 GB of storage" but as "1,000 songs in your pocket". Do the same: 99.95% uptime becomes "less than four and a half hours of downtime a year".

        And avoid **blue-sky language** (the course's term): don't explain what leaders already know. Spend your words on what only you know.
      `,
      bridge: [],
      files: [],
      lab: [
        {
          text: 'Climb the so-what ladder aloud for one fact from your work.',
          script: 'Tech fact: ____\nSo what? ____\nSo what? ____ (time, money, risk or customers)',
          result: 'The last line is what you say FIRST to a leader.',
        },
        {
          text: 'Write analogies for three things you work on, using the formula, and say them.',
          script: '____ is like ____, because ____.',
          result: 'Test: would your parents understand it?',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'About 4.4 hours a year.',
          predict: {
            prompt: 'Your system has 99.95% availability. Which version will a CFO remember?',
            options: [
              "'Less than four and a half hours of downtime in a whole year'",
              "'Three and a half nines'",
              "'A 99.95% availability SLA'",
              "'Very high availability'",
            ],
            answers: [0],
            why: '0.05% of 8,760 hours is about 4.4 hours. Turn percentages into time, money or people.',
          },
        },
        {
          text: 'Explain one technical topic to a non-technical friend or family member in 60 seconds. Ask them to repeat it back in one sentence.',
          script: 'Topic: ____\nTheir one-sentence version: ____',
          result: 'If their sentence matches your main point, you explained it well.',
          partner: true,
        },
        {
          text: 'Break it: explain the same topic with every technical term you know, for 30 seconds. Watch their face.',
          result: "That face is your CFO's face.",
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            "The CFO asks: 'Should I worry about last night's data outage?' Best first sentence?",
          options: [
            "'No. Reports were two hours late, no data was lost, and we've fixed the cause.'",
            "'The Kafka consumer lag spiked because of a rebalance.'",
            "'It's a complex distributed-systems issue.'",
            "'Actually, basically, it was a small issue only.'",
          ],
          answers: [0],
          why: 'Answer first (no), then the impact in his terms (late, not lost), then the fix. The Kafka detail is for engineers.',
        },
      ],
    },
    {
      slug: 'calm-the-customer',
      title: 'Calm an upset customer or stakeholder',
      pain: 'A client joins the call angry: "Your pipeline broke our dashboard again. This is the third time." You start to explain the root cause in detail. He gets angrier, because he hears excuses, not help.',
      fix: 'So you use **listen, name, own, next, confirm**: let them finish, name the impact in their words, own your part, give the next step with a time, then confirm it in writing.',
      body: `
        ### First the person, then the problem

        An upset person cannot hear a technical explanation yet. First they need to know that you understand the impact on them. Only then can they listen to the fix.

        | Step | Say | Do not say |
        |---|---|---|
        | **Listen** | (Silence. Let them finish. Take notes.) | "Yes, but…" |
        | **Name** | "So your sales team had no numbers for this morning's review." | "I understand your frustration." (sounds like a script) |
        | **Own** | "That's on us. Our job failed and our alert didn't reach the right person." | "Actually, the source system sent bad data only." |
        | **Next** | "The data will be back by 11 a.m. your time. I'll call you at 11:15 to confirm." | "We will look into it." |
        | **Confirm** | "I'll send this plan in an email within 15 minutes." | (Nothing in writing.) |

        > [!remember]
        > **Listen** → **Name** → **Own** → **Next** → **Confirm**

        ### Own your part, not every part

        Owning is not the same as taking all the blame. If the source system sent bad data, say it after you own your part: "Our check should have caught it. We are adding that check this week." Leaders trust the person who fixes, not the person who explains whose fault it was.

        ### Lower your voice, slow down

        When the other person gets louder and faster, go a little lower and slower. Use the Connect voice from the [four voices lesson](/spotlight/acts/voice/four-voices). Your calm slows the room down.

        ### After the fix: the follow-up

        Within a day, send three lines: what happened, what you fixed, what you changed so it does not happen again. The follow-up is often what the customer remembers.
      `,
      bridge: [
        ['Explain the root cause first', 'Name their impact first, then the fix'],
        ["'We will look into it'", "'Data back by 11 a.m. I'll call you at 11:15.'"],
      ],
      files: [
        {
          name: 'upset_customer_script.txt',
          text: 'Name: "So ____ (their impact, in their words)."\nOwn: "That\'s on us. ____ (our part)."\nNext: "____ (fix) by ____ (time, their time zone). I\'ll ____ (check-in) at ____."\nConfirm: "I\'ll send this in an email within 15 minutes."\nFollow-up (next day): What happened · What we fixed · What we changed',
        },
      ],
      lab: [
        {
          text: 'Say the full response out loud, slowly and a little lower than your normal voice.',
          script:
            "So your sales team / had no numbers / for this morning's review. //\nThat's on us. / Our job failed, / and our alert / didn't reach the right person. //\nThe data will be back / by 11 a.m. your time. //\nI'll call you at 11:15 / to confirm. //",
          result: 'About 110 words a minute, falling at the end of each sentence.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Name the impact first.',
          predict: {
            prompt: 'The customer has just finished shouting. What is your first sentence?',
            options: [
              "'So your team had no numbers for this morning's review.'",
              "'The root cause was a schema change in the source system.'",
              "'I understand your frustration, sir.'",
              "'This was not our fault.'",
            ],
            answers: [0],
            why: 'Naming the impact in their words shows you listened. A root cause comes later; a script line and a defence both make it worse.',
          },
        },
        {
          text: 'Ask a friend, or the AI guest in the [Host Desk](/spotlight/studio/host), to play an angry customer. Use the five steps. Record it.',
          result:
            'You speak less than the customer in the first minute, and your first full sentence names their impact.',
          partner: true,
          record: true,
        },
        {
          text: 'Break it: answer the same complaint by explaining the root cause first. Notice how long you talk before the customer hears a fix.',
          result:
            'Usually more than a minute. To the customer, every second of it sounds like an excuse.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put the steps for an upset customer in order.',
          steps: [
            'Listen until they finish',
            'Name the impact in their words',
            'Own your part',
            'Give the next step with a time',
            'Confirm it in writing',
          ],
          why: 'The person needs to feel heard before they can hear a plan, and a plan in writing is a plan they can trust.',
        },
      ],
    },
  ],
  mission: {
    title: 'Structure your signature talk',
    brief: 'Turn your talk into something a VP can follow even if she misses a sentence.',
    tasks: [
      'Run the Essence Ladder (100 → 50 → 25) on your project',
      'Rebuild your talk with a three-part map and a signpost at every turn',
      "Add one analogy and one 'number people can feel'",
      'Answer five typical leader questions with PREP, each under 30 seconds, recorded',
      'Explain your work to a non-technical person and get it back in one sentence',
      'Role-play an upset customer with listen, name, own, next, confirm',
    ],
    hint: "Use the Talk Builder's 'Problem, solution, benefit' or 'Apple-style launch' template for the talk, and 'PREP answer' for the questions.",
    solution:
      'Sample 25-word essence\n"Our pipeline gives leaders yesterday\'s numbers by 6 a.m. every day. It used to fail twice a week. Now it repairs itself in minutes."',
  },
  cooldown:
    "Act 3 cool-down\nMy 25-word essence: ___\nMy best analogy: ___\nThe structure I'll use most: ___",
};
