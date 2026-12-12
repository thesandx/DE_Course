import type { Metadata } from 'next';

import { MockScreen } from '@/components/gcp/screens/MockScreen';
import { GCP } from '@/lib/course/gcp/catalog';
import { requireGcpLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Mock exam',
  description:
    'A 50-question GCP Professional Data Engineer mock exam, weighted by exam domain, with a review of every miss.',
};

export const dynamic = 'force-dynamic';

export default async function GcpMockPage() {
  const { progress, shell } = await requireGcpLearner('/gcp/practice/mock');
  return (
    <MockScreen
      course={GCP}
      shell={shell}
      progress={progress}
      story="Fifty scenario questions across all five domains, in the same proportions as the real exam. Read each scenario for the constraint that decides it: least privilege, lowest ops, latency or region."
    />
  );
}
