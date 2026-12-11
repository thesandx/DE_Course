/** The model lines of the Shadowing Studio. «*word*» carries the stress; «/» is a short pause and «//» a long one. */

export const SHADOW_TRACKS: Readonly<Record<string, { name: string; lines: readonly string[] }>> = {
  open: {
    name: 'Keynote openers',
    lines: [
      'Last year, / our reports were *late* / three days a *week*. // This year, / they arrive at *six* / every *morning*. //',
      "I'm going to talk about *one* thing today: / how we made our data *fix itself*. //",
      'There are *three* parts. / The *problem*, / what we *built*, / and what comes *next*. //',
      "Picture this. / It's *two* in the morning, / and our biggest client's dashboard / is *blank*. //",
      "And from *today*, / it's open / to *every* team. //",
    ],
  },
  cto: {
    name: 'CTO update',
    lines: [
      'The platform is *on track* / for the *March* launch. //',
      "We've moved *thirty-four* / of *forty* sources. //",
      "One *risk*: / the vendor's new *API*. / If it slips, / we slip *one week*. //",
      'I need *one* decision today: / approve the *second* region. //',
      'On track, / one risk *covered*, / one decision *needed*. //',
    ],
  },
  qa: {
    name: 'Q&A and tough moments',
    lines: [
      "That's a *fair* question. / Let me *think* for a second. //",
      'The short answer is *yes*, / by *March* fifteenth. //',
      "I don't know *yet*. / I'll send it to you / by *Thursday*. //",
      "That's a fair *concern*. / Here's what *changed*. //",
      'Can I offer a *different* view? //',
    ],
  },
  host: {
    name: 'Host lines',
    lines: [
      'Our guest kept payments *running* / through a *nine-hour* outage. //',
      'Take us *back* / to the *first* hour. / What did you *see*? //',
      'Say *more* about that. //',
      "Let me *pause* you there, / because that's *important*. //",
      'One sentence *each*: / what should we do on *Monday* morning? //',
    ],
  },
  vw: {
    name: 'v/w and word stress',
    lines: [
      '*Very* well. / We *value* our *work*. //',
      '*Version* one / *works* very *well*. //',
      'Our *analytics* / run on a new *architecture*. //',
      'We *improved* our *development* process / with better *technology*. //',
      'We need to *record* the demo / and *increase* reliability. //',
    ],
  },
};
