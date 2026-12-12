import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { StationScreen } from '@/components/gcp/screens/StationScreen';
import { PCA } from '@/lib/course/gcp-architect/catalog';
import { courseVideo } from '@/lib/course/videos';
import { env } from '@/lib/env';
import { noteKeys } from '@/lib/notes/targets';
import { getCourseVideoUrl } from '@/services/course-video.service';
import { requirePcaLearner } from '@/services/learner.service';
import { getNoteOrNull } from '@/services/notes.service';

interface Props {
  params: Promise<{ line: string; station: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { line, station } = await params;
  const found = PCA.getStation(line, station);
  return found === undefined
    ? { title: 'Station not found', description: 'This station does not exist.' }
    : {
        title: `${found.station.code} ${found.station.title}`,
        description: found.station.mission,
      };
}

export const dynamic = 'force-dynamic';

/** A station of the Cloud Architect course. The screen is shared with the GCP course. */
export default async function PcaStationPage({ params }: Props) {
  const { line: lineSlug, station: stationSlug } = await params;
  const found = PCA.getStation(lineSlug, stationSlug);
  if (found === undefined) notFound();

  const { user, progress, shell } = await requirePcaLearner(PCA.stationHref(lineSlug, stationSlug));
  // The film is optional: with no file in the bucket the URL is null, and the
  // page shows the station without a player.
  const [note, videoUrl] = await Promise.all([
    getNoteOrNull(user.uid, noteKeys.station(stationSlug, PCA.slug)),
    courseVideo(PCA.slug, stationSlug) === undefined
      ? null
      : getCourseVideoUrl(PCA.slug, stationSlug),
  ]);

  return (
    <StationScreen
      course={PCA}
      found={found}
      shell={shell}
      progress={progress}
      note={note}
      videoUrl={videoUrl}
      pipEnabled={env.assistantEnabled}
    />
  );
}
