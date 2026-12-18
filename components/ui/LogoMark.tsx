import { cn } from '@/lib/utils';

export interface LogoMarkProps {
  /** Rendered size in px. The strokes scale with it. */
  size?: number;
  /** Accessible name. Omit when the mark sits next to the app name. */
  label?: string;
  className?: string;
}

/* Loop's own colours. They are fixed on purpose: a course world re-assigns
 * every token, and the old logo vanished where `brand` and `ink` matched. */
const FUR = '#ffb15c';
const CREAM = '#fff1d6';
const OUTLINE = '#2a2250';
const PINK = '#ff9db8';
const RIM = '#ffffff';

const TAIL = 'M42 52 C55 54 59 42 53 37 C48 33 44 40 49 42';
const LEFT_EAR = 'M17 23 L16 9 L28 17 Z';
const RIGHT_EAR = 'M47 23 L48 9 L36 17 Z';
const BODY = { cx: 32, cy: 48, rx: 14, ry: 11 } as const;
const HEAD = { cx: 32, cy: 29, rx: 16, ry: 13 } as const;
const LEFT_PAW = { cx: 25.5, cy: 57.5, rx: 4.2, ry: 2.8 } as const;
const RIGHT_PAW = { cx: 38.5, cy: 57.5, rx: 4.2, ry: 2.8 } as const;

/**
 * Loop, the Loop Ready mascot: a small orange cat whose tail curls into a
 * loop. It is a sticker: a dark outline inside a white rim. The outline shows
 * on a light page and the rim shows on a dark one, so Loop is visible in every
 * course world and both modes with no token at all.
 *
 * `app/icon.svg` and the PNG icons draw the same shapes.
 */
export function LogoMark({ size = 36, label, className }: LogoMarkProps) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };
  const line = { stroke: OUTLINE, strokeWidth: 2.4, strokeLinejoin: 'round' } as const;

  return (
    <svg
      viewBox="-4 -1 72 66"
      width={size}
      height={size}
      className={cn('shrink-0 overflow-visible', className)}
      {...a11y}
    >
      {/* The white rim: every outer shape, drawn wider, behind the cat. */}
      <g
        data-part="rim"
        fill={RIM}
        stroke={RIM}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={TAIL} fill="none" strokeWidth="14" />
        <path d={LEFT_EAR} />
        <path d={RIGHT_EAR} />
        <ellipse {...BODY} />
        <ellipse {...HEAD} />
        <ellipse {...LEFT_PAW} />
        <ellipse {...RIGHT_PAW} />
      </g>

      <g data-part="body">
        <path
          d={TAIL}
          fill="none"
          stroke={OUTLINE}
          strokeWidth="9.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d={TAIL} fill="none" stroke={FUR} strokeWidth="5" strokeLinecap="round" />
        <path d={LEFT_EAR} fill={FUR} {...line} />
        <path d={RIGHT_EAR} fill={FUR} {...line} />
        <ellipse {...BODY} fill={FUR} {...line} />
        <ellipse cx="32" cy="50" rx="7.5" ry="6" fill={CREAM} />
        <ellipse {...HEAD} fill={FUR} {...line} />
        <path d="M19 19 L18.5 12.5 L24 16.5 Z" fill={PINK} />
        <path d="M45 19 L45.5 12.5 L40 16.5 Z" fill={PINK} />
        <ellipse {...LEFT_PAW} fill={CREAM} {...line} />
        <ellipse {...RIGHT_PAW} fill={CREAM} {...line} />
      </g>

      <g data-part="face">
        <circle cx="25.5" cy="29" r="2.7" fill={OUTLINE} />
        <circle cx="38.5" cy="29" r="2.7" fill={OUTLINE} />
        <circle cx="26.5" cy="28" r="1" fill={RIM} />
        <circle cx="39.5" cy="28" r="1" fill={RIM} />
        <ellipse cx="20" cy="34" rx="3.2" ry="1.9" fill={PINK} />
        <ellipse cx="44" cy="34" rx="3.2" ry="1.9" fill={PINK} />
        <path
          d="M30.6 32.2h2.8l-1.4 1.6z"
          fill={PINK}
          stroke={PINK}
          strokeWidth="1"
          strokeLinejoin="round"
        />
        <path
          d="M29 35.2q1.5 1.6 3 0q1.5 1.6 3 0"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
