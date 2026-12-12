# The Spotlight course

This folder holds the course "Spotlight: speak on global tech stages". The course teaches a non-native tech professional to speak simple, clear English in meetings, on panels, on podcasts and on a keynote stage.

The course is a theatre season. The learner goes from the green room to the main stage in eight acts. Each act has lessons, one mission and one stage drill. The studio has eight practice rooms for the daily 20 minutes.

The content comes from the owner's page "Spotlight speaking course". A one-time script converted it into these TypeScript files. Edit the files here directly; the script is not part of the repository.

## Files

| File                    | What it holds                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------------- |
| `acts/<slug>.ts`        | One act: its story, its lessons, its mission and its cool-down journal.                  |
| `incidents.ts`          | The stage incidents of the drills and the final show. Each incident names an act.        |
| `cards.ts`              | The flashcards. Each card names an act.                                                  |
| `sprint.ts`             | The phrase sprint: one moment on stage, one phrase or tool that fits.                    |
| `dojo.ts`               | The rewrite dojo: a sentence, one good rewrite, and the patterns a rewrite must match.   |
| `rewrite-check.ts`      | The check of a rewrite.                                                                  |
| `phrases.ts`            | The phrase bank: ready phrases by job, and the India-only habits with their global swap. |
| `rooms.ts`              | The studio rooms and their one-time wins. Metadata only, so client code can read it.     |
| `catalog.ts`            | The season order, item ids, XP values, ranks, act progress and the exam question pool.   |
| `summary.ts`            | The dashboard numbers: XP, rank, streak, daily goal, studio wins and season progress.    |
| `coach.ts`              | The AI coach: the request schema and the prompts for take feedback and for the guest.    |
| `studio/analyse.ts`     | The Mic Lab: speed, fillers, hedges, India-only phrases, weak endings and a score.       |
| `studio/takes.ts`       | Mic Lab takes: the saved record, the live pace meter and what the coach reads.           |
| `studio/take-schema.ts` | The server's checks for a new take and for a change to a take.                           |
| `studio/shadow.ts`      | The Shadowing Studio: stress and pause marks, a paced read, and the match of a take.     |
| `studio/games.ts`       | The Stress Hunter, the Essence Ladder, the breath coach, Topic Roulette and Host Desk.   |
| `studio/builder.ts`     | The Talk Builder templates and the script they build.                                    |
| `studio/data-<room>.ts` | The word lists, tracks, topics and practice guests of the rooms.                         |

The types are in [`types/spotlight.ts`](../../../types/spotlight.ts). The pages are under `app/spotlight/`. The components are in `components/spotlight/`, and the rooms in `components/spotlight/studio/`.

## A lesson

A lesson page shows these parts in this order:

1. `pain` and `fix`: the moment on stage that goes wrong, then the tool that fixes it.
2. `body`: the explanation. `note` corrects a common wrong idea. `bridge` sets the learner's habit today beside what a global speaker does.
3. The studio room of the lesson (`room`), when it has one.
4. `files`: texts to copy into the notes, such as a chunk bank.
5. `lab`: the speaking practice. The learner says each step out loud.
6. The notes of the learner, then `checks`. The lesson counts when every check is right.

A practice step can have these fields:

| Field       | Effect on the page                                                            |
| ----------- | ----------------------------------------------------------------------------- |
| `script`    | The lines to say, with the pause marks drawn, and a "Hear it" button.         |
| `result`    | "What you should hear": the sign that the step worked.                        |
| `predict`   | The learner must guess first. The script and the result show after the guess. |
| `record`    | The learner records the step and listens back.                                |
| `partner`   | The step needs a partner: a friend, a colleague or the AI guest.              |
| `breakIt`   | The step goes wrong on purpose. The card has a red border.                    |
| `realWorld` | The step happens at work, in a real meeting or call.                          |

In a script, `/` is a short pause and `//` is a long pause. Only a slash with a space on each side is a pause mark, so "km/h" stays as it is. In a Shadowing Studio track, `*word*` marks a stressed word.

## The studio

