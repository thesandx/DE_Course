# Architecture Decision Records

An ADR captures **one** significant decision: the context that forced it, what was chosen, and what it costs. Months later, when someone asks "why is it done this way?", the ADR answers instead of git blame.

## When to write one

Write an ADR when a decision:

- is expensive to reverse (a database, a framework, an auth model)
- affects how the whole team works (folder structure, a testing strategy)
- rejects an obvious alternative (and someone will later ask why)
- will outlive the people who made it

Do **not** write one for a routine choice with an obvious answer. An ADR per pull request devalues the ones that matter.

## How

1. Copy [`0000-template.md`](./0000-template.md).
2. Number it sequentially: `0005-use-cloud-sql-for-persistence.md`.
3. Write it in the PR that makes the change, not afterwards.
4. Never edit an accepted ADR to change its decision. Write a new one that supersedes it and link both ways. The record of the earlier decision is the valuable part.

## Status values

| Status                 | Meaning                                |
| ---------------------- | -------------------------------------- |
| Proposed               | Under discussion; not yet acted on     |
| Accepted               | Decided and in effect                  |
| Deprecated             | No longer applies, nothing replaced it |
| Superseded by ADR-NNNN | Replaced by a later decision           |

## Index

| ADR                                                                             | Title                                                                           | Status   |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | -------- |
| [0001](./0001-use-cloud-run-for-hosting.md)                                     | Use Cloud Run for hosting                                                       | Accepted |
| [0002](./0002-use-workload-identity-federation.md)                              | Use Workload Identity Federation instead of service account keys                | Accepted |
| [0003](./0003-scope-workload-identity-to-the-github-owner.md)                   | Scope the WIF provider to the GitHub owner                                      | Accepted |
| [0004](./0004-use-firestore-and-cloud-storage.md)                               | Use Firestore and Cloud Storage for data and files                              | Accepted |
| [0005](./0005-use-firebase-auth-for-sign-in.md)                                 | Use Firebase Auth for sign-in, with server-side session cookies                 | Accepted |
| [0006](./0006-store-course-content-in-code-and-progress-in-one-document.md)     | Store course content in code and progress in one document per learner           | Accepted |
| [0007](./0007-adopt-the-loop-ready-visual-language.md)                          | Adopt the Loop Ready visual language in place of Mochi                          | Accepted |
| [0008](./0008-host-several-courses-with-one-learner-document.md)                | Host several courses, with one learner document that holds a tracker per course | Accepted |
| [0009](./0009-answer-learner-doubts-through-openrouter.md)                      | Answer learner doubts with an AI helper through OpenRouter, on the server       | Accepted |
| [0010](./0010-let-the-ai-helper-search-the-web.md)                              | Let the AI helper search the web, with one Exa search per answer                | Accepted |
| [0011](./0011-keep-chapter-notes-as-markdown-on-the-device-first.md)            | Keep chapter notes as Markdown, saved on the device first                       | Accepted |
| [0012](./0012-track-study-time-with-a-browser-heartbeat.md)                     | Track study time with a browser heartbeat, in the learner document              | Accepted |
| [0013](./0013-make-station-videos-with-simcraft-and-keep-them-in-the-bucket.md) | Make station videos with simcraft, and keep the files in the bucket             | Accepted |
| [0014](./0014-send-images-to-the-ai-helper-inline.md)                           | Send images to the AI helper inline, not through the bucket                     | Accepted |
| [0015](./0015-keep-note-images-in-the-bucket-through-the-server.md)             | Keep note images in the bucket, and send them through the server                | Accepted |
| [0016](./0016-run-learner-code-in-the-browser.md)                               | Run the learner's code in the browser, on engines from a CDN                    | Accepted |
| [0017](./0017-keep-mock-loops-in-browser-storage.md)                            | Keep timed mock loops in the browser's storage                                  | Accepted |
| [0018](./0018-highlight-course-text-with-the-css-highlight-api.md)              | Highlight the course text with the CSS Highlight API, and keep text quotes      | Accepted |
| [0019](./0019-grade-written-mock-answers-with-pip.md)                           | Grade written mock answers with Pip, and credit only quoted evidence            | Accepted |
| [0020](./0020-run-de-labs-in-the-learners-own-docker.md)                        | Run the DE labs in the learner's own Docker                                     | Accepted |
| [0021](./0021-practise-speaking-with-browser-speech-and-an-ai-coach.md)         | Practise speaking with the browser's speech tools and an AI coach               | Accepted |
| [0022](./0022-record-mic-lab-takes-on-video-and-keep-them-in-the-account.md)    | Record Mic Lab takes on video, and keep them in the learner's account           | Accepted |
| [0023](./0023-transcribe-mic-lab-takes-from-their-recording.md)                 | Transcribe Mic Lab takes from their recording, and keep their sound             | Accepted |
| [0024](./0024-clean-mic-lab-sound-on-the-device.md)                             | Clean the Mic Lab's sound on the device with a small noise model                | Accepted |
| [0025](./0025-share-one-metro-engine-between-the-gcp-exam-courses.md)           | Share one metro engine between the GCP exam courses                             | Accepted |
| [0026](./0026-link-google-and-phone-to-one-account.md)                          | Link Google and phone sign-in to one account                                    | Accepted |
| [0027](./0027-move-a-phone-number-with-its-progress.md)                         | Move a phone number to this account, with its progress                          | Accepted |
| [0028](./0028-let-each-learner-pick-pips-models-from-openrouter.md)             | Let each learner pick Pip's models from OpenRouter's catalogue                  | Accepted |
| [0029](./0029-give-each-course-its-own-world.md)                                | Give each course its own world                                                  | Accepted |
| [0030](./0030-give-cloud-architect-the-drawing-office-world.md)                 | Give the Cloud Architect course the drawing office world                        | Accepted |
| [0031](./0031-write-an-interviewer-packet-after-each-mock.md)                   | Write an interviewer packet after each mock                                     | Accepted |
| [0032](./0032-draw-the-logo-as-a-sticker-mascot.md)                             | Draw the logo as a sticker mascot                                               | Accepted |
| [0033](./0033-add-an-ai-agents-course-in-the-brigade-world.md)                  | Add an AI agents course in the brigade world                                    | Accepted |
