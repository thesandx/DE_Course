# Course content

This folder holds the courses of the Loop Ready platform and the pure functions that pages use to read them. The reasons for this design are in [ADR-0006](../../docs/adr/0006-store-course-content-in-code-and-progress-in-one-document.md) and [ADR-0008](../../docs/adr/0008-host-several-courses-with-one-learner-document.md).

The platform has these courses:

- **DE** (`/de`): the senior data engineering course. Its tracks, lessons, problems and loop guides are in this folder.
- **GCP** (`/gcp`): GCP Professional Data Engineer exam prep, as a metro map game. Its content and rules are in [`gcp/`](./gcp/README.md).
- **PCA** (`/gcp-architect`): GCP Professional Cloud Architect exam prep, on the same metro engine, with four case-study drills. Its content and rules are in [`gcp-architect/`](./gcp-architect/README.md).
- **K8s** (`/k8s`): Kubernetes for data engineers, as a voyage through ports. Its content and rules are in [`k8s/`](./k8s/README.md).
- **Spotlight** (`/spotlight`): speaking simple, clear English on global tech stages, as a theatre season in acts, with a studio of practice rooms. Its content and rules are in [`spotlight/`](./spotlight/README.md).
- **ADK** (`/agents`): building AI agents with Google ADK, as a restaurant kitchen of stations. Its content and rules are in [`agents/`](./agents/README.md).

A learner joins each course separately. Each course keeps its own tracker in `learners/{uid}`.

## Files

