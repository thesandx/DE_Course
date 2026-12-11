import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { BossScreen } from '@/components/gcp/screens/BossScreen';
import { GCP } from '@/lib/course/gcp/catalog';
import { requireGcpLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ line: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const line = GCP.getLine((await params).line);
  return line === undefined
    ? { title: 'Line not found', description: 'This line does not exist.' }
    : { title: `Boss: ${line.boss.title}`, description: line.boss.story };
}

export const dynamic = 'force-dynamic';

/** The boss round at the end of a line. Locked until every station on the line is done. */
export default async function GcpBossPage({ params }: Props) {
  const { line: slug } = await params;
  const line = GCP.getLine(slug);
  if (line === undefined) notFound();

  const { progress, shell } = await requireGcpLearner(GCP.bossHref(slug));
  return <BossScreen course={GCP} line={line} shell={shell} progress={progress} />;
}
