import type { Metadata } from 'next';

import { CourseSearchScreen } from '@/components/course/CourseSearchScreen';
import { AppShell } from '@/components/layout/AppShell';
import { requireAgentsLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Search',
  description: 'Search every station, lesson, lab and incident in the course on AI agents.',
};

export const dynamic = 'force-dynamic';

interface Props {
  searchParams: Promise<{ q?: string | string[] }>;
}

export default async function AgentsSearchPage({ searchParams }: Props) {
  const { q } = await searchParams;
  const { shell } = await requireAgentsLearner('/agents/search');
  return (
    <AppShell {...shell}>
      <CourseSearchScreen course="agents" query={q} />
    </AppShell>
  );
}
