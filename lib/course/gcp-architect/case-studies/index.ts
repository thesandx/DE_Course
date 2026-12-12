/**
 * The four case studies of the Cloud Architect exam, in the course's own
 * words, with a ten-question drill each. The order is the official one.
 */

import { study as altostrat } from '@/lib/course/gcp-architect/case-studies/altostrat-media';
import { study as cymbal } from '@/lib/course/gcp-architect/case-studies/cymbal-retail';
import { study as ehr } from '@/lib/course/gcp-architect/case-studies/ehr-healthcare';
import { study as knightmotives } from '@/lib/course/gcp-architect/case-studies/knightmotives-automotive';
import type { CaseStudy } from '@/types/gcp';

export const CASE_STUDIES: readonly CaseStudy[] = [altostrat, cymbal, ehr, knightmotives];
