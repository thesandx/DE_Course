'use client';

import { Icon } from '@/components/layout/Icon';
import { Button } from '@/components/ui/Button';
import { useSpeech } from '@/hooks/useSpeech';
import { speakable } from '@/lib/course/spotlight/studio/builder';

export interface HearItProps {
  /** The script to read, with its "/" and "//" pause marks. */
  script: string;
  /** Default 0.95: a little slower than normal, so the pauses are easy to hear. */
  rate?: number;
}

/**
 * Reads a script aloud with the device's voice, so the learner hears the
 * pauses before they say it. Renders nothing where the browser has no
 * text-to-speech.
 */
export function HearIt({ script, rate = 0.95 }: HearItProps) {
  const speech = useSpeech();
  if (!speech.supported) return null;
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={() => (speech.speaking ? speech.stop() : speech.speak(speakable(script), rate))}
    >
      <Icon name={speech.speaking ? 'stop' : 'play'} className="size-4" />
      {speech.speaking ? 'Stop' : 'Hear it'}
    </Button>
  );
}
