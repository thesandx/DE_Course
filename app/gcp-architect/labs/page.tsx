import type { Metadata } from 'next';

import { LabsScreen } from '@/components/gcp/screens/LabsScreen';
import { PCA } from '@/lib/course/gcp-architect/catalog';
import { requirePcaLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Hands-on labs',
  description:
    'One Google Cloud lab per station of the Cloud Architect course: console and Cloud Shell steps, checks and a cleanup.',
};

export const dynamic = 'force-dynamic';

/** Every lab, by line. A lab opens when its station is done. */
export default async function PcaLabsPage() {
  const { progress, shell } = await requirePcaLearner('/gcp-architect/labs');
  return <LabsScreen course={PCA} shell={shell} progress={progress} />;
}
