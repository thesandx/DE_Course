/**
 * The flashcards. Each card names an act. Do not reorder the cards of an act: progress
 * records store the position.
 */

import type { SpotlightCard } from '@/types/spotlight';

export const CARDS: readonly SpotlightCard[] = [
  {
    act: 'greenroom',
    front: "The course's clarity formula",
    back: 'Clarity = bad output × frequency. Speak often, even badly, and it gets clear.',
  },
  {
    act: 'greenroom',
    front: 'Target speed on a global stage',
    back: 'About 130 words a minute (120–150). Start at the slow end.',
  },
  {
    act: 'greenroom',
    front: 'Target fillers per minute',
    back: 'Under 2.',
  },
  {
    act: 'greenroom',
    front: 'The best practice schedule',
    back: '20 minutes a day beats 2 hours once a week.',
  },
  {
    act: 'greenroom',
    front: 'Where precision comes from',
    back: 'Numbers, names, examples and strong verbs. Not rare words.',
  },
  {
    act: 'plain',
    front: "'Do the needful' →",
    back: 'Please handle this. / Could you take care of this?',
  },
  {
    act: 'plain',
    front: "'Prepone' →",
    back: 'Move it earlier. / Bring it forward.',
  },
  {
    act: 'plain',
    front: "'I have a doubt' →",
    back: 'I have a question.',
  },
  {
    act: 'plain',
    front: '5 crore →',
    back: '50 million (1 crore = 10 million).',
  },
  {
    act: 'plain',
    front: '8 lakh →',
    back: '800,000 (1 lakh = 100,000).',
  },
  {
    act: 'plain',
    front: 'very important · very big · very good',
    back: 'critical · huge · excellent',
  },
  {
    act: 'plain',
    front: 'The five chunk families',
    back: 'Open · Signpost · Explain · Buy time · Close',
  },
  {
    act: 'plain',
    front: 'make better · find out · go down',
    back: 'improve · discover · drop',
  },
  {
    act: 'voice',
    front: 'Pause marks',
    back: '/ = short pause (half a second) · // = long pause (one second), after a key point',
  },
  {
    act: 'voice',
    front: 'development',
    back: 'de-VEL-op-ment',
  },
  {
    act: 'voice',
    front: 'technology',
    back: 'tech-NOL-o-gy',
  },
  {
    act: 'voice',
    front: 'analyze → analysis → analytics',
    back: 'AN-a-lyze → a-NAL-y-sis → an-a-LYT-ics',
  },
  {
    act: 'voice',
    front: 'a record · to record',
    back: 'RE-cord (noun) · re-CORD (verb)',
  },
  {
    act: 'voice',
    front: 'v vs. w',
    back: 'v: top teeth on the bottom lip. w: round lips, no teeth.',
  },
  {
    act: 'voice',
    front: 'The melody of a statement',
    back: 'It falls at the end ↘. A rise sounds unsure.',
  },
  {
    act: 'voice',
    front: 'Four voices for four moments',
    back: 'Explain: even and clear · Decide: lower, slower, falling · Rally: louder, wider, more energy · Connect: softer and warmer',
  },
  {
    act: 'voice',
    front: 'The voice for the ask',
    back: 'Decide: lower and slower, falling at the end ↘, then silence.',
  },
  {
    act: 'voice',
    front: 'The lean-in level',
    back: 'One step quieter for the line you want remembered. People lean in to hear it.',
  },
  {
    act: 'structure',
    front: 'PREP',
    back: 'Point · Reason · Example · Point',
  },
  {
    act: 'structure',
    front: 'BLUF',
    back: 'Bottom line up front: answer first.',
  },
  {
    act: 'structure',
    front: 'What? So what? Now what?',
    back: 'What happened → why it matters → what we do next.',
  },
  {
    act: 'structure',
    front: 'SCQA',
    back: 'Situation · Complication · Question · Answer',
  },
  {
    act: 'structure',
    front: 'The analogy formula',
    back: 'X is like Y, because Z.',
  },
  {
    act: 'structure',
    front: 'The essence ladder',
    back: 'Write it in 100, then 50, then 25 words. The 25 is your first sentence.',
  },
  {
    act: 'story',
    front: 'The story spine',
    back: 'Situation · Problem · Struggle · Turn · Result · Lesson',
  },
  {
    act: 'story',
    front: 'Story tense',
    back: 'Simple past: went, tried, failed, asked.',
  },
  {
    act: 'story',
    front: "Show, don't tell: 'I was nervous'",
    back: "'My hands were shaking on the keyboard.'",
  },
  {
    act: 'story',
    front: 'Numbers: three moves',
    back: 'Round · Convert · Compare (per second, per person, in time)',
  },
  {
    act: 'story',
    front: '99.95% uptime, in human terms',
    back: 'Less than four and a half hours of downtime a year.',
  },
  {
    act: 'boardroom',
    front: 'Executive update',
    back: 'Headline · Progress · Risk · Ask · Close (90 seconds)',
  },
  {
    act: 'boardroom',
    front: 'Answering a hard question',
    back: 'Pause · Point · Proof · Stop',
  },
  {
    act: 'boardroom',
    front: "When you don't know",
    back: "'I don't know yet. I'll send it by Thursday.' Then do it.",
  },
  {
    act: 'boardroom',
    front: 'Polite pushback, six moves',
    back: 'Ask permission · Agree with the goal · Question the method · Reason · Option · Commit',
  },
  {
    act: 'boardroom',
    front: "Junior → senior: 'I'll try my best'",
    back: "'I'll own it. You'll have it on Friday.'",
  },
  {
    act: 'host',
    front: 'Guest introduction',
    back: 'Name + role · one impressive detail · why today · welcome by name',
  },
  {
    act: 'host',
    front: 'The follow-up ladder',
    back: 'Echo · Expand · Picture · Feeling · Lesson',
  },
  {
    act: 'host',
    front: 'The echo question',
    back: "Repeat the guest's key words as a question: 'Fail fast?'",
  },
  {
    act: 'host',
    front: 'A polite interruption',
    back: "'Let me pause you there, because that's important, and I want to hear Ravi on it.'",
  },
  {
    act: 'host',
    front: 'Closing a panel',
    back: "'One sentence each: what should our audience do on Monday morning?'",
  },
  {
    act: 'keynote',
    front: 'The keynote skeleton',
    back: 'Headline · Villain · Hero · Three parts · Proof · Demo · Surprise · Close',
  },
  {
    act: 'keynote',
    front: 'The eye-contact rule',
    back: 'One thought, one person.',
  },
  {
    act: 'keynote',
    front: 'When to move on stage',
    back: 'On transitions. Stand still for key points.',
  },
  {
    act: 'keynote',
    front: 'What to memorise',
    back: 'The first and last 30 seconds. Not the middle.',
  },
  {
    act: 'keynote',
    front: 'Five rehearsal runs',
    back: 'Script read · Notes only · Video on mute · Audio only · Dress rehearsal',
  },
  {
    act: 'keynote',
    front: 'Five body signals to check on video',
    back: 'Base · Eyes · Hands · Face · Stillness. Watch once with the sound off.',
  },
  {
    act: 'keynote',
    front: 'Where to look for a key point on a call',
    back: 'At the lens. Then back at faces to read the room.',
  },
  {
    act: 'keynote',
    front: "'93% is body language'",
    back: "A misreading. Mehrabian's 1967 studies used single words about liking. He says the numbers do not apply to normal talk.",
  },
  {
    act: 'greenroom',
    front: 'The good-enough rule',
    back: 'Say the idea at 70% polish, inside the first two minutes of the topic. Repair it out loud if needed.',
  },
  {
    act: 'greenroom',
    front: 'Three five-word starts',
    back: "'One idea here.' 'Quick point.' 'I see a risk.'",
  },
  {
    act: 'greenroom',
    front: 'The blank-mind kit',
    back: 'Stop → Breathe → Bridge (repeat, signpost or question) → look at your three-word map.',
  },
  {
    act: 'greenroom',
    front: 'How to prevent a blank',
    back: 'A three-word map you can see, such as status · risk · ask. Not a memorised script.',
  },
  {
    act: 'structure',
    front: 'An upset customer: the five steps',
    back: 'Listen → Name the impact → Own your part → Next step with a time → Confirm in writing.',
  },
  {
    act: 'structure',
    front: 'The follow-up after an incident with a customer',
    back: 'Three lines within a day: what happened, what we fixed, what we changed.',
  },
  {
    act: 'boardroom',
    front: 'Take the floor in a busy meeting',
    back: "Name + headline: 'Priya, one point on cost before we decide.' No 'sorry', 'just' or 'small'.",
  },
  {
    act: 'boardroom',
    front: 'The persuasive point',
    back: 'Their goal → your option → the cost of no → the ask.',
  },
  {
    act: 'boardroom',
    front: 'Win the outcome, not the argument',
    back: 'Steelman their view, find common ground, offer a test instead of a fight.',
  },
  {
    act: 'boardroom',
    front: 'Speak a win',
    back: 'Result → Number → How → Next. Use I for what you did, we for the team.',
  },
  {
    act: 'boardroom',
    front: 'The next-level question',
    back: "'I want to reach ____ within a year. What would you need to see from me?'",
  },
  {
    act: 'boardroom',
    front: 'Three numbers before a negotiation',
    back: 'Your goal, your walk-away point, your other options.',
  },
  {
    act: 'boardroom',
    front: 'Trade, never just give',
    back: "'Yes, if…' — say yes to the need and put a price on it. Or give option A and option B.",
  },
  {
    act: 'host',
    front: 'The five networking moves',
    back: 'Open with the shared moment → Ask → Share → Link → Close with a next step.',
  },
  {
    act: 'host',
    front: "'Tell me about yourself'",
    back: 'Present → Past → Future, 60–90 seconds, ending with why this role.',
  },
  {
    act: 'host',
    front: 'STAR timing out loud',
    back: 'Situation + Task 15 s · Action 45 s (I, not we) · Result 15 s (a number and a lesson).',
  },
];
