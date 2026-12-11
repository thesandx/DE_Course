import type { SpotlightAct } from '@/types/spotlight';

/** Act 6: Talk-show set. Make the guest shine. */
export const act: SpotlightAct = {
  slug: 'host',
  number: 6,
  title: 'Talk-show set',
  tag: 'Make the guest shine',
  hue: 5,
  story:
    'Your company asks you to host its internal podcast, or a fireside chat with a visiting CTO. Hosting is a different skill: the guest is the star. Your job is to open the door, ask the right questions, listen, and keep time.',
  lessons: [
    {
      slug: 'open-the-show',
      title: 'Open the show and introduce the guest',
      pain: 'You open with: "Hello everyone, welcome, so today we have with us one guest, she is working in AI, over to you ma\'am." The energy drops before the first question.',
      fix: 'So you open with a **hook**, then introduce the guest with **name, role, one impressive detail, and why today**. Twenty seconds that make the audience lean in.',
      body: `
        ### The cold open (10–20 s)

        Start with a question, a surprising fact or a moment: "What do you do when the cloud goes down for nine hours? Our guest has done it."

        ### The introduction formula

        | Part | Example (practice guest) |
        |---|---|
        | Name + role | "Meera Iyer leads site reliability at a payments company." |
        | One impressive detail | "Last year, her team kept payments running through a nine-hour cloud outage." |
        | Why today | "We're launching in two new regions next month, so I wanted to ask her how to prepare." |
        | Welcome | "Meera, welcome." |

        - Learn to say the guest's name correctly. Ask them before the show.
        - Smile, and look at the guest when you say "welcome".
        - Never say "over to you". Ask a real first question instead.
      `,
      bridge: [],
      room: 'host',
      files: [],
      lab: [
        {
          text: 'In the Host Desk above, press New guest and read the guest card.',
          result: 'An invented practice guest with a role, a story and three facts.',
        },
        {
          text: 'Write the introduction with the formula and say it aloud in under 20 seconds.',
          script:
            '[Name] [role]. //\n[One impressive detail]. //\n[Why today]. //\n[Name], / welcome. //',
          result: 'Under 20 seconds, ending with the name and "welcome".',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'An open, specific, visual question.',
          predict: {
            prompt: 'Which first question gets a guest talking?',
            options: [
              "'Take us back to the night of the outage. What was the first thing you saw?'",
              "'Did you have a hard time?'",
              "'Can you tell us about yourself?'",
              "'So, AI is very important, isn't it?'",
            ],
            answers: [0],
            why: "Open, specific and visual. Yes/no questions and 'tell us about yourself' give short or vague answers.",
          },
        },
        {
          text: 'Record a 45-second cold open and introduction for two different practice guests.',
          result: 'Different hooks, same formula.',
          record: true,
        },
        {
          text: "Break it: open with 'Hello everyone, today we have one guest, over to you.' Compare the energy of the two recordings.",
          result: 'The formula version sounds like a show. The other sounds like a meeting.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put the show opening in order.',
          steps: [
            'Hook: a question, fact or moment',
            'Name and role',
            'One impressive detail',
            'Why this guest, today',
            'Welcome by name, then the first question',
          ],
          why: 'Hook first to win attention, then give the audience a reason to care about the guest.',
        },
      ],
    },
    {
      slug: 'open-questions',
      title: 'Questions that open people up',
      pain: 'You prepared ten questions and read them one after another. The guest says something amazing about failure, and you ignore it and read question four. The show feels like someone filling in a form.',
      fix: 'So you ask **open questions**, then **listen for the gold** and follow it with the follow-up ladder. Your prepared list is a safety net, not a script.',
      body: `
        ### Open questions

        Start with **what, how, why** or **"Tell me about…"**. Avoid yes/no questions, and never ask two questions in one.

        ### The follow-up ladder

        | Rung | Phrase |
        |---|---|
        | Echo | Repeat their key words as a question: "Fail fast?" |
        | Expand | "Say more about that." |
        | Picture | "What did that look like? Walk us through it." |
        | Feeling | "How did that feel in the moment?" |
        | Lesson | "What would you tell someone facing that today?" |

        The echo is the easiest and most powerful rung: two words that prove you were listening. (Negotiators call it mirroring.)

        ### Listening

        The course's "edge of the map" advice fits hosting perfectly: don't plan your next question while the guest is talking. Listen. Your next question is inside their answer.

        ### Steering and time

        "I want to make sure we get to AI, so let me jump in there." · "That's a great segue to…" · "We have five minutes left, so let's do a quick-fire round."
      `,
      bridge: [],
      files: [],
      lab: [
        {
          text: 'Run a full show in the [Host Desk](/spotlight/studio/host): every segment, with the timer.',
          result: 'About 7 minutes. The readout shows your timing for each segment.',
        },
        {
          text: 'Echo drill: answer each guest line with an echo question, then stop talking and wait.',
          script:
            'Guest: "We decided to fail fast."\nGuest: "The real problem was trust."\nGuest: "I almost quit that week."',
          result: '"Fail fast?" / "Trust?" / "Almost quit?"',
        },
        {
          text: 'Interview the AI guest (Host Desk → Live interview) with five questions. Use at least two ladder rungs.',
          result:
            'The guest answers in character. The coach chip under each question tells you if it was open or closed.',
          record: true,
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Follow the gold.',
          predict: {
            prompt:
              "The guest says: 'Honestly, that failure was the best thing that happened to my career.' Best next move?",
            options: [
              "'The best thing? Tell us why.'",
              'Move on to your next prepared question',
              "'Okay. Next question: what tools do you use?'",
              "'Failures are very common, isn't it?'",
            ],
            answers: [0],
            why: "That's the gold. Echo it and expand. The prepared questions can wait.",
          },
        },
        {
          text: 'Break it: ask the AI guest three yes/no questions in a row. Notice how short the answers get.',
          result: 'Closed questions close people.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'match',
          prompt: 'Match each follow-up to its rung on the ladder.',
          pairs: [
            ["'Fail fast?'", 'Echo'],
            ["'Say more about that.'", 'Expand'],
            ["'Walk us through it.'", 'Picture'],
            ["'What would you tell someone facing that today?'", 'Lesson'],
          ],
          why: 'Echo, expand, picture, feeling, lesson. Climb the ladder and the guest tells a story.',
        },
      ],
    },
    {
      slug: 'panels-and-close',
      title: 'Panels, timing and a strong close',
      pain: 'You moderate a panel of three. One speaker talks for twelve minutes, one never speaks, time runs out, and you end with: "Okay, so that\'s it, thank you all."',
      fix: 'So you **run the room**: give everyone airtime by name, interrupt politely, bridge audience questions, and close with one takeaway from each speaker.',
      body: `
        - **Airtime:** "Lena, you haven't had a chance on this one. What's your view?"
        - **Polite interruption:** "Let me pause you there, because that's a great point, and I want to hear Ravi on it."
        - **Audience questions:** repeat the question into the microphone, shorten it, and choose who answers: "The question is about cost. Lena, you first."
        - **Time:** keep a clock where you can see it. At the five-minute mark, start the close.

        ### The close

        "One sentence each: what should our audience do on Monday morning?" Then thank each guest by name, thank the audience, and end with one line: what's next, or where to find the guests.

        Never end with "so yeah, that's it". The course calls these **erosion tags**: a few careless words at the end can undo a lot of good work. Your last line is the one people remember.
      `,
      bridge: [],
      files: [],
      lab: [
        {
          text: 'Write a polite interruption you can use with any guest, and say it until it sounds warm.',
          script:
            "Let me pause you there, / because that's important, / and I want to hear ____ on it. //",
        },
        {
          text: 'Practise repeating and shortening an audience question.',
          script:
            'Audience: "So I wanted to ask, in your experience, with all these AI tools, the cost is going up, so how do you manage the budget?"\nYou: The question is: / how do you control AI costs? / Lena, you first. //',
          result: 'From about 30 words down to 7.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Sum up, then pass by name.',
          predict: {
            prompt: 'One panelist has talked for four minutes on one answer. Best move?',
            options: [
              'Thank them, sum up their point in one line, and pass to another panelist by name',
              'Wait for them to finish, however long it takes',
              'Cut their microphone',
              "Say 'okay, okay, okay' until they stop",
            ],
            answers: [0],
            why: "Sum up and pass. It respects the speaker and protects everyone else's airtime.",
          },
        },
        {
          text: 'Write your closing script.',
          script:
            'One sentence each: / what should our audience do / on Monday morning? //\n[Name], thank you. / [Name], thank you. //\nThank you all for coming. / Next month: ____. //',
        },
        {
          text: 'Host a 10-minute mock panel with two friends or colleagues, and record it.',
          result: "Count each person's airtime afterwards. Aim for roughly equal.",
          record: true,
          partner: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Best final line for a fireside chat?',
          options: [
            "'Thank you, Meera. Our next session is on 12 January: AI in production. See you there.'",
            "'So yeah, that's it, thank you.'",
            "'Okay, I think time is over, so we'll stop here only.'",
            "'Any last thoughts? No? Okay.'",
          ],
          answers: [0],
          why: 'Thanks by name, then a clear next step. The others wear away the ending.',
        },
      ],
    },
  ],
  mission: {
    title: 'Host your own show',
    brief: 'Host a real or mock interview and record it.',
    tasks: [
      'Run three full shows in the Host Desk with different practice guests',
      'Interview the AI guest for ten minutes using all five ladder rungs',
      'Host a 10-minute recorded interview with a colleague about their work',
      'Use one polite interruption and one echo question in that interview',
      'Close with a one-line takeaway from the guest and a clear next step',
    ],
    hint: "Interview a colleague about the hardest project they've done. People love telling that story.",
    solution:
      'Sample run of show (7 min)\n0:00 Cold open: "What do you do when the cloud goes down for nine hours?"\n0:30 Intro: name, role, the outage, why today\n1:15 Big question: "Take us back to the first hour."\n3:15 Ladder: echo, expand, lesson\n5:15 Transition: "Let\'s shift gears to your team."\n5:30 Quick-fire: five questions\n6:30 Close: one-line takeaway, thanks, next session',
  },
  cooldown:
    'Act 6 cool-down\nBest follow-up question I asked: ___\nAirtime balance in my panel: ___\nMy closing line: ___',
};
