import type { Metadata } from 'next';

import { CourseSearchScreen } from '@/components/course/CourseSearchScreen';
import { AppShell } from '@/components/layout/AppShell';
import { requirePcaLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Search',
  description:
    'Search every line, station, concept and case study in the GCP Professional Cloud Architect course.',
};

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function PcaSearchPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const { shell } = await requirePcaLearner('/gcp-architect/search');
  return (
    <AppShell {...shell}>
      <CourseSearchScreen course="gcp-architect" query={q} />
    </AppShell>
  );
}
