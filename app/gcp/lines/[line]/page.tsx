import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { LineScreen } from '@/components/gcp/screens/LineScreen';
import { GCP } from '@/lib/course/gcp/catalog';
import { requireGcpLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ line: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const line = GCP.getLine((await params).line);
  return line === undefined
    ? { title: 'Line not found', description: 'This line does not exist.' }
    : { title: `Line ${line.number}: ${line.title}`, description: line.intro };
}

export const dynamic = 'force-dynamic';

export default async function GcpLinePage({ params }: Props) {
  const { line: slug } = await params;
  const line = GCP.getLine(slug);
  if (line === undefined) notFound();

  const { progress, shell } = await requireGcpLearner(GCP.lineHref(slug));
  return <LineScreen course={GCP} line={line} shell={shell} progress={progress} />;
}
