# ADR-0031: Write an interviewer packet after each mock

- **Status:** Accepted
- **Date:** 2026-12-18
- **Deciders:** repository owner

## Context

A timed mock (ADR-0017) ends on a scorecard: a verdict, a score for each round and a study list. A real loop does not end that way. The interviewers write feedback, and other people decide from it. At Google and Meta a hiring committee reads the packet. At Amazon a debrief led by the Bar Raiser decides. These readers mostly never met the candidate.

So the candidate's result depends on what the interviewers wrote down. A specific observed action carries weight. Vague praise carries almost none. The scorecard does not show the learner this view.

The owner asked for a feature that shows, after each mock, the packet that the interviewers would write, and how to improve it.

## Decision

After a loop ends, the scorecard links to an **interviewer packet**. The packet has a feedback form for each round, the committee's reading of the loop, and a short list of fixes.

- Each form has a rating, a level signal, evidence, concerns and, from Pip, a one-line headline.
- The rating of each round comes from its score, with the same bands as the verdict (`ratingFor`). The recommendation is the scorecard's verdict. Nothing can change them, so the packet and the scorecard always agree.
- `draftPacket` in `lib/course/mock-packet.ts` writes a packet from the facts of the run: tests, hints, the clock, the signals that Pip credited with a quote, and the signals that the learner ticked. It is free and needs no model key. A tick from the learner shows as "your own tick".
- The learner can ask Pip to write the packet as an interviewer would. `POST /api/mock/packet` takes the loop, the seed, the model and, for each question, the learner's text and the facts. It needs a session (`requireUser()`) and has a limit of 10 packets in 10 minutes for each learner.
- The server plans the loop again from the seed and refuses answers that do not match its questions. It reads the question text and signals from the catalogue and scores each round itself.
- `parsePacket` keeps a piece of evidence only when its quote is in the learner's own text for that question. It holds each level signal to what the round's rating allows (`clampLevel`).
- The browser lays Pip's notes over the draft (`mergePipPacket`). The facts stay; Pip's quoted evidence and concerns replace the signal lines.
- The browser keeps Pip's packet under `<session key>:packet`, next to the session. "Retry these questions" clears it with the session.
- Each company loop names who decides and how they read the notes (`deciderFor`). Google, Meta and Amazon also show their level names next to the level signal.

## Alternatives considered

### Option A — a draft from the facts, and Pip's notes on request (chosen)

The packet is there for every loop, without cost and without a key. Pip adds the interviewer's voice, quotes and lines to say only when the learner asks. Each quote is checked, as in ADR-0019.

### Option B — Pip writes the whole packet, ratings included

Closer to a real interviewer, but the packet could disagree with the scorecard. The learner would then see two verdicts for one loop.

### Option C — keep the packet on the server, in Firestore

A packet would follow the learner to other devices. But the mock and its answers stay in the browser (ADR-0017), so a packet on the server would point at answers that the server does not have.

## Consequences

**Good**

- The learner sees the loop as the people who decide see it: evidence, not effort.
- The draft shows at once which signals left no trace in the notes.
- Pip's fixes come with a sentence to say next time.

**Bad**

- A Pip packet is one larger model call for a whole loop. Reasoning models think before they write, so the call asks for low reasoning effort and caps the output at 12,000 tokens. With DeepSeek V4.1 Flash a packet costs well under one US cent.
- A strict quote check can drop evidence that the learner showed in other words.
- A packet lives in one browser, like the mock.

**Neutral**

- The ratings, the levels and the company notes are a model of how loops decide. A real committee also weighs the recruiter's notes, the hiring manager and the level the candidate applied for.
