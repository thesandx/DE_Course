/**
 * The phrase sprint: a moment on stage, and the line a pro would say. The first option
 * after the moment is the answer; the page shuffles the options.
 */

import type { SprintRound } from '@/types/gcp';

export const SPRINT: readonly SprintRound[] = [
  {
    scenario: 'A VP asks something you need three seconds to think about',
    answer: 'Good question. Let me think for a second.',
    distractors: ['Um, basically, actually...', "I don't know.", 'Kindly wait.'],
  },
  {
    scenario: "A leader asks for a number you don't have",
    answer: "I'll find out and send it by 5 p.m.",
    distractors: ['Around 20 percent, I think.', "That's not my area.", "Basically it's fine."],
  },
  {
    scenario: "Start your answer to 'Will it ship by March?'",
    answer: 'Yes, by March 15.',
    distractors: [
      'So in October we started...',
      "It's a complex situation.",
      'Actually, basically, it depends.',
    ],
  },
  {
    scenario: 'Ask a US colleague to move a meeting earlier',
    answer: 'Can we move it earlier?',
    distractors: ['Can we prepone it?', 'Please do the needful.', 'Revert back on the timing.'],
  },
  {
    scenario: 'Tell a client you have a question',
    answer: 'I have a question.',
    distractors: ['I have a doubt.', 'One doubt only.', 'Kindly clarify my doubt.'],
  },
  {
    scenario: 'Introduce yourself on a global call',
    answer: "I'm Arjun. I lead data platforms.",
    distractors: ['Myself Arjun.', 'My good name is Arjun.', 'This side Arjun.'],
  },
  {
    scenario: "Say '5 crore rows' to a global room",
    answer: '50 million rows',
    distractors: ['5 million rows', '500 million rows', '5 billion rows'],
  },
  {
    scenario: 'Close your talk',
    answer: 'The one thing to remember: test your rollbacks.',
    distractors: ["So yeah, that's it.", "That's all from my side.", 'Okay, I think time is up.'],
  },
  {
    scenario: 'Disagree with your director in a meeting',
    answer: 'Can I offer a different view?',
    distractors: ['You are wrong.', 'Yes sir, as you say.', "Let's discuss it later, offline."],
  },
  {
    scenario: 'A guest says something surprising',
    answer: 'Almost quit? Tell us more.',
    distractors: ['Okay. Next question.', "Interesting, isn't it?", 'Wow. Moving on.'],
  },
  {
    scenario: 'Interrupt a long-winded panelist',
    answer: 'Let me pause you there and bring in Lena.',
    distractors: ['Okay, okay, okay.', 'Time is over. Stop.', 'Please finish fast.'],
  },
  {
    scenario: 'Your live demo freezes',
    answer: "Live demos keep us humble. Here's the recording.",
    distractors: [
      'Sorry, sorry, it worked yesterday.',
      'Um, one minute please...',
      'Can someone help me?',
    ],
  },
  {
    scenario: "A stronger 'very important'",
    answer: 'critical',
    distractors: ['very, very important', 'super important', 'quite important'],
  },
  {
    scenario: "A stronger 'very big'",
    answer: 'huge',
    distractors: ['very, very big', 'so much big', 'quite big'],
  },
  {
    scenario: "A strong verb for 'make better'",
    answer: 'improve',
    distractors: ['make more good', 'do improvement', 'make it better'],
  },
  {
    scenario: "A strong verb for 'find out'",
    answer: 'discover',
    distractors: ['find out about', 'come to know', 'get to know'],
  },
  {
    scenario: 'Signpost your second point',
    answer: "That's the first point. Now, the second.",
    distractors: ['And also, one more thing, basically...', 'Next, next.', 'Moving forward...'],
  },
  {
    scenario: 'Explain an API to a non-technical leader',
    answer: "It's like a waiter between two systems.",
    distractors: [
      "It's a RESTful JSON endpoint.",
      "It's a technical thing.",
      'Basically an interface only.',
    ],
  },
  {
    scenario: 'Translate 99.95% uptime for a CFO',
    answer: 'Less than 4.5 hours of downtime a year',
    distractors: ['Three and a half nines', 'Very high availability', '99.95% SLA compliance'],
  },
  {
    scenario: 'Open your answer to a hostile question',
    answer: "That's a fair concern. Here's what changed.",
    distractors: ["That's not true.", 'Why are you asking this?', 'Sorry, sorry, sorry.'],
  },
  {
    scenario: 'Start a story',
    answer: 'It was 2 a.m. on a Friday.',
    distractors: [
      'So what happens is...',
      'Let me share my learnings.',
      'Basically, there was one issue.',
    ],
  },
  {
    scenario: 'Say no to extra work',
    answer: 'I can, but not this week. Which should move?',
    distractors: ['No.', "Yes, I'll do everything.", 'Kindly assign it to someone else.'],
  },
  {
    scenario: "Finish 'It's ready' with confidence",
    answer: "It's ready.",
    distractors: ["It's ready, na?", "It's ready, isn't it?", "It's ready only."],
  },
  {
    scenario: 'Report an outage to leaders',
    answer: 'Reports were two hours late. No data lost. Fixed.',
    distractors: [
      'Kafka lag spiked due to a rebalance.',
      'There was a small issue only.',
      'Many things went wrong.',
    ],
  },
  {
    scenario: 'Open a fireside chat',
    answer: 'What do you do when the cloud goes down for nine hours?',
    distractors: [
      'Hello everyone, welcome to this session.',
      'Today we have one guest.',
      "Let's start. Over to you.",
    ],
  },
  {
    scenario: 'Shorten an audience question',
    answer: 'The question is: how do you control AI costs?',
    distractors: ['He is asking many things.', 'Can you repeat that?', 'Okay, next question.'],
  },
  {
    scenario: "Show, don't tell: 'I was nervous'",
    answer: 'My hands were shaking on the keyboard.',
    distractors: [
      'I was very, very nervous.',
      'I felt nervousness.',
      'It was a nervous situation.',
    ],
  },
  {
    scenario: 'Map for a 10-minute talk',
    answer: "Three things: the problem, the fix, what's next.",
    distractors: [
      "Let's see what I have.",
      "I'll talk about many things.",
      'Basically, everything about the project.',
    ],
  },
  {
    scenario: "Answer 'What are you working on?' in one breath",
    answer: "We get leaders yesterday's numbers by 6 a.m.",
    distractors: [
      'Many pipelines, many tables, many things.',
      "It's a big project, hard to explain.",
      'Data engineering stuff only.',
    ],
  },
  {
    scenario: "Global English for 'revert back'",
    answer: 'reply',
    distractors: ['revert', 'return back', 'answer back'],
  },
  {
    scenario: "Global English for 'since 2 years'",
    answer: 'for two years',
    distractors: ['from two years', 'since two years only', 'before two years'],
  },
  {
    scenario: "Global English for 'I am having 5 years experience'",
    answer: 'I have five years of experience.',
    distractors: [
      'I am having five years experience.',
      'I have experience of five years only.',
      'Myself five years experienced.',
    ],
  },
  {
    scenario: 'Backstage, five minutes before a big talk',
    answer: "Box breathing, then 'I'm excited.'",
    distractors: ['Calm down, calm down.', 'Check your email.', 'Rewrite the slides.'],
  },
  {
    scenario: 'Where to look while speaking on stage',
    answer: 'At one person per thought',
    distractors: ['At the screen behind you', 'At the ceiling', 'At your notes'],
  },
  {
    scenario: 'When to walk on stage',
    answer: 'On transitions',
    distractors: ['All the time', 'Never', "When you're nervous"],
  },
  {
    scenario: 'What to memorise word for word',
    answer: 'The first and last 30 seconds',
    distractors: ['The whole talk', 'Nothing', 'The slide text'],
  },
  {
    scenario: 'A slide with six bullets',
    answer: 'Split it: one idea per slide',
    distractors: ['Use a smaller font', 'Read it aloud', 'Add more bullets'],
  },
  {
    scenario: 'Showing a key number on a slide',
    answer: 'One big number',
    distractors: ['A table of 12 numbers', 'Three decimal places', 'A small footnote'],
  },
  {
    scenario: "Stress in 'development'",
    answer: 'de-VEL-op-ment',
    distractors: ['DE-vel-op-ment', 'de-vel-OP-ment', 'de-vel-op-MENT'],
  },
  {
    scenario: "Stress in 'technology'",
    answer: 'tech-NOL-o-gy',
    distractors: ['TECH-nol-o-gy', 'tech-nol-O-gy', 'tech-nol-o-GY'],
  },
  {
    scenario: "Stress in 'analytics'",
    answer: 'an-a-LYT-ics',
    distractors: ['AN-a-lyt-ics', 'an-A-lyt-ics', 'an-a-lyt-ICS'],
  },
  {
    scenario: "Stress in 'record' (the verb)",
    answer: 're-CORD',
    distractors: ['RE-cord', 'REC-ord', 'equal stress'],
  },
  {
    scenario: 'Where a long pause (//) goes',
    answer: 'Right after a key point',
    distractors: ['Inside a short phrase', "Before the word 'the'", 'Nowhere'],
  },
  {
    scenario: 'The melody at the end of a statement',
    answer: 'Falling ↘',
    distractors: ['Rising ↗', 'Flat', 'Getting louder'],
  },
  {
    scenario: "Follow up on 'We decided to fail fast.'",
    answer: 'Fail fast?',
    distractors: ['Okay. Next.', "Interesting, isn't it?", 'Do you like failing?'],
  },
  {
    scenario: 'Thank a panel',
    answer: 'Thank you, Lena. Thank you, Ravi.',
    distractors: ["Thanks to all, that's it.", 'Okay, done, bye.', 'So yeah, thank you only.'],
  },
  {
    scenario: 'You have an idea in a meeting, but the sentence is not perfect yet',
    answer: 'Quick point.',
    distractors: [
      '(Wait until it is perfect.)',
      'Sorry for my English, but…',
      '(Send it in chat later.)',
    ],
  },
  {
    scenario: 'Your mind goes blank in the middle of an update',
    answer: "That's the status. Now, the risk.",
    distractors: ['Um, so, basically, um…', 'Sorry, I am very nervous.', 'Okay, that is all.'],
  },
  {
    scenario: 'An angry client finishes talking. Your first sentence',
    answer: 'So your team had no numbers for the review.',
    distractors: [
      'The root cause was a schema change.',
      'I understand your frustration, sir.',
      'This was not our fault.',
    ],
  },
  {
    scenario: 'Get the floor in a busy meeting',
    answer: 'Priya, one point on cost before we decide.',
    distractors: ['Sorry, just one small thing…', '(Wait for a gap.)', 'Excuse me, excuse me!'],
  },
  {
    scenario: 'Persuade: start with',
    answer: 'We all want the launch on March 15.',
    distractors: ['I really feel strongly that…', 'Best practice says…', 'The team wants…'],
  },
  {
    scenario: 'Your manager asks what you achieved this quarter',
    answer: 'I cut the billing job from 4 hours to 20 minutes.',
    distractors: [
      'Nothing much, just my tickets.',
      'The team did everything.',
      'I worked very hard.',
    ],
  },
  {
    scenario: "A client asks for an extra feature 'by Friday, same budget'",
    answer: 'Yes, if the other two move to next sprint.',
    distractors: ['Sure, we will try.', 'No, impossible.', "We'll see."],
  },
  {
    scenario: 'Open a talk with a stranger at a conference',
    answer: 'That keynote was good. What did you think?',
    distractors: ['What is your package?', 'Are you hiring?', '(Look at your phone.)'],
  },
  {
    scenario: "First sentence of 'Tell me about yourself'",
    answer: "I'm a senior data engineer running a platform for 2 billion events a day.",
    distractors: [
      'I was born in Indore.',
      'I scored 91 percent in 10th standard.',
      'Everything is in my CV.',
    ],
  },
  {
    scenario: 'End a networking chat on a high point',
    answer: 'Great to meet you, Elena. Can I message you on LinkedIn?',
    distractors: ['Okay, bye.', '(Walk away.)', 'Please refer me.'],
  },
];
