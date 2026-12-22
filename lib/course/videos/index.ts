import { VIDEO_TIMINGS as AGENTS_TIMINGS } from '@/lib/course/videos/agents';
import { VIDEO_TIMINGS as DE_TIMINGS } from '@/lib/course/videos/de';
import { VIDEO_TIMINGS as GCP_TIMINGS } from '@/lib/course/videos/gcp';
import { VIDEO_TIMINGS as PCA_TIMINGS } from '@/lib/course/videos/gcp-architect';
import { VIDEO_TIMINGS as K8S_TIMINGS } from '@/lib/course/videos/k8s';
import { VIDEO_TIMINGS as SPOTLIGHT_TIMINGS } from '@/lib/course/videos/spotlight';
import type { CourseVideo, VideoCourse } from '@/types/video';

/**
 * The explainer videos: one per GCP, Cloud Architect and AI agents station, one
 * per DE track, one per Kubernetes port and one per Spotlight act.
 *
 * `gcp.ts`, `gcp-architect.ts`, `de.ts`, `k8s.ts`, `spotlight.ts` and `agents.ts` are written by
 * `scripts/course-videos/collect.py`. Do not edit them by hand: change the script of the video and build it again.
 * The rules are in `lib/course/README.md` > Explainer videos.
 */

/** Every video of each course, keyed by station, track, port or act slug. */
export const COURSE_VIDEOS: Readonly<Record<VideoCourse, Readonly<Record<string, CourseVideo>>>> = {
  gcp: GCP_TIMINGS,
  de: DE_TIMINGS,
  k8s: K8S_TIMINGS,
  spotlight: SPOTLIGHT_TIMINGS,
  'gcp-architect': PCA_TIMINGS,
  agents: AGENTS_TIMINGS,
};

/** The video of a station or a track, if it has one. */
export function courseVideo(course: VideoCourse, slug: string): CourseVideo | undefined {
  return COURSE_VIDEOS[course][slug];
}

/**
 * The object path of the MP4 file in the app bucket. The file is not in the
 * repository: the videos are about 140 MB. See ADR-0013.
 */
export function videoObjectPath(course: VideoCourse, slug: string): string {
  return `course-videos/${course}/${slug}.mp4`;
}

/** The poster image: one frame of the video, served from `public/`. */
export function videoPosterHref(course: VideoCourse, slug: string): string {
  return `/${course}/videos/${slug}.jpg`;
}

/** The captions as a WebVTT file, for a full-screen player that draws its own captions. */
export function videoCaptionsHref(course: VideoCourse, slug: string): string {
  return `/${course}/videos/${slug}.vtt`;
}
