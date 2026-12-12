import type { Metadata } from 'next';

import { SprintScreen } from '@/components/gcp/screens/SprintScreen';
import { PCA } from '@/lib/course/gcp-architect/catalog';
import { requirePcaLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Service Sprint',
  description:
    'A 60-second drill: match each architecture requirement to the Google Cloud service that fits.',
};

export const dynamic = 'force-dynamic';

export default async function PcaSprintPage() {
  const { progress, shell } = await requirePcaLearner('/gcp-architect/practice/sprint');
  return <SprintScreen course={PCA} shell={shell} progress={progress} />;
}
