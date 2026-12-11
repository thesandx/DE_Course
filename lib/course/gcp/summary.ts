/**
 * One GCP learner's numbers, derived once per page. The maths is shared with
 * the Cloud Architect course: see `lib/course/metro-summary.ts`.
 */

import { GCP } from '@/lib/course/gcp/catalog';
import {
  type MetroRecentItem,
  type MetroSummary,
  summarizeMetro,
} from '@/lib/course/metro-summary';
import type { ProgressRecord } from '@/lib/course/progress';

export type GcpRecentItem = MetroRecentItem;
export type GcpSummary = MetroSummary;

export function summarizeGcp(record: ProgressRecord, today: string, recentCount = 4): GcpSummary {
  return summarizeMetro(GCP, record, today, recentCount);
}
