import { cn } from '@/lib/utils';

export interface PausedScriptProps {
  /** Lines to say. "/" is a short pause and "//" a long one. */
  text: string;
  className?: string;
}

/**
 * Lines to say out loud, with the pause marks drawn as small bars so the
 * learner sees where to breathe. The marks stay in the text for a screen
 * reader and for copying.
 */
export function PausedScript({ text, className }: PausedScriptProps) {
  // Only a slash with space around it is a pause: "km/h" stays as it is.
  const parts = text.split(/(?<=^|\s)(\/\/|\/)(?=\s|$)/);
  return (
    <p
      className={cn(
        'bg-sunken border-line rounded-input text-body border p-4 leading-relaxed break-words whitespace-pre-wrap',
        className,
      )}
    >
      {parts.map((part, index) =>
        part === '/' || part === '//' ? (
          <span
            key={index}
            title={part === '/' ? 'Short pause' : 'Long pause'}
            className="text-brand-deep font-mono font-bold"
          >
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </p>
  );
}