| File                                                                            | What it holds                                                                                      |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `tracks/<slug>.ts`                                                              | One track. It exports `track` (the lessons) and `problems`.                                        |
| `tracks/spark-pyspark.ts`, `tracks/python-pandas.ts`, `tracks/company-loops.ts` | More lessons and problems that a track module spreads into its own lists.                          |
| `catalog.ts`                                                                    | The study order, the lookups, XP per item, track progress and loop readiness.                      |
| `companies.ts`                                                                  | Every loop guide, in page order, and the Uber and Google guides.                                   |
| `companies-big-tech.ts`                                                         | The Amazon, Microsoft and Meta loop guides.                                                        |
| `companies-india.ts`                                                            | The Flipkart, Walmart Global Tech, PhonePe and Swiggy loop guides.                                 |
| `company-meta.ts`                                                               | The name, card surface and dial colour of each company. No course content.                         |
| `markdown.ts`                                                                   | The parser for the prose dialect below.                                                            |
| `progress.ts`                                                                   | Item ids, XP values, levels, streaks, the activity grid and the learner record.                    |
| `courses.ts`                                                                    | The course list: slugs, names, hues and links. Safe for client components.                         |
| `rules.ts`                                                                      | The item check and the XP table of each course.                                                    |
| `hub.ts`                                                                        | The numbers on each course card of the hub.                                                        |
| `shell-stats.ts`                                                                | The streak and XP that the app shell shows for the current course.                                 |
| `search-index.ts`                                                               | The search index of each course: its entries, examples and browse list.                            |
| `search.ts`                                                                     | Search matching and ranking. Safe for client components.                                           |
| `gcp/`                                                                          | The GCP course. See [`gcp/README.md`](./gcp/README.md).                                            |
| `gcp-architect/`                                                                | The Cloud Architect course. See [`gcp-architect/README.md`](./gcp-architect/README.md).            |
| `metro.ts`, `metro-summary.ts`, `metro-courses.ts`                              | The shared metro engine of both GCP exam courses. See ADR-0025.                                    |
| `k8s/`                                                                          | The Kubernetes course. See [`k8s/README.md`](./k8s/README.md).                                     |
| `spotlight/`                                                                    | The Spotlight speaking course. See [`spotlight/README.md`](./spotlight/README.md).                 |
| `agents/`                                                                       | The AI agents course. See [`agents/README.md`](./agents/README.md).                                |
| `videos/`                                                                       | The explainer videos of the courses. See [Explainer videos](#explainer-videos).                    |
| `story-bank.ts`                                                                 | The schema of a behavioral story, shared by the API route and the editor.                          |
| `story-bank-themes.ts`                                                          | The story themes, the STAR fields and the strength checks. No zod.                                 |
| `runnables/`                                                                    | The runnable editor of each SQL and coding problem. See [Runnable problems](#runnable-problems).   |
| `mock.ts`, `mock-slots.ts`                                                      | The timed mock loops and the questions each round asks. See [Timed mock loops](#timed-mock-loops). |
| `mock-score.ts`, `mock-session.ts`                                              | Mock scores and verdicts, and the mock session as pure steps.                                      |
| `labs/`                                                                         | The Docker lab of each track. See [Docker labs](#docker-labs).                                     |

The types are in [`types/course.ts`](../../types/course.ts).

## Rules for content

1. Write original content only. Do not copy or reword text from a course, a book or a website. The repository is public.
2. Teach for the interview. Each lesson ends with what a senior answer says. Each problem lists the signals that separate a senior answer from a mid-level one.
3. Use real numbers and current facts. Check versions, limits and prices before you write them, and write "about" when a number changes often.
4. Give each lesson at least one quick check. The learner can finish a lesson only after they answer every check correctly.
5. Run the code you show. Extract SQL and Python snippets and run them, or parse them at least.

## How a DE lesson reads

Each DE lesson teaches from first principles. A learner reads it once and understands it. Use this shape:

1. `## Start with the problem`: a concrete situation, the obvious first design, and why it fails.
2. One `##` section per idea. Each idea fixes one named problem. Give an everyday comparison and a small worked example.
3. `## Now say it like a senior engineer`: the short interview version, with the `senior` and `trap` callouts. Keep every fact.
4. `## In one breath`: a summary of one or two sentences.

Write short sentences in plain English. Explain each term before you use it. On a phone, prefer a list to a table with more than three columns. Keep `~~~text` diagrams to about 30 characters per line. Do not put «code» inside **bold**: the bold text then shows the « » marks.

## Add a lesson

1. Open the track module in `tracks/`.
2. Add an object to `lessons`. Give it a unique `slug` in kebab case.
3. Write `body` in the prose dialect. Keep a lesson to 10 to 18 minutes of reading.
4. Add one to three `checks`. `answer` is the index of the correct option, from 0.
5. Run `pnpm test lib/course`. The catalogue tests check slugs, answer indexes, code fences and inline markers.

## Add a problem

1. Add an object to `problems` in the track module. Set `track` to the module's track slug.
2. Set `kind` (`sql`, `coding`, `design`, `modeling`, `concept` or `behavioral`), `difficulty` and `companies`. `companies` names the loops that ask this kind of question.
3. Order `hints` from weakest to strongest.
4. Write `answer` as a strong answer, not the only answer.
5. Write three to six `signals` and one or two `followUps`.
6. Give a `sql` or `coding` problem a runnable spec. A test fails without one. See [Runnable problems](#runnable-problems).

## Add a track

1. Create `tracks/<slug>.ts` that exports `track` and `problems`.
2. Import it in `catalog.ts` and add it to `MODULES` in study order.
3. Add a weight for it to every guide in `companies.ts`, `companies-big-tech.ts` and `companies-india.ts`. A test fails if a guide has no weight for a track.
4. Add a `--color-track-<n>` token to `styles/globals.css` and a row to `STYLES` in `track-style.ts`.
5. Update the track count in `catalog.test.ts`, and the counts in the DE entry of `courses.ts`.
6. Add a Docker lab in `labs/<slug>.ts` and add it to `labs/index.ts`. A test fails if a track has no lab. The rules are in [Docker labs](#docker-labs).
7. Write the explainer video script in `scripts/course-videos/de/<slug>.json` and build the video. A test fails if a track has no video. The rules are in [Explainer videos](#explainer-videos).

A track in the middle of `MODULES` moves every later track down one number. The first list of each DE video shows "Track N". Change that label in the scripts of the later tracks, and build those videos again. The voice and the timings do not change, so only the MP4 files and the posters change.

## Add a company guide

1. Add the slug to `Company` in `types/course.ts`.
2. Add its name, surface and dial colour to `COMPANY_META` in `company-meta.ts`. The order there is the page order.
3. Add the guide to one of the company files, in the same order. Give it at least four rounds and a weight for every track.
4. Add the slug to the `companies` of the problems its loop asks. A guide needs at least 20 problems.
5. Write only what candidates commonly report, and tell the learner to confirm the rounds with the recruiter.

## Runnable problems

Each problem of kind `sql` or `coding` has a runnable editor. The learner runs code on sample data and submits it to tests. The code runs in the browser: SQL on PostgreSQL 18 (PGlite), Python on CPython 3.14 (Pyodide) and PySpark on a small PySpark that runs on DuckDB. [ADR-0016](../../docs/adr/0016-run-learner-code-in-the-browser.md) gives the reasons.

| File                             | What it holds                                                                             |
| -------------------------------- | ----------------------------------------------------------------------------------------- |
| `runnables/<area>.ts`            | The specs of one area, by problem slug, such as `sql.ts` or `spark-pyspark.ts`.           |
| `runnables/<area>-answers.ts`    | For each spec: answers that must pass, and usual mistakes that must fail.                 |
| `runnables/index.ts`             | Every spec, by slug, and `getRunnable`.                                                   |
| `runnables/written-answers.ts`   | Reads the code blocks of a problem's written model answer, for the tests.                 |
| `runnables/sql-specs.test.ts`    | Runs every SQL spec on PGlite.                                                            |
| `runnables/python-specs.test.ts` | Runs every Python and PySpark spec on CPython. It skips without Python, DuckDB or pandas. |
| `runnables/coverage.test.ts`     | Fails when a problem has no spec, or a spec has no hidden case or no wrong answer.        |

`types/runner.ts` explains each field of a spec. The engines are in `hooks/workers/` and `lib/runner/`.

### Add a spec

1. Add the spec to the area file. Use the problem's slug as the key.
2. Write `task` as a contract: the exact columns or return value, the row order, and the edge cases. The learner sees it above the editor.
3. Make the first case the sample. Run uses it. Add at least one hidden case. Submit runs every case.
4. Add right answers and wrong answers to the answers file. Make each wrong answer a mistake that candidates make. At least one case must catch it.
5. Make the problem's written model answer pass. The `python` and `pyspark` blocks of the answer run together as one program. Each `sql` block must pass alone. Put SQL in another dialect in its own fence (`bigquery`, `snowflake` or `dbt`). The tests do not run those fences, and the caption names the dialect.
6. Run `pnpm test lib/course/runnables`. For the Python specs, install Python 3.13 with `duckdb==1.5.1` and `pandas==3.0.2`, the versions that Pyodide ships.

### Rules for a spec

- **Fresh inputs.** Before the learner's code runs, the harness copies the plain data that the check names: lists, dicts, sets, tuples and pandas objects. It puts the copies back before the check. So a check reads a new name, such as `result`, or calls the learner's function. For a problem that changes data in place, a helper calls the function on fresh data.
- **Speed cases.** Size a speed case so that the reference takes about 20 ms on a laptop, which is about 0.3 s on a slow phone. The usual slow answer must take 1.8 s or more. Set `limitS: 1`. Put a big input under a `big_*` name, so a learner who prints the sample data does not print it. Where you can, check something that does not depend on the device: the calls to a function, the reads of a list, or the memory held.
- **pandas results.** A named index is data, so it becomes columns. Thus `groupby("city").sum()` and `groupby("city", as_index=False).sum()` compare the same. An unnamed index is row numbers, and the harness drops it. Two frames compare by their rows, with columns in order. The column names do not count.
- **Checks that explain.** A helper can return `verdict(passed, message)`. A verdict ends the case, and the learner sees the message. Any other value is compared with the value of the same check on the reference.
- **Look-alike libraries.** `modules: ['prefect']`, `['airflow']` or `['pytest']` installs a small look-alike of that library. The Prefect and Airflow look-alikes run on a simulated clock, so a check counts retries, waits and calls at the same time in no real time. The pytest look-alike collects the learner's `test_*` functions. A check runs them against the right code and against broken copies of it, and each broken copy must fail a test. List every look-alike that the code of the spec, the written answer or a test answer imports. A run gets only the look-alikes that its spec lists.

### The PySpark module

`hooks/workers/python/pyspark_shim.py` runs the common DataFrame API on DuckDB. It is not a cluster:

- It has no partitions, shuffles or RDDs. `explain()` prints a small plan.
- `saveAsTable(..., partitionBy=...)` keeps the partitions, so a check can count the partitions that a query reads. A frame from `spark.sql(...)` does not record what it reads, so a check for partition pruning asks for the DataFrame API.
- DuckDB can order rows with equal sort keys differently from Spark. Where the order of equal keys changes a window's result, use data with no equal keys.
- A function that it does not have raises an error that suggests `F.expr`.
- `SPARK_HELPERS` in `runnables/spark-pyspark.ts` gives `answer(...)`. It checks that `result` is a DataFrame with the named columns before the rows are compared, and says what is wrong.

## Timed mock loops

`/de/mock` runs a whole interview loop on the clock: rounds with their own timers, questions from the catalogue, the runnable editors, a review after each round and a scorecard with a hiring verdict. The state stays in the browser. [ADR-0017](../../docs/adr/0017-keep-mock-loops-in-browser-storage.md) gives the reasons.

| File              | What it holds                                                               |
| ----------------- | --------------------------------------------------------------------------- |
| `mock.ts`         | The loops and `planMock`, which draws the questions for a seed.             |
| `mock-slots.ts`   | The slots: the kinds and tracks that one question of a round can come from. |
| `mock-score.ts`   | The score of a question, a round and a loop, the verdict, and time formats. |
| `mock-session.ts` | The mock as pure steps, its stored schema, and the history of scorecards.   |

- There are four general loops (a one-hour loop, a senior loop, a staff loop and a speed screen of five SQL and five Python problems) and one loop for each company guide.
- A slot can name `difficulties`. The speed screen asks only easy and medium problems.
- A company loop asks what the guide's rounds ask. The `mock` of a round lists its slots, such as `[MOCK.sql, MOCK.python]`. A round with no `mock`, such as a recruiter screen, is not in the mock.
- A seed picks the questions, and the same seed always picks the same ones. A loop does not ask a problem twice while a slot has others. Medium and hard problems come three times as often as easy ones. Questions from the same slot come easiest first.
- Without a seed, the page tries 16 random seeds, takes the one with the most problems that the learner has not solved, and redirects to it.
- A question with tests scores 70% from its best Submit and 30% from the signals that the learner ticks. Any other question scores from its signals.
- In the review, Pip can grade a written answer (`POST /api/mock/grade`). Pip credits a signal only with an exact quote from the answer, and asks one follow-up that the learner can answer once. Pip's signals replace the ticks. [ADR-0019](../../docs/adr/0019-grade-written-mock-answers-with-pip.md) gives the reasons. Each hint takes 10% off, down to half the score. The loop score is the average of the rounds.
- The verdict is Strong hire from 85%, Hire from 70%, Lean hire from 55% and Lean no hire from 40%. Below that, it is No hire. A round under 30% holds the verdict at Lean no hire or below.
- A mock does not change progress or XP.

To add a company loop, give the guide's rounds a `mock`. To add a general loop, add it to `GENERAL_LOOPS` in `mock.ts`, then update the loop count in the facts of the DE course in `courses.ts`. A test checks the count.

## Docker labs

Each DE track has one hands-on lab at `/de/labs/<track>`. The list of all labs is at `/de/labs`. The learner runs the lab in Docker on their own machine: Docker Desktop with WSL on Windows, or Docker on Linux or macOS. [ADR-0020](../../docs/adr/0020-run-de-labs-in-the-learners-own-docker.md) gives the reasons.

| File              | What it holds                                                                         |
| ----------------- | ------------------------------------------------------------------------------------- |
| `labs/<track>.ts` | One lab: the scenario, the images, the files, the steps and the cleanup.              |
| `labs/index.ts`   | All labs in study order, the lab id and XP, the setup and files steps, the script.    |
| `labs/shared.ts`  | The lab folder, the Compose project name and the commands that prove nothing is left. |

The page builds two steps for every lab. The first step checks Docker, makes the folder `~/de-labs/<track>` and pulls the images. The second step writes every file with a quoted heredoc, so the learner needs no download. The page also offers the same files as one script at `/api/de-lab-files/<track>`.

A lab is worth 100 XP (`lab:<track>`). It is always open, and it does not count toward loop readiness. The ticks stay in the browser. The lab is saved only when the learner finishes it, and the finish button stays locked until every cleanup step is ticked.

### Rules for a lab

1. Run the lab end to end in real Docker before you write its checks. Copy each `check` from the real output. When a number changes from run to run, give a range and say why.
2. Pin every image to a fixed tag. Never use `latest`. List every image in `images`, with the reason the lab needs it. The tests check the Compose file and every Dockerfile.
3. Start `compose.yaml` with `name: delab-<track>`. Every container, volume, network and built image then carries the project name, and `verify` finds what is left.
4. Publish a browser page only on a port from 18000 to 18999. Each port belongs to one lab.
5. Give each step `shell` and `check`. Give each step after the first at least one lesson slug of the track. Give at least one step `kind: 'break'`.
6. Remove everything in `cleanup`: containers, volumes and locally built images. Set `verify` to `verifyNothingLeft('<track>')`.
7. When the product does not run on a laptop, such as Snowflake or a cloud, use the closest open stand-in and say in `standIn` what it cannot show.
8. Do not write a line that is exactly `EOF` in a file. Write prose in the dialect below, and write `shell` as plain text. In a template literal, write `\\` for a backslash and `\${` for a literal `${`.

## The prose dialect

All prose fields (`body`, `prompt`, `answer`, `overview`, `focus`) use this dialect. It is a strict subset of Markdown with two changes, so content can live inside TypeScript template literals without escapes.

| Write                                 | For                                                                         |
| ------------------------------------- | --------------------------------------------------------------------------- |
| `## Heading`, `### Heading`           | Section headings. Do not use `#`: the page has its own h1.                  |
| A blank line                          | A new paragraph.                                                            |
| `- item` or `1. item`                 | Lists. Indent a wrapped line under its item.                                |
| `«code»`                              | Inline code. Do not use backticks.                                          |
| `**bold**`                            | Bold text.                                                                  |
| `[text](/de/tracks/<track>/<lesson>)` | A link to a page of the site. It opens in the same tab.                     |
| `[text](https://…)`                   | A link to another site. It opens in a new tab.                              |
| `~~~sql` … `~~~`                      | A code block. Use `~~~text` for diagrams; they show no language label.      |
| `\| a \| b \|` rows                   | A table. The second row is the rule row (`\|---\|---\|`).                   |
| `> [!senior] Title` then `> ` lines   | A callout. The kinds are `senior`, `trap`, `tip`, `example` and `remember`. |

Do not write backticks or `${` anywhere in content: they end or break the template literal.

## The story bank

The page `/de/stories` lets a learner write their own behavioral stories. The behavioral and staff track pages link to it.

- A learner keeps at most 12 stories in one document, `story-banks/{uid}`. `services/story.service.ts` explains why it is one document.
- Each story names one to four themes from `STORY_THEMES`. The page shows which themes are still missing. A ready bank covers eight.
- `assessStory` checks a story against six habits: length, a number in the result, "I" in the action, a trade-off, scope beyond the team, and a lesson. The checks are heuristics. Each failed check shows a tip.
- To add a theme, add its slug to `STORY_THEME_SLUGS` and an entry to `STORY_THEMES`. Do not remove or rename a slug: stored stories name it, and the schema refuses an unknown slug on read.

## Search

Each course has a search page at `/<slug>/search`. The top bar opens it: a search button on a phone, a search box from `md` up, and ⌘K or `/` on a keyboard.

The index is built on the server from the catalogue and sent to the page. The page filters it in the browser, so results change on each keystroke. An entry holds the title, where the item sits, and the terms inside it: headings, **bold** terms, «code» and table headers. The full text of a lesson does not ship. So a term that a learner will search for must be marked in the text, as a heading, bold or code.

A `##` section of a DE lesson is a topic entry. It opens the lesson at `#section-<n>`, which `Prose sectioned` sets. A concept of a metro course (GCP or PCA) opens its station at `#concept-<n>`, and its lab opens at `<base>/labs/<station>`. A PCA case study opens at `/gcp-architect/case-studies/<slug>`. A Kubernetes or Spotlight lesson opens at its page, and its lab opens at `#lab` on that page. A Spotlight act is an `act` entry, and a studio room is a `drill` entry.

## Progress and XP

Item ids are `lesson:<track>:<lesson>`, `problem:<slug>` and `lab:<track>`. A lesson is worth 40 XP. A problem is worth 20, 40 or 60 XP for easy, medium or hard. A Docker lab is worth 100 XP. Do not rename a slug after release: progress records store the id, and a renamed item loses its completions.

## Add a course

A new Google Cloud exam course can use the metro engine. Give its content to `createMetroCourse` in `lib/course/metro.ts`, add it to `METRO_COURSES` in `metro-courses.ts`, and copy the thin pages of `app/gcp-architect/`. Then do the steps below that the metro engine does not already do.

1. Add the slug to `COURSE_SLUGS` and an entry to `COURSES` in `courses.ts`. Set `status: 'soon'` to list it on the hub before it opens. A course that is not open keeps its slug out of `COURSE_SLUGS`, gives a `plan` of its parts, and has one page at its `href` that renders `CourseComingSoon`. A course opens when its slug moves into `COURSE_SLUGS` and its `status` changes to `'open'`. Then add the slug to the notes: the `course` enum in `services/notes.service.ts`, the key rules in `lib/notes/targets.ts` and the filter in `components/notes/NotesLibrary.tsx`.
2. Put its content and rules in `lib/course/<slug>/`. Make item ids that include a kind, such as `station:<slug>`.
3. Add an entry to `COURSE_RULES` in `rules.ts`. The server refuses every item id that `isKnownItem` does not accept.
4. Add a case to `hubStats` in `hub.ts` and a shell stats function in `shell-stats.ts`.
5. Add a `require<Course>Learner` function to `services/learner.service.ts`.
6. Add the pages under `app/<slug>/`. Each page passes `course="<slug>"` to `CompleteButton` or `useRecordProgress`. Add the course's page counts to `SIDEBAR_COUNTS` in `components/layout/AppShell.tsx`, and its pages to Pip's context in `lib/assistant/context.ts`.
7. Add the course's paths to `tabsFor` in `lib/navigation.ts` if its learn and practice links differ.
8. Add the course to search: a builder and a case in `searchIndex`, and entries in `SEARCH_EXAMPLES` and `SEARCH_SCOPE`, all in `search-index.ts`. Add `app/<slug>/search/page.tsx`, which renders `CourseSearchScreen`. The top bar links to it. Extend `resolves` in `search.test.ts` for the course's paths.
9. Run `pnpm validate` and `pnpm test:e2e`.

## Explainer videos

Each GCP station, each PCA station, each DE track, each Kubernetes port, each Spotlight act and each AI agents station has one explainer video of one to three minutes. The station page, the track page, the port page and the act page show it under the header. The component [`components/course/CourseVideo.tsx`](../../components/course/CourseVideo.tsx) is the player. It has captions, chapters, a speed button, full screen and quick checks.

A video has three parts, and each part lives in a different place. `<course>` is `gcp`, `gcp-architect`, `de`, `k8s`, `spotlight` or `agents`.

| Part                             | Where                                                  |
| -------------------------------- | ------------------------------------------------------ |
| The picture and the voice (MP4)  | The app bucket, at `course-videos/<course>/<slug>.mp4` |
| The poster and the captions file | `public/<course>/videos/<slug>.jpg` and `<slug>.vtt`   |
| The timings and the quick checks | `videos/<course>.ts`                                   |

`videos/index.ts` has the lookup and the paths. `videos/timeline.ts` has the player maths: the caption, the chapter and the quick check at a time.

[`services/course-video.service.ts`](../../services/course-video.service.ts) signs a read URL for the MP4 file. When the file is not in the bucket, the page shows no player. The reasons are in [ADR-0013](../../docs/adr/0013-make-station-videos-with-simcraft-and-keep-them-in-the-bucket.md).

Do not edit the files in `videos/` that `collect.py` writes: `gcp.ts`, `gcp-architect.ts`, `de.ts`, `k8s.ts`, `spotlight.ts` and `agents.ts`. To change a video, change its script and build it again. The steps are in [`scripts/course-videos/README.md`](../../scripts/course-videos/README.md).

### Rules for a video

- A video explains. It does not replace the lessons or the concepts, and it does not give XP.
- Use short sentences and plain words. Write one idea in one beat.
- Start with the problem that the station or the track solves. End with a recap and a pointer to the next step.
- A quick check asks about the chapter that just ended. It has one correct option.
- Say nothing in the video that the course text does not support.
