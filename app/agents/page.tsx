import type { Metadata } from 'next';

import { AgentsDashboard } from '@/components/agents/AgentsDashboard';
import { CourseJoin } from '@/components/course/CourseJoin';
import { AppShell } from '@/components/layout/AppShell';
import { incidentsFor, stationCode, STATIONS } from '@/lib/course/agents/catalog';
import { getCourse } from '@/lib/course/courses';
import { requireAgentsLearner } from '@/services/learner.service';

/**
 * The home of the course on AI agents. A learner in the course sees their dashboard:
 * rank, today's XP goal, the next lesson and the stations. A learner not in it
 * yet sees the stations and the button to join.
 */

export const metadata: Metadata = {
  title: 'Build AI agents with Google ADK',
  description:
    'Learn to build AI agents by doing: take one agent from a first prompt to a secured, tested service on Cloud Run through 13 stations, with real labs, incident drills and a final exam.',
};

export const dynamic = 'force-dynamic';

export default async function AgentsCoursePage() {
  const { name, joined, progress, summary, today, shell } = await requireAgentsLearner('/agents', {
    allowUnenrolled: true,
  });

  return (
    <AppShell {...shell}>
      {joined ? (
        <AgentsDashboard name={name} progress={progress} summary={summary} today={today} />
      ) : (
        <CourseJoin
          course={getCourse('agents')}
          previewTitle="The 13 stations"
          preview={STATIONS.map((station) => {
            const incidents = incidentsFor(station.slug).length;
            return {
              title: `${stationCode(station)} · ${station.title}`,
              detail: `${station.lessons.length} lessons · 1 mission${incidents > 0 ? ` · ${incidents} incidents` : ''}`,
              hue: station.hue,
            };
          })}
        />
      )}
    </AppShell>
  );
}
