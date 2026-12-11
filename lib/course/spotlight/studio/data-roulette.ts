/** Topic Roulette: topics by category, each with the shape of a good answer. */

export const TOPIC_CATEGORIES: Readonly<
  Record<string, { name: string; shape: string; topics: readonly string[] }>
> = {
  tech: {
    name: 'Explain tech',
    shape: "Analogy: X is like Y, because Z. Then one example and one 'so what'.",
    topics: [
      'Explain what an API is to a child.',
      'Explain the cloud to your grandmother.',
      'Explain why backups matter, to a shop owner.',
      'Explain what a data pipeline does, using a kitchen.',
      "Explain machine learning without saying the word 'data'.",
      'Explain why software has bugs.',
      'Explain what a database index does, using a book.',
    ],
  },
  opinion: {
    name: 'Opinion',
    shape: 'PREP: point, reason, example, point again.',
    topics: [
      'Should every engineer learn to present?',
      'Is working from home better for engineers?',
      'Will AI replace junior developers?',
      'Do we have too many meetings?',
      'Is it better to be fast or careful?',
      'Should students learn to code at school?',
    ],
  },
  story: {
    name: 'Story',
    shape: 'Situation, problem, struggle, turn, result, lesson. Simple past tense.',
    topics: [
      'Tell us about a time you were wrong.',
      'The best manager you ever had.',
      'A day something broke at work.',
      'The moment you chose your career.',
      "A small win you're proud of.",
      'The first time you spoke in front of a group.',
    ],
  },
  board: {
    name: 'Boardroom',
    shape: 'Pause, point, proof, stop.',
    topics: [
      'Why is your project two weeks late?',
      'Why should we spend $50,000 on your idea?',
      "What's the biggest risk in your system?",
      'Why should we trust your numbers?',
      'What would you cut if your budget was halved?',
      'Why not just buy a tool instead of building it?',
    ],
  },
  host: {
    name: 'Host',
    shape: 'Hook, name and role, one impressive detail, why today, first question.',
    topics: [
      'Introduce your favourite teacher as a talk-show guest.',
      'Open a podcast episode about burnout.',
      'Introduce a panel on AI safety.',
      'Close a meetup and thank three speakers.',
      'Introduce a visiting CTO at a town hall.',
    ],
  },
  fun: {
    name: 'Fun',
    shape: 'Three reasons, then a strong closing line.',
    topics: [
      'Convince us that chai is better than coffee.',
      'Sell us an umbrella in the rain.',
      'Describe your hometown to a visitor.',
      'Your perfect Sunday.',
      'Defend your favourite food.',
      'Why everyone should learn to cook one dish.',
    ],
  },
};
