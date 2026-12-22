# ADR-0033: Add an AI agents course in the brigade world

- **Status:** Accepted
- **Date:** 2026-12-21
- **Deciders:** repository owner
- **Extends:** [ADR-0008](./0008-host-several-courses-with-one-learner-document.md) and [ADR-0029](./0029-give-each-course-its-own-world.md).

> **Note, 2026-12-22.** Each station now has one explainer video, built and hosted as [ADR-0013](./0013-make-station-videos-with-simcraft-and-keep-them-in-the-bucket.md) describes. Its course folder is `agents`.

## Context

The owner built "Brigade", a single-page course on AI agents with the Google Agent Development Kit (ADK). A single page keeps progress in one browser. It has no account, no shared notes, no search and no Pip. The owner asked for the course on this platform.

## Decision

- **A sixth course, `/agents`.** It has its own tracker in `learners/{uid}`, as every course has. The content is TypeScript in `lib/course/agents/`.
- **Labs run on the learner's machine.** Every station adds files to one folder, `~/brigade`, in WSL. The learner uses their own model key and their own Google Cloud project.
- **Simulators call no model.** Seven small models in `lib/course/agents/sims/` show one rule each. They run in the browser and cost nothing.
- **Shared parts stay shared.** The command dojo and the cheatsheet of the Kubernetes course now take the course as props, so both courses use one component.
- **The brigade world.** Butcher paper, herb green for the action, a copper accent and Bricolage Grotesque for headings. Only tokens change.
- **Eight tabs on the hub.** The phone tab bar on the hub lists every course. The bar uses less padding to make room.

## Alternatives considered

### Option A: a course on the platform (chosen)

The learner gets one account, one streak, notes, search and Pip. The cost is one more catalogue to maintain.

### Option B: link to the page from the hub

No content to convert. Rejected: progress would stay in one browser, and Pip could not read the lessons.

### Option C: run the labs in the app

Rejected: the labs need a Python process, a model key and Google Cloud. The app must not hold a learner's credentials.

## Consequences

- One more font family: one variable file of 41 KB, not preloaded.
- With eight tabs, a hub tab is about 42px wide on a 360px screen and 37px on a 320px screen. Each tab is 52px tall. This is less than the 44px rule. The next course needs a different hub bar.
- ADK changes often. The versions that the labs were checked with are in [`lib/course/agents/README.md`](../../lib/course/agents/README.md#what-was-run).
- The course has no explainer videos yet.
