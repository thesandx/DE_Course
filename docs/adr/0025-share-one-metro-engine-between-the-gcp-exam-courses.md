# ADR-0025: Share one metro engine between the GCP exam courses

- **Status:** Accepted
- **Date:** 2026-12-11
- **Deciders:** repository owner
- **Extends:** [ADR-0008](./0008-host-several-courses-with-one-learner-document.md). The Cloud Architect course is one more course with its own tracker in `learners/{uid}`.

## Context

The owner asked for a GCP Professional Cloud Architect course that works like the GCP Professional Data Engineer course. Until this change, `/gcp-architect` was a page that said the course was on the way.

The GCP course is a metro map game. It has lines, stations, boss rounds, flashcards, a sprint, a mock exam, labs, diagrams and videos. Its rules and its screens lived in `lib/course/gcp/` and `components/gcp/`, and every function read the GCP content directly.

The Cloud Architect exam has the same shape: sections with weights, a question bank, and labs in a Google Cloud project. It also has one part that the GCP exam does not have. About a quarter of its questions are set at one of four fictional companies, the case studies, and each exam shows two of the four.

Constraints:

- The owner uses both courses on a phone, and expects them to look and behave the same.
- Progress ids that learners already have in the GCP tracker must not change.
- The repository is public, so all text must be original.

## Decision

We will make one metro engine, and both GCP exam courses will use it.

- `lib/course/metro.ts` has `createMetroCourse`. It takes one course's content (lines, questions, cards, sprint, labs, diagrams, ranks, words) and returns its catalogue: lookups, item ids, XP, ranks, progress and readiness.
- `lib/course/metro-summary.ts` computes the dashboard numbers for any metro course.
- The screens move to `components/gcp/screens/` and take the course as a prop. The pages under `app/gcp/` and `app/gcp-architect/` are thin wrappers.
- A course can add its own items through `extraItem`. The Cloud Architect course adds `case:<slug>` for its case-study drills. Their screens are in `components/gcp-architect/`.
- The Cloud Architect mock exam takes 24% of its questions from two case studies, picked at random on each attempt.

The GCP item ids, XP values and pages do not change.

## Alternatives considered

### Option A: one shared engine (chosen)

One set of rules and screens serves both courses. A fix or a new feature reaches both courses at once. The second course costs only its content and two case-study screens.

### Option B: copy the GCP course into a second folder

This is the fastest start, and the two courses can change apart. But every screen and rule would exist twice. A fix in one copy would not reach the other, and the two courses would slowly behave differently. The owner wants them the same.

### Option C: one course with two exams inside it

One tracker could hold both exams, with a switch on the dashboard. But the courses have different exams, different weights and different ranks, and a learner joins them separately. One tracker would mix the readiness of two exams. The hub, the notes and the search already treat each course as its own unit.

## Consequences

**Good**

- Both courses look and behave the same on every screen.
- A third metro course needs only content, an entry in `COURSES` and thin pages.
- The case-study drills train the part of the Cloud Architect exam that the GCP course does not have.

**Bad**

- A change to a shared screen must work for both courses. The tests of both courses must pass.
- A station slug must be unique across both courses, because the lab download route finds a lab by its slug alone. A test checks it.
- The hub tab bar now has seven tabs on a phone. Each tab is 52px tall and at least 44px wide from a 360px screen up. On a 320px screen, a tab is about 40px wide, which is less than the 44px rule.

**Neutral**

- The type names (`GcpLine`, `GcpStation`) stay as they are, to keep this change small.

## Revisit when

- A metro course needs a game rule that the other course must not have, and `extraItem` cannot hold it.
- A sixth course comes. Then the hub tab bar must change, for example to show only the courses that the learner joined.

## References

- [Professional Cloud Architect exam guide](https://cloud.google.com/learn/certification/cloud-architect)
- [`lib/course/gcp-architect/README.md`](../../lib/course/gcp-architect/README.md)
