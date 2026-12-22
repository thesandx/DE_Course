/**
 * The lesson diagrams of the course on AI agents. One picture per lesson,
 * keyed by `<station>/<lesson>`. Pure data. The rules for writing a diagram
 * are in `lib/course/gcp/README.md` > Diagrams.
 */

import { DIAGRAMS as build } from '@/lib/course/agents/diagrams/build';
import { DIAGRAMS as protect } from '@/lib/course/agents/diagrams/protect';
import { DIAGRAMS as ship } from '@/lib/course/agents/diagrams/ship';
import type { AgentDiagram } from '@/types/agents';

export const DIAGRAMS: Readonly<Record<string, AgentDiagram>> = { ...build, ...protect, ...ship };

/** The picture of one lesson, or undefined when the lesson has none. */
export function lessonDiagram(station: string, lesson: string): AgentDiagram | undefined {
  return DIAGRAMS[`${station}/${lesson}`];
}
