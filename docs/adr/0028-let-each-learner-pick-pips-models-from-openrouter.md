# ADR-0028: Let each learner pick Pip's models from OpenRouter's catalogue

- **Status:** Accepted
- **Date:** 2026-12-18
- **Deciders:** repository owner
- **Supersedes in part:** [ADR-0009](./0009-answer-learner-doubts-through-openrouter.md). ADR-0009 fixed the model dropdown as an allowlist in code. This ADR keeps that list as the default and lets each learner choose their own list.

## Context

Pip's dropdown was a fixed list in `lib/assistant/models.ts`. A new model needed a code change, a pull request and a deploy. DeepSeek, Anthropic and OpenAI release models every few weeks. The owner wants to pick a new model from the profile page on the day it launches.

Constraints:

- Every signed-in learner can ask Pip, and the owner pays for every answer.
- The OpenRouter key stays on the server (ADR-0009).
- A crafted request must not choose a model that costs much more.

## Decision

- The profile page has a "Pip's models" section. "Fetch latest models" calls `GET /api/profile/pip-models?fresh=1`. The server reads OpenRouter's public model list, `https://openrouter.ai/api/v1/models`, and returns the DeepSeek, Anthropic and OpenAI chat models, newest first.
- The learner ticks up to 12 models and saves. `PUT /api/profile/pip-models` checks each id against the catalogue. It copies the label, the price note and the image flag from the catalogue, never from the body. The list goes in `learners/{uid}.pipModels`.
- Every signed-in page reads `learners/{uid}` already. `AppShell` hands the list to every Pip dropdown through `PipModelsProvider`. The list costs no extra read.
- An empty or absent list means the built-in list in `lib/assistant/models.ts`.
- `streamAnswer` checks every model call against the catalogue (`services/model-catalogue.service.ts`). This is the one check that holds the line, for the doubt helper, the notes formatter, the mock grader and the Spotlight coach.
- The catalogue leaves out models above $60 per million output tokens, `:batch` and other variants, and models that do not answer in text.
- The server keeps the catalogue for 10 minutes. When OpenRouter cannot be reached, only the built-in models pass.

## Alternatives considered

### Option A: a learner's list from the live catalogue, with a price cap (chosen)

A new model is one tap away. The price cap keeps the cost of one answer bounded.

### Option B: keep the allowlist in code

Rejected: each new model needs a deploy, which is what the owner asked to avoid.

### Option C: any OpenRouter model, with no price cap

Rejected: a "pro" model costs $150 or more per million output tokens. Any signed-in learner could spend the owner's credit with it.

## Consequences

- A model that leaves OpenRouter, or rises above the cap, answers "not available to Pip any more". The learner picks again.
- The cap is a constant, `MAX_OUTPUT_USD_PER_MILLION`. Change it there.
- Gemini 4 Neon stays in the built-in list. The picker lists only DeepSeek, Claude and OpenAI, as the owner asked, so a learner's own list has no Gemini model.
