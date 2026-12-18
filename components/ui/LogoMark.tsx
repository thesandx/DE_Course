import { cn } from '@/lib/utils';

export interface LogoMarkProps {
  /** Rendered size in px. The strokes scale with it. */
  size?: number;
  /** Accessible name. Omit when the mark sits next to the app name. */
  label?: string;
  className?: string;
}

/**
 * The Loop Ready mark: a loop (the interview rounds) that a check mark breaks
 * out of (ready). It draws in `currentColor` only, so it never carries a colour
 * of its own. Put it on an `ink` fill with `text-on-ink`: every world and
 * every mode defines that pair to contrast, so the mark shows everywhere.
 *
 * `app/icon.svg` and the PNG icons draw the same paths in fixed colours.
 */
export function LogoMark({ size = 24, label, className }: LogoMarkProps) {
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true };

  return (
    <svg
      viewBox="0 0 32 32"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
      {...a11y}
    >
      <path d="M24.5 15.2A8.5 8.5 0 1 1 18.6 7.9" />
      <path d="M11.6 15.9l3.5 3.5 10.4-11.6" />
    </svg>
  );
}
