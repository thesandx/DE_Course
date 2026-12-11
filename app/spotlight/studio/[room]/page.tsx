import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/layout/Icon';
import { StudioRoom } from '@/components/spotlight/studio/StudioRoom';
import { actCode, actHref, getAct, getLesson, lessonHref } from '@/lib/course/spotlight/catalog';
import { getRoom, studioWinId } from '@/lib/course/spotlight/rooms';
import { env } from '@/lib/env';
import { requireSpotlightLearner } from '@/services/learner.service';

interface Props {
  params: Promise<{ room: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const room = getRoom((await params).room);
  return room === undefined
    ? { title: 'Room not found', description: 'This studio room does not exist.' }
    : { title: room.title, description: room.blurb };
}

export const dynamic = 'force-dynamic';

/** One studio room on its own page, with a link to the lesson that teaches it. */
export default async function SpotlightRoomPage({ params }: Props) {
  const { room: id } = await params;
  const room = getRoom(id);
  if (room === undefined) notFound();

  const { progress, shell } = await requireSpotlightLearner(`/spotlight/studio/${id}`);
  const act = getAct(room.act);
  const lesson = act?.lessons.find((item) => item.room === room.id);
  const lessonRef =
    act === undefined || lesson === undefined ? undefined : getLesson(act.slug, lesson.slug);

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: 'Spotlight', href: '/spotlight' },
        { label: 'Studio', href: '/spotlight/studio' },
        { label: room.title },
      ]}
      back={{ fallbackHref: '/spotlight/studio', label: 'Back to the studio' }}
    >
      <main className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-8 md:py-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
          <StudioRoom
            id={room.id}
            won={progress.done[studioWinId(room.win.id)] !== undefined}
            aiEnabled={env.assistantEnabled}
          />
          {act !== undefined && lessonRef !== undefined && (
            <Link
              href={lessonHref(act.slug, lessonRef.lesson.slug)}
              className="bg-surface border-line rounded-card shadow-card hover:shadow-raised flex min-h-16 items-center gap-3 border p-4 transition-shadow"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="eyebrow text-ink-faint">
                  The lesson behind this room · {actCode(act)}
                </span>
                <span className="text-body font-semibold">{lessonRef.lesson.title}</span>
              </span>
              <Icon name="arrow-right" className="size-4 shrink-0" />
            </Link>
          )}
          {act !== undefined && lessonRef === undefined && (
            <Link
              href={actHref(act.slug)}
              className="text-small text-brand-deep inline-flex min-h-11 items-center font-semibold hover:underline"
            >
              {actCode(act)}: {act.title} →
            </Link>
          )}
        </div>
      </main>
    </AppShell>
  );
}
