import type { SpotlightAct } from '@/types/spotlight';

/** Act 6: Talk-show set. Make the guest shine. */
export const act: SpotlightAct = {
  slug: 'host',
  number: 6,
  title: 'Talk-show set',
  tag: 'Make the guest shine',
  hue: 5,
  story:
    'Your company asks you to host its internal podcast, or a fireside chat with a visiting CTO. Hosting is a different skill: the guest is the star. Your job is to open the door, ask the right questions, listen, and keep time. The same skills make you good at the coffee break and in the other chair: networking and job interviews.',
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
    {
      slug: 'small-talk',
      title: 'Small talk, networking and rapport',
      pain: 'At a conference coffee break, a senior engineer from a company you admire stands next to you. You smile, look at your phone, and say nothing. Later you send a LinkedIn request. She never accepts, because she does not remember you.',
      fix: 'So you use **open, ask, share, link, close**: a line about the shared moment, an easy question, one short story of your own, a link to something you both care about, and a clean exit with a next step.',
      body: `
        ### Small talk is not empty talk

        Small talk is how two strangers check that they are safe and friendly before they talk about real things. It is a warm-up, like the first minutes of a call before the agenda. Skip it and the real talk feels cold.

        ### The five moves

        | Move | Example |
        |---|---|
        | **Open** with the shared moment | "That talk on streaming costs was better than I expected." |
        | **Ask** an easy open question | "What brought you to this conference?" |
        | **Share** one short thing about you | "I'm on the data platform team at a fintech in Pune. We fight the same cost problem." |
        | **Link** to a shared interest | "How does your team decide when to use streaming?" |
        | **Close** with a next step | "I'd love to keep this going. Can I message you on LinkedIn?" |

        > [!remember]
        > **Open** → **Ask** → **Share** → **Link** → **Close**

        ### Safe topics and risky ones

        - **Safe everywhere:** the event, the talk you just heard, travel to the event, the city, work projects, tools, books, sport.
        - **Avoid with people you just met:** salary, religion, politics, age, marriage and children. In many countries, "How much do you earn?" or "Why aren't you married?" ends the conversation.

        ### Rapport: make it about them

        - **Use their name** once or twice: "That's a good point, Elena."
        - **Echo** their key word with a question, as you learned in the [open questions lesson](/spotlight/acts/host/open-questions): "Cost alarms?"
        - **Find one thing in common** and say it: "Oh, we use dbt too."
        - **Listen more than you talk.** People like those who were interested in them.

        ### A clean exit

        Most people stay in a conversation too long because they do not know how to leave. Leave while it is still good: "It was great to meet you, Elena. I'll let you get a coffee before the next talk." Then follow up within a day, and mention one thing you talked about.

        ### Online networking

        The same five moves work in a message. Open with the shared moment ("I liked your post on streaming costs"), ask one specific question, and keep it under 60 words. Never send only "Hi" and wait.
      `,
      bridge: [
        [
          'Look at your phone at the coffee break',
          "Open with the shared moment: 'That talk was good.'",
        ],
        ['A LinkedIn request with no note', 'A message that names what you talked about'],
      ],
      files: [
        {
          name: 'networking_lines.txt',
          text: 'Open: "That talk on ____ was ____." / "Is this your first time at ____?"\nAsk: "What brought you here?" / "What are you working on these days?"\nShare: "I\'m on the ____ team at ____. We ____."\nLink: "How does your team handle ____?"\nClose: "Great to meet you, ____. Can I message you on LinkedIn?"\nFollow-up (within a day): "Hi ____, good to meet you at ____. Thanks for the tip on ____."',
        },
      ],
      lab: [
        {
          text: 'Say a full five-move conversation out loud, playing both people. Keep each line short.',
          script:
            "That talk on streaming costs / was better than I expected. //\nWhat brought you to the conference? //\nI'm on the data platform team / at a fintech in Pune. / We fight the same cost problem. //\nHow does your team decide / when to use streaming? //\nGreat to meet you, Elena. / Can I message you on LinkedIn? //",
          result:
            'Friendly melody, rising a little on the questions. Under a minute for the whole loop.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'The shared moment opens best.',
          predict: {
            prompt:
              'You are next to a stranger at a conference coffee table. Which opener works best?',
            options: [
              "'That keynote on data contracts was good. What did you think?'",
              "'Which company are you from, and what is your package?'",
              "'Hi. Are you hiring?'",
              'Wait for them to start',
            ],
            answers: [0],
            why: 'The shared moment is safe, easy to answer and invites an opinion. Salary is a risky topic, and asking for a job first makes the talk feel like a transaction.',
          },
        },
        {
          text: 'Ask a friend, or the AI guest in the [Host Desk](/spotlight/studio/host), to play a stranger at a conference. Run the five moves and end with a clean exit.',
          result: 'They talk at least as much as you do, and you leave with a next step.',
          partner: true,
          record: true,
        },
        {
          text: 'Break it: run the same conversation, but talk only about yourself for the first two minutes.',
          result: 'Your partner stops asking questions and starts looking for a way out.',
          breakIt: true,
        },
        {
          text: 'At your next meetup, team lunch or all-hands, start one conversation with someone you do not know. Follow up within a day.',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put the five networking moves in order.',
          steps: [
            'Open with the shared moment',
            'Ask an easy open question',
            'Share one short thing about you',
            'Link to a shared interest',
            'Close with a next step',
          ],
          why: 'Start from what you share right now, show interest before you talk about yourself, then go deeper and leave on a high point.',
        },
        {
          type: 'choice',
          prompt: 'Which topic is safest with a person you met five minutes ago?',
          options: [
            'The talk you both just heard',
            'Their salary',
            'Their religion',
            'Why they are not married',
          ],
          answers: [0],
          why: 'A shared experience is safe everywhere. The others are private in most global workplaces.',
        },
      ],
    },
    {
      slug: 'interview-answers',
      title: 'The other chair: speak well in a job interview',
      pain: 'The interviewer says: "Tell me about yourself." You start with your school, your college marks and your first job in 2016. Four minutes later, you have not said one thing about the role. She looks at the clock.',
      fix: 'So you use the **present, past, future** pitch for "Tell me about yourself", **STAR in 90 seconds** for stories, and you **ask one good question** at the end. You answer like a guest who knows the show.',
      body: `
        ### Tell me about yourself: present, past, future

        Sixty to ninety seconds. Not your life story: the story of why you fit this role.

        | Part | Example |
        |---|---|
        | **Present** | "I'm a senior data engineer at a fintech. I run the platform that moves 2 billion events a day into the warehouse." |
        | **Past** | "Before that, I spent four years on batch pipelines at a retail company, where I cut cloud costs by about a third." |
        | **Future** | "Now I want to work on real-time systems at a bigger scale, and that's why this role caught my eye." |

        > [!remember]
        > **Present** → **Past** → **Future** (60–90 seconds)

        ### Behavioural stories: STAR, out loud

        STAR is **Situation, Task, Action, Result**. On paper it looks easy. Spoken, it goes wrong in two ways: the situation takes two minutes, and the result is missing.

        - **Situation + Task:** 15 seconds. One or two sentences.
        - **Action:** 45 seconds. Say **I**, not we. Give two or three specific steps.
        - **Result:** 15 seconds. A number, and what you learned.
        - **Stop.** Then: "Happy to go deeper on any part."

        Use the story shape from the [60-second story lesson](/spotlight/acts/story/sixty-second-story) for the feeling. Keep your stories in the DE course story bank.

        ### Thinking time is allowed

        For a hard question, say: "Let me take a few seconds to think." Then think in silence. Interviewers prefer ten silent seconds and a clear answer to an instant ramble. For a design question, think aloud with a map: "I'll cover the requirements, then the design, then the trade-offs."

        ### Your questions at the end

        "No questions" sounds like no interest. Ask one or two real ones:

        - "What would success look like in this role after six months?"
        - "What is the hardest data problem the team has right now?"
        - "How does the team decide between building and buying a tool?"

        ### On a video interview

        Look at the lens when you give your main point. Frame yourself from mid-chest up, with light in front of you. Check the [body language lesson](/spotlight/acts/keynote/body-language) the day before.
      `,
      bridge: [
        ['Start with your school and college marks', 'Present, past, future in 90 seconds'],
        ["'No questions, all clear'", "'What would success look like after six months?'"],
      ],
      files: [
        {
          name: 'interview_pitch.txt',
          text: 'Tell me about yourself (60–90 s)\nPresent: "I\'m a ____ at ____. I ____ (scope, with a number)."\nPast: "Before that, I ____, where I ____ (result)."\nFuture: "Now I want to ____, and that\'s why this role ____."\n\nSTAR timing: S+T 15 s · A 45 s (I, not we) · R 15 s (number + lesson)\nMy questions: 1. ____ 2. ____',
        },
      ],
      lab: [
        {
          text: 'Fill in your present, past, future pitch. Use at least one number.',
          script: 'Present: ____\nPast: ____\nFuture: ____',
        },
        {
          text: 'Record your pitch in the [Mic Lab](/spotlight/studio/mic). Cut words until it fits in 90 seconds at about 130 words a minute.',
          result: 'About 150–190 words. The role you want is named before the end.',
          record: true,
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Start with the present.',
          predict: {
            prompt: "Which first sentence for 'Tell me about yourself' works best?",
            options: [
              "'I'm a senior data engineer at a fintech, running the platform for 2 billion events a day.'",
              "'I was born in Kanpur and did my schooling there.'",
              "'I scored 87 percent in my engineering degree in 2015.'",
              "'Basically, as you can see in my CV, I have done many things.'",
            ],
            answers: [0],
            why: 'The present role, with scope and a number, tells the interviewer at once why you are in the room. The rest of the life story can wait or be skipped.',
          },
        },
        {
          text: 'Ask a friend, or the AI guest in the [Host Desk](/spotlight/studio/host), to interview you: "Tell me about yourself", then "Tell me about a time you failed". Time your STAR answer.',
          result:
            'The failure story is under two minutes, uses "I" for your actions, and ends with a number and a lesson.',
          partner: true,
        },
        {
          text: 'Break it: answer "Tell me about yourself" from your school days. Time it.',
          result:
            'Usually three to five minutes before you reach the job. The interviewer has stopped listening by then.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: "Put the 'Tell me about yourself' pitch in order.",
          steps: [
            'What you do now, with a number',
            'What you did before that matters for this role',
            'What you want next, and why this role',
          ],
          why: 'The present is the most relevant, the past proves it, and the future connects you to the job.',
        },
        {
          type: 'choice',
          prompt: 'In a STAR answer, where should most of the time go?',
          options: [
            'The actions you took, said with "I"',
            'The situation, so they understand the company',
            'The team and what everyone else did',
            'An apology for the parts that went wrong',
          ],
          answers: [0],
          why: 'The interviewer is hiring you, so they need your actions. Keep the situation short and finish with the result.',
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
      'Record your 90-second "Tell me about yourself" pitch and start one conversation with a stranger',
    ],
    hint: "Interview a colleague about the hardest project they've done. People love telling that story.",
    solution:
      'Sample run of show (7 min)\n0:00 Cold open: "What do you do when the cloud goes down for nine hours?"\n0:30 Intro: name, role, the outage, why today\n1:15 Big question: "Take us back to the first hour."\n3:15 Ladder: echo, expand, lesson\n5:15 Transition: "Let\'s shift gears to your team."\n5:30 Quick-fire: five questions\n6:30 Close: one-line takeaway, thanks, next session',
  },
  cooldown:
    'Act 6 cool-down\nBest follow-up question I asked: ___\nAirtime balance in my panel: ___\nMy closing line: ___',
};
