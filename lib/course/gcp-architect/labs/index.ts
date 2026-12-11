/**
 * The hands-on labs of the Cloud Architect course: one lab per station, in
 * study order. Pure data. The shared setup and file steps are built by
 * `lib/course/gcp/labs/index.ts`; the rules for writing a lab are in
 * `lib/course/gcp/README.md` > Hands-on labs.
 */

import { LABS as design } from '@/lib/course/gcp-architect/labs/design';
import { LABS as implementation } from '@/lib/course/gcp-architect/labs/implementation';
import { LABS as operations } from '@/lib/course/gcp-architect/labs/operations';
import { LABS as processes } from '@/lib/course/gcp-architect/labs/processes';
import { LABS as provision } from '@/lib/course/gcp-architect/labs/provision';
import { LABS as security } from '@/lib/course/gcp-architect/labs/security';
import type { GcpLab } from '@/types/gcp';

export const LABS: readonly GcpLab[] = [
  ...design,
  ...provision,
  ...security,
  ...processes,
  ...implementation,
  ...operations,
];
