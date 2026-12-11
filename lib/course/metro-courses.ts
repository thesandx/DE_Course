/**
 * The two metro courses by slug: the GCP Professional Data Engineer course
 * and the GCP Professional Cloud Architect course. Code that serves both
 * (notes, search, the AI helper, lab downloads) looks a course up here.
 *
 * It imports both catalogues, so only server code and pure helpers use it.
 */

import { GCP } from '@/lib/course/gcp/catalog';
import { PCA } from '@/lib/course/gcp-architect/catalog';
import type { MetroCourse, MetroSlug } from '@/lib/course/metro';

export const METRO_COURSES: Readonly<Record<MetroSlug, MetroCourse>> = {
  gcp: GCP,
  'gcp-architect': PCA,
};

export function isMetroSlug(value: string): value is MetroSlug {
  return value === 'gcp' || value === 'gcp-architect';
}

/** The metro course with this slug, or undefined for any other course. */
export function metroCourse(slug: string | undefined): MetroCourse | undefined {
  return slug !== undefined && isMetroSlug(slug) ? METRO_COURSES[slug] : undefined;
}
