# The Cloud Architect course

This folder holds the GCP Professional Cloud Architect (PCA) course at `/gcp-architect`. It is a metro course, like the GCP Professional Data Engineer course. The six sections of the exam guide are six metro lines. Each part of a section is a station, and each line ends with a boss round. Four case-study drills train the learner for the case questions of the exam.

The course uses the same game rules and the same screens as the GCP course. The shared parts are:

| Shared part                     | Where                                                        |
| ------------------------------- | ------------------------------------------------------------ |
| Item ids, XP, ranks, readiness  | [`lib/course/metro.ts`](../metro.ts)                         |
| The dashboard numbers           | [`lib/course/metro-summary.ts`](../metro-summary.ts)         |
| The course lookup by slug       | [`lib/course/metro-courses.ts`](../metro-courses.ts)         |
| Quiz checks and the mock draw   | [`lib/course/gcp/quiz.ts`](../gcp/quiz.ts)                   |
| The lab setup and file steps    | [`lib/course/gcp/labs/index.ts`](../gcp/labs/index.ts)       |
| The screens                     | [`components/gcp/screens/`](../../../components/gcp/screens) |
| The rules for content and diags | [`lib/course/gcp/README.md`](../gcp/README.md)               |

Read [`lib/course/gcp/README.md`](../gcp/README.md) first. This file gives only what is different. The reasons for the shared design are in [ADR-0025](../../../docs/adr/0025-share-one-metro-engine-between-the-gcp-exam-courses.md).

## Where the content comes from

The syllabus follows Google's official exam guide for the Professional Cloud Architect exam. The case studies follow Google's four official case studies. The course text is original. It does not copy or reword a course, a book, a question dump or a website. Each case study links to the official PDF and tells the situation in the course's own words.

Product names follow the names that Google uses in December 2026. For example, Vertex AI is now Gemini Enterprise Agent Platform. When a product has a new name, the text gives the new name and the old name once.

## Coverage check

In December 2026 the course was checked against a third-party bank of 100 practice questions. Each question was mapped to the station text that answers it. The gaps were filled with original text, not with the bank's questions. The main additions were:

- Three new concepts: identity federation and privileged access (3.1), grounding, evaluation and responsible AI (2.5), and policy as code (6.5).
- Deeper text in every station, such as PSC for SaaS producers, GKE Autopilot limits, licence mobility, Calendar mode, immutable backups, client-side encryption, de-identification, DR evidence and tenant quotas.
- 126 more bank questions, about a third of them "choose two" or "choose three", and five more questions for each case study.

When you add content for a gap, add a station concept first. Then add bank questions that test the decision, a flashcard and a sprint round.

## Files

| File                     | What it holds                                                                    |
| ------------------------ | -------------------------------------------------------------------------------- |
| `lines/<slug>.ts`        | One line: its intro, its boss, and its stations with concepts and key points.    |
| `questions/<line>.ts`    | The question bank of one line. Each question names a station.                    |
| `questions/index.ts`     | All bank questions, in line order.                                               |
| `cards.ts`               | The flashcards. Each card names a line.                                          |
| `sprint.ts`              | The service sprint: one scenario, one correct service.                           |
| `case-studies/<slug>.ts` | One case study: the overview, the needs, the solutions, the traps and the drill. |
| `case-studies/index.ts`  | The four case studies, in the order of the official list.                        |
| `catalog.ts`             | `PCA`, the ranks, the case-study ids and XP, and the mock exam's case groups.    |
| `summary.ts`             | The dashboard numbers, from the shared metro summary.                            |
| `labs/<line>.ts`         | The hands-on labs of one line: one lab per station.                              |
| `labs/index.ts`          | All labs, in study order.                                                        |
| `diagrams/<line>.ts`     | The concept diagrams of one line, keyed by station slug.                         |
| `diagrams/index.ts`      | All diagrams, keyed by station slug.                                             |

The pages are in `app/gcp-architect/`. The two case-study screens are in [`components/gcp-architect/`](../../../components/gcp-architect). The types are in [`types/gcp.ts`](../../../types/gcp.ts): `CaseStudy` and `CaseSolution` are the new ones.

## Rules for content

1. Follow the rules for content in [`lib/course/gcp/README.md`](../gcp/README.md#rules-for-content).
2. A station slug must be unique across both metro courses. The lab download route finds a lab by its station slug alone.
3. Each line has at least 10 bank questions. Each case study has a pool of 15 drill questions. A drill draws 10 of them at random.
4. A question tests a decision, not a fact to recall. Give a short scenario, then ask for the best design, the first step or the most cost-effective option.
5. Do not write backticks or `${` in content. Use the inline markers («code», **bold**).
6. Run `pnpm test lib/course/gcp-architect`. The tests check the slugs, the answer indexes, the counts, the text, the diagrams and the labs.

## Item ids and XP

The item ids and XP of stations, boss rounds, cards, sprints, the mock exam and labs are the same as in the GCP course. The case-study drill is new.

| Item             | Id            | XP  |
| ---------------- | ------------- | --- |
| Case-study drill | `case:<slug>` | 75  |

A case-study drill draws 10 questions from its pool of 15 and passes at 70%. It is open from the start. It counts toward the total XP and the rank, but not toward exam readiness.

## Game rules

- The ranks go from Cloud trainee (0 XP) to Exam-ready (2,400 XP). The stations, the boss rounds, the case-study drills and the mock exam give about 2,630 XP. The flashcards, the sprints and the 22 labs give more XP as a bonus.
- The mock exam draws 50 questions. 76% of them come from the six lines, split by the exam weight of each section. 24% come from two case studies, which the page picks at random on each attempt. The real exam also shows two of the four case studies.

## Hands-on labs

Each station has one lab at `/gcp-architect/labs/<station>`. The rules are the same as in the GCP course, with one change: each resource name starts with `pca` and the station code without its dot, such as `pca21`. The last step of each lab deletes every resource that the lab made.

The lab commands were written for a new project with billing turned on. They were not run in a live project when the course was built. If a command fails because a product changed, fix the lab text and its test.

## Explainer videos

Every station has one explainer video of about one minute. The files and the steps are in [`lib/course/README.md`](../README.md#explainer-videos) and [`scripts/course-videos/README.md`](../../../scripts/course-videos/README.md). The scripts are in `scripts/course-videos/gcp-architect/`, and the MP4 files go to `course-videos/gcp-architect/` in the bucket.

## Notes and search

A case study has its own notes, with the key `gcp-architect:case:<slug>`. The notes library shows them in the group "Case studies". The course search finds the lines, the stations, the concepts, the labs, the drills and the case studies.