| Room             | Id         | One-time win                                                  |
| ---------------- | ---------- | ------------------------------------------------------------- |
| Mic Lab          | `mic`      | A score of 80 or more on a take of at least 80 words.         |
| Topic Roulette   | `roulette` | One minute or more with 2 fillers a minute or fewer.          |
| Shadowing Studio | `shadow`   | 90% or more on one line.                                      |
| Stress Hunter    | `stress`   | 8 or more of 10 in one round.                                 |
| Essence Ladder   | `ladder`   | All three rungs in range.                                     |
| Talk Builder     | `build`    | Every blank filled, at least half in the learner's own words. |
| Host Desk        | `host`     | Run the whole show to the end.                                |
| Breath coach     | `breath`   | Four rounds, then say the first line.                         |

The rooms use the browser's speech-to-text and voice, and keep their practice in the browser. The Host Desk can call the AI coach. See [ADR-0021](../../../docs/adr/0021-practise-speaking-with-browser-speech-and-an-ai-coach.md).

The Mic Lab is different. It records a take on video, shows the transcript and the pace live, and saves every take to the learner's account: the document at `notebooks/{uid}/takes/{id}` and the video in the bucket. The AI coach gives feedback on a take, compares it with up to three earlier takes, and answers follow-up questions. See [ADR-0022](../../../docs/adr/0022-record-mic-lab-takes-on-video-and-keep-them-in-the-account.md).

Each take also keeps its sound, in `take-audio/`. A take without video plays it back. When a take stops, the server sends the sound to a speech-to-text model through OpenRouter, and the take's transcript, pace and score come from that text. The live transcript is a preview only. A chime plays when the mic starts to hear. See [ADR-0023](../../../docs/adr/0023-transcribe-mic-lab-takes-from-their-recording.md).

With **Clean voice** on (the default), the sound goes through a high-pass filter and the GTCRN noise model on the device before the recorders. The model's two files come from jsDelivr at a pinned version, and the page checks their SHA-256 digests in `studio/clean-voice.ts` before it runs them. If the model cannot start, the take records the plain mic. See [ADR-0024](../../../docs/adr/0024-clean-mic-lab-sound-on-the-device.md).

A take shows a checklist beside its player. A video take shows the five body signals of the keynote lesson `body-language`: base, eyes, hands, face and stillness. A take without video shows what to listen for, with a link to the voice lesson `four-voices`. `TakeView.tsx` holds both lists. If you rename one of these lessons, change its link there too. A test checks that both lessons exist.

## Rules for content

1. Every lesson has at least one check and at least one practice step. A check is `choice`, `match` or `order`, as in the GCP course.
2. In a `choice` check, a prediction or an incident, `answers` holds the indexes of the correct options, from 0. The app shuffles the options.
3. Each room opens from exactly one lesson, in the act that `rooms.ts` names.
4. Each `need` pattern of a dojo task is a regular expression, matched without regard to case. The `answer` of the task must match every pattern. Use `^(?!.*word)` to refuse the old habit.
5. Prose fields use the dialect in [`../README.md`](../README.md#the-prose-dialect). The callout `remember` holds a formula or a chain to learn by heart. `script`, `result`, `transcript`, `solution` and `cooldown` are plain text.
6. A link in a lesson body goes to a page of the course: `/spotlight/studio/<room>` or `/spotlight/acts/<act>`.
7. Do not name a lesson `mission` or `drill`. Those names are routes of the act.
8. Run `pnpm test lib/course/spotlight components/spotlight`. The tests check all the rules above.

## Item ids and XP

| Item          | Id                       | XP                    |
| ------------- | ------------------------ | --------------------- |
| Lesson        | `lesson:<act>:<lesson>`  | 30, plus 10 per check |
| Mission       | `mission:<act>`          | 60                    |
| Stage drill   | `drill:<act>`            | 100                   |
| Studio win    | `studio:<win>`           | 25                    |
| Flashcard     | `card:<act>:<index>`     | 2                     |
| Dojo task     | `dojo:<index>`           | 5                     |
| Phrase sprint | `sprint:10`, `sprint:20` | 25 and 50             |
| Final show    | `exam:pass`              | 250                   |

Progress records store these ids. Do not rename a slug or a win id after release. Do not reorder the cards of an act. Add a new dojo task at the end of the list.

The stage drill opens when every lesson of the act is done. The learner passes it at 70%. The final show draws 20 questions from the `choice` checks, the predictions and the incidents of every act. The learner passes it at 80%. The daily goal is 100 XP.

A mission has no steps. The learner ticks each task and the cool-down journal, and then the mission counts. The ticks stay in the browser.
