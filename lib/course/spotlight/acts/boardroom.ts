import type { SpotlightAct } from '@/types/spotlight';

/** Act 5: Boardroom. Talk like a CTO. */
export const act: SpotlightAct = {
  slug: 'boardroom',
  number: 5,
  title: 'Boardroom',
  tag: 'Talk like a CTO',
  hue: 15,
  story:
    "You've been invited to the quarterly review: ten senior leaders, ninety seconds each, and hard questions. Today you learn the executive update, how to answer tough questions calmly, and how to disagree without sounding rude or weak.",
  lessons: [
    {
      slug: 'executive-update',
      title: 'The 90-second executive update',
      pain: 'You get 90 seconds in the leadership review. You spend 70 of them on what your team did, run out of time, and never ask for the decision you needed.',
      fix: 'So you use the **executive update**: headline, progress, risk, ask, close. Ninety seconds, and the ask is never cut.',
      body: `
        | Part | Time | Example |
        |---|---|---|
        | Headline | 10 s | "The data platform is on track for the March launch." |
        | Progress | 20 s | "We've moved 34 of 40 sources. The six left are the small ones." |
        | Risk | 20 s | "One risk: the vendor's new API. If it slips, we slip one week. We've built a fallback." |
        | Ask | 20 s | "I need one decision today: approve the second region, about $8,000 a month." |
        | Close | 10 s | "On track, one risk covered, one decision needed. Thank you." |

        ### Sound like an owner

        | Junior sound | Senior sound |
        |---|---|
        | "I think maybe we can try to finish by March." | "We'll finish by March." |
        | "Sorry, small doubt, if possible…" | "One question." |
        | "We are facing some issues only." | "We have one problem. Here's the fix." |
        | "As you say, sir." | "I agree, and I'd add one thing." |
        | "I'll try my best." | "I'll own it. You'll have it on Friday." |

        Use "I" for decisions and ownership, "we" for the team's work. In most global tech companies, people use first names at every level, so follow the room rather than saying "sir" or "ma'am".
      `,
      bridge: [
        ['Report everything the team did', 'Headline, risk and ask; detail only if asked'],
        ["'I'll try my best'", "'I'll own it. You'll have it Friday.'"],
      ],
      files: [],
      lab: [
        {
          text: "Build your update in the [Talk Builder](/spotlight/studio/build) with the 'CTO update (90 s)' template.",
          result: 'About 150–200 words: roughly 90 seconds at 130 words a minute.',
        },
        {
          text: 'Senior-sound drill: say each line three times.',
          script:
            "We'll finish by March. //\nOne question. //\nWe have one problem. / Here's the fix. //\nI agree, / and I'd add one thing. //\nI'll own it. / You'll have it on Friday. //",
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Cut progress detail. Keep the headline, the risk and the ask.',
          predict: {
            prompt: 'Your update keeps running over 90 seconds. What do you cut first?',
            options: [
              'Detail in the progress section',
              'The ask',
              'The headline',
              'The risk and its fallback',
            ],
            answers: [0],
            why: 'Progress detail is the easiest to cut and the least useful to leaders. They need the headline, the risk and the ask to make decisions.',
          },
        },
        {
          text: 'Record your update with a timer. Cut words until it fits in 90 seconds.',
          result: 'Under 90 seconds, with the ask said in full.',
          record: true,
        },
        {
          text: "Give your next weekly update in this shape, even if it's only to your manager.",
          script: 'Headline: ____\nProgress: ____\nRisk: ____\nAsk: ____',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Which sentence sounds most like a CTO?',
          options: [
            "'We'll launch on March 15. One risk: the vendor API. We have a fallback.'",
            "'I think maybe we can try to launch by March, if possible.'",
            "'As you say, sir, we will do the needful.'",
            "'We are facing some issues only, but we will try our best.'",
          ],
          answers: [0],
          why: 'Certain, short, and it owns the risk. The others hedge, defer or blur.',
        },
      ],
    },
    {
      slug: 'hard-questions',
      title: 'Answer hard questions calmly',
      pain: 'A senior leader asks: "Why should we trust your numbers after last month\'s mistake?" Your heart races. You talk fast for three minutes and sound defensive.',
      fix: "So you use **pause, point, proof, stop**: breathe, answer in one sentence, give one proof, then stop talking. If you don't know, say so and promise a time.",
      body: `
        > [!remember]
        > **Pause** → **Point** → **Proof** → **Stop**

        - **Pause** for two seconds. Silence looks confident; the course calls it commanding the pause.
        - **Point**: the answer in one sentence.
        - **Proof**: one fact or example.
        - **Stop.** Don't add a second answer. If you need to, ask: "Does that answer your question?"

        ### Hostile or loaded questions

        Acknowledge the concern, then bridge to facts: "That's a fair concern. Here's what changed since last month: every number now passes an automatic check before it reaches the dashboard."

        ### When you don't know

        The course's sixth rule: admitting a limit is often the most articulate answer. "I don't know yet. I'll find out and send it to you by Thursday." Then keep the promise. Never guess a number in front of leaders.

        ### Buying time

        "Good question. Let me think for a second." · "Let me make sure I understood: you're asking whether…" Repeating the question also helps the whole room hear it.
      `,
      bridge: [],
      files: [],
      lab: [
        {
          text: 'Spin [Topic Roulette](/spotlight/studio/roulette) on the Boardroom category three times. Answer each with pause, point, proof, stop.',
          result: 'Each answer under 30 seconds, starting with a direct sentence.',
          record: true,
        },
        {
          text: "Practise the 'I don't know' script until it sounds calm.",
          script: "I don't know yet. / I'll find out / and send it to you / by Thursday. //",
          result: 'Calm, slow, and specific about when.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Admit it, and promise a time.',
          predict: {
            prompt: "A leader asks for a number you don't have. Best response?",
            options: [
              "'I don't have that number. I'll send it by 5 p.m. today.'",
              'Give your best guess so you look prepared',
              "'It's around 20 percent, I think, roughly, maybe.'",
              'Change the topic to something you know',
            ],
            answers: [0],
            why: 'A guessed number that turns out wrong damages trust for months. A promise you keep builds it.',
          },
        },
        {
          text: 'Ask a friend, or the AI guest in the Host Desk, to ask you five hard questions about your project. Record your answers.',
          script:
            '1. Why is this late?\n2. Why does it cost so much?\n3. Why should we trust these numbers?\n4. What happens if you leave?\n5. Why not just buy a tool?',
          result: 'Each answer: pause, a one-sentence point, one proof, stop.',
          partner: true,
        },
        {
          text: 'Break it: answer question 1 without pausing, defending every detail. Compare it with your calm version.',
          result:
            'The defensive version is longer and faster, and sounds guilty even when you are right.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: "A hostile question: 'Why do your projects always slip?' Best opening?",
          options: [
            "'That's a fair concern. Two of our last five slipped; here's what we changed.'",
            "'That's not true at all.'",
            "'Actually, basically, it's not our fault only; the vendor...'",
            "'Sorry, sir, we will try harder.'",
          ],
          answers: [0],
          why: 'Acknowledge, then facts. Denying sounds defensive, blaming sounds weak, and apologising without facts sounds junior.',
        },
      ],
    },
    {
      slug: 'disagree-politely',
      title: 'Disagree and push back, politely',
      pain: "Your director proposes a plan you know will fail. You were taught not to contradict seniors, so you say: \"Yes, sure, we'll do it.\" Three months later it fails, and you're asked why you didn't speak up.",
      fix: 'So you learn **polite pushback**: agree with the goal, question the method, offer an option. Global tech companies expect you to say it in the meeting, not after.',
      body: `
        In many global tech companies, staying silent when you disagree is seen as a problem, not as respect. The trick is to make disagreement feel safe:

        | Move | Phrase |
        |---|---|
        | Ask permission | "Can I offer a different view?" |
        | Agree with the goal | "I agree we need this live by June." |
        | Question the method | "I see a risk in doing it as one big release." |
        | Give the reason | "If one table fails, everything rolls back." |
        | Offer an option | "What if we release in three steps?" |
        | Commit | "If we go with one release, I'll make it work." |

        **Saying no to more work:** "I can do this, but not this week. Which should move: this, or the migration?" You don't refuse. You make the trade-off visible.

        These are the course's **thought wrappers**: short openers that make the hard part easier to say.
      `,
      bridge: [
        [
          'Say yes in the meeting, complain later',
          'Push back politely in the meeting, then commit',
        ],
        ["'Yes sir, as you say'", "'Can I offer a different view?'"],
      ],
      files: [],
      lab: [
        {
          text: 'Say the six moves in order for this situation.',
          script:
            'Director: "Let\'s move all 40 sources in one weekend."\nYou: Can I offer a different view? / I agree we need this done by June. /\nI see a risk in one big move: / if one source fails, / we roll back everything. /\nWhat if we move them in three batches? /\nIf we go with one weekend, / I\'ll make it work. //',
          result: 'Calm and respectful, and the risk is now on the table.',
        },
        {
          text: 'Trade-off drill: say no to extra work by naming the trade-off.',
          script:
            'I can take this on. / Not this week, though. /\nWhich should move: / this, / or the dashboard release? //',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'In the meeting, politely, with an option.',
          predict: {
            prompt:
              'Your manager suggests an approach you think is wrong. In a global tech company, when should you say so?',
            options: [
              'In the meeting, politely, with a reason and an option',
              "Never: it's disrespectful",
              'Only in a private chat after the decision',
              'In an email to their manager',
            ],
            answers: [0],
            why: "Speaking up early, with respect and an alternative, is expected. 'Disagree and commit' only works if you disagreed first.",
          },
        },
        {
          text: 'Write three pushback lines for real decisions in your team.',
          script: 'Decision: ____\nMy pushback: Can I offer a different view? ____',
        },
        {
          text: 'Push back once in a real meeting this week, using the six moves.',
          script: 'Meeting: ____\nWhat I said: ____\nWhat happened: ____',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'match',
          prompt: 'Match each line to its move.',
          pairs: [
            ['Can I offer a different view?', 'Ask permission'],
            ['I agree we need this by June.', 'Agree with the goal'],
            ['What if we do it in three steps?', 'Offer an option'],
            ["If we go with your plan, I'll make it work.", 'Commit'],
          ],
          why: 'Permission, agreement, option, commitment. The disagreement sits safely in the middle.',
        },
      ],
    },
  ],
  mission: {
    title: 'Quarterly review',
    brief: 'Prepare for a real leadership review.',
    tasks: [
      'Record a 90-second executive update with headline, progress, risk and ask',
      'Answer five hard questions with pause, point, proof, stop',
      "Use 'I don't know yet, I'll send it by…' at least once, and keep the promise",
      'Push back once in a real meeting using the six moves',
      "Replace five 'junior sound' phrases in your recordings with senior ones",
    ],
    hint: 'Ask the AI guest in the Host Desk to play a tough CFO and question you.',
    solution:
      'Sample update (88 seconds)\nHeadline: Platform on track for March 15.\nProgress: 34 of 40 sources moved; the last six are small.\nRisk: vendor API change; fallback ready; worst case one week.\nAsk: approve the second region today, about $8,000 a month.\nClose: On track, one risk covered, one decision needed.',
  },
  cooldown:
    'Act 5 cool-down\nMy update headline: ___\nThe hard question I fear most, and my answer: ___\nPushback I gave this week: ___',
};
