# ADR-0023: Transcribe Mic Lab takes from their recording, and keep their sound

- **Status:** Accepted. Extended by [ADR-0024](./0024-clean-mic-lab-sound-on-the-device.md): the recorded sound is cleaned on the device first.
- **Date:** 2026-12-11
- **Deciders:** repository owner
- **Extends:** [ADR-0022](./0022-record-mic-lab-takes-on-video-and-keep-them-in-the-account.md). **Supersedes** Option B of [ADR-0021](./0021-practise-speaking-with-browser-speech-and-an-ai-coach.md) for the Mic Lab only. The other rooms keep the browser's speech-to-text.

## Context

The owner recorded a two-minute take in the Mic Lab. The live transcript stopped and started again during the take. It heard 92 words, so the pace read 44 words a minute. The owner spoke at a normal pace.

The live transcript is the browser's Web Speech API. Chrome ends a recognition session after a silence, after about a minute, or after a network blip. Sometimes it goes quiet and does not end at all. The words of a session that has not finished them are lost. The pace, the filler count and the score all come from that text, so they were all wrong.

The owner asked for three more things:

1. A better transcript, so the pace is true.
2. A sound cue when the microphone is really listening. Pressing record takes about a second before the mic starts.
3. A player for a take recorded without video. Only video takes could be played back.

ADR-0021 rejected server speech-to-text. Its reasons were an audio upload, a new paid service, a new place that holds a voice, and a new privacy model. ADR-0022 already uploads the video of a take, with its sound, to the learner's account. The OpenRouter key already pays for the AI coach. OpenRouter now has a speech-to-text endpoint, `POST /api/v1/audio/transcriptions`, on the same key.

## Decision

We will keep the sound of every take, and make the take's transcript from it on the server:

- The recorder runs a second `MediaRecorder` on the microphone alone, at 48 kbit/s, beside the video recorder. With the camera off, it is the only recorder. Five minutes is under 2 MB.
- When the take stops, the browser saves the take with the live transcript first. Then it uploads the sound to `PUT /api/spotlight/takes/<id>/audio`. The server checks the type, the size (12 MiB at most) and the first bytes, and writes `take-audio/{uid}/{id}.webm` (or `.m4a`, `.ogg`).
- Then the browser calls `POST /api/spotlight/takes/<id>/transcribe`. The server reads the sound from the bucket and sends it, base64, to OpenRouter's speech-to-text endpoint. It cleans the text, scores it with the same pure analysis the browser runs, and saves the transcript, the numbers and `transcriptSource: 'recording'` on the take.
- The model is ElevenLabs Scribe v2. It writes what was said word for word, "um" and "uh" included, which the filler count needs. If OpenRouter refuses it or it fails, the server tries Whisper Large v3 Turbo, with a prompt full of fillers so that it keeps them.
- Only the server writes `transcriptSource: 'recording'`. A browser may send `live` or `typed`.
- The live transcript stays, as a preview while the learner speaks. The hook keeps it alive: it starts a fresh session when one ends, keeps the unfinished words, and restarts a session that hears nothing for 8 seconds.
- A take without video shows an audio player. `GET /api/spotlight/takes/<id>/audio` redirects to a signed URL, like the video.
- A rising two-note chime plays when the live transcript first hears the microphone, or after 1.5 seconds at most. The clock starts then. A falling chime plays at the stop. The chime uses the Web Audio API, with no sound file.

## Alternatives considered

### Option A — the sound in the bucket, the transcript from the server (chosen)

One upload of under 2 MB serves both the player and the transcript. A take can be transcribed again after a reload, from the sound in the account. The transcript is the same on every browser, and Firefox gets one too.

### Option B — send the sound in the transcribe request, and keep nothing

This keeps no new file. But the owner asked to play back takes without video, so the sound must be kept anyway. Sending it twice costs the learner's mobile data.

### Option C — only make the live transcript more robust

The restarts help, and this ADR keeps them. But Chrome's recognition still drops words at each restart, and Safari's is shorter-lived still. The pace would stay a floor, not a measure.

### Option D — transcribe with a chat model that takes audio, such as Gemini

A general model can transcribe, but it can also tidy the text: it drops fillers and repeats, which hides what the learner must fix. A dedicated speech-to-text model is the safer default.

## Consequences

**Good**

- The pace, the filler count and the score come from every word the learner said.
- No new key and no new service account. The cost is about $0.22 an hour of audio, under one US cent for a two-minute take (OpenRouter pricing, 2026-12).
- The learner can listen back to every take, with or without video.

**Bad**

- The voice of each take goes to OpenRouter and on to ElevenLabs (or the Whisper host) to be transcribed. The Mic Lab says so. The app stores nothing there.
- A speech-to-text call can take a few seconds. The take shows its live numbers until the new ones arrive.
- On an OpenRouter account whose privacy settings refuse both providers, the transcript stays the live one. The route says so.

**Neutral**

- A take saved before this change has no sound of its own and no `transcriptSource`. It keeps working as before.
- A soft-deleted take keeps its sound in the bucket, like its video, so a remove can be undone.

## Revisit when

- OpenRouter changes the speech-to-text endpoint or its prices.
- The owner wants word timings, for a pace graph inside a take.
