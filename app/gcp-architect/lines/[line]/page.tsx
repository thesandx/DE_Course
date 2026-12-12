import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { LineScreen } from '@/components/gcp/screens/LineScreen';
import { PCA } from '@/lib/course/gcp-architect/catalog';
import { requirePcaLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ line: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const line = PCA.getLine((await params).line);
  return line === undefined
    ? { title: 'Line not found', description: 'This line does not exist.' }
    : { title: `Line ${line.number}: ${line.title}`, description: line.intro };
}

export const dynamic = 'force-dynamic';

export default async function PcaLinePage({ params }: Props) {
  const { line: slug } = await params;
  const line = PCA.getLine(slug);
  if (line === undefined) notFound();

  const { progress, shell } = await requirePcaLearner(PCA.lineHref(slug));
  return <LineScreen course={PCA} line={line} shell={shell} progress={progress} />;
}
