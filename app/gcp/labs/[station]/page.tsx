import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { LabScreen } from '@/components/gcp/screens/LabScreen';
import { GCP } from '@/lib/course/gcp/catalog';
import { stationId } from '@/lib/course/metro';
import { env } from '@/lib/env';
import { noteKeys } from '@/lib/notes/targets';
import { requireGcpLearner } from '@/services/learner.service';
import { getNoteOrNull } from '@/services/notes.service';

interface Props {
  params: Promise<{ station: string }>;
}

function find(stationSlug: string) {
  const ref = GCP.allStations().find((item) => item.station.slug === stationSlug);
  const lab = GCP.getLab(stationSlug);
  return ref === undefined || lab === undefined ? undefined : { ...ref, lab };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = find((await params).station);
  return found === undefined
    ? { title: 'Lab not found', description: 'This lab does not exist.' }
    : { title: `Lab ${found.station.code}: ${found.lab.title}`, description: found.lab.scenario };
}

export const dynamic = 'force-dynamic';

/** A hands-on lab of the GCP course. The screen is shared with the Cloud Architect course. */
export default async function GcpLabPage({ params }: Props) {
  const { station: stationSlug } = await params;
  const found = find(stationSlug);
  if (found === undefined) notFound();

  const { user, progress, shell } = await requireGcpLearner(GCP.labHref(stationSlug));
  const noteKey = noteKeys.lab(stationSlug);
  // A locked lab shows no notes, so it reads none.
  const open = progress.done[stationId(stationSlug)] !== undefined;
  const note = open ? await getNoteOrNull(user.uid, noteKey) : null;

  return (
    <LabScreen
      course={GCP}
      found={found}
      shell={shell}
      progress={progress}
      noteKey={noteKey}
      note={note}
      pipEnabled={env.assistantEnabled}
    />
  );
}
