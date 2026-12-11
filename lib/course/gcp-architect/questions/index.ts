/**
 * The Cloud Architect question bank: scenario questions for boss rounds and
 * the mock exam, from every line. Each names its station. The case-study
 * questions live with their case studies, in `case-studies/`.
 */

import { QUESTIONS as design } from '@/lib/course/gcp-architect/questions/design';
import { QUESTIONS as implementation } from '@/lib/course/gcp-architect/questions/implementation';
import { QUESTIONS as operations } from '@/lib/course/gcp-architect/questions/operations';
import { QUESTIONS as processes } from '@/lib/course/gcp-architect/questions/processes';
import { QUESTIONS as provision } from '@/lib/course/gcp-architect/questions/provision';
import { QUESTIONS as security } from '@/lib/course/gcp-architect/questions/security';
import type { BankQuestion } from '@/types/gcp';

export const QUESTIONS: readonly BankQuestion[] = [
  ...design,
  ...provision,
  ...security,
  ...processes,
  ...implementation,
  ...operations,
];
