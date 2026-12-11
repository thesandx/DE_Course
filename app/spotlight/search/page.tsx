import type { Metadata } from 'next';

import { CourseSearchScreen } from '@/components/course/CourseSearchScreen';
import { AppShell } from '@/components/layout/AppShell';
import { requireSpotlightLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search every act, lesson, practice step and studio room in the Spotlight course.',
};

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function SpotlightSearchPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const { shell } = await requireSpotlightLearner('/spotlight/search');
  return (
    <AppShell {...shell}>
      <CourseSearchScreen course="spotlight" query={q} />
    </AppShell>
  );
}
