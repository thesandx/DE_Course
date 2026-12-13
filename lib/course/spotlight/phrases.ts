/**
 * The phrase bank: ready-made chunks for every moment on stage, grouped by job, and the
 * Indian-English habits to swap for global English.
 */

import type { PhraseGroup, PhraseSwap } from '@/types/spotlight';

export const PHRASE_GROUPS: readonly PhraseGroup[] = [
  {
    group: 'Open a talk or an answer',
    items: [
      {
        phrase: "Here's the thing.",
        use: 'Launch any answer',
      },
      {
        phrase: 'The short answer is…',
        use: 'Answer first',
      },
      {
        phrase: 'Let me start with the result.',
        use: 'Updates',
      },
      {
        phrase: 'Three things today: …, …, and …',
        use: 'A map at the start of a talk',
      },
      {
        phrase: 'Picture this: …',
        use: 'Start a story or a vision',
      },
      {
        phrase: 'What would you do if …?',
        use: 'A hook question for a keynote or show',
      },
    ],
  },
  {
    group: 'Signpost',
    items: [
      {
        phrase: "That's the first point. Now, the second.",
        use: 'Turn between parts',
      },
      {
        phrase: "Here's why that matters.",
        use: 'From a fact to its impact',
      },
      {
        phrase: "Here's where it gets interesting.",
        use: 'Wake the room up',
      },
      {
        phrase: 'Let me pull that together.',
        use: 'Before a summary',
      },
      {
        phrase: "Let's shift gears.",
        use: 'Change topic',
      },
      {
        phrase: 'Back to the main question.',
        use: 'Return after a detour',
      },
    ],
  },
  {
    group: 'Explain simply',
    items: [
      {
        phrase: 'In simple terms, …',
        use: 'Before an explanation',
      },
      {
        phrase: 'Think of it like …',
        use: 'An analogy',
      },
      {
        phrase: 'For example, …',
        use: 'Proof',
      },
      {
        phrase: 'What that means for you is …',
        use: 'Tech → business impact',
      },
      {
        phrase: 'In other words, …',
        use: 'Rephrase',
      },
      {
        phrase: 'The key idea is …',
        use: 'Focus',
      },
    ],
  },
  {
    group: 'Numbers',
    items: [
      {
        phrase: "That's about … every second.",
        use: 'Make a big number human',
      },
      {
        phrase: 'Almost twice as fast.',
        use: 'Round a comparison',
      },
      {
        phrase: 'Less than … hours of downtime a year.',
        use: 'Translate a percentage',
      },
      {
        phrase: 'From … to … in … months.',
        use: 'Show a change',
      },
    ],
  },
  {
    group: 'Buy time',
    items: [
      {
        phrase: 'Good question. Let me think for a second.',
        use: 'When you need thinking time',
      },
      {
        phrase: "Let me make sure I understood: you're asking …",
        use: 'Clarify and buy time',
      },
      {
        phrase: 'Give me a moment to process that.',
        use: "The course's favourite",
      },
      {
        phrase: "That's a better question than I have an answer for.",
        use: 'Honest and charming',
      },
    ],
  },
  {
    group: 'Hard questions',
    items: [
      {
        phrase: "That's a fair concern. Here's what changed: …",
        use: 'A hostile question',
      },
      {
        phrase: "I don't know yet. I'll send it by …",
        use: "A number you don't have",
      },
      {
        phrase: 'The honest answer is …',
        use: 'Bad news',
      },
      {
        phrase: 'Does that answer your question?',
        use: 'Check, then stop',
      },
    ],
  },
  {
    group: 'Disagree and say no',
    items: [
      {
        phrase: 'Can I offer a different view?',
        use: 'Ask permission',
      },
      {
        phrase: 'I agree with the goal. I see a risk in the method.',
        use: 'Split the goal from the method',
      },
      {
        phrase: 'What if we …?',
        use: 'Offer an option',
      },
      {
        phrase: "If we go with your plan, I'll make it work.",
        use: 'Commit',
      },
      {
        phrase: 'I can do this, but not this week. Which should move?',
        use: 'Say no with a trade-off',
      },
      {
        phrase: 'Help me understand …',
        use: 'Challenge gently',
      },
    ],
  },
  {
    group: 'Sound senior',
    items: [
      {
        phrase: "We'll finish by …",
        use: 'Certainty',
      },
      {
        phrase: "I'll own it.",
        use: 'Ownership',
      },
      {
        phrase: 'I recommend …',
        use: 'A clear position',
      },
      {
        phrase: 'The trade-off is …',
        use: 'Show judgement',
      },
      {
        phrase: "Here's what I need from you.",
        use: 'The ask',
      },
      {
        phrase: 'One risk: … Our fallback: …',
        use: 'Risk with a plan',
      },
    ],
  },
  {
    group: 'Host a show or a panel',
    items: [
      {
        phrase: "Our guest has …, and that's why I wanted to talk to her today.",
        use: 'Introduce a guest',
      },
      {
        phrase: 'Take us back to …',
        use: 'Open a story',
      },
      {
        phrase: 'Say more about that.',
        use: 'Expand',
      },
      {
        phrase: 'What did that look like?',
        use: 'Picture',
      },
      {
        phrase: 'Let me pause you there and bring in …',
        use: 'Interrupt politely',
      },
      {
        phrase: 'The question is: …',
        use: 'Repeat an audience question',
      },
      {
        phrase: 'One sentence each: what should we do on Monday?',
        use: 'Close a panel',
      },
    ],
  },
  {
    group: 'Close',
    items: [
      {
        phrase: 'So, to sum up: …',
        use: 'Summary',
      },
      {
        phrase: 'The one thing to remember is …',
        use: 'Final line',
      },
      {
        phrase: 'Starting Monday, …',
        use: 'Call to action',
      },
      {
        phrase: 'Thank you, [name].',
        use: 'Thank by name',
      },
      {
        phrase: "Live demos keep us humble. Here's the recording.",
        use: 'Rescue a failed demo',
      },
    ],
  },
  {
    group: 'Take the floor and persuade',
    items: [
      {
        phrase: '[Name], one point on … before we decide.',
        use: 'Get the floor in a busy meeting',
      },
      { phrase: 'Let me finish this one point.', use: 'Hold the floor, calmly' },
      { phrase: 'We all want …', use: 'Start from their goal' },
      { phrase: 'If we don’t, we risk …', use: 'The cost of no' },
      { phrase: 'Can we agree on … today?', use: 'The ask' },
      { phrase: 'Can we try it for two weeks and compare?', use: 'A test instead of a fight' },
    ],
  },
  {
    group: 'Talk about your wins',
    items: [
      { phrase: 'I cut … from … to …', use: 'A result with a number' },
      { phrase: 'I did it by …', use: 'The how, in one line' },
      { phrase: 'Next, I want to …', use: 'Point to the future' },
      {
        phrase: 'What would you need to see from me for the next level?',
        use: 'Ask for a promotion path',
      },
    ],
  },
  {
    group: 'Negotiate',
    items: [
      { phrase: 'What’s driving the date?', use: 'Find the real need' },
      { phrase: 'Yes, if …', use: 'Trade, never just give' },
      {
        phrase: 'Option A: … Option B: … Which works better for you?',
        use: 'Options instead of a no',
      },
      { phrase: 'Based on the role and the market, I’m looking at …', use: 'Say a salary number' },
      { phrase: 'To confirm: …', use: 'Fix the deal in words' },
    ],
  },
  {
    group: 'Network and small talk',
    items: [
      {
        phrase: 'That talk on … was really useful. What did you think?',
        use: 'Open with the shared moment',
      },
      { phrase: 'What brought you here?', use: 'An easy open question' },
      { phrase: 'How does your team handle …?', use: 'Link to a shared interest' },
      { phrase: 'Great to meet you, [name]. Can I message you on LinkedIn?', use: 'A clean exit' },
    ],
  },
  {
    group: 'Calm and recover',
    items: [
      { phrase: 'So your team had no … for …', use: 'Name an upset customer’s impact' },
      { phrase: 'That’s on us. Here’s the fix.', use: 'Own your part' },
      { phrase: 'So, the key point again: …', use: 'Bridge when your mind goes blank' },
      {
        phrase: 'I’ve lost my next point. Let me check my notes.',
        use: 'An honest, calm recovery',
      },
    ],
  },
];

