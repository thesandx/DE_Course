import type { Metadata } from 'next';

import { LabsScreen } from '@/components/gcp/screens/LabsScreen';
import { GCP } from '@/lib/course/gcp/catalog';
import { requireGcpLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Hands-on labs',
  description:
    'One Google Cloud lab per exam section: real console and Cloud Shell steps, sample data, checks and a cleanup.',
};

export const dynamic = 'force-dynamic';

/** Every lab, by line. A lab opens when its station is done. */
export default async function GcpLabsPage() {
  const { progress, shell } = await requireGcpLearner('/gcp/labs');
  return <LabsScreen course={GCP} shell={shell} progress={progress} />;
}
