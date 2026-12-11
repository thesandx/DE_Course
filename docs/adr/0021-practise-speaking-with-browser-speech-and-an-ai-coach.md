# ADR-0021: Practise speaking with the browser's speech tools and an AI coach

- **Status:** Accepted. The Mic Lab's takes are superseded by [ADR-0022](./0022-record-mic-lab-takes-on-video-and-keep-them-in-the-account.md). Option B is chosen for the Mic Lab by [ADR-0023](./0023-transcribe-mic-lab-takes-from-their-recording.md).
- **Date:** 2026-12-11
- **Deciders:** repository owner

## Context

The owner wants a speaking course, Spotlight, built from their page "Spotlight speaking course". The page has a studio: the learner speaks, and the page shows their speed, their fillers and a score, reads model lines aloud, and plays an AI guest for a talk show. The page ran inside a host that gave it dictation, a voice and a model. The app has none of these.

The course must work on a phone, because the owner mostly uses the site on a phone. The app keeps progress in one learner document ([ADR-0008](./0008-host-several-courses-with-one-learner-document.md)) and calls models only from the server, through OpenRouter ([ADR-0009](./0009-answer-learner-doubts-through-openrouter.md)).

## Decision

We will build the studio on the browser's own speech tools, keep the practice in the browser, and call the AI coach through the server:

- Speech-to-text uses the Web Speech API (`SpeechRecognition`, `webkitSpeechRecognition`) in `hooks/useDictation.ts`. Where a browser does not have it, the learner pastes a transcript from their phone.
- Model lines use `speechSynthesis` in `hooks/useSpeech.ts`, with an English voice from the device.
- The analysis of a take is pure code in `lib/course/spotlight/studio/`. It runs in the browser and sends nothing.
- The take history, the ladder, the builder and the roulette rounds stay in `localStorage`, under keys that start with `spotlight.`. They are practice, not progress.
- A room awards one win, once, as the item `studio:<win>` in the learner's Spotlight tracker. That is the only studio data on the server.
- The AI coach is `POST /api/spotlight/coach`. It needs a session, takes a strict zod body, limits each learner to 40 calls in 10 minutes and streams plain text. It stores nothing. The server builds the prompt; the practice guest comes from the catalogue, so a caller cannot change the role. The coach hides when the AI helper is off.

## Alternatives considered

### Option A — browser speech, browser storage, a server coach (chosen)

It costs nothing to speak, and it works offline except for the coach. A transcript leaves the device only when the learner asks the coach. The learner's progress stays in the one tracker.

### Option B — record audio and transcribe on the server

A speech-to-text model on the server would give the same transcript on every browser. But it needs an audio upload, a new paid service, a new place that holds a voice, and a new privacy model. The browser tools are good enough to compare a learner with themselves.

### Option C — save every take in Firestore

A history on the server follows the learner across devices. But a take is unbounded practice data, and the course only needs the learner's own trend. A subcollection would cost writes for every take, for little gain.

## Consequences

**Good**

- No new dependency, no new service and no new collection.
- The rooms work on a phone. Chrome on Android and Safari on iOS both have speech-to-text and a voice.
- The coach reuses the OpenRouter key, the model list, the failures and the rate limiter of Pip.

**Bad**

- Chrome and Edge send the sound to their maker's speech service to make the text. The Mic Lab says so. Firefox has no speech-to-text; the learner pastes a transcript there.
- Speech-to-text often drops "um" and guesses the punctuation, so the counts are a floor. The scores are for a trend, not a grade.
- The take history does not follow the learner to another device, and clearing the browser deletes it.

**Neutral**

- The voices differ from device to device.

## Revisit when

- Learners ask for their take history on every device.
- A browser removes the Web Speech API, or a cheap server speech model makes a better score worth the upload.

## References

- `lib/course/spotlight/`, `components/spotlight/`, `app/spotlight/`, `app/api/spotlight/coach/route.ts`
- `hooks/useDictation.ts`, `hooks/useSpeech.ts`, `hooks/useStoredValue.ts`, `hooks/useCoach.ts`
- `lib/course/spotlight/README.md`
- [ADR-0009](./0009-answer-learner-doubts-through-openrouter.md)
