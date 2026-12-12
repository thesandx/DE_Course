import type { Metadata } from 'next';

import { CaseStudiesScreen } from '@/components/gcp-architect/CaseStudiesScreen';
import { requirePcaLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Case studies',
  description:
    'The four case studies of the Google Cloud Professional Cloud Architect exam, each with its needs, a target design, traps and a drill.',
};

export const dynamic = 'force-dynamic';

export default async function PcaCaseStudiesPage() {
  const { progress, shell } = await requirePcaLearner('/gcp-architect/case-studies');
  return <CaseStudiesScreen shell={shell} progress={progress} />;
}
