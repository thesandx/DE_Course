/**
 * The Cloud Architect dashboard numbers for one learner: the shared metro
 * summary, computed over the PCA catalogue. Pure.
 */

import { PCA } from '@/lib/course/gcp-architect/catalog';
import { type MetroSummary, summarizeMetro } from '@/lib/course/metro-summary';
import type { ProgressRecord } from '@/lib/course/progress';

export type PcaSummary = MetroSummary;

export function summarizePca(record: ProgressRecord, today: string): PcaSummary {
  return summarizeMetro(PCA, record, today);
}
