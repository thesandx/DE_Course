import { cn } from '@/lib/utils';

export interface LogoMarkProps {
  /** Rendered size in px. The strokes scale with it. */
  size?: number;
  /** Accessible name. Omit when the mark sits next to the app name. */
  label?: string;
  className?: string;
}

/* The mascot's own colours. They are fixed on purpose: a course world re-assigns
 * every token, and the old logo vanished where `brand` and `ink` matched. */
const BODY = '#ffd66e';
const OUTLINE = '#2a2250';
const BLUSH = '#ff9db8';
const RIM = '#ffffff';

const ANTENNA = { x1: 24, y1: 12.5, x2: 24, y2: 9.6 } as const;
const LOOP = { cx: 24, cy: 6.4, r: 3.2 } as const;
const BODY_SHAPE = { cx: 24, cy: 27.5, rx: 16.5, ry: 15 } as const;

/**
 * Loopy, the Loop Ready mascot: a round butter-yellow friend whose antenna ends
 * in a loop. It is a sticker: a dark outline inside a white rim. The outline
 * shows on a light page and the rim shows on a dark one, so the mascot is
 * visible in every course world and both modes with no token at all.
 *
 * `app/icon.svg` and the PNG icons draw the same shapes.
 */
export function LogoMark({ size = 32, label, className }: LogoMarkProps) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };

  return (
    <svg
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className={cn('shrink-0 overflow-visible', className)}
      {...a11y}
    >
      <g
        data-part="rim"
        fill="none"
        stroke={RIM}
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line {...ANTENNA} />
        <circle {...LOOP} />
        <ellipse {...BODY_SHAPE} />
      </g>
      <g data-part="body" stroke={OUTLINE} strokeWidth="2.4" strokeLinecap="round">
        <line {...ANTENNA} />
        <circle {...LOOP} fill={BODY} />
        <ellipse {...BODY_SHAPE} fill={BODY} />
      </g>
      <ellipse cx="13.6" cy="31.5" rx="3.3" ry="2" fill={BLUSH} />
      <ellipse cx="34.4" cy="31.5" rx="3.3" ry="2" fill={BLUSH} />
      <circle cx="18" cy="26.5" r="3" fill={OUTLINE} />
      <circle cx="30" cy="26.5" r="3" fill={OUTLINE} />
      <circle cx="19.1" cy="25.4" r="1.05" fill={RIM} />
      <circle cx="31.1" cy="25.4" r="1.05" fill={RIM} />
      <path
        d="M21.3 31.2q2.7 2.9 5.4 0"
        fill="none"
        stroke={OUTLINE}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
