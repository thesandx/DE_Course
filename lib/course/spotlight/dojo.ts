/**
 * The rewrite dojo: Indian-English shortcuts, fillers and flat words to rewrite in clear
 * global English. Add a new task at the end: progress records store the index.
 */

import type { RewriteTask } from '@/types/spotlight';

export const DOJO: readonly RewriteTask[] = [
  {
    task: "Global English: 'Please do the needful.'",
    answer: 'Please handle this.',
    need: [
      '^(?!.*needful)',
      '\\b(please|could you|can you)\\b',
      '\\b(handle|take care|deal with|sort|look into|fix|review|do this)\\b',
    ],
    output: 'Understood in every office in the world.',
  },
  {
    task: "Global English: 'Kindly revert back by EOD.'",
    answer: 'Please reply by end of day.',
    need: ['^(?!.*\\b(kindly|revert)\\b)', '\\b(reply|respond|get back|answer)\\b'],
    output: 'Clear, polite, global.',
  },
  {
    task: "Global English: 'Can we prepone the meeting?'",
    answer: 'Can we move the meeting earlier?',
    need: ['^(?!.*prepone)', '\\b(earlier|forward|sooner)\\b'],
    output: "Nobody will ask 'pre-what?' again.",
  },
  {
    task: "Global English: 'I have a doubt on the design.'",
    answer: 'I have a question about the design.',
    need: ['^(?!.*doubt)', '\\bquestions?\\b'],
    output: 'A question, not distrust.',
  },
  {
    task: "Introduce yourself: 'Myself Arjun, from data team.'",
    answer: "I'm Arjun, from the data team.",
    need: ['^(?!.*myself)', "\\b(i['’]?m|i am|my name is)\\s+arjun"],
    output: 'A confident first line.',
  },
  {
    task: "Global English: 'I am having 6 years experience.'",
    answer: 'I have six years of experience.',
    need: ['^(?!.*having)', "\\bi have\\b|\\bi['’]ve\\b", '\\b(6|six) years of experience\\b'],
    output: 'Correct and natural.',
  },
  {
    task: "Global English: 'I am working here since 3 years.'",
    answer: 'I have worked here for three years.',
    need: ['^(?!.*since)', '\\bfor (3|three) years\\b'],
    output: "'For' + a length of time.",
  },
  {
    task: "International numbers: '5 crore users'",
    answer: '50 million users',
    need: ['^(?!.*crore)', '\\b(50|fifty)\\s*(million|m)\\b'],
    output: '1 crore = 10 million.',
  },
  {
    task: "International numbers: '8 lakh requests a day'",
    answer: '800,000 requests a day',
    need: ['^(?!.*lakh)', '(800,?000|800 thousand|eight hundred thousand)'],
    output: '1 lakh = 100,000.',
  },
  {
    task: "Cut the fillers: 'So basically, actually, we fixed the bug.'",
    answer: 'We fixed the bug.',
    need: ['^(?!.*\\b(basically|actually)\\b)', '\\bfixed the bug\\b'],
    output: 'Shorter and stronger.',
  },
  {
    task: "One strong word: 'The results were very, very good.'",
    answer: 'The results were excellent.',
    need: [
      '^(?!.*\\bvery\\b)',
      '\\b(excellent|outstanding|great|strong|superb|impressive|fantastic|remarkable)\\b',
    ],
    output: "One strong word beats two 'very'.",
  },
  {
    task: "One strong word: 'It was a very big problem.'",
    answer: 'It was a huge problem.',
    need: ['^(?!.*\\bvery\\b)', '\\b(huge|massive|major|serious|enormous|critical)\\b'],
    output: 'Much stronger.',
  },
  {
    task: "Strong verb: 'We made the pipeline better.'",
    answer: 'We improved the pipeline.',
    need: [
      '^(?!.*\\bmade\\b)',
      '\\b(improved|upgraded|sped up|fixed|optimi[sz]ed|strengthened|rebuilt)\\b',
    ],
    output: 'A verb with energy.',
  },
  {
    task: "Strong verb: 'Costs went down a lot.'",
    answer: 'Costs dropped by 30 percent.',
    need: ['^(?!.*went down)', '\\b(dropped|fell|plunged|halved|shrank|decreased)\\b'],
    output: 'Add a real number when you have one.',
  },
  {
    task: "Fix the verb: 'We discussed about the plan.'",
    answer: 'We discussed the plan.',
    need: ['^(?!.*discussed about)', '\\b(discussed the plan|talked about the plan)\\b'],
    output: "'Discuss' already contains 'about'.",
  },
  {
    task: "Cut the weak ending: 'We cut costs by 40 percent. So yeah, that's it.'",
    answer: 'We cut costs by 40 percent.',
    need: ["^(?!.*(so yeah|that['’]s it))", '\\b(40|forty)\\s*(percent\\b|%)'],
    output: 'End on the number. Let it land.',
  },
  {
    task: "Answer first. Q: 'Will it be ready on Friday?' (It will; the tests passed.)",
    answer: 'Yes, it will be ready on Friday because the tests passed.',
    need: ['^yes\\b'],
    output: 'Answer first, reason second.',
  },
  {
    task: "Make it a statement: 'The deployment is done, na?'",
    answer: 'The deployment is done.',
    need: ['^(?!.*\\bna\\b)', "^(?!.*isn['’]t it)", '\\bdeployment is done\\b'],
    output: 'Sure, not unsure.',
  },
  {
    task: "Senior sound: 'I think maybe we can try to finish by March.'",
    answer: "We'll finish by March.",
    need: ['^(?!.*\\b(think|maybe|try)\\b)', '\\bfinish by march\\b'],
    output: 'Certain and short.',
  },
  {
    task: 'Ask permission to disagree (one sentence)',
    answer: 'Can I offer a different view?',
    need: [
      '\\b(can|could|may) i\\b',
      '(different|another|other) (view|perspective|angle|take)|push ?back',
    ],
    output: 'The door is open; now give your reason.',
  },
  {
    task: 'Buy time politely when you need to think',
    answer: 'Good question. Let me think for a second.',
    need: ['\\blet me think\\b|\\bgive me a (second|moment|minute)\\b|\\bone (second|moment)\\b'],
    output: "Better than 'um', every time.",
  },
  {
    task: "Admit you don't know a number, and make a promise",
    answer: "I don't know yet. I'll send it by 5 p.m.",
    need: [
      "\\b(don['’]t|do not) (know|have)\\b",
      '\\b(send|share|get back|find out|confirm)\\b',
      '\\b(by|before|today|tomorrow|monday|tuesday|wednesday|thursday|friday)\\b',
    ],
    output: 'Honest, specific, trusted.',
  },
  {
    task: "Echo question for: 'We decided to fail fast.'",
    answer: 'Fail fast?',
    need: ['^fail fast\\?$'],
    output: 'Two words, and the guest keeps talking.',
  },
  {
    task: 'Politely interrupt a guest to bring in Ravi',
    answer: 'Let me pause you there and bring in Ravi.',
    need: ['\\b(pause|stop|jump in|interrupt)\\b', '\\bravi\\b'],
    output: 'Respectful, and the room stays balanced.',
  },
  {
    task: "Show, don't tell: 'I was very nervous.'",
    answer: 'My hands were shaking.',
    need: [
      '^(?!.*\\b(very|nervous)\\b)',
      '\\b(hands?|heart|voice|legs|knees|mouth|palms|fingers)\\b',
    ],
    output: 'Now the audience feels it.',
  },
  {
    task: 'Close a talk with a takeaway, no erosion tag',
    answer: 'The one thing to remember: test your rollbacks.',
    need: [
      "^(?!.*(so yeah|that['’]s it|that['’]s all))",
      '\\b(remember|takeaway|one thing|start|try)\\b',
    ],
    output: 'The last line is the one they keep.',
  },
  {
    task: "Global English: 'Please share the same by today itself.'",
    answer: 'Please share it today.',
    need: [
      '^(?!.*\\bitself\\b)',
      '^(?!.*the same)',
      '\\bshare (it|them|the (report|file|deck|document))\\b',
    ],
    output: 'Clean and clear.',
  },
  {
    task: "Global English: 'I am out of station tomorrow.'",
    answer: "I'm travelling tomorrow.",
    need: ['^(?!.*station)', '\\b(travell?ing|out of town|away|on leave|off|not in the office)\\b'],
    output: 'Understood everywhere.',
  },
  {
    task: "Take the floor: 'Sorry, sorry, just one small doubt, if I may.'",
    answer: 'Priya, one question on cost before we decide.',
    need: ['^(?!.*\\bsorry\\b)', '^(?!.*\\b(just|small)\\b)', '\\b(question|point|risk|idea)\\b'],
    output: 'A name and a headline, with no softeners.',
  },
  {
    task: "Own a win: 'I just did my work, the team did everything.'",
    answer: 'I cut the billing job from 4 hours to 20 minutes.',
    need: ['^(?!.*\\bjust\\b)', '\\bI\\b', '\\d'],
    output: 'A result, said with I, and a number.',
  },
  {
    task: "Trade, don't give: 'Sure, we will try to add it by Friday.'",
    answer: 'Yes, we can add it by Friday if the reporting feature moves to next sprint.',
    need: ['^(?!.*\\btry\\b)', '\\bif\\b'],
    output: 'Yes, with a condition.',
  },
  {
    task: "Calm a customer: 'Actually the source system sent bad data only, it is not our fault.'",
    answer: "That's on us. Our check should have caught it, and the data will be back by 11 a.m.",
    need: ['^(?!.*\\bfault\\b)', '^(?!.*\\bonly\\b)', '\\b(on us|our|we)\\b', '\\bby\\b'],
    output: 'Own your part and give a time.',
  },
  {
    task: "Tell me about yourself: 'I was born in Indore and did my schooling there.'",
    answer:
      "I'm a senior data engineer at a fintech, and I run a platform for 2 billion events a day.",
    need: ['^(?!.*\\b(born|school)\\w*)', "\\b(i['’]m|i am|i work|i run|i lead)\\b"],
    output: 'Start with the present, and its scale.',
  },
  {
    task: "Stop the perfection loop: 'Sorry for my English, but maybe one small idea.'",
    answer: 'One idea here: we could cache the lookups.',
    need: ['^(?!.*\\bsorry\\b)', '^(?!.*\\bmaybe\\b)', '\\b(idea|point|option)\\b'],
    output: 'A five-word start, then the idea.',
  },
];
