# The AI agents course

This folder holds the course "Build AI agents with Google ADK". The course is a restaurant kitchen. The learner builds Basil, the host agent of the restaurant Larder & Line, with the Agent Development Kit (ADK) in Python. Each module is a station. Each station has lessons, one mission and one incident drill.

The content comes from the owner's Brigade page. A one-time script converted it into these TypeScript files. Edit the files here directly; the script is not part of the repository.

## Files

| File                  | What it holds                                                                      |
| --------------------- | ---------------------------------------------------------------------------------- |
| `stations/<slug>.ts`  | One station: its story, its lessons, its mission and its cleanup commands.         |
| `incidents.ts`        | The incidents of the drills and the final exam. Each incident names a station.     |
| `cards.ts`            | The flashcards. Each card names a station.                                         |
| `sprint.ts`           | The sprint "Pick the tool": one situation, one ADK part that fits.                 |
| `dojo.ts`             | The CLI dojo: a task, one answer, and the patterns a correct command must match.   |
| `cheatsheet.ts`       | Web app ideas beside their ADK match, and the commands of the labs.                |
| `catalog.ts`          | The study order, item ids, XP values, ranks, progress and the exam question pool.  |
| `summary.ts`          | The dashboard numbers: XP, rank, streak, daily goal and progress.                  |
| `lab.ts`              | The command that writes a lesson file, and the tick ids of lab steps and missions. |
| `diagrams/<group>.ts` | The lesson diagrams, keyed by `<station>/<lesson>`.                                |
| `sims/<sim>.ts`       | The model of one simulator.                                                        |

The types are in [`types/agents.ts`](../../../types/agents.ts). The check of a typed command is `lib/course/k8s/dojo-check.ts`, which the Kubernetes course shares. The dojo of this course accepts `g` for `gcloud`.

## A lesson

A lesson page shows these parts in this order:

1. `pain` and `fix`: the production problem, then the ADK idea that fixes it.
2. The diagram of the lesson.
3. `body`: the explanation. `note` corrects a common wrong idea. `webApp` compares web apps with ADK.
4. The simulator, when the lesson has one.
5. `files`: the code of the lab. Each note names a line of the file and says what the line does.
6. `lab`: the steps in the learner's own WSL terminal.
7. The notes of the learner, then `checks`. The lesson counts when every check is right.

Every station adds files to one project folder, `~/brigade`. A step with a `file` writes that file with a heredoc. A file with `reference: true` has no step that writes it: it is a change to a file that the learner already has. The page tells the learner to make that change by hand. A test checks this rule.

The tables of a lesson hold long code names. On a phone, the lesson page shows each row as a block (`Prose stackTables`).

## Rules for content

1. Every lesson has at least one check. A check is `choice`, `match` or `order`, as in the GCP course.
2. In a `choice` check, a prediction or an incident, `answers` holds the indexes of the correct options, from 0. The app shuffles the options.
3. A step with a `file` names a file in `files` of the same lesson.
4. A note of a file quotes text that is in the file.
5. The `answer` of a dojo task must match every `need` pattern.
6. Prose fields use the dialect in [`../README.md`](../README.md#the-prose-dialect). `code` and `output` fields are plain text.
7. Do not name a lesson `mission` or `drill`. Those names are routes of the station.
8. Run `pnpm test lib/course/agents components/agents`. The tests check the rules above.

## Item ids and XP

| Item           | Id                          | XP                    |
| -------------- | --------------------------- | --------------------- |
| Lesson         | `lesson:<station>:<lesson>` | 30, plus 10 per check |
| Mission        | `mission:<station>`         | 60                    |
| Incident drill | `drill:<station>`           | 100                   |
| Flashcard      | `card:<station>:<index>`    | 2                     |
| Dojo task      | `dojo:<index>`              | 5                     |
| Pick the tool  | `sprint:10`, `sprint:20`    | 25 and 50             |
| Final exam     | `exam:pass`                 | 250                   |

Progress records store these ids. Do not rename a slug after release. Do not reorder the cards of a station. Add a new dojo task at the end of the list.

The incident drill opens when every lesson of the station is done. The learner passes it at 70%. The final exam draws 25 questions from the `choice` checks and the incidents of every station. The learner passes it at 80%.

## Diagrams

Every lesson has one diagram. The rules are in [`../gcp/README.md`](../gcp/README.md#diagrams). The tests fail when a lesson has no diagram.

## Explainer videos

Each station has one explainer video of about one minute. The station page shows it under the header. The scripts are in `scripts/course-videos/agents/<slug>.json`. A test fails if a station has no video. When you change the text of a station, check its script too. The rules are in [`../README.md`](../README.md#explainer-videos).

## What was run

The lab code was checked with `google-adk` 2.17.1, `litellm` 1.96.2, `mcp` 2.4.0 and Python 3.13:

- Every lab file was written in lab order, and every module imports.
- The mock back office answers, the guard tests run, the evalset loads and the retry client works against a flaky server.
- The steps that call a model or Google Cloud were not run for this conversion.
- The author of the source page did not run four parts: the Workload Identity Federation setup, `TRACE_TO_CLOUD`, sessions on Agent Engine, and authentication to a partner over A2A.

Run a step before you change it, and correct this section when you have done so.

## The simulators

A lesson names its simulator in its `sim` field. The lesson page shows it after the explanation, at `#simulator`.

| `sim`        | Lessons                                          | What the learner does                                   |
| ------------ | ------------------------------------------------ | ------------------------------------------------------- |
| `loop`       | `first-agent/agent-loop`, `tools/function-tools` | Steps through one turn, then takes the back office down |
| `router`     | `brigade/sub-agents`                             | Routes guest messages with clear and vague descriptions |
| `scopes`     | `memory/state-scopes`, `tools/tool-context`      | Writes state keys, then looks from another session      |
| `refund`     | `human-in-the-loop/confirmation`                 | Sets the three layers between a guest and the till      |
| `shield`     | `safety/plugins`                                 | Screens tool output that hides an instruction           |
| `retry`      | `human-in-the-loop/failures`, `capstone/chaos`   | Sets backoff for a model that answers 429               |
| `trajectory` | `evals/adk-eval`, `capstone/cost-and-ship`       | Compares expected tool calls with the real ones         |

The model in `sims/<sim>.ts` is pure: each function takes a state and returns a new one. The component in `components/agents/sims/` holds the state and draws the result. A simulator gives no XP and calls no model.

To add a simulator, add its name to `AgentSimId` in `types/agents.ts`, write the model and its tests, write the component, and add it to `Simulator.tsx`. TypeScript refuses an `AgentSimId` with no component.