export const PHRASE_SWAPS: readonly PhraseSwap[] = [
  {
    avoid: 'Please do the needful.',
    prefer: 'Please handle this.',
    why: "'Needful' is rare outside South Asia.",
  },
  {
    avoid: 'Kindly revert back.',
    prefer: 'Please reply.',
    why: "In global English and in tech, 'revert' means 'go back to an earlier state'.",
  },
  {
    avoid: 'Prepone the meeting',
    prefer: 'Move the meeting earlier',
    why: 'Everyday English in India, unknown to many listeners elsewhere.',
  },
  {
    avoid: 'I have a doubt',
    prefer: 'I have a question',
    why: "'Doubt' can sound like distrust.",
  },
  {
    avoid: 'Myself Arjun.',
    prefer: "I'm Arjun.",
    why: "'Myself' as a subject sounds like a form being filled in.",
  },
  {
    avoid: 'I am having 5 years experience',
    prefer: 'I have five years of experience',
    why: "Use 'have' for possession, not 'having'.",
  },
  {
    avoid: 'Since 2 years',
    prefer: 'For two years',
    why: "'Since' + a point in time (since 2023); 'for' + a length of time.",
  },
  {
    avoid: 'Years back',
    prefer: 'Years ago',
    why: '',
  },
  {
    avoid: 'Out of station',
    prefer: 'Travelling / out of town',
    why: '',
  },
  {
    avoid: 'Today itself / now itself',
    prefer: 'Today / right now',
    why: "'Itself' for emphasis is India-only.",
  },
  {
    avoid: 'Discuss about',
    prefer: 'Discuss / talk about',
    why: "'Discuss' already includes 'about'.",
  },
  {
    avoid: 'Kindly',
    prefer: 'Please',
    why: "To many listeners, 'kindly' sounds old-fashioned or annoyed.",
  },
  {
    avoid: 'Please share the same',
    prefer: 'Please share it',
    why: 'Use a pronoun.',
  },
  {
    avoid: 'PFA',
    prefer: "I've attached …",
    why: 'Write it out.',
  },
  {
    avoid: 'Updation',
    prefer: 'Update',
    why: '',
  },
  {
    avoid: 'Passed out of college',
    prefer: 'Graduated',
    why: "In global English, 'pass out' means 'faint'.",
  },
  {
    avoid: 'Cousin brother / cousin sister',
    prefer: 'Cousin',
    why: '',
  },
  {
    avoid: 'What is your good name?',
    prefer: "What's your name?",
    why: '',
  },
  {
    avoid: "It's done, na? / It's done, isn't it?",
    prefer: "It's done. / Is it done?",
    why: 'Tags make statements sound unsure.',
  },
  {
    avoid: 'It is final only.',
    prefer: "It's final.",
    why: "'Only' for emphasis is India-only.",
  },
  {
    avoid: '5 crore rows',
    prefer: '50 million rows',
    why: '1 crore = 10 million.',
  },
  {
    avoid: '8 lakh users',
    prefer: '800,000 users',
    why: '1 lakh = 100,000.',
  },
  {
    avoid: 'Do one thing…',
    prefer: "Here's an idea: …",
    why: "A word-for-word translation of 'ek kaam karo'.",
  },
  {
    avoid: 'What happens is…',
    prefer: '(start with the event itself)',
    why: 'Tell stories in the simple past.',
  },
  {
    avoid: 'I was telling that…',
    prefer: 'I was saying that…',
    why: "'Tell' needs a person: tell someone.",
  },
  {
    avoid: 'He told that…',
    prefer: 'He said that… / He told me that…',
    why: '',
  },
  {
    avoid: 'Return back / repeat again',
    prefer: 'Return / repeat',
    why: "'Back' and 'again' are already inside the verb.",
  },
  {
    avoid: 'Cope up with',
    prefer: 'Cope with',
    why: '',
  },
  {
    avoid: 'Do a mistake',
    prefer: 'Make a mistake',
    why: 'Fixed pairs: make a mistake, make a decision, take a break.',
  },
  {
    avoid: "Sir / Ma'am (in global teams)",
    prefer: 'First names, if others use them',
    why: 'Many global tech companies use first names at every level.',
  },
  {
    avoid: 'Very, very good',
    prefer: 'Excellent',
    why: "One strong word beats two 'very'.",
  },
  {
    avoid: 'Basically, actually (as fillers)',
    prefer: '(a short pause)',
    why: 'Silence sounds more confident than fillers.',
  },
];
