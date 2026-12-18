# ADR-0030: Give the Cloud Architect course the drawing office world

- **Status:** Accepted
- **Date:** 2026-12-18
- **Deciders:** repository owner
- **Extends:** [ADR-0029](./0029-give-each-course-its-own-world.md). ADR-0029 kept `/gcp-architect` on the campus until its world was approved. The owner approved the "drawing office" mockup, so this ADR adds it.

## Context

The Cloud Architect (PCA) course shares its screens with the GCP Data Engineer course (ADR-0025). After ADR-0029, the two exam courses looked different only by name: GCP had the transit world, and PCA had the neutral campus.

## Decision

- `gcp-architect` is a world in `lib/world.ts`. The first path segment selects it, as for the other worlds.
- **The drawing office.** Blueprint blue bands, drafting-film paper, safety yellow for the action, IBM Plex Sans Condensed for headings, square 2px corners.
- **The grid.** The page shows a faint 24px drafting grid. The hero bands (`bg-night-glow`) show a white grid of 24px and 96px. The rules are unlayered CSS in `styles/globals.css`, so they replace the glow image only in this world.
- **No new components.** The metro screens are the same files. Only the tokens change.

## Alternatives considered

### Option A: a world on the shared screens (chosen)

The shared engine stays one set of files (ADR-0025), and the course still looks like its own place.

### Option B: own screens for PCA (sheets, stamps, title blocks)

Rejected for now: it splits the shared engine. The mockup's sheet and stamp ideas can come later as data on the same screens.

## Consequences

- One more font family: two files, 600 and 700, not preloaded.
- A change to a metro screen must be checked in both the transit and the drawing office worlds.
