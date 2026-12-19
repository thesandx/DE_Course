import Image from 'next/image';

import { cn } from '@/lib/utils';

export interface LogoMarkProps {
  /** Rendered size in px. */
  size?: number;
  /** Accessible name. Omit when the mark sits next to the app name. */
  label?: string;
  className?: string;
}

/** The cut-out mascot, 256px square, in `public/brand/`. */
export const LOGO_MARK_SRC = '/brand/dino.png';

/**
 * Dino, the Loop Ready mascot: a baby dinosaur with a book on its head. It is
 * a sticker: a dark outline inside a white rim, in its own colours. The outline
 * shows on a light page and the rim shows on a dark one, so the mascot is
 * visible in every course world and both modes. It reads no colour token.
 *
 * The image is a small PNG, so it skips the image optimiser (`unoptimized`):
 * one 17 KB file, cached, is cheaper than a resize on every request.
 */
export function LogoMark({ size = 40, label, className }: LogoMarkProps) {
  return (
    <Image
      src={LOGO_MARK_SRC}
      alt={label ?? ''}
      width={size}
      height={size}
      unoptimized
      className={cn('shrink-0 select-none', className)}
      {...(label === undefined && { 'aria-hidden': true })}
    />
  );
}
