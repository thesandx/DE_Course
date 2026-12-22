import { describe, expect, it } from 'vitest';

import { allLessons as allAgentsLessons } from '@/lib/course/agents/catalog';
import { PROBLEMS, TRACKS } from '@/lib/course/catalog';
import { getLab } from '@/lib/course/gcp/catalog';
import { allStations } from '@/lib/course/gcp/catalog';
import { allLessons as allK8sLessons } from '@/lib/course/k8s/catalog';
import { DOCKER_LABS } from '@/lib/course/labs';
import { allLessons as allSpotlightLessons } from '@/lib/course/spotlight/catalog';
import { noteKeyForPath, noteKeys, noteTarget } from '@/lib/notes/targets';

describe('noteTarget', () => {
  it('resolves a note key for every chapter in every course', () => {
    const keys = [
      ...TRACKS.flatMap((track) =>
        track.lessons.map((lesson) => noteKeys.lesson(track.slug, lesson.slug)),
      ),
      ...PROBLEMS.map((problem) => noteKeys.problem(problem.slug)),
      ...TRACKS.map((track) => noteKeys.track(track.slug)),
      ...DOCKER_LABS.map((lab) => noteKeys.deLab(lab.track)),
      ...allStations().map(({ station }) => noteKeys.station(station.slug)),
      ...allStations()
        .filter(({ station }) => getLab(station.slug) !== undefined)
        .map(({ station }) => noteKeys.lab(station.slug)),
      ...allK8sLessons().map((ref) => noteKeys.k8sLesson(ref.port.slug, ref.lesson.slug)),
      ...allSpotlightLessons().map((ref) =>
        noteKeys.spotlightLesson(ref.act.slug, ref.lesson.slug),
      ),
      ...allAgentsLessons().map((ref) => noteKeys.agentsLesson(ref.station.slug, ref.lesson.slug)),
    ];
    const missing = keys.filter((key) => noteTarget(key) === undefined);
    expect(missing).toEqual([]);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('gives each chapter its page', () => {
    const track = TRACKS[0];
    const lesson = track?.lessons[0];
    if (track === undefined || lesson === undefined) throw new Error('no lessons');
    expect(noteTarget(noteKeys.lesson(track.slug, lesson.slug))).toMatchObject({
      course: 'de',
      kind: 'lesson',
      title: lesson.title,
      group: track.title,
      href: `/de/tracks/${track.slug}/${lesson.slug}`,
    });
  });

  it('refuses keys that name nothing', () => {
    expect(noteTarget('de:lesson:sql:no-such-lesson')).toBeUndefined();
    expect(noteTarget('de:problem:../../etc')).toBeUndefined();
    expect(noteTarget('users/x')).toBeUndefined();
    expect(noteTarget('gcp:lab:nope')).toBeUndefined();
    expect(noteTarget('k8s:lesson:workloads:nope')).toBeUndefined();
    expect(noteTarget('k8s:lesson:workloads')).toBeUndefined();
    expect(noteTarget('de:track:no-such-track')).toBeUndefined();
    expect(noteTarget('de:track:sql:extra')).toBeUndefined();
    expect(noteTarget('de:lab:no-such-track')).toBeUndefined();
    expect(noteTarget('de:lab:sql:extra')).toBeUndefined();
  });
});

describe('noteKeyForPath', () => {
  const station = allStations()[0];

  it('maps each chapter page to its note', () => {
    const track = TRACKS[0];
    const lesson = track?.lessons[0];
    const problem = PROBLEMS[0];
    if (
      track === undefined ||
      lesson === undefined ||
      problem === undefined ||
      station === undefined
    ) {
      throw new Error('empty catalogue');
    }
    expect(noteKeyForPath(`/de/tracks/${track.slug}/${lesson.slug}`)).toBe(
      noteKeys.lesson(track.slug, lesson.slug),
    );
    expect(noteKeyForPath(`/de/tracks/${track.slug}`)).toBe(noteKeys.track(track.slug));
    expect(noteTarget(noteKeys.track(track.slug))).toMatchObject({
      course: 'de',
      kind: 'track',
      title: track.title,
      href: `/de/tracks/${track.slug}`,
    });
    expect(noteKeyForPath(`/de/labs/${track.slug}`)).toBe(noteKeys.deLab(track.slug));
    expect(noteTarget(noteKeys.deLab(track.slug))).toMatchObject({
      course: 'de',
      kind: 'lab',
      group: track.title,
      href: `/de/labs/${track.slug}`,
    });
    expect(noteKeyForPath(`/de/problems/${problem.slug}?tab=x`)).toBe(
      noteKeys.problem(problem.slug),
    );
    expect(noteKeyForPath(`/gcp/lines/${station.line.slug}/${station.station.slug}`)).toBe(
      noteKeys.station(station.station.slug),
    );
    expect(noteKeyForPath('/k8s/ports/workloads/deployments')).toBe(
      noteKeys.k8sLesson('workloads', 'deployments'),
    );
    expect(noteTarget(noteKeys.k8sLesson('workloads', 'deployments'))).toMatchObject({
      course: 'k8s',
      href: '/k8s/ports/workloads/deployments',
    });
    expect(noteKeyForPath('/k8s/ports/workloads/mission')).toBeUndefined();
    expect(noteKeyForPath('/spotlight/acts/voice/word-stress')).toBe(
      noteKeys.spotlightLesson('voice', 'word-stress'),
    );
    expect(noteTarget(noteKeys.spotlightLesson('voice', 'word-stress'))).toMatchObject({
      course: 'spotlight',
      group: 'Act 2 · Voice booth',
      href: '/spotlight/acts/voice/word-stress',
    });
    expect(noteKeyForPath('/spotlight/acts/voice/drill')).toBeUndefined();
    expect(noteKeyForPath('/spotlight/studio/mic')).toBeUndefined();
    const agents = allAgentsLessons()[0];
    if (agents === undefined) throw new Error('No agents lesson');
    const agentsPath = `/agents/stations/${agents.station.slug}/${agents.lesson.slug}`;
    expect(noteTarget(noteKeyForPath(agentsPath) ?? '')).toMatchObject({
      course: 'agents',
      href: agentsPath,
    });
    expect(noteKeyForPath(`/agents/stations/${agents.station.slug}/mission`)).toBeUndefined();
  });

  it('gives pages without notes no key', () => {
    expect(noteKeyForPath('/de')).toBeUndefined();
    expect(noteKeyForPath('/de/tracks')).toBeUndefined();
    expect(noteKeyForPath('/de/tracks/no-such-track')).toBeUndefined();
    expect(noteKeyForPath(`/gcp/lines/${station?.line.slug ?? 'x'}/boss`)).toBeUndefined();
    expect(noteKeyForPath('/profile')).toBeUndefined();
  });
});
