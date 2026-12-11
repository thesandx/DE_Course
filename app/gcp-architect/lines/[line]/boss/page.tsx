import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { BossScreen } from '@/components/gcp/screens/BossScreen';
import { PCA } from '@/lib/course/gcp-architect/catalog';
import { requirePcaLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ line: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const line = PCA.getLine((await params).line);
  return line === undefined
    ? { title: 'Line not found', description: 'This line does not exist.' }
    : { title: `Boss: ${line.boss.title}`, description: line.boss.story };
}

export const dynamic = 'force-dynamic';

/** The boss round at the end of a line. Locked until every station on the line is done. */
export default async function PcaBossPage({ params }: Props) {
  const { line: slug } = await params;
  const line = PCA.getLine(slug);
  if (line === undefined) notFound();

  const { progress, shell } = await requirePcaLearner(PCA.bossHref(slug));
  return <BossScreen course={PCA} line={line} shell={shell} progress={progress} />;
}
