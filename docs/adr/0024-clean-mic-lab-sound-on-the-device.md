# ADR-0024: Clean the Mic Lab's sound on the device with a small noise model

- **Status:** Accepted
- **Date:** 2026-12-11
- **Deciders:** repository owner
- **Extends:** [ADR-0022](./0022-record-mic-lab-takes-on-video-and-keep-them-in-the-account.md) and [ADR-0023](./0023-transcribe-mic-lab-takes-from-their-recording.md). Takes, their storage and their transcripts do not change. Only the sound that the recorders get changes.

## Context

The owner records Mic Lab takes on a phone. He said that the background noise in the recordings is too loud, and he wants a clean voice.

The recorder already asks the browser for its own noise suppression (`noiseSuppression: true`). On Chrome, that is the WebRTC noise suppressor. It removes some steady noise, but a fan or traffic stays clearly audible in the pauses.

Constraints:

- Most learners use a phone, and the take must start in about a second.
- The app has no budget for a paid audio service. A second vendor key is more setup for the owner.
- The sound also feeds the transcript (ADR-0023), so the clean-up must not damage the words.

We measured three noise models in Chromium, on 20 seconds of speech mixed with noise at 3 to 5 dB SNR. A higher SI-SDR is closer to the clean speech.

| Noise                   | Mixed  | Speex  | RNNoise | GTCRN  |
| ----------------------- | ------ | ------ | ------- | ------ |
| Fan (pink noise)        | 5.0 dB | 7.6 dB | 6.1 dB  | 8.3 dB |
| Room (fan, hum, voices) | 3.0 dB | 4.0 dB | 3.8 dB  | 5.3 dB |
| Other voices only       | 5.0 dB | 3.6 dB | 2.6 dB  | 3.4 dB |
| Fan level in the pauses | −32 dB | −42 dB | −58 dB  | −59 dB |

Then we recorded real Mic Lab takes in Chromium, with a noisy file as the microphone. The browser's own suppressor was on in both. With the new step, the noise in the pauses fell from about −50 dBFS to between −75 and −87 dBFS. The speech level stayed the same.

## Decision

We will run the microphone through a high-pass filter at 80 Hz and the GTCRN noise model before the recorders, on the learner's device. The **Clean voice** switch in the Mic Lab turns it off. It is on by default.

- GTCRN runs in an AudioWorklet, from the MIT-licensed `@sapphi-red/web-noise-suppressor` 0.4.2. The page loads its two files (about 210 KB) from `cdn.jsdelivr.net` once, and the browser keeps them.
- The page checks each file against a SHA-256 digest in `lib/course/spotlight/studio/clean-voice.ts` before it runs the file. A changed file does not run.
- The graph is mono at 48 kHz. The model's output goes to a new audio track. Both recorders record that track, so the playback and the transcript get the clean voice.
- The live transcript still listens to the plain microphone. It is a preview only (ADR-0023), and Chrome's speech service is used to raw sound.
- Where the system offers `voiceIsolation`, a clean take asks for it too.
- If the model cannot start in 2.5 seconds, the take records the plain microphone and says so.

## Alternatives considered

### Option A — the browser's own suppression only

It costs nothing and is already on. But it is mild, and the owner still hears the noise. It stays on under the model.

### Option B — GTCRN on the device (chosen)

It is free, and no sound leaves the device for this step. It is the best of the three models on steady noise and on the room mix. It is small (about 50 thousand weights), so it runs in real time on a phone. Its output is speech band (up to 8 kHz), which is enough for a voice and for speech-to-text.

### Option C — RNNoise or Speex on the device

Both run in the same package. RNNoise removes as much steady noise, but it is less accurate on speech. Speex removes less noise.

### Option D — a server-side voice isolator

A service such as ElevenLabs Voice Isolator removes more noise, other voices included. But it is paid by the minute, needs a second vendor key, and works only after the take, so the learner hears the noise while the video uploads. OpenRouter does not offer it.

### Option E — DeepFilterNet 3 in the browser

It is better than GTCRN on hard noise. But its model is several megabytes, it needs more CPU than a mid-range phone has to spare while it also records video, and some builds need cross-origin isolation headers.

## Consequences

**Good**

- Fans, hum and traffic are much quieter in the pauses, at no cost.
- The sound stays on the device for this step.
- The learner can turn it off and compare.

**Bad**

- Other people talking near the learner are only partly removed. No small model separates one voice from another.
- The first clean take downloads about 210 KB from the CDN. If the CDN is blocked, takes use the plain microphone.
- The clean voice is band-limited to 8 kHz, so it sounds a little less bright than the plain mic.
- The model adds about 30 ms of delay to the sound. Against the video, this is below what a viewer notices.

## Revisit when

- Chrome on Android offers `voiceIsolation` widely. Then compare it with GTCRN.
- A new version of the package or the model is released. Update the version and both digests together.
- The owner wants other voices removed. Then compare a server-side isolator's cost per take.

## References

- `hooks/useCleanVoice.ts`, `hooks/useTakeRecorder.ts`, `lib/course/spotlight/studio/clean-voice.ts`
- GTCRN: Rong et al., "GTCRN: A speech enhancement model requiring ultralow computational resources", ICASSP 2024
