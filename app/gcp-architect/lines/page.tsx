import type { Metadata } from 'next';

import { LineMapScreen } from '@/components/gcp/screens/LineMapScreen';
import { PCA } from '@/lib/course/gcp-architect/catalog';
import { requirePcaLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Line map',
  description: 'The six sections of the GCP Professional Cloud Architect exam, as metro lines.',
};

export const dynamic = 'force-dynamic';

export default async function PcaLinesPage() {
  const { progress, shell } = await requirePcaLearner('/gcp-architect/lines');
  return <LineMapScreen course={PCA} shell={shell} progress={progress} />;
}
