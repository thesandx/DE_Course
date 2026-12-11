import type { SpotlightAct } from '@/types/spotlight';

/** Act 1: Plain English studio. Small words, big impact. */
export const act: SpotlightAct = {
  slug: 'plain',
  number: 1,
  title: 'Plain English studio',
  tag: 'Small words, big impact',
  hue: 2,
  story:
    "Monday. You present your team's work to leaders from three countries. You prepared big words to sound senior. Two of them trip your tongue, and the room drifts away. Today you learn what the best tech speakers already know: use small words, whole phrases and strong verbs.",
  lessons: [
    {
      slug: 'simple-words',
      title: 'Simple words win big rooms',
      pain: 'You open with: "We leveraged synergistic paradigms to operationalise our data ecosystem." You stumble on "operationalise". Your manager in London and your client in Texas both look lost.',
      fix: 'So you use **plain English**: short, common words that everyone, everywhere understands. Precise does not mean rare. Precise means **specific**.',
      body: `
        Presentation coach Carmine Gallo ran the first 1,000 words of Steve Jobs' 2007 iPhone launch through a readability test. The result was about a **third-grade** reading level. The most famous tech keynote of all time used words an eight-year-old knows.

        The Speak Well course drew a map (common ↔ uncommon, vague ↔ precise) and pushed you toward uncommon and precise. On a global stage, aim for **common and precise**:

        | Vague | Fancy (avoid) | Common and precise (aim here) |
        |---|---|---|
        | "It's very good." | "It is exemplary." | "It cut load time from 9 seconds to 2." |
        | "We had issues." | "We encountered impediments." | "The job failed three nights in a row." |
        | "Big improvement." | "A paradigm shift." | "Twice as fast, at half the cost." |

        Precision comes from four things, and none of them are rare words: **numbers**, **names**, **examples** and **strong verbs**.
      `,
      note: "**Where the popular story is off.** Many people believe long words signal intelligence. In Oppenheimer's 2006 experiments, needlessly complex words made writers seem less intelligent. Listeners work the same way: if it's hard to process, it feels less clear.",
      bridge: [
        ['Use a big word to sound senior', 'Use a number to sound senior'],
        ["'We faced many challenges'", "'We lost two weeks to one bug'"],
        ['Translate a Hindi idiom word by word', 'Say the plain meaning in English'],
      ],
      files: [],
      lab: [
        {
          text: 'Before you try it, make a prediction.',
          script: 'Today, / Apple is going to / reinvent the phone. //',
          result: 'Grade 3. Say the line above aloud: short words, no jargon, huge impact.',
          predict: {
            prompt:
              'Gallo measured the first 1,000 words of the iPhone launch. Which reading level came out?',
            options: ['About grade 3', 'About grade 8', 'University level', 'Postgraduate level'],
            answers: [0],
            why: 'About grade 3. Simple words were a choice, not a weakness.',
          },
        },
        {
          text: 'Rewrite each fancy line in plain words, then say your version out loud.',
          script:
            '1. We leveraged synergies across verticals.\n2. The solution facilitates expeditious data retrieval.\n3. We are cognizant of the latency challenges.\n4. Going forward, we will endeavour to optimise costs.',
          result:
            "1. Our teams worked together.\n2. It finds data fast.\n3. We know it's slow.\n4. Next, we'll cut costs.",
        },
        {
          text: 'Upgrade vague to precise with a number, a name or an example. Say both versions aloud.',
          script:
            'Vague: The new pipeline is much better.\nPrecise: ____ (add a number)\nVague: Customers liked it.\nPrecise: ____ (add a name or an example)',
          result:
            'Example: "The new pipeline finishes at 6 a.m. instead of 11 a.m." / "Our biggest customer asked for it in two more regions."',
        },
        {
          text: 'Record 60 seconds about your current project. Rule: no word longer than three syllables, except product names.',
          script:
            'Allowed: short words, numbers, product names\nNot allowed: leverage, utilise, facilitate, synergy, paradigm',
          result: 'It is slower to plan, but it sounds calmer and more senior.',
          record: true,
        },
        {
          text: "Break it: explain the same project in 'impressive' words for 30 seconds. Notice where you pause, stumble or say 'um'.",
          result:
            'Most people add a filler just before a long word: the brain is searching. That pause is the cost of fancy words.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Which line is the most precise, in the plain-English sense?',
          options: [
            "'The migration cut our monthly cloud bill by 30 percent.'",
            "'The migration was a paradigm-shifting success.'",
            "'The migration went very, very well.'",
            "'The migration delivered substantial efficiencies.'",
          ],
          answers: [0],
          why: 'A number does the work. The other three are vague, whether they use big words or small ones.',
        },
      ],
    },
    {
      slug: 'chunks',
      title: 'Chunks, not words',
      pain: "In a meeting, you translate from Hindi in your head, one word at a time. By the time the English sentence is ready, the topic has moved on. You know enough words. You just can't put them together fast enough.",
      fix: 'So you learn **chunks**: whole phrases you can say without building them. "Here\'s the thing." "Let me give you an example." "The short answer is…" Fluent speakers use thousands of them.',
      body: `
        Linguists call ready-made phrases lexical chunks. Your brain can store "Let me give you an example" as one item, almost like a single word. That is why fluent speakers sound fast: they join a few big blocks, not many small bricks.

        This is the course's commonplace book, adjusted for you: collect **short, useful chunks**, not fancy phrases. Five families cover most of what you say at work:

        | Family | Chunks to own |
        |---|---|
        | Open | Here's the thing. · The short answer is… · Let me start with the result. |
        | Signpost | There are three parts. · First… Second… Finally… · Here's why that matters. |
        | Explain | In simple terms… · Think of it like… · For example… |
        | Buy time | Good question. Let me think. · Give me a second. · Let me check I understood. |
        | Close | So, to sum up… · The one thing to remember is… · Here's what I need from you. |

        The course's fifth rule explains why you must **say** them, not just read them: your mouth has to feel the shape of a phrase before it comes out by itself. Say each new chunk out loud ten times, inside a real sentence.
      `,
      bridge: [],
      files: [
        {
          name: 'chunk_bank.txt',
          text: "CHUNK BANK (read it all every Sunday)\n\nOPEN\n- Here's the thing.\n- The short answer is ...\n- Let me start with the result.\n\nSIGNPOST\n- There are three parts to this.\n- First ... Second ... Finally ...\n- Here's why that matters.\n\nEXPLAIN\n- In simple terms, ...\n- Think of it like ...\n- For example, ...\n\nBUY TIME\n- Good question. Let me think about that.\n- Give me a second.\n- Let me check I understood you.\n\nCLOSE\n- So, to sum up ...\n- The one thing to remember is ...\n- Here's what I need from you.\n\nMY PHRASES (heard this week, max 5)\n-\n- ",
        },
      ],
      lab: [
        {
          text: "Copy chunk_bank.txt (above) into your phone's notes app.",
          script: 'Phone notes → new note → "Chunk bank" → paste',
        },
        {
          text: "Say each OPEN chunk ten times. Then use one to start a real answer to: 'How is your project going?'",
          script: "Here's the thing. / We're two weeks late, / but the hard part is done. //",
          result: 'After ten reps, the chunk comes out in one breath, with no "um" before it.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Collect → say it aloud → use it within 48 hours.',
          predict: {
            prompt:
              "You hear a great phrase in a podcast: 'That's the part nobody talks about.' What's the best way to make it yours?",
            options: [
              'Write it down, say it ten times, and use it in a real conversation within 48 hours',
              'Write it down and re-read the list every week',
              'Try hard to remember it',
              'Wait until you say it naturally',
            ],
            answers: [0],
            why: "Reading isn't enough. Your mouth has to rehearse the shape, and a real use within two days locks it in.",
          },
        },
        {
          text: "Record a 60-second answer to 'What did you work on this week?' using at least one chunk from each family.",
          result: 'Count the chunks in your transcript. Five families, at least five chunks.',
          record: true,
        },
        {
          text: "Use one BUY TIME chunk in a real meeting this week instead of 'um'.",
          script: 'Meeting: ____\nChunk I used: ____\nWhat happened: ____',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'match',
          prompt: 'Match each chunk to its family.',
          pairs: [
            ["Here's the thing.", 'Open'],
            ['Give me a second.', 'Buy time'],
            ['Think of it like…', 'Explain'],
            ['There are three parts.', 'Signpost'],
            ['The one thing to remember is…', 'Close'],
          ],
          why: 'Five families, a few chunks each, and you can start, steer, explain, pause and finish any answer.',
        },
      ],
    },
    {
      slug: 'strong-verbs',
      title: "Strong verbs and the 'very' trap",
      pain: 'Your update: "The system is very fast, the team did very good work, and costs went down very much." Every sentence has "very". Nothing stands out, and it sounds junior.',
      fix: 'So you swap **"very" + a weak word** for one strong word, and soft verbs (do, make, get, go) for exact ones. Same small vocabulary, twice the punch.',
      body: `
        This is the course's "workhorse word" idea, made easy: you don't need rare words, you need the **right common word**.

        | Instead of | Say | Instead of | Say |
        |---|---|---|---|
        | very big | huge, massive | make better | improve |
        | very small | tiny | find out | discover, learn |
        | very fast | lightning-fast, rapid | go up | rise, grow |
        | very important | critical, essential | go down | drop, fall |
        | very good | excellent, strong | get bigger | grow, scale |
        | very bad | terrible, poor | look into | investigate |
        | very hard | tough | deal with | handle |
        | very easy | simple | get done | finish, ship |
        | very sure | certain | take away | remove |
        | very tired | exhausted | talk about | discuss (never "discuss about") |

        Then use the course's four steps: pick the word you overuse → name the context → choose a replacement → **punch it up aloud** ("very, very, VERY") until you can hear it coming before you say it.
      `,
      bridge: [],
      files: [],
      lab: [
        {
          text: 'Fix this update aloud.',
          script:
            'The new system is very fast. The team did very good work.\nWe had a very big problem with costs, but they went down very much.',
          result:
            'The new system is lightning-fast. The team did excellent work.\nWe had a huge cost problem, and we cut costs by 30 percent.',
        },
        {
          text: 'Verb upgrade: say each line with a strong verb.',
          script:
            'We made the pipeline better.\nWe found out the root cause.\nCosts went down.\nWe got the release done.',
          result:
            'We improved the pipeline.\nWe discovered the root cause.\nCosts dropped.\nWe shipped the release.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Strong verb + real numbers.',
          predict: {
            prompt: 'Which is the strongest way to say that a number went down a lot?',
            options: [
              "'Errors dropped from 400 a day to 12.'",
              "'Errors went down very, very much.'",
              "'Errors reduced drastically.'",
              "'Errors were significantly minimised.'",
            ],
            answers: [0],
            why: "A strong common verb plus the real numbers. 'Dropped' is short and vivid.",
          },
        },
        {
          text: "Pick your top workhorse word (the Mic Lab lists your most repeated words). Put three replacements on your phone's lock screen.",
          script: 'My workhorse word: ____\nWhere I use it: ____\nReplacements: ____, ____, ____',
        },
        {
          text: "Break it: talk about your weekend for 30 seconds, using 'very' as often as you can. Then again with zero 'very'.",
          result: 'The second version takes more thought and is much nicer to listen to.',
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: "'We discussed about the very important issue.' Best global-English fix?",
          options: [
            "'We discussed the critical issue.'",
            "'We discussed about the critical issue.'",
            "'We talked about the very important issue.'",
            "'We did discussion on the important issue.'",
          ],
          answers: [0],
          why: "'Discuss' never takes 'about', and 'very important' becomes one strong word: critical.",
        },
      ],
    },
    {
      slug: 'global-english',
      title: 'Global English, not India-only shortcuts',
      pain: 'On a call with the US team you say: "Please do the needful and revert back. Can we prepone tomorrow\'s meeting?" Silence. Then: "Sorry… pre-what?"',
      fix: 'So you keep your accent and your identity, but swap **India-only phrases** for global ones on international calls. Same meaning, understood everywhere.',
      body: `
        Indian English is a real variety of English, with its own useful words. Inside India everyone understands "prepone". On a global call, some phrases confuse people or sound like a template email. These matter most at work (the full list is in the Phrase bank):

        | Say less of this | Say this instead |
        |---|---|
        | Please do the needful. | Please handle this. / Could you take care of this? |
        | Revert back to me. | Reply to me. / Get back to me. |
        | Prepone the meeting. | Move the meeting earlier. |
        | I have a doubt. | I have a question. |
        | Myself Arjun. | I'm Arjun. |
        | I am having 5 years experience. | I have five years of experience. |
        | Since 2 years · years back | For two years · years ago |
        | Out of station | Travelling / out of town |
        | Today itself | Today |
        | Discuss about | Discuss / talk about |
        | Kindly | Please |
        | Please share the same. | Please share it. |
        | 2 lakh users · 5 crore rows | 200,000 users · 50 million rows |

        **Tags.** The Hindi "na?" often becomes "no?" or "isn't it?" in English: "It's ready, no?" Global listeners hear doubt. Make it a statement ("It's ready.") or a real question ("Is it ready?").
      `,
      note: '**Numbers.** 1 lakh = 100,000. 1 crore = 10,000,000 (ten million). So 5 crore rows = 50 million rows, and 40 lakh rupees = 4 million rupees. Outside South Asia, almost nobody counts in lakh and crore, so convert before you speak.',
      bridge: [],
      files: [],
      lab: [
        {
          text: "Read the table aloud: the left column once, the right column three times. Your mouth should 'own' the right column.",
          result: 'The right-hand phrases start to feel normal after about three readings.',
        },
        {
          text: "Fix this 'email-speak' and say it aloud.",
          script:
            'Hi team, PFA the report. Kindly do the needful and revert back by EOD.\nAlso please prepone the review call, as I am out of station tomorrow.',
          result:
            "Hi team, I've attached the report. Please review it and reply by end of day.\nAlso, can we move the review call earlier? I'm travelling tomorrow.",
        },
        {
          text: 'Before you try it, make a prediction.',
          result: '35 million events a day.',
          predict: {
            prompt:
              'Your dashboard shows 3.5 crore events a day. How do you say it to a US audience?',
            options: [
              'About 35 million events a day',
              'About 3.5 million events a day',
              'About 350 million events a day',
              'About 3.5 billion events a day',
            ],
            answers: [0],
            why: '1 crore = 10 million, so 3.5 crore = 35 million.',
          },
        },
        {
          text: 'Turn the tags into statements or real questions, aloud.',
          script:
            "The deployment is done, na?\nYou got my mail, isn't it?\nThis is the final version only.",
          result:
            'The deployment is done. (Or: Is the deployment done?)\nDid you get my email?\nThis is the final version.',
        },
        {
          text: 'Open the [Rewrite dojo](/spotlight/studio/dojo) (in the Studio) and solve five tasks.',
          result: 'Five green tasks in the dojo strip.',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Which sentence will a listener in London understand fastest?',
          options: [
            "'I have a question about the March release. Can we meet earlier?'",
            "'I am having one doubt on March release, can we prepone?'",
            "'Kindly clarify my doubt regarding the same.'",
            "'One doubt only: March release, prepone possible, na?'",
          ],
          answers: [0],
          why: 'Same meaning, but only the first uses phrases that work everywhere.',
        },
      ],
    },
  ],
  mission: {
    title: 'Plain-English makeover',
    brief: 'Rewrite and re-record your signature talk in plain global English.',
    tasks: [
      "Rewrite your baseline transcript: remove every India-only phrase and every 'very'",
      'Add at least three numbers, names or examples where you were vague',
      'Build your chunk bank with 15 chunks (three per family) and say each one ten times',
      'Re-record your 2-minute talk and run it through the Mic Lab',
      'Solve ten tasks in the Rewrite dojo',
    ],
    hint: "Use the Mic Lab highlights: pink marks India-only phrases, blue marks hedges like 'very'.",
    solution:
      'Sample before → after\nBefore: "Myself Arjun, basically I am having 6 years experience in data, very big pipelines only."\nAfter: "I\'m Arjun. I build data pipelines. The biggest one moves 50 million rows every night, and it hasn\'t missed a morning in two years."\nMic Lab: score 54 → 71 · India-only phrases 4 → 0',
  },
  cooldown:
    'Act 1 cool-down\nIndia-only phrases I caught myself using: ___\nMy new favourite strong verb: ___\nA chunk I used in a real meeting: ___',
};
