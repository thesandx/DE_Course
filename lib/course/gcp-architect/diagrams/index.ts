/**
 * The concept diagrams of the Cloud Architect course, from every line. Pure
 * data. The rules for writing a diagram are in `lib/course/gcp/README.md` >
 * Diagrams; this course follows them.
 */

import { DIAGRAMS as design } from '@/lib/course/gcp-architect/diagrams/design';
import { DIAGRAMS as implementation } from '@/lib/course/gcp-architect/diagrams/implementation';
import { DIAGRAMS as operations } from '@/lib/course/gcp-architect/diagrams/operations';
import { DIAGRAMS as processes } from '@/lib/course/gcp-architect/diagrams/processes';
import { DIAGRAMS as provision } from '@/lib/course/gcp-architect/diagrams/provision';
import { DIAGRAMS as security } from '@/lib/course/gcp-architect/diagrams/security';
import type { GcpDiagram } from '@/types/gcp';

export const DIAGRAMS: Readonly<Record<string, readonly GcpDiagram[]>> = {
  ...design,
  ...provision,
  ...security,
  ...processes,
  ...implementation,
  ...operations,
};
