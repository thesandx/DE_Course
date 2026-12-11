import type { SpotlightAct } from '@/types/spotlight';

/** Act 7: Main stage. The keynote. */
export const act: SpotlightAct = {
  slug: 'keynote',
  number: 7,
  title: 'Main stage',
  tag: 'The keynote',
  hue: 10,
  story:
    "The final act: a 10-minute keynote in front of hundreds of people, a big screen and maybe a livestream. You'll build it the way Apple builds launches, use your eyes, hands and feet with confidence, and rehearse like a professional.",
  lessons: [
    {
      slug: 'keynote-architecture',
      title: 'Keynote architecture',
      pain: 'You have 40 slides with six bullet points each, and you read them. The audience reads faster than you speak, gets ahead of you, and stops listening.',
      fix: 'So you build an **Apple-style keynote**: one headline, a villain and a hero, three parts, a number people can feel, a demo, and one surprise. Slides show; you tell.',
      body: `
        | Part | What it is | Example |
        |---|---|---|
        | Headline | your talk in one line, under 15 words | "Every leader gets yesterday's numbers by 6 a.m." |
        | Villain | the problem, made vivid | "Reports that arrive at lunch, after the decisions were made at breakfast." |
        | Hero | what you built | "A pipeline that repairs itself." |
        | Three parts | the map of the talk | "Why it broke, what we built, what's next." |
        | Proof | one number people can feel | "Two failures a week, down to zero in six months." |
        | Demo | show it working | "Watch: I'll stop a server right now." |
        | Surprise | "one more thing" | "And from today, it's open to every team." |
        | Close | the headline again, plus what to do | "Yesterday's numbers by 6 a.m. From Monday, for your team too." |

        ### Slides

        - One idea per slide. A big picture or one number beats six bullets.
        - Few words on screen: if the audience can read it, they're not listening to you.
        - Rehearse the sentence that takes you into each slide.

        Change the energy every few minutes: a story, a demo, a question to the room, a short video.
      `,
      bridge: [],
      files: [],
      lab: [
        {
          text: "Build your keynote skeleton in the [Talk Builder](/spotlight/studio/build) with the 'Apple-style launch' template.",
          result: 'A one-page skeleton you will grow into a 10-minute talk.',
        },
        {
          text: 'Write your headline in under 15 words. Say it five times until it sounds like a promise.',
          script: 'My headline: ________________________',
          result: 'Short enough to fit in one breath, clear enough for a child.',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'One idea per slide.',
          predict: {
            prompt: 'Your slide has six bullets and 70 words. What do you do?',
            options: [
              'Split it into several slides, each with one idea and a picture or a number',
              'Read it out faster',
              'Make the font smaller so it fits',
              'Keep it: more detail looks more professional',
            ],
            answers: [0],
            why: "One idea per slide. People can't read and listen at the same time.",
          },
        },
        {
          text: 'Plan your demo, and a backup.',
          script:
            'Demo: ____\nWhat could fail: ____\nBackup (recording or screenshots): ____\nMy line if it fails: "Live demos keep us humble. / Here\'s the recording." //',
        },
        {
          text: 'Break it: present one dense slide by reading it, and record it. Then present the same idea with one number on the slide while you tell the story.',
          result: 'The second version is shorter, clearer and more confident.',
          record: true,
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put the keynote skeleton in order.',
          steps: [
            'Headline: the talk in one line',
            'Villain: the problem',
            'Hero: what you built',
            'Proof: one number people can feel',
            'Demo: show it working',
            'Close: the headline again, and what to do',
          ],
          why: 'Problem before solution, proof before the ask, and the headline twice: at the start and at the end.',
        },
      ],
    },
    {
      slug: 'stage-presence',
      title: 'Stage presence and nerves',
      pain: 'On stage your hands shake, you look at the screen behind you, you walk back and forth without stopping, and your voice gets high and fast. The content is great. The delivery hides it.',
      fix: 'So you use simple stage rules: **one thought, one person** for eye contact, hands in the gesture box, still feet for key points, and a breathing routine before you walk on.',
      body: `
        |   | Do | Avoid |
        |---|---|---|
        | Eyes | One thought, one person: finish a sentence looking at one face, then move to another | Scanning the room, looking at slides or the floor |
        | Hands | Open, between waist and shoulders; count on your fingers for "three things" | Pockets, crossed arms, playing with a pen |
        | Feet | Stand still for key points; walk only on transitions | Pacing back and forth |
        | Face | Smile at the start and at the end | A serious face for ten minutes |
        | Voice | Low and slow for key points | Pitch rising when you're nervous |

        ### Nerves

        - **Box breathing** (from the course): in 4, hold 4, out 4, hold 4, four rounds. Use the breath coach below.
        - **Call it excitement.** In Alison Wood Brooks' 2014 studies, people who said "I am excited" out loud before performing did better than people told to calm down. A 2025 replication of the speech study found it helped how people felt, but judges didn't rate the speeches higher. So: it's free and it helps you feel ready, while breathing and rehearsal do the heavy lifting.
        - **Memorise your first 30 seconds** word for word. Nerves are worst at the start.

        ### Video calls

        Camera at eye level, look into the lens for key points, light in front of you rather than behind.
      `,
      bridge: [],
      room: 'breath',
      files: [],
      lab: [
        {
          text: "Do four rounds with the breath coach above, then say 'I'm excited' out loud.",
          result: 'Your breathing slows and your voice comes out lower.',
        },
        {
          text: 'Eye-contact drill: put three objects around the room. Say your three-part map, one part per object, finishing each sentence on that object.',
          script:
            'First, ____. (object 1) //\nSecond, ____. (object 2) //\nFinally, ____. (object 3) //',
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'Move on transitions. Stand still on key points.',
          predict: {
            prompt: 'When should you walk on stage during a talk?',
            options: [
              'On transitions between parts; stand still for key points',
              'All the time, to show energy',
              'Never: stay behind the lectern',
              'Only when you forget your words',
            ],
            answers: [0],
            why: 'Movement marks a change. Stillness makes key points land.',
          },
        },
        {
          text: 'Record your first 30 seconds on video, standing. Watch it with the sound off and count.',
          script: 'Eye breaks: ____   Fidgets: ____   Steps: ____',
          record: true,
        },
        {
          text: 'Break it: give the same 30 seconds while looking at your slides behind you. Watch both videos.',
          result: "The audience sees the back of your head. That's the difference.",
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: "'One thought, one person' means…",
          options: [
            'Finish each sentence while looking at one person, then move to another',
            'Talk only to the most senior person',
            'Cover one topic per talk',
            "Look at one point above the audience's heads",
          ],
          answers: [0],
          why: 'Each person feels spoken to, and you slow down naturally.',
        },
      ],
    },
    {
      slug: 'body-language',
      title: 'Body language the camera sees',
      pain: "Your words are clear and your voice is steady. But in the recording you lean on one leg, touch your face when you think, and your hands stay below the desk. On a video call people see a small box with a tense face and no hands. They read it as 'not sure'.",
      fix: 'So you check **five signals** on your own video: **base**, **eyes**, **hands**, **face** and **stillness**. Fix one each week. Every Mic Lab video take shows the same five beside the player.',
      body: `
        Your body tells the audience how sure you are before your first word. You can't watch yourself live, so you watch the recording.

        | Signal | Looks sure | Looks unsure |
        |---|---|---|
        | **Base** | Weight on both feet; seated, back off the chair, forearms on the desk | Leaning on one leg, swaying, slumping into the chair |
        | **Eyes** | One thought, one person; on a call, the lens for key points | The floor, the ceiling, your own face on the screen |
        | **Hands** | Open, visible, between waist and shoulders, still between gestures | Hidden, in pockets, touching your face or hair, clicking a pen |
        | **Face** | A real smile at the start and the end; eyebrows up for a question | One frozen face for the whole talk |
        | **Stillness** | Head still on a key point; a nod while you listen | Nodding while you talk, rocking, a bouncing knee |

        ### Gestures that help a listener

        - **Count** on your fingers when you say "three things".
        - **Size**: show big and small with the space between your hands.
        - **Time**: the past on the audience's left, the future on their right.
        - Then let your hands **rest**. A gesture that never stops is noise.

        ### On a video call

        - Frame yourself from the middle of the chest up, so your hands are in the picture when you gesture.
        - Camera at eye level, light in front of you.
        - Look at the lens for the key point and the ask, then back at faces to read the room.

        > [!remember]
        > Watch your video once with the sound off. Count one signal at a time.
      `,
      note: '**Where the popular story is off.** "93% of communication is body language and tone." Albert Mehrabian\'s 1967 studies used single words said in a tone that disagreed with the word, about liking or disliking. He says the numbers do not apply to normal talk. And "power poses": a 2015 replication with 200 people found no effect on hormones. Body language matters because it helps people trust your words, not because it replaces them.',
      bridge: [
        ['Hands below the desk on a call', 'Hands in the frame, still between gestures'],
        ['Looking at your own face on the screen', 'Looking at the lens for the key point'],
        ['Nodding while you speak', 'Head still on the key point; nod while you listen'],
      ],
      files: [
        {
          name: 'video_check.txt',
          text: 'Video check, take of ____ (date)\nBase: _ / 2\nEyes: _ / 2\nHands: _ / 2\nFace: _ / 2\nStillness: _ / 2\nThis week I fix: ____',
        },
      ],
      lab: [
        {
          text: 'Record a 60-second take on video in the [Mic Lab](/spotlight/studio/mic). Watch it with the sound off, and score each signal 0, 1 or 2 in the video check above.',
          result: 'Most people score lowest on hands or stillness the first time.',
          record: true,
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'The lens.',
          predict: {
            prompt: 'On a video call, where do you look when you say the key number?',
            options: [
              'At the camera lens',
              'At your own face in the preview',
              "At the other person's video tile",
              'At your notes',
            ],
            answers: [0],
            why: 'To the other person, the lens is your eyes. Look at it for key points, then back at faces to read the room.',
          },
        },
        {
          text: 'Gesture drill: say each line with the gesture in brackets, then let your hands rest.',
          script:
            'We have three risks. // (count on your fingers)\nThe first one is small, / the second one is big. // (size)\nLast year it took a week; / now it takes an hour. // (time)',
          result: 'Each gesture matches its word, then the hands are still.',
        },
        {
          text: 'Break it: sit as you do on a call and say the opening with your hands below the desk. Then say it again with your hands in the frame, counting the three parts. Record both.',
          script:
            'Thanks for joining. / Three things today: // the problem, / what we built, / and what we need. //',
          result: 'With the hands in the frame and counting, the three parts are easier to follow.',
          record: true,
          breakIt: true,
        },
        {
          text: 'At work: in your next video call, put the camera at eye level and your hands in the frame. Look at the lens for your key point.',
          result: 'Write down one moment when someone answered you faster than usual.',
          realWorld: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'You watch your take with the sound off. What are you checking?',
          options: [
            'Your body signals: base, eyes, hands, face and stillness',
            'Your pace in words a minute',
            'Your word stress',
            'Your filler count',
          ],
          answers: [0],
          why: 'Without the sound, you see only what your body says. That is the point.',
        },
        {
          type: 'choice',
          prompt: "Which gesture helps a listener follow 'three things'?",
          options: [
            'Counting on your fingers',
            'Hands in your pockets',
            'Pointing at the audience',
            'Clicking a pen',
          ],
          answers: [0],
          why: 'Counting shows the structure, so people know where they are in the talk.',
        },
      ],
    },
    {
      slug: 'rehearse',
      title: 'Rehearse like a pro',
      pain: 'You "rehearse" by reading your slides silently on the metro. On stage, the words don\'t come out the way they sounded in your head.',
      fix: 'So you rehearse **out loud, standing, recorded**, in five specific runs. Carmine Gallo describes Steve Jobs rehearsing for days before a launch. Rehearsal is the part of a great talk that audiences never see.',
      body: `
        | Run | How | What you check |
        |---|---|---|
        | 1. Script read | Read the full script aloud, standing | Length: does it fit the time? |
        | 2. Notes only | Speak from five keywords, no script | Do you know the flow? |
        | 3. Video, sound off | Record and watch on mute | Eyes, hands, feet |
        | 4. Audio only | Listen without the picture | Pace, pauses, fillers, stress |
        | 5. Dress rehearsal | Full run with slides, clicker, timer, and a friend asking three questions | Everything, under pressure |

        - **Memorise** the first 30 seconds and the last 30 seconds, word for word.
        - **Don't memorise the middle.** Learn the structure and the stories; let the exact words change.
        - Run the Mic Lab on run 4. Your numbers should beat your Act 0 baseline.
      `,
      bridge: [],
      files: [],
      lab: [
        {
          text: 'Do runs 1 and 2 of your keynote.',
          script: 'Run 1 length: ____ min (target 10)\nRun 2, where I got lost: ____',
        },
        {
          text: 'Run 3: video with the sound off.',
          script: 'Eye breaks: ____   Fidgets: ____',
          record: true,
        },
        {
          text: 'Before you try it, make a prediction.',
          result: 'The opening and the close only.',
          predict: {
            prompt: 'What should you memorise word for word?',
            options: [
              'The first and last 30 seconds',
              'The whole talk',
              'Nothing at all',
              'Only the numbers',
            ],
            answers: [0],
            why: 'A memorised opening beats nerves; a memorised close lands the message. A memorised middle breaks if you lose one word.',
          },
        },
        {
          text: 'Run 4: audio only, then the Mic Lab. Compare with your Act 0 baseline.',
          script:
            'Baseline: ___ wpm, ___ fillers/min, score ___\nNow:      ___ wpm, ___ fillers/min, score ___',
          result: 'The gap between these two lines is your proof of progress.',
          record: true,
        },
        {
          text: 'Run 5: a dress rehearsal with a friend who asks three hard questions at the end.',
          result: 'If you can do this calmly, you can do it on any stage.',
          partner: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Which rehearsal catches fillers and rushing best?',
          options: [
            'Listening to an audio-only recording',
            'Reading slides silently',
            'Watching a video with the sound off',
            'Rehearsing in your head on the metro',
          ],
          answers: [0],
          why: "Without the picture, your ears catch every 'um' and every rushed sentence.",
        },
      ],
    },
  ],
  mission: {
    title: 'Opening night',
    brief: 'Deliver your signature talk as a 10-minute keynote. This is the finale.',
    tasks: [
      'Build the keynote: headline, villain, hero, three parts, proof, demo, surprise, close',
      'Do all five rehearsal runs',
      'Score one rehearsal video on the five body signals, and fix the lowest one',
      'Deliver it to an audience of at least three people, and record it',
      'Take five questions using pause, point, proof, stop',
      'Run the Mic Lab on the recording and beat your Act 0 baseline on at least three numbers',
    ],
    hint: "Book a meeting room, invite three friendly colleagues and call it a 'practice talk'. Most people are happy to help.",
    solution:
      'Sample results card\nBaseline (Act 0): 168 wpm · 6.5 fillers/min · score 54\nKeynote:          134 wpm · 1.4 fillers/min · score 86\nQ&A: five questions, one "I don\'t know yet, I\'ll send it Friday" (sent)\nNext: submit the talk to a meetup or an internal tech day',
  },
  cooldown:
    "Final cool-down\nWhat I can do now that I couldn't in Act 0: ___\nMy numbers, then → now: ___\nMy body signal that improved most: ___\nMy next stage (meetup, conference, podcast): ___",
};
