import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { LabScreen } from '@/components/gcp/screens/LabScreen';
import { PCA } from '@/lib/course/gcp-architect/catalog';
import { stationId } from '@/lib/course/metro';
import { env } from '@/lib/env';
import { noteKeys } from '@/lib/notes/targets';
import { requirePcaLearner } from '@/services/learner.service';
import { getNoteOrNull } from '@/services/notes.service';

interface Props {
  params: Promise<{ station: string }>;
}

function find(stationSlug: string) {
  const ref = PCA.allStations().find((item) => item.station.slug === stationSlug);
  const lab = PCA.getLab(stationSlug);
  return ref === undefined || lab === undefined ? undefined : { ...ref, lab };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = find((await params).station);
  return found === undefined
    ? { title: 'Lab not found', description: 'This lab does not exist.' }
    : { title: `Lab ${found.station.code}: ${found.lab.title}`, description: found.lab.scenario };
}

export const dynamic = 'force-dynamic';

/** A hands-on lab of the Cloud Architect course. The screen is shared with the GCP course. */
export default async function PcaLabPage({ params }: Props) {
  const { station: stationSlug } = await params;
  const found = find(stationSlug);
  if (found === undefined) notFound();

  const { user, progress, shell } = await requirePcaLearner(PCA.labHref(stationSlug));
  const noteKey = noteKeys.lab(stationSlug, PCA.slug);
  // A locked lab shows no notes, so it reads none.
  const open = progress.done[stationId(stationSlug)] !== undefined;
  const note = open ? await getNoteOrNull(user.uid, noteKey) : null;

  return (
    <LabScreen
      course={PCA}
      found={found}
      shell={shell}
      progress={progress}
      noteKey={noteKey}
      note={note}
      pipEnabled={env.assistantEnabled}
    />
  );
}
