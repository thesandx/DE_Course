# ADR-0032: Draw the logo as a sticker mascot

- **Status:** Accepted
- **Date:** 2026-12-18
- **Deciders:** repository owner
- **Supersedes:** the logo line of [ADR-0007](./0007-adopt-the-loop-ready-visual-language.md) ("The mascot face from Mochi stays only in the logo and in empty states")

## Context

The logo was the Mochi face on a `brand` circle. The face draws its eyes and mouth in `ink`.

The course worlds (ADR-0029) re-assign `brand` and `ink` for each course and mode. In some of them the two tokens are the same colour. On the campus in dark mode both are `#f2f2ee`, so the logo was a plain white circle. The owner saw the empty circle on a phone and asked for a new logo that shows on every screen, in every course and in both modes.

A first draft was an abstract mark (a loop and a check mark). The owner rejected it: the logo must be a cute mascot.

## Decision

The logo is **Loopy**: a round butter-yellow mascot with eyes, blush and a smile, and an antenna that ends in a loop.

- `LogoMark` (`components/ui/LogoMark.tsx`) draws Loopy in its own fixed colours. It reads no colour token.
- Loopy is a sticker: a dark outline (`#2a2250`) inside a white rim. The outline shows on a light page. The rim shows on a dark page. So the logo needs no rule per world or mode.
- `app/icon.svg` draws the same shapes. The PNG app icons put Loopy on a `#2a2250` tile.

## Consequences

- The logo shows in all six worlds in light and dark. A new world cannot hide it.
- The logo does not take the course colour. The course colour stays in the page.
- The Mochi face stays in empty states and on `/design`. Pip stays the AI helper's own character.

## Alternatives considered

- **Keep the face on `brand` and add a logo colour per world.** Rejected: one more token in twelve blocks, and the next world can forget it.
- **An abstract mark on an `ink` tile.** It was visible everywhere, but the owner wants a mascot.
