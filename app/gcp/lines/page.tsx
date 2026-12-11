import type { Metadata } from 'next';

import { LineMapScreen } from '@/components/gcp/screens/LineMapScreen';
import { GCP } from '@/lib/course/gcp/catalog';
import { requireGcpLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Line map',
  description: 'The five exam domains of the GCP Professional Data Engineer exam, as metro lines.',
};

export const dynamic = 'force-dynamic';

export default async function GcpLinesPage() {
  const { progress, shell } = await requireGcpLearner('/gcp/lines');
  return <LineMapScreen course={GCP} shell={shell} progress={progress} />;
}
