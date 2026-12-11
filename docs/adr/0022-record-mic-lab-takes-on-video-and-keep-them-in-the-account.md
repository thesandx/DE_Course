# ADR-0022: Record Mic Lab takes on video, and keep them in the learner's account

- **Status:** Accepted. Extended by [ADR-0023](./0023-transcribe-mic-lab-takes-from-their-recording.md): each take also keeps its sound, and its transcript comes from that. Extended by [ADR-0024](./0024-clean-mic-lab-sound-on-the-device.md): the sound is cleaned on the device first.
- **Date:** 2026-12-11
- **Deciders:** repository owner
- **Extends:** [ADR-0021](./0021-practise-speaking-with-browser-speech-and-an-ai-coach.md). ADR-0021 stays in force for the other rooms. This ADR replaces its rule that the Mic Lab's takes stay in the browser.

## Context

The owner tried the Mic Lab in production. The microphone did not work, and the browser did not ask for permission. The cause was the site's `Permissions-Policy` header, `camera=(), microphone=()`, which blocks both for every page.

The owner then asked for more:

- Record video, to watch their body language later.
- Save every take with its date and time, to see their progress over many weeks.
- See the transcript fill in while they speak.
- See their speed live, against a target of 130 words per minute.
- Get AI feedback on each take, ask follow-up questions, and have the AI compare a take with the earlier ones.

When asked where to keep the videos, the owner chose their account, so that a take recorded on the phone also plays on the laptop.

## Decision

- **Header.** `Permissions-Policy` is `camera=(self), microphone=(self), geolocation=(), browsing-topics=()`. Only the site's own pages may ask for the camera and the microphone. The browser still asks the learner. No embedded frame may ask.
- **Recording.** `hooks/useTakeRecorder.ts` opens the camera and the microphone with `getUserMedia` and records with `MediaRecorder`: WebM (Chrome, Firefox) or MP4 (Safari), about 480p, at 550 kbit/s for video and 64 kbit/s for sound. A take stops by itself after five minutes, about 23 MB.
- **Live transcript.** Speech-to-text stays the Web Speech API (ADR-0021). The recognizer gets the recorder's microphone track where the browser takes one (Chrome 135 and later), so one microphone feeds both.
- **Live pace.** The meter counts the words heard in the last 20 seconds (`lib/course/spotlight/studio/takes.ts`).
- **Storage.** A take is a document at `notebooks/{uid}/takes/{id}`: topic, time, length, transcript, numbers, the coach's feedback and the follow-ups. Takes grow without a limit, so they are a subcollection with auto-generated ids. The list query has a composite index (`deletedAt`, `recordedAt` descending). The long text fields are exempt from indexing.
- **Video.** The video is an object at `take-videos/{uid}/{id}.webm` (or `.mp4`) in the app bucket. The browser sends it through `PUT /api/spotlight/takes/<id>/video`, at most 30 MiB. The server checks the type, the size and the first bytes, then writes the object. Playback is `GET .../video`, a redirect to a signed URL of two hours.
- **Coach.** The coach's `feedback` mode replaces the `rewrite` mode. It reads the take, its numbers and the openings and numbers of up to three earlier takes, and answers in six parts: pace, progress, three fixes, one strength, a better opening and the focus for the next take. Follow-up questions go to the same mode with the conversation. The coach cannot see the video. The answers are saved on the take.
- **Remove.** Removing a take is a soft delete. The document and the video stay, so a mistaken remove can be undone.

## Alternatives considered

### Option A: the account, through the server (chosen)

A take follows the learner to every device, and the server checks every byte before it stores it. A video costs up to 30 MiB through Cloud Run, under its 32 MiB request limit.

### Option B: keep takes on the device

Recommended first, because the video never leaves the device and costs nothing. The owner chose their account instead, so the takes follow them between the phone and the laptop.

### Option C: the signed upload recipe

The template's signed PUT URL keeps the bytes off Cloud Run. It needs the app's origins in `cloud/storage-cors.json`, which is empty, and a bootstrap run by a person before the first upload (ADR-0015). Move to it if a take must be longer than five minutes.

### Option D: transcribe on the server

A server model would give a transcript on every browser. It needs a new paid service and sends the voice to it. ADR-0021 still applies.

## Consequences

**Good**

- The microphone works, and the browser asks first.
- The learner sees their transcript, their pace and their progress over time on every device.
- No new dependency and no new service.

**Bad**

- A video uses Cloud Run memory while it uploads, and bucket storage after. Five minutes is about 23 MB.
- Some Android phones cannot record and transcribe at the same time. The video is still saved, and the learner can type what they said, or turn the video off for a live transcript.
- A removed take's video stays in the bucket. A cleanup job can delete the objects of takes removed long ago, with a dry run first (`docs/data-recovery.md`).
- The coach cannot judge body language. The take shows a short checklist instead.

## Revisit when

- Learners want takes longer than five minutes: move to the signed upload recipe.
- A browser can record and transcribe at once on every phone, or a cheap server speech model makes a transcript worth the upload.

## References

- `components/spotlight/studio/MicLab.tsx`, `TakeView.tsx`, `TakeList.tsx`, `TakeCoach.tsx`, `PaceMeter.tsx`
- `hooks/useTakeRecorder.ts`, `hooks/useTakeLibrary.ts`, `hooks/useDictation.ts`
- `lib/course/spotlight/studio/takes.ts`, `lib/course/spotlight/studio/take-schema.ts`, `lib/course/spotlight/coach.ts`
- `services/take.service.ts`, `app/api/spotlight/takes/`
- `next.config.ts` (the header), `firestore.indexes.json`
