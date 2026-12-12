import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { CaseStudyScreen } from '@/components/gcp-architect/CaseStudyScreen';
import { caseStudyHref, getCaseStudy } from '@/lib/course/gcp-architect/catalog';
import { env } from '@/lib/env';
import { noteKeys } from '@/lib/notes/targets';
import { requirePcaLearner } from '@/services/learner.service';
import { getNoteOrNull } from '@/services/notes.service';

interface Props {
  params: Promise<{ study: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const study = getCaseStudy((await params).study);
  return study === undefined
    ? { title: 'Case study not found', description: 'This case study does not exist.' }
    : { title: `Case study: ${study.company}`, description: study.tagline };
}

export const dynamic = 'force-dynamic';

/** One case study of the Cloud Architect exam, with its drill. */
export default async function PcaCaseStudyPage({ params }: Props) {
  const { study: slug } = await params;
  const study = getCaseStudy(slug);
  if (study === undefined) notFound();

  const { user, progress, shell } = await requirePcaLearner(caseStudyHref(slug));
  const note = await getNoteOrNull(user.uid, noteKeys.caseStudy(slug));

  return (
    <CaseStudyScreen
      study={study}
      shell={shell}
      progress={progress}
      note={note}
      pipEnabled={env.assistantEnabled}
    />
  );
}
