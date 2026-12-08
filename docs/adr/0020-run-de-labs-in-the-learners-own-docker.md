# ADR-0020: Run the DE labs in the learner's own Docker

- **Status:** Accepted
- **Date:** 2026-12-08
- **Deciders:** repository owner

## Context

The owner wants a hands-on lab for every track of the DE course, like the GCP labs. The learner has Docker on WSL on their own machine. Each lab must use real tools: Postgres, Kafka, Spark, Airflow, dbt, Delta Lake, Terraform and pgvector. A learner must be able to pull the images and do every step.

Some tracks have no product that runs on a laptop: Snowflake, Databricks, AWS and Azure. Some tracks are not about a tool: behavioral and staff.

The runnable editors ([ADR-0016](./0016-run-learner-code-in-the-browser.md)) already run SQL and Python in the browser. They cannot run a broker, a cluster, a scheduler or a container.

## Decision

We will run each DE lab in Docker on the learner's machine, from commands that the lab page shows:

- Each track has one lab in `lib/course/labs/<track>.ts`. The page is `/de/labs/<track>`.
- The lab folder is `~/de-labs/<track>`. The Compose project is `delab-<track>`, so every container, volume, network and built image carries the name. The last step proves that nothing is left.
- The page writes every file with a quoted heredoc. The same files are a script at `GET /api/de-lab-files/<track>`. The route is public and reads only course content.
- Every image has a fixed tag. A browser page uses a port from 18000 to 18999.
- Where a product does not run on a laptop, the lab uses the closest open stand-in and says what the stand-in cannot show: fakesnow for Snowflake, Spark with Delta Lake for Databricks, moto and Azurite for AWS and Azure.
- A lab is worth 100 XP, as the item `lab:<track>` in the learner's DE tracker. The ticks stay in the browser, as for the GCP labs. A lab counts only when every cleanup step is ticked.
- Before a lab ships, it runs end to end in real Docker, and its checks quote that output.

## Alternatives considered

### Option A — the learner's own Docker (chosen)

The tools are the real ones, at fixed versions, and a lab costs nothing. The learner learns Docker and Compose on the way, which a data engineer needs. The app runs no learner code, so there is no new server, sandbox or cost.

### Option B — hosted sandboxes

A service such as a cloud workstation per learner gives a terminal in the browser. It needs no install, but it costs money for each learner hour, it needs new infrastructure and a new security model, and it runs untrusted code for strangers.

### Option C — more browser engines

PGlite and Pyodide run SQL and Python in the browser. They cannot run Kafka, Spark, Airflow, Terraform or a second process. The labs would teach less than the tools do.

## Consequences

**Good**

- Real tools, real errors and real output, for free.
- Each lab is self-contained and leaves nothing behind.
- The tests check the rules of every lab: one lab per track, pinned images, the Compose name, the ports, the lessons, the break steps and the cleanup.

**Bad**

- A learner needs Docker and 1 to 5 GB of free memory for Docker, by lab, and the first pulls take time.
- The commands can go stale when an image changes. Fixed tags slow this, but a lab still needs a run before each version change.
- The page cannot see the learner's terminal. A learner ticks a step; the app does not check it.

**Neutral**

- Numbers such as timings change from machine to machine. The checks give ranges where that happens.

## Revisit when

- Learners without Docker ask for the labs.
- An image that a lab pins is removed from its registry.

## References

- `lib/course/labs/`, `app/de/labs/`, `app/api/de-lab-files/[track]/route.ts`
- `lib/course/README.md` > Docker labs
- [ADR-0016](./0016-run-learner-code-in-the-browser.md)
