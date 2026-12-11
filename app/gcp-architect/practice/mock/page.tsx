import type { Metadata } from 'next';

import { MockScreen } from '@/components/gcp/screens/MockScreen';
import { CASE_SHARE, mockCaseGroups, PCA } from '@/lib/course/gcp-architect/catalog';
import { requirePcaLearner } from '@/services/learner.service';

export const metadata: Metadata = {
  title: 'Mock exam',
  description:
    'A 50-question GCP Professional Cloud Architect mock exam, weighted by exam section, with two case studies and a review of every miss.',
};

export const dynamic = 'force-dynamic';

export default async function PcaMockPage() {
  const { progress, shell } = await requirePcaLearner('/gcp-architect/practice/mock');
  // Two of the four case studies, drawn on each visit, as the real exam shows two.
  const caseGroups = mockCaseGroups();
  return (
    <MockScreen
      course={PCA}
      shell={shell}
      progress={progress}
      extraGroups={caseGroups}
      lineShare={1 - CASE_SHARE}
      story={`Fifty scenario questions across all six sections, in the same proportions as the real exam. About one in four is set at ${caseGroups.map((group) => group.line.short).join(' or ')}. Read each scenario for the constraint that decides it: the business goal, the SLA, compliance or cost.`}
    />
  );
}
