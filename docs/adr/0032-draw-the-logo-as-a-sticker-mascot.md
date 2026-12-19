# ADR-0032: Draw the logo as a sticker mascot

- **Status:** Accepted
- **Date:** 2026-12-18
- **Deciders:** repository owner
- **Supersedes:** the logo line of [ADR-0007](./0007-adopt-the-loop-ready-visual-language.md) ("The mascot face from Mochi stays only in the logo and in empty states")

## Context

The logo was the Mochi face on a `brand` circle. The face draws its eyes and mouth in `ink`.

The course worlds (ADR-0029) re-assign `brand` and `ink` for each course and mode. In some of them the two tokens are the same colour. On the campus in dark mode both are `#f2f2ee`, so the logo was a plain white circle. The owner saw the empty circle on a phone and asked for a new logo that shows on every screen, in every course and in both modes.

A first draft was an abstract mark (a loop and a check mark). The owner rejected it: the logo must be a cute mascot. A second draft was a round face with an antenna. The owner rejected it too: it was the old face again. The owner wants a new, original character. After four more concepts, the owner supplied the character: a baby dinosaur with a book on its head, which the owner made with an image generator and gave for free use.

## Decision

The logo is **Dino**: a green baby dinosaur that holds an open blue book on its head.

- `public/brand/dino.png` is the owner's picture with the background removed and a white rim added. It is 256px and about 16 KB.
- `LogoMark` (`components/ui/LogoMark.tsx`) shows it with `next/image`, `unoptimized`. It reads no colour token.
- Dino is a sticker: a dark outline inside a white rim. The outline shows on a light page. The rim shows on a dark page. So the logo needs no rule per world or mode.
- `app/icon.png` is the same picture. The PNG app icons put Dino on a `#2a2250` tile.

## Consequences

- The logo shows in all six worlds in light and dark. A new world cannot hide it.
- The logo does not take the course colour. The course colour stays in the page.
- The Mochi face stays in empty states and on `/design`. Pip stays the AI helper's own character.

## Alternatives considered

- **Keep the face on `brand` and add a logo colour per world.** Rejected: one more token in twelve blocks, and the next world can forget it.
- **An abstract mark on an `ink` tile.** It was visible everywhere, but the owner wants a mascot.
- **A round face with an antenna.** Rejected by the owner: too close to the old face.
- **A cat, an axolotl, a snail or an octopus.** Shown to the owner as other characters. The owner chose a dinosaur instead.
