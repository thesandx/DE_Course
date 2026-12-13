/**
 * Stage incidents: speaking accidents as transcripts. The learner reads what was said
 * and names the mistake. Each incident names an act. The act drills and the final exam draw
 * from this list.
 */

import type { StageIncident } from '@/types/spotlight';

export const INCIDENTS: readonly StageIncident[] = [
  {
    act: 'greenroom',
    title: 'The weekend warrior',
    transcript:
      'Week 1: practised 2 hours on Sunday\nWeek 2: skipped (release week)\nWeek 3: practised 2 hours on Sunday\nWeek 4: skipped\nMic Lab after one month: 171 wpm → 168 wpm',
    prompt: 'Why so little progress?',
    options: [
      'Rare, long sessions instead of short daily ones',
      'Not enough hours in total',
      'The Mic Lab is broken',
      "Speaking can't be trained",
    ],
    answers: [0],
    why: 'Speaking is a physical skill. Short daily sessions, with sleep in between, beat rare long ones.',
  },
  {
    act: 'greenroom',
    title: 'Practising in your head',
    transcript:
      'Coach: How did you practise this week?\nYou:   I read my script many times on the metro. Silently.\nCoach: And on stage?\nYou:   The words came out different. I said "um" a lot.',
    prompt: 'What went wrong?',
    options: [
      'Silent practice: the mouth never rehearsed',
      'The metro is too noisy',
      'The script was too short',
      'Scripts are bad; you should always improvise',
    ],
    answers: [0],
    why: 'Your mouth needs reps. Practise out loud, standing, and record it.',
  },
  {
    act: 'greenroom',
    title: 'Copying the native coach',
    transcript:
      'Script v2: "Notwithstanding our multifarious impediments, we\'ve engendered a paradigmatic transformation."\nRecording: 4 stumbles · 6 "um" · 182 wpm',
    prompt: "What's the main problem?",
    options: [
      'Chasing rare words in a second language',
      'Not enough rare words',
      'A bad microphone',
      'Too many pauses',
    ],
    answers: [0],
    why: 'Rare words cost thinking time and pronunciation risk. Use common, precise words.',
  },
  {
    act: 'greenroom',
    title: 'No baseline',
    transcript:
      'Month 3. Manager: "Has your speaking improved?"\nYou: "I think so... maybe? I don\'t know."',
    prompt: 'What would have answered this?',
    options: [
      'A recorded baseline with numbers to compare against',
      'More confidence',
      'A different manager',
      'A certificate',
    ],
    answers: [0],
    why: "Measure first. Then 'maybe' becomes '168 to 134 words a minute, fillers down by three quarters'.",
  },
  {
    act: 'plain',
    title: 'Pre-what?',
    transcript:
      "You:    Can we prepone tomorrow's review?\nUS PM:  Sorry, can we... what?\nYou:    Prepone. Make it before.\nUS PM:  Oh, move it earlier? Sure.",
    prompt: 'What caused the confusion?',
    options: [
      'An India-only word on a global call',
      'Bad audio',
      "The PM's English",
      'Asking to change a meeting',
    ],
    answers: [0],
    why: "'Prepone' is everyday English in India but unknown to many listeners elsewhere. 'Move it earlier' works everywhere.",
  },
  {
    act: 'plain',
    title: 'The doubt',
    transcript:
      'You (to a UK client): I have one doubt on the requirement.\nClient: A doubt? Is something wrong with the requirement?\nYou: No no, just one question only.',
    prompt: 'Why did the client worry?',
    options: [
      "Outside India, 'doubt' often means distrust, not 'question'",
      'The client was rude',
      'You asked too many questions',
      "'Requirement' is the wrong word",
    ],
    answers: [0],
    why: "In global English, 'I have a doubt' can sound like 'I don't believe you'. Say 'I have a question'.",
  },
  {
    act: 'plain',
    title: 'Very, very',
    transcript:
      'Transcript (45 s): "It was very good. The team did very hard work. Very big data, very fast. Very very important for the business."\nMic Lab: hedges 9 · score 52',
    prompt: "What's the fastest upgrade?",
    options: [
      "Swap 'very + word' for one strong word, and add one number",
      "Add more 'very' for emphasis",
      'Speak louder',
      'Use longer words',
    ],
    answers: [0],
    why: "'Excellent work. Fifty million rows, in eight minutes. Critical for the business.' Same small vocabulary, much stronger.",
  },
  {
    act: 'plain',
    title: 'Crore confusion',
    transcript:
      'You: We process 5 crore events a day.\nSingapore VP: Five what?\nYou: Crore. Fifty... fifty lakh? No, five hundred lakh.\nVP: ...',
    prompt: 'What should you have said?',
    options: [
      '50 million events a day',
      '5 million events a day',
      '500 million events a day',
      '5 billion events a day',
    ],
    answers: [0],
    why: '1 crore = 10 million, so 5 crore = 50 million. Convert before you go on stage.',
  },
  {
    act: 'plain',
    title: 'Translation lag',
    transcript:
      'Manager: Quick update?\nYou: (4 seconds of silence) ...So, um, basically, what is happening is that, um...',
    prompt: 'What would help most?',
    options: [
      "A ready-made opening chunk like 'Here's the short version.'",
      'Translating faster from Hindi',
      'Learning more vocabulary',
      'Avoiding quick updates',
    ],
    answers: [0],
    why: "A chunk buys you two seconds without an 'um' and launches the sentence.",
  },
  {
    act: 'voice',
    title: 'Too fast for Seattle',
    transcript:
      'Mic Lab: 194 words per minute\nCall chat: "Sorry, can you repeat the second part?" (three times)',
    prompt: "What's the first fix?",
    options: [
      'Slow down to about 130 wpm, with pauses between thought groups',
      'Switch to an American accent',
      'Speak louder',
      'Send a written summary instead',
    ],
    answers: [0],
    why: 'Speed is the biggest barrier to understanding an unfamiliar accent. Pauses give listeners time to adjust.',
  },
  {
    act: 'voice',
    title: 'DE-velopment',
    transcript:
      'You: Our DE-vel-op-ment team uses AN-a-lyt-ics to im-PROVE TECH-nol-o-gy.\nListener (later): I caught about half of it.',
    prompt: 'Which words had the stress in the wrong place?',
    options: [
      'development, analytics, technology',
      'improve only',
      'team and uses',
      'None: the accent was the problem',
    ],
    answers: [0],
    why: "de-VEL-op-ment, an-a-LYT-ics, tech-NOL-o-gy. 'im-PROVE' was right.",
  },
  {
    act: 'voice',
    title: 'The flat number',
    transcript:
      'You (every word equal): WE. REDUCED. THE. COST. BY. FORTY. PERCENT.\nAudience reaction: none',
    prompt: "What's missing?",
    options: [
      "Stress on the key word ('FORTY') and a pause after it",
      'More words',
      'A louder voice on every word',
      'A slide with the number',
    ],
    answers: [0],
    why: 'Stress the word that carries the news, then pause.',
  },
  {
    act: 'voice',
    title: 'Wery well',
    transcript:
      'You: Wersion two works wery well.\nLondon colleague: Version two?\nYou: Yes, wersion two.',
    prompt: 'What should you practise?',
    options: [
      'Separating v (teeth on lip) from w (round lips)',
      "The 'th' sound",
      'Rolling your r',
      'Speaking faster',
    ],
    answers: [0],
    why: "Many Hindi speakers use one sound for v and w. Drill: 'Very well. Version one works well.'",
  },
  {
    act: 'voice',
    title: 'Rising doubt',
    transcript:
      "You: We'll launch on Monday? ↗ The tests are passing? ↗ It's ready? ↗\nDirector: Are you asking me or telling me?",
    prompt: 'What went wrong?',
    options: [
      'Statements ended with a rising, question-like melody',
      'Wrong words',
      'Too short',
      'Too slow',
    ],
    answers: [0],
    why: 'Statements fall at the end. A rise sounds unsure.',
  },
  {
    act: 'voice',
    title: 'The flat launch',
    transcript:
      "All-hands, your launch slot. You (quiet, even, looking at the slide): So, um, the new platform went live today. It has three features.\nChat: (silence)\nNext speaker (loud, smiling): Wow, what a quarter! Let's hear it!\nChat: 20 replies in 10 seconds",
    prompt: 'Which voice did the launch need?',
    options: [
      'Rally: louder, a wider pitch range, more energy, then a sudden stop',
      'Explain: even and clear, like a design review',
      'Decide: lower and slower',
      'Connect: soft and close',
    ],
    answers: [0],
    why: 'A launch is a Rally moment. Explain is right for the tech details that follow, not for the news itself.',
  },
  {
    act: 'voice',
    title: 'Shouting every point',
    transcript:
      'You (loud, the whole talk): THIS IS CRITICAL. THE COST IS HUGE. THIS MATTERS. WE MUST ACT.\nFeedback form: "Energetic, but I can\'t remember the main number."',
    prompt: "What's the fix for the key number?",
    options: [
      'Drop one volume level and slow down on it, then pause',
      'Shout it even louder',
      'Put it in bold on the slide',
      'Say it twice, fast',
    ],
    answers: [0],
    why: 'When everything is loud, nothing stands out. The lean-in level makes one line different from the rest.',
  },
  {
    act: 'structure',
    title: 'The history lesson',
    transcript:
      'VP: Will it be ready by March?\nYou: So in October we started the design, and then in November the vendor changed the API, and basically in December...\nVP: Is that a yes?',
    prompt: "What's the fix?",
    options: [
      "Answer first: 'Yes, by March 15,' then the reasons",
      'Give more history',
      'Speak faster',
      'Send a document later',
    ],
    answers: [0],
    why: 'Point first, then reason and example. History only if they ask.',
  },
  {
    act: 'structure',
    title: 'Lost in the middle',
    transcript:
      'Minute 6 of 10.\nPoll after the talk: "What were the three main points?"\nMost common answer: "Not sure."',
    prompt: 'What was missing?',
    options: [
      'A map at the start and a signpost at each turn',
      'More slides',
      'More jokes',
      'A longer talk',
    ],
    answers: [0],
    why: "'Three things: ... That's the first. Now the second.' Listeners always know where they are.",
  },
  {
    act: 'structure',
    title: 'Kafka for the CFO',
    transcript:
      'CFO: Why were the reports late?\nYou: The consumer group rebalanced, so lag spiked and the backfill had to replay offsets from the checkpoint.\nCFO: ...Should I worry?',
    prompt: 'What should you have said first?',
    options: [
      "'No. Reports were two hours late, nothing was lost, and it's fixed.'",
      'A simpler technical explanation of Kafka',
      "'It's complicated.'",
      "'Basically, it's a small issue only.'",
    ],
    answers: [0],
    why: 'Answer his real question (should I worry?) in business terms. Technical detail only if asked.',
  },
  {
    act: 'structure',
    title: 'Six points, no memory',
    transcript:
      'Your talk: "Point one... point two... point three... point four... point five... point six."\nNext day, a colleague: "I remember there were a lot of points."',
    prompt: "What's the better structure?",
    options: [
      'Group them into three',
      'Add a seventh point for completeness',
      'Read faster',
      'Put every point on one slide',
    ],
    answers: [0],
    why: 'Three is easy to remember. Merge the related points.',
  },
  {
    act: 'story',
    title: 'The bullet-point story',
    transcript:
      'You: Lessons from the outage: 1. Monitor configs. 2. Communicate early. 3. Test rollbacks. 4. Document. 5. Stay calm.\nAudience: (polite nods)',
    prompt: 'How do you make it memorable?',
    options: [
      'Tell one story: the night it happened, what you tried, the turn, the lesson',
      'Add more lessons',
      'Use a bigger font',
      'Speak more loudly',
    ],
    answers: [0],
    why: 'People remember stories, not lists. One story carrying one lesson beats five bullets.',
  },
  {
    act: 'story',
    title: 'What happens is',
    transcript:
      'You: So what happens is, I am going to the office, and the manager is calling me, and he is telling that the server is down...',
    prompt: "What's the grammar fix for stories?",
    options: [
      "Simple past: 'I went... my manager called... he told me...'",
      'Present continuous for drama',
      'Future tense',
      'Fewer verbs',
    ],
    answers: [0],
    why: "Tell stories in the simple past. 'What happens is' plus present continuous is a common Hindi-to-English pattern that blurs the timing.",
  },
  {
    act: 'story',
    title: 'Number avalanche',
    transcript:
      'You: We processed 12.4 crore records with 99.95% availability, reduced p95 latency by 37.6% and saved ₹1.7 crore.\nAudience recall the next day: 0 numbers',
    prompt: "What's the fix?",
    options: [
      'One rounded, converted number per sentence, with pauses',
      'Say them faster',
      'Put all four on one slide',
      'Add more decimals for accuracy',
    ],
    answers: [0],
    why: "'124 million records. // Almost 40 percent faster. // And we saved 17 million rupees.' One at a time, slowly.",
  },
  {
    act: 'story',
    title: 'Flat feeling',
    transcript:
      'You: It was a very stressful and challenging situation and we felt a lot of pressure.\nAudience: (no reaction)',
    prompt: "What's the best upgrade?",
    options: [
      "One physical detail: 'My hands were shaking on the keyboard.'",
      'More adjectives',
      "'Very, very stressful'",
      'Skip the feeling entirely',
    ],
    answers: [0],
    why: "Show, don't tell. One concrete detail lets the audience feel it.",
  },
  {
    act: 'boardroom',
    title: 'The ask that never came',
    transcript:
      'Leadership review: 90 seconds per speaker\nYou: 0:00–1:30 progress details... (time up)\nChair: Thanks. Next team.\nYou (later): I forgot to ask for the budget.',
    prompt: "What's the root cause?",
    options: [
      'No fixed slot for the ask in your update',
      'Too few slides',
      'Speaking too slowly',
      'A rude chair',
    ],
    answers: [0],
    why: 'Headline, progress, risk, ask, close. The ask gets a protected 20 seconds.',
  },
  {
    act: 'boardroom',
    title: 'The guess',
    transcript:
      "CFO: What's our cost per query?\nYou: Around 2 cents, I think.\nTwo days later: it's 9 cents.\nCFO (next meeting): Are these numbers checked?",
    prompt: 'What should you have said?',
    options: [
      "'I don't know yet. I'll send it by 5 p.m.'",
      'A higher guess, to be safe',
      "'It's very low only.'",
      'Change the subject',
    ],
    answers: [0],
    why: "A wrong number costs trust for months. An honest 'I'll find out' and a kept promise build it.",
  },
  {
    act: 'boardroom',
    title: 'Defensive spiral',
    transcript:
      "Director: Why do your releases keep slipping?\nYou (fast, 3 minutes): That's not fair, the vendor, the QA team, the requirements changed, actually basically...",
    prompt: "What's the better pattern?",
    options: [
      'Pause, acknowledge, one fact, what changed, stop',
      'Explain every reason in detail',
      'Clearly blame the vendor',
      'Apologise many times',
    ],
    answers: [0],
    why: "'That's a fair concern. Two of the last five slipped. We added a vendor buffer, and the last two were on time.'",
  },
  {
    act: 'boardroom',
    title: 'The silent yes',
    transcript:
      "Director: Let's move all 40 sources in one weekend.\nYou (sure it will fail): Yes, sure, we'll do it.\nThree weeks later: rollback, two days of downtime.\nDirector: Why didn't anyone say something?",
    prompt: 'What should you have done?',
    options: [
      'Pushed back politely in the meeting, with a reason and an option',
      'Stayed quiet to show respect',
      'Complained to your team afterwards',
      "Emailed the director's boss",
    ],
    answers: [0],
    why: "'Can I offer a different view? I see a risk... What if we do it in three batches?'",
  },
  {
    act: 'boardroom',
    title: 'Junior sound',
    transcript:
      'You: Sorry sir, small doubt only, if possible maybe we can try to finish by March, I will try my best.',
    prompt: 'How many hedges and junior signals are in that sentence?',
    options: [
      'Many: sorry, sir, small doubt, if possible, maybe, try, try my best',
      "None: it's just polite",
      "Only one: 'sir'",
      "Only 'March' is wrong",
    ],
    answers: [0],
    why: "Senior version: 'One question. We'll finish by March. I'll own it.'",
  },
  {
    act: 'host',
    title: 'Over to you',
    transcript:
      "Host: Hello everyone, welcome, today we have one guest, she is working in AI. Over to you, ma'am.\nGuest: Um... what should I talk about?",
    prompt: 'What went wrong?',
    options: [
      'No hook, no real introduction and no first question',
      'Too much energy',
      "The guest wasn't prepared",
      "The host said 'welcome'",
    ],
    answers: [0],
    why: 'Hook, then name, role, one detail, why today, then a real first question.',
  },
  {
    act: 'host',
    title: 'The ignored gold',
    transcript:
      'Guest: Honestly, I almost quit that week. It changed how I lead.\nHost: Okay. Next question: what tools does your team use?',
    prompt: 'What should the host have done?',
    options: [
      "Echo and expand: 'Almost quit? What happened?'",
      'Moved on to protect the schedule',
      'Asked a yes/no question',
      'Shared their own story',
    ],
    answers: [0],
    why: 'That was the best moment of the show. Follow the gold; the list can wait.',
  },
  {
    act: 'host',
    title: 'The yes/no interview',
    transcript:
      'Host: Was it hard?\nGuest: Yes.\nHost: Did you learn a lot?\nGuest: Yes.\nHost: Would you do it again?\nGuest: Probably.',
    prompt: "What's the fix?",
    options: [
      "Open questions: 'What was the hardest moment?'",
      'More questions per minute',
      'A different guest',
      'Longer yes/no questions',
    ],
    answers: [0],
    why: "Start with what, how, why or 'tell me about'. Closed questions close people.",
  },
  {
    act: 'host',
    title: 'Panel monopoly',
    transcript:
      'Panel (30 min): Speaker A 19 min · Speaker B 9 min · Speaker C 2 min\nAudience feedback: "Why was C even there?"',
    prompt: "What's the host's missing move?",
    options: [
      "Sum up and pass by name: 'Let me bring in C on this.'",
      'Let the best speaker talk',
      'End the panel early',
      'Ask C a yes/no question',
    ],
    answers: [0],
    why: "Airtime is the host's job. Interrupt politely, sum up, pass.",
  },
  {
    act: 'keynote',
    title: 'Wall of bullets',
    transcript:
      'Slide 14: 6 bullets, 82 words\nYou: (reading the slide aloud)\nAudience: (reading ahead, then phones)',
    prompt: "What's the fix?",
    options: [
      'One idea per slide with a picture or a number; you tell the rest',
      'A smaller font, to fit more',
      'Read it faster',
      'Animate each bullet',
    ],
    answers: [0],
    why: "If they can read it, they're not listening. Slides show; you tell.",
  },
  {
    act: 'keynote',
    title: 'Back to the audience',
    transcript: 'Video review: 7 of 10 minutes facing the screen behind you\nEye contact: 0 people',
    prompt: 'What should you do?',
    options: [
      "Know your slides, and use 'one thought, one person'",
      'Use a bigger screen',
      'Turn the slides off',
      'Look at the ceiling',
    ],
    answers: [0],
    why: 'Glance at the slide, then turn and give the sentence to one person.',
  },
  {
    act: 'keynote',
    title: 'The memorised middle',
    transcript:
      'Minute 4: you forget one word of your memorised script.\nNext 40 seconds: silence, then you restart the paragraph.',
    prompt: "What's the better rehearsal plan?",
    options: [
      'Memorise only the opening and close; know the middle by its structure',
      'Memorise even harder',
      'Read from paper',
      'Skip rehearsal',
    ],
    answers: [0],
    why: 'A memorised middle breaks when one word goes missing. A structure and stories bend instead.',
  },
  {
    act: 'keynote',
    title: 'Demo freeze',
    transcript:
      'You: And now, the live demo... (spinner for 25 seconds)\nYou: Um, um, sorry, it was working yesterday, one minute...',
    prompt: 'What was missing?',
    options: [
      'A backup recording and a calm line ready',
      'A faster laptop',
      'More apologies',
      'A longer demo',
    ],
    answers: [0],
    why: "'Live demos keep us humble. Here's the recording.' Smile, switch, carry on.",
  },
  {
    act: 'keynote',
    title: 'The calm-down trap',
    transcript:
      'Backstage: "Calm down, calm down, calm down."\nHeart rate: still racing\nYou walk on tense and fast.',
    prompt: 'What does the research suggest trying instead?',
    options: [
      "Box breathing, then saying 'I'm excited' out loud",
      'Telling yourself to calm down louder',
      'Another coffee',
      'Skipping your opening',
    ],
    answers: [0],
    why: "Breathing slows the body. Reframing nerves as excitement helped performers in Brooks' 2014 studies (a 2025 replication found it mostly helps how you feel). Use both; rehearsal does the rest.",
  },
  {
    act: 'keynote',
    title: 'Hands under the table',
    transcript:
      'Video call, 12 minutes. Camera shows: your face and shoulders. Hands: below the desk the whole time. Shoulders: up and tight.\nFeedback: "Good content. You seemed nervous."\nYou: I felt fine!',
    prompt: "What's the first fix?",
    options: [
      'Frame from mid-chest up and bring your hands into the picture for gestures',
      'Turn the camera off',
      'Speak faster to finish sooner',
      'Smile for the whole call',
    ],
    answers: [0],
    why: 'Hidden hands and tight shoulders read as unsure. Visible hands that move with the words, then rest, read as open.',
  },
  {
    act: 'keynote',
    title: 'The nodding speaker',
    transcript:
      "Mic Lab video: you nod on almost every sentence.\nYou (nodding): We can't ship by March.\nManager: Wait, so we can ship by March?",
    prompt: 'What sent the mixed signal?',
    options: [
      'The nod said yes while the words said no; keep your head still on key points',
      'The word "can\'t" was too short',
      'The take was too long',
      'The camera angle',
    ],
    answers: [0],
    why: 'A nod means yes. Nod while you listen; keep your head still when you say the point.',
  },
  {
    act: 'greenroom',
    title: 'The perfect sentence',
    transcript:
      'Sprint planning, minute 3: you notice the estimate is wrong. You start to build the sentence.\nMinute 6: still checking the grammar.\nMinute 9: the team commits to the sprint.\nMinute 10: you send a long chat message. Nobody reads it.',
    prompt: 'What went wrong?',
    options: [
      'The perfection loop: the idea waited for a perfect sentence and missed its moment',
      'Your grammar was too weak to speak',
      'The meeting was too short',
      'Chat is always better than speaking',
    ],
    answers: [0],
    why: 'Say it at 70% inside the first two minutes of the topic, then repair it out loud if needed.',
  },
  {
    act: 'greenroom',
    title: 'The filler flood',
    transcript:
      'Update, minute 2. Your mind goes blank.\nYou: Um, so, basically, um, what I was saying, actually, um, so…\n(12 seconds later) …yes, the risk. Sorry, sorry.',
    prompt: 'What would have worked better?',
    options: [
      "Stop, breathe out, then a bridge: 'That's the status. Now, the risk.'",
      'Speak faster until the point comes back',
      'Apologise for being nervous',
      'End the update early',
    ],
    answers: [0],
    why: 'Silence looks like thinking. A signpost bridge and a three-word map lead you back to the next point.',
  },
  {
    act: 'structure',
    title: 'The root-cause lecture',
    transcript:
      "Client: Our dashboard is broken AGAIN. Third time this month!\nYou: So actually the upstream schema changed, and our Spark job uses schema inference, which means…\n(2 minutes later)\nClient: I don't care why. When will it work?",
    prompt: 'What should the first sentence have been?',
    options: [
      "Name the impact in their words: 'So your team has no dashboard for the third time this month.'",
      'A more detailed root cause',
      "'This is not our fault.'",
      "'I understand your frustration, sir.'",
    ],
    answers: [0],
    why: 'Listen, name, own, next, confirm. The root cause comes after the person feels heard and has a time for the fix.',
  },
  {
    act: 'boardroom',
    title: 'The soft entry',
    transcript:
      'Architecture review, 9 people on the call.\nYou: Sorry, sorry, just one small thing, if I may, only a small doubt…\n(Two people keep talking. The host moves to the next topic.)',
    prompt: 'What is the best fix?',
    options: [
      "A name and a headline: 'Marco, one point on cost before we decide.'",
      'Wait for a longer gap',
      'Speak louder than everyone else',
      'Send the point by email later',
    ],
    answers: [0],
    why: 'Softeners tell the room the point is small. A name gets attention, and a headline tells them why to listen.',
  },
  {
    act: 'boardroom',
    title: 'The invisible year',
    transcript:
      'Manager: What were your main achievements this year?\nYou: Nothing much, I just did my tickets. The team did everything.\nManager: Okay… anything you want to highlight?\nYou: No, all good.',
    prompt: 'What was missing?',
    options: [
      'Wins with numbers: result, number, how, next, read from a wins log',
      'More humility',
      'A longer list of tickets',
      'A complaint about the workload',
    ],
    answers: [0],
    why: 'The people who decide promotions need evidence. A wins log gives you the year in numbers when you need it.',
  },
  {
    act: 'boardroom',
    title: 'The free yes',
    transcript:
      'Client: Can you add these three features by Friday? Same budget.\nYou: Sure, we will try.\n(Saturday and Sunday: the team works. Monday: two features ship broken.)',
    prompt: 'What should the reply have been?',
    options: [
      "A trade: 'Yes, the demo feature by Friday, if the other two move to next sprint.'",
      "'No, impossible.'",
      "'Sure, we will try.' was right; the team just needed to work harder",
      "'Let me check and get back to you sometime.'",
    ],
    answers: [0],
    why: 'Ask what is driving Friday, then trade: say yes to the real need and put a price on the rest.',
  },
  {
    act: 'host',
    title: 'The coffee-break monologue',
    transcript:
      "You meet a staff engineer at a meetup.\nYou (3 minutes): my project, my stack, my team, my last company, my plans…\nShe: Nice. Well, I'll get a coffee. Bye.",
    prompt: 'What went wrong?',
    options: [
      'You shared before you asked: open, ask, share, link, close',
      'The meetup was too noisy',
      'Staff engineers do not like small talk',
      'You did not hand her a business card',
    ],
    answers: [0],
    why: 'Rapport starts with interest in the other person. Ask an easy question first, then share one short thing.',
  },
  {
    act: 'host',
    title: 'The life story',
    transcript:
      'Interviewer: Tell me about yourself.\nYou: I was born in Indore. In 10th standard I got 91 percent. Then I did my B.Tech from…\n(4 minutes later) …and now I am here.',
    prompt: 'What is the better shape?',
    options: [
      'Present, past, future in 60–90 seconds, ending with why this role',
      'The same story, but faster',
      'Read your CV out loud',
      "'Everything is in my CV.'",
    ],
    answers: [0],
    why: 'Start with what you do now and its scale, add the past that matters, and connect your next step to the job.',
  },
];
