# ADR-0032: Draw the logo as a loop on an ink tile

- **Status:** Accepted
- **Date:** 2026-12-18
- **Deciders:** repository owner
- **Supersedes:** the logo line of [ADR-0007](./0007-adopt-the-loop-ready-visual-language.md) ("The mascot face from Mochi stays only in the logo and in empty states")

## Context

The logo was the Mochi face on a `brand` circle. The face draws its eyes and mouth in `ink`.

The course worlds (ADR-0029) re-assign `brand` and `ink` for each course and mode. In some of them the two tokens are the same colour. On the campus in dark mode both are `#f2f2ee`, so the logo was a plain white circle. On the campus and the Transit world in light mode both are near black. The owner saw the empty circle on a phone and asked for a new mark that shows on every screen, in every course and in both modes.

## Decision

The mark is a loop that a check mark breaks out of: the interview rounds, then "ready".

- `LogoMark` (`components/ui/LogoMark.tsx`) draws two strokes in `currentColor` and has no colour of its own.
- The logo puts it on a `bg-ink` tile with `text-on-ink`. Every world and mode defines `ink` and `on-ink` as a contrasting pair, because text and the dark button already depend on it. The tile is `rounded-input`, so it follows the radius of each world.
- `app/icon.svg`, `app/apple-icon.png` and the PNG icons in `public/icons/` draw the same paths, white on `#141414`.
- The mark is never put on `brand`.

## Consequences

- The logo shows in all six worlds in light and dark, with no rule per world. A new world gets a visible logo if it sets `ink` and `on-ink`, which it must do anyway.
- The logo no longer takes the course colour. The course colour stays in the page itself.
- The Mochi face stays in empty states and on `/design`.

## Alternatives considered

- **Keep the face and add a per-world logo colour.** Rejected: one more token in twelve blocks, and the next world can forget it.
- **Draw the mark in `brand` on the page with no tile.** Rejected: `brand` is a light yellow in the drawing office world and is weak on its pale page.
