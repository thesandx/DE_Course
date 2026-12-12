import type { Metadata } from 'next';

import { SprintScreen } from '@/components/gcp/screens/SprintScreen';
import { GCP } from '@/lib/course/gcp/catalog';
import { requireGcpLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Service Sprint',
  description: 'A 60-second drill: match each requirement to the Google Cloud service that fits.',
};

export const dynamic = 'force-dynamic';

export default async function GcpSprintPage() {
  const { progress, shell } = await requireGcpLearner('/gcp/practice/sprint');
  return <SprintScreen course={GCP} shell={shell} progress={progress} />;
}
