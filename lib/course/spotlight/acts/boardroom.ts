import type { SpotlightAct } from '@/types/spotlight';

/** Act 5: Boardroom. Talk like a CTO. */
export const act: SpotlightAct = {
  slug: 'boardroom',
  number: 5,
  title: 'Boardroom',
  tag: 'Talk like a CTO',
  hue: 15,
  story:
    "You've been invited to the quarterly review: ten senior leaders, ninety seconds each, and hard questions. Today you learn the executive update, how to answer tough questions calmly, how to disagree without sounding rude or weak, how to take the floor and move a decision, how to talk about your own wins, and how to negotiate.",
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
    {
      slug: 'win-the-room',
      title: 'Get the floor and move the decision',
      pain: 'Eight people talk over each other on the call. You wait for a gap that never comes. When you finally speak, you start with "Sorry, just one small thing…", two people keep talking, and the meeting decides the other way.',
      fix: 'So you **take the floor** with a name and a headline, then **persuade** with their goal, your option, the cost of no, and a clear ask. You argue for an outcome, not to win.',
      body: `
        ### Part 1: take the floor

        A gap in a busy meeting does not come. You make one.

        | Move | Say |
        |---|---|
        | **Name + headline** | "Priya, one point on cost before we decide." |
        | **Hold the floor** | "Let me finish this one point." (calm, not loud) |
        | **Come back later** | "Going back to Ravi's question about latency…" |

        Drop the softeners at the start: "Sorry", "just", "small" and "only" tell the room the point is not important. The headline tells them it is.

        **On a video call:** unmute early, so the room sees you are about to speak. Use the hand button or say the host's name. Look at the lens for your headline. Keep the point short: on a call, people lose focus after about 30 seconds.

        ### Part 2: persuade with their goal, not yours

        People agree to an option when it moves *their* goal. Build your point in four parts:

        | Part | Example |
        |---|---|
        | **Their goal** | "We all want the launch on March 15." |
        | **The option** | "If we add one more engineer for two weeks…" |
        | **The cost of no** | "…we avoid the one-week slip we'll get from the vendor API." |
        | **The ask** | "Can we agree on that today?" |

        > [!remember]
        > **Goal** → **Option** → **Cost of no** → **Ask**

        ### Part 3: win the outcome, not the argument

        In a disagreement, three moves keep the debate about the idea, not the people:

        - **Steelman:** say the other view in its best form first. "Ravi's point is strong: a rewrite gives us cleaner code."
        - **Common ground:** "We both want fewer incidents."
        - **A test, not a fight:** "Can we try my option for two weeks and compare the numbers?"

        If you win and the other person feels beaten, you lose their support for the next decision. Aim for a decision that everyone can carry out.
      `,
      note: "Loud is not strong. Speaking over people gets you the floor once and costs you trust. A name, a headline and a calm 'Let me finish' work every time.",
      bridge: [
        ["'Sorry, just one small thing…'", "'Priya, one point on cost before we decide.'"],
        ['Argue for your idea', "Show how your option moves the room's goal"],
      ],
      files: [
        {
          name: 'persuade_template.txt',
          text: 'Take the floor: "____ (name), one point on ____ before we decide."\nTheir goal: "We all want ____."\nThe option: "If we ____,"\nThe cost of no: "we avoid ____."\nThe ask: "Can we agree on ____ today?"',
        },
      ],
      lab: [
        {
          text: 'Practise taking the floor. Say each line with a falling melody at the end, at normal volume.',
          script:
            "Priya, / one point on cost / before we decide. //\nLet me finish / this one point. //\nGoing back / to Ravi's question / about latency. //",
          result: 'Calm and clear. No "sorry", "just" or "small" at the start.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Their goal first.',
          predict: {
            prompt:
              'You want your manager to approve two more weeks for testing. Which opening persuades best?',
            options: [
              "'You want zero incidents at launch. Two more weeks of testing gets us there.'",
              "'I really feel we need more time, if possible.'",
              "'Every good team tests more. It's best practice.'",
              "'The team is tired and wants more time.'",
            ],
            answers: [0],
            why: "It starts from the manager's goal and connects the option to it. The others are about your feelings, a general rule or the team's wishes.",
          },
        },
        {
          text: 'Fill in the persuade template for a real decision at work. Say it in under 40 seconds and record it.',
          script: 'Goal: ____\nOption: ____\nCost of no: ____\nAsk: ____',
          result: 'About 80 words, ending with a question that needs a yes or no.',
          record: true,
        },
        {
          text: 'Ask a friend to argue the other side. Steelman their view first, then find common ground, then offer a test.',
          result: "Your friend says 'That's fair' at least once.",
          partner: true,
        },
        {
          text: 'In your next meeting, take the floor once with a name and a headline.',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Which line takes the floor best in a busy meeting?',
          options: [
            "'Ana, one point on the deadline before we decide.'",
            "'Sorry, sorry, just one small thing, if I may…'",
            'Wait silently until everyone has finished',
            'Speak louder than the person who is talking',
          ],
          answers: [0],
          why: 'A name gets attention and a headline earns it. Softeners make the point sound small; volume costs trust.',
        },
        {
          type: 'order',
          prompt: 'Put the parts of a persuasive point in order.',
          steps: ['Their goal', 'Your option', 'The cost of no', 'The ask'],
          why: 'Start where they already agree, then connect your option to it, make the risk of saying no clear, and ask for a decision.',
        },
      ],
    },
    {
      slug: 'own-your-wins',
      title: 'Own your wins: reviews and promotions',
      pain: 'Review season. Your manager asks: "What did you achieve this year?" You say: "Nothing much, I just did my work, the team did everything." A colleague who did less talks for five minutes, with numbers. He gets the promotion.',
      fix: 'So you keep a **wins log** all year and speak each win as **result, number, how, next**. Facts are not bragging. Hiding them is not modesty; it is missing data for the people who decide.',
      body: `
        ### Why good work stays invisible

        Your manager sees perhaps a tenth of your work. The promotion committee sees even less. They decide with the stories they hear. If you do not tell yours, someone else's story fills the space.

        ### The wins log

        Every Friday, write one or two lines in a note. It takes three minutes.

        | Date | What I did | Number | Who it helped |
        |---|---|---|---|
        | Mar 8 | Moved the billing job to incremental loads | 4 hours → 20 minutes | Finance gets numbers before 9 a.m. |
        | Apr 2 | Led the outage call and wrote the fix | Down 40 minutes, not 4 hours | 3 enterprise clients |

        In review season, you do not need to remember the year. You read the log.

        ### Speak a win: result, number, how, next

        > [!remember]
        > **Result** → **Number** → **How** → **Next**

        "I cut the billing job from four hours to twenty minutes. Finance now gets its numbers before 9 a.m. I did it by moving to incremental loads. Next, I want to do the same for the three other daily jobs."

        Use **I** for what you did and **we** for what the team did. Both are honest. "We" for everything hides you; "I" for everything hides the team.

        ### Ask for the next level out loud

        Many people wait to be noticed. Say it plainly, once a quarter: "I want to reach senior engineer within a year. What would you need to see from me?" Then write down the answer and report against it.

        ### Visibility between reviews

        - Share one short win in the team channel each month: the result and the number, in two lines.
        - Give a 5-minute demo when you finish something.
        - Thank people by name for specific help. Credit given freely makes your own claims more believable.
      `,
      bridge: [
        ["'Nothing much, the team did everything'", "'I cut the job from 4 hours to 20 minutes.'"],
        ['Wait for your manager to notice', 'Ask: "What would you need to see from me?"'],
      ],
      files: [
        {
          name: 'wins_log.txt',
          text: 'Every Friday, 3 minutes:\nDate · What I did · Number · Who it helped\n____ · ____ · ____ · ____\n\nSpeak it: Result → Number → How → Next\n"I ____. That means ____. I did it by ____. Next, I want to ____."',
        },
      ],
      lab: [
        {
          text: 'Write three wins from the last six months in the wins log format. Use a number for each one, even a rough one.',
          script: 'Win 1: ____ · ____ · ____\nWin 2: ____ · ____ · ____\nWin 3: ____ · ____ · ____',
        },
        {
          text: 'Say your best win in the result, number, how, next shape. Use a steady, falling voice: you are giving facts, not asking for approval.',
          script:
            'I cut the billing job / from four hours / to twenty minutes. //\nFinance now gets its numbers / before 9 a.m. //\nI did it / by moving to incremental loads. //\nNext, / I want to do the same / for the three other daily jobs. //',
          result: 'Under 25 seconds. No "just", "only" or "small" anywhere.',
          record: true,
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'The specific claim wins.',
          predict: {
            prompt: 'Which sentence helps a promotion committee most?',
            options: [
              "'I reduced pipeline failures from 12 a month to 2 by adding data contracts.'",
              "'I worked very hard and always gave my best.'",
              "'I did many things for the team this year.'",
              "'The team did everything, I just helped a little.'",
            ],
            answers: [0],
            why: 'Committees compare evidence. A result with a number and a how is evidence; effort and modesty are not.',
          },
        },
        {
          text: 'Break it: say the same win with every softener you can: "I just tried to maybe help a little with the billing thing." Listen to both takes.',
          result:
            'The soft version sounds like a junior asking permission. The clear version sounds like an owner.',
          breakIt: true,
        },
        {
          text: 'In your next one-to-one, ask your manager the next-level question.',
          script: 'I want to reach ____ within ____. What would you need to see from me?',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Your manager asks what you achieved this quarter. Best answer?',
          options: [
            "'Two things. I cut the billing job from 4 hours to 20 minutes, and I led the outage fix for three clients.'",
            "'Nothing special, just my regular work.'",
            "'The team did a lot. I was there too.'",
            "'I worked on many tickets, around 50 or 60.'",
          ],
          answers: [0],
          why: 'A map ("two things"), then results with numbers. A ticket count measures activity, not impact.',
        },
        {
          type: 'order',
          prompt: 'Put the parts of a spoken win in order.',
          steps: ['The result', 'The number', 'How you did it', 'What you want to do next'],
          why: 'Lead with the outcome the listener cares about, prove it, explain it briefly, then point to the future.',
        },
      ],
    },
    {
      slug: 'negotiate',
      title: 'Negotiate scope, deadlines and pay',
      pain: 'A client asks for three new features "by Friday, same budget". You say "Sure, we will try." The team works all weekend, two features ship broken, and the client is unhappy anyway.',
      fix: 'So you negotiate with **trade, not yes**: know your walk-away point, ask questions before you answer, and answer every new ask with "Yes, if…" or with options.',
      body: `
        ### Before the conversation: three numbers

        | Know | Example (a deadline) | Example (a salary) |
        |---|---|---|
        | **Your goal** | Three features in three weeks | ₹42 lakh |
        | **Your walk-away point** | Not less than two weeks for one feature | ₹36 lakh |
        | **Your other options** | Move one feature to the next release | A second offer, or staying in your current job |

        If you do not know your walk-away point before you start, the other side sets it for you.

        ### In the conversation

        1. **Ask before you answer.** "What's driving Friday?" Often the real need is smaller: maybe they need only one feature for a demo.
        2. **Trade, never just give.** "Yes, if…": "Yes, we can do the demo feature by Friday, if the other two move to the next sprint."
        3. **Give options, not a no.** "Option A: one feature Friday. Option B: all three in three weeks. Which works better for you?"
        4. **Use silence.** After you say your number or your condition, stop. The next person to speak often gives something.
        5. **Summarise in writing.** "To confirm: the demo feature Friday, the other two by the 28th."

        > [!remember]
        > **Ask why** → **Yes, if…** → **Options** → **Silence** → **Summarise**

        ### Salary: say a number first, and say it calmly

        When asked for your expectation, give a researched number or a narrow range, with a reason: "Based on the role and the market for senior data engineers in Bangalore, I'm looking at 42 to 45 lakh." Then stop. Do not apologise, and do not explain your personal costs. In a global company, use the currency and the unit they use ("about 50,000 US dollars a year"), not lakh.

        ### The tone

        Negotiation is two people solving a problem together. Stay warm: "I want this to work for you, too." Firm on the numbers, soft on the person.
      `,
      note: 'Check the market before you say a salary number: published salary surveys, recruiters and people one level above you. Numbers in this lesson are examples only.',
      bridge: [
        ["'Sure, we will try'", "'Yes, if the other two features move to next sprint.'"],
        [
          'Wait for their offer and accept it',
          'Know your walk-away point, then say a number first',
        ],
      ],
      files: [
        {
          name: 'negotiation_prep.txt',
          text: 'Goal: ____\nWalk-away point: ____\nOther options: ____\nQuestion to ask first: "What\'s driving ____?"\nMy trade: "Yes, if ____."\nOption A: ____ · Option B: ____\nSummary line: "To confirm: ____."',
        },
      ],
      lab: [
        {
          text: 'Practise the trade lines. Keep your voice warm and your last word falling.',
          script:
            "What's driving Friday? //\nYes, / we can do the demo feature by Friday, / if the other two / move to the next sprint. //\nOption A: / one feature Friday. / Option B: / all three in three weeks. / Which works better for you? //",
          result: 'Friendly but firm. No "we will try" and no "sorry".',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Trade, do not just accept.',
          predict: {
            prompt:
              "A client asks: 'Can you add this feature by Friday?' It needs two weeks. Best reply?",
            options: [
              "'Yes, if we move the reporting feature to next sprint. Or the full version in two weeks. Which do you prefer?'",
              "'Sure, we will try our best.'",
              "'No, that's impossible.'",
              "'Let me ask the team and get back to you sometime.'",
            ],
            answers: [0],
            why: 'It says yes to the need, puts a price on it and gives a choice. A plain yes breaks the team; a plain no breaks the relationship.',
          },
        },
        {
          text: 'Fill in the negotiation prep for a real situation: a deadline, a scope change or a salary talk. Then ask a friend, or the AI guest in the [Host Desk](/spotlight/studio/host), to push back three times.',
          result:
            'You never go below your walk-away point, and every concession gets something back.',
          partner: true,
        },
        {
          text: 'Say your salary line, then stay silent for five full seconds. Record it.',
          script:
            "Based on the role and the market, / I'm looking at ____ to ____. //\n(silence: 5 seconds)",
          result: 'The silence feels long to you and sounds confident on the recording.',
          record: true,
        },
        {
          text: 'Break it: say the salary line, then fill the silence with "but I am flexible, anything is fine, whatever you think". Listen to how much you gave away.',
          result: 'You lowered your own number before they said a word.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'What should you know before any negotiation starts?',
          options: [
            'Your goal, your walk-away point and your other options',
            "Only the other side's budget",
            'A list of reasons why you need the money',
            'Nothing: listen first and accept the first fair offer',
          ],
          answers: [0],
          why: 'Without a walk-away point and other options, you cannot tell a good deal from a bad one in the moment.',
        },
        {
          type: 'match',
          prompt: 'Match each move to its line.',
          pairs: [
            ['Ask why', "'What's driving Friday?'"],
            ['Trade', "'Yes, if the other two move to next sprint.'"],
            ['Options', "'Option A or option B: which works better?'"],
            ['Summarise', "'To confirm: demo Friday, the rest by the 28th.'"],
          ],
          why: 'Each move has one job: find the real need, put a price on a yes, give a choice, and fix the deal in words.',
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
      'Start a wins log, and say your best win as result, number, how, next',
      'Prepare one negotiation with a goal, a walk-away point and a "Yes, if…" trade',
    ],
    hint: 'Ask the AI guest in the Host Desk to play a tough CFO and question you.',
    solution:
      'Sample update (88 seconds)\nHeadline: Platform on track for March 15.\nProgress: 34 of 40 sources moved; the last six are small.\nRisk: vendor API change; fallback ready; worst case one week.\nAsk: approve the second region today, about $8,000 a month.\nClose: On track, one risk covered, one decision needed.',
  },
  cooldown:
    'Act 5 cool-down\nMy update headline: ___\nThe hard question I fear most, and my answer: ___\nPushback I gave this week: ___',
};
