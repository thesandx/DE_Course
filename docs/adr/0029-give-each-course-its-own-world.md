# ADR-0029: Give each course its own world

- **Status:** Accepted
- **Date:** 2026-12-18
- **Deciders:** repository owner
- **Supersedes in part:** [ADR-0007](./0007-adopt-the-loop-ready-visual-language.md). ADR-0007 gave every page one palette (warm paper, navy, pink) and Space Grotesk for headings. This ADR keeps the rules, primitives and token names of ADR-0007. It changes the values: a neutral campus, and one world per course.

## Context

The site now has five courses: Senior Data Engineering, GCP Data Engineer, Kubernetes, Spotlight and GCP Cloud Architect. All five looked the same. A learner could not tell from a screen which course they were in. The owner asked for a design in which each course has its own character.

Constraints:

- Every screen uses the tokens and the primitives (design-language.md). A world must not need its own components.
- Light and dark mode stay. Each world needs both.
- The world must show on the first paint, with no flash, the same as the mode.
- Fonts stay self-hosted. No font request goes to a third party.

## Decision

- **The campus.** The hub, the profile, the notes page and the design page use a neutral palette: off-white paper, black ink and Inter Tight for headings. The campus is quiet so that the courses can be loud.
- **One world per course.** The first path segment names the world: `de`, `gcp`, `k8s` or `spotlight`. `lib/world.ts` holds the list.
  - `de` is "The Pipeline": graphite, phosphor green, an amber "running" accent, Inter Tight.
  - `gcp` is "Transit": white, signage black, Archivo.
  - `k8s` is "Harbour": sand and navy, signal orange, Big Shoulders, a stencil poster face.
  - `spotlight` is "The Stage": cream and velvet black, crimson in light and gold in dark, DM Serif Display.
- **How a world applies.** `<html>` carries `data-world`. `WORLD_INIT_SCRIPT` sets it in `<head>` before the first paint. `WorldSync` keeps it correct after a client navigation.
- **Tokens, not components.** `styles/globals.css` re-assigns the same tokens under `[data-world='x']` and `[data-mode='dark'][data-world='x']`. The colours, the heat scale, the fonts and the radii change. Every component, the header and the tab bar change with them.
- **Two new tokens.** `--color-on-brand` is the text on a brand fill, because a world's brand can be light (green, gold). `--font-poster` is the face of the course home headline.
- **One signature per world.** The DE home has a run graph (`PipelineMap`): each track is a stage, with success, running or queued. The GCP metro line, the K8s port route and the Spotlight act route already exist, and take the world colours.
- **Cloud Architect stays on the campus** for now. Its "drawing office" world is a mockup only.

## Alternatives considered

### Option A: worlds as token sets on `data-world` (chosen)

No component changes. The lint rules for tokens still hold. A new world is two blocks of CSS and one entry in `lib/world.ts`.

### Option B: a separate component set per course

Rejected: five copies of every screen. A fix in one course would not reach the others.

### Option C: keep one palette and add a course colour only

Rejected: the owner asked for character, not a colour chip. Type and surface carry most of the character.

## Consequences

- Space Grotesk is removed. Six new font files are in `public/fonts`. Only Inter Tight preloads. A world font loads on the first visit to that course.
- `text-on-night` on a brand fill is now wrong. Use `text-on-brand`.
- A screen must be checked in each world it shows in, in both modes.
- The installed app colour (`THEME_COLORS`) is the campus paper.
