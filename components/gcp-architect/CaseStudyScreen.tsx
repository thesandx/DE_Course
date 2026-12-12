import Link from 'next/link';

import { InlineText } from '@/components/course/InlineText';
import { Prose } from '@/components/course/Prose';
import { ConceptDiagram } from '@/components/gcp/ConceptDiagram';
import { QuizRun } from '@/components/gcp/QuizRun';
import type { ScreenShell } from '@/components/gcp/screens/types';
import { AppShell } from '@/components/layout/AppShell';
import { Icon } from '@/components/layout/Icon';
import { ChapterNotes } from '@/components/notes/ChapterNotes';
import { TextHighlighter } from '@/components/notes/TextHighlighter';
import { buttonStyles } from '@/components/ui/Button';
import type { ServerNote } from '@/hooks/useNoteSync';
import {
  CASE_QUESTIONS,
  CASE_STUDIES,
  CASE_XP,
  caseId,
  caseStudyHref,
  PCA,
} from '@/lib/course/gcp-architect/catalog';
import { hueStyle } from '@/lib/course/hue';
import { PASS_RATIO } from '@/lib/course/metro';
import type { ProgressRecord } from '@/lib/course/progress';
import { noteKeys } from '@/lib/notes/targets';
import { cn } from '@/lib/utils';
import type { CaseStudy } from '@/types/gcp';

export interface CaseStudyScreenProps {
  study: CaseStudy;
  shell: ScreenShell;
  progress: ProgressRecord;
  /** The learner's note on this case study, or null when they have none. */
  note: ServerNote | null;
  pipEnabled: boolean;
}

const SECTIONS = [
  { id: 'overview', label: 'The situation' },
  { id: 'needs', label: 'What they need' },
  { id: 'design', label: 'The target design' },
  { id: 'answers', label: 'Need by need' },
  { id: 'traps', label: 'Traps' },
  { id: 'drill', label: 'The drill' },
] as const;

/**
 * One case study of the Cloud Architect exam: the situation in the course's
 * own words, the needs, the target design, each need with the answer that
 * fits, the traps, notes, and a drill of scenario questions set at the
 * company. The official text is linked, never copied.
 */
export function CaseStudyScreen({
  study,
  shell,
  progress,
  note,
  pipEnabled,
}: CaseStudyScreenProps) {
  const hue = hueStyle(study.hue);
  const itemId = caseId(study.slug);
  const done = progress.done[itemId] !== undefined;
  const noteKey = noteKeys.caseStudy(study.slug);
  const index = CASE_STUDIES.findIndex((item) => item.slug === study.slug);
  const next = CASE_STUDIES[index + 1];
  const listHref = `${PCA.base}/case-studies`;

  return (
    <AppShell
      {...shell}
      variant="focus"
      crumbs={[
        { label: PCA.words.label, href: PCA.base },
        { label: 'Case studies', href: listHref },
        { label: study.company },
      ]}
      back={{ fallbackHref: listHref, label: 'Back to the case studies' }}
    >
      <main className="flex w-full flex-col">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-8 md:py-8 lg:grid-cols-12 lg:items-start lg:gap-8">
          <article className="flex min-w-0 flex-col gap-4 lg:col-span-8">
            <header className="bg-night-glow rounded-sheet text-on-night flex flex-col gap-4 p-6 sm:p-8">
              <p className="flex flex-wrap items-center gap-2">
                <span className={cn('rounded-pill eyebrow text-ink px-3 py-1', hue.fill)}>
                  Case study {index + 1}
                </span>
                <span className="eyebrow text-on-night-soft">About 1 in 4 exam questions</span>
              </p>
              <h1 className="text-display">{study.company}</h1>
              <p className="text-body text-on-night-soft">{study.tagline}</p>
              <dl className="border-night-line mt-1 grid grid-cols-3 gap-4 border-t pt-5">
                {[
                  { label: 'Needs', value: String(study.business.length + study.technical.length) },
                  { label: 'Questions', value: String(study.questions.length) },
                  { label: 'Reward', value: done ? 'Earned' : `+${CASE_XP} XP` },
                ].map((stat) => (
                  <div key={stat.label} className="flex flex-col gap-0.5">
                    <dt className="eyebrow text-on-night-soft">{stat.label}</dt>
                    <dd className="font-display text-heading font-semibold">{stat.value}</dd>
                  </div>
                ))}
              </dl>
            </header>

            <section
              id="overview"
              aria-labelledby="overview-heading"
              className="bg-surface border-line rounded-card shadow-card flex scroll-mt-20 flex-col gap-4 border p-5 sm:p-6"
            >
              <p className="eyebrow text-ink-faint">In our words</p>
              <h2 id="overview-heading" className="text-title">
                The situation
              </h2>
              <TextHighlighter noteKey={noteKey} scope="overview">
                <Prose source={study.overview} />
              </TextHighlighter>
              <a
                href={study.source}
                target="_blank"
                rel="noreferrer"
                className="text-small text-brand-deep inline-flex min-h-11 items-center gap-1 self-start font-semibold underline-offset-4 hover:underline"
              >
                Read Google&apos;s official case study (PDF)
                <Icon name="arrow-right" className="size-3.5" />
              </a>
            </section>

            <section
              id="needs"
              aria-labelledby="needs-heading"
              className="bg-surface border-line rounded-card shadow-card flex scroll-mt-20 flex-col gap-4 border p-5 sm:p-6"
            >
              <p className="eyebrow text-ink-faint">The requirements</p>
              <h2 id="needs-heading" className="text-title">
                What they need
              </h2>
              <TextHighlighter noteKey={noteKey} scope="needs">
                <div className="grid gap-5 md:grid-cols-2">
                  {[
                    { title: 'Business', items: study.business },
                    { title: 'Technical', items: study.technical },
                  ].map((group) => (
                    <div key={group.title} className="flex flex-col gap-2">
                      <h3 className="text-heading">{group.title}</h3>
                      <ul className="flex flex-col gap-2">
                        {group.items.map((item) => (
                          <li key={item} className={cn('text-body border-l-4 pl-3', hue.rail)}>
                            <InlineText text={item} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </TextHighlighter>
            </section>

            <section
              id="design"
              aria-labelledby="design-heading"
              className="bg-surface border-line rounded-card shadow-card flex scroll-mt-20 flex-col gap-4 border p-5 sm:p-6"
            >
              <p className="eyebrow text-ink-faint">One design that fits</p>
              <h2 id="design-heading" className="text-title">
                The target design
              </h2>
              <ConceptDiagram diagram={study.diagram} id={`case-${study.slug}`} />
            </section>

            <section
              id="answers"
              aria-labelledby="answers-heading"
              className="bg-surface border-line rounded-card shadow-card flex scroll-mt-20 flex-col gap-4 border p-5 sm:p-6"
            >
              <p className="eyebrow text-ink-faint">Requirement to answer</p>
              <h2 id="answers-heading" className="text-title">
                Need by need
              </h2>
              <TextHighlighter noteKey={noteKey} scope="answers">
                <ol className="flex flex-col gap-3">
                  {study.solutions.map((solution, solutionIndex) => (
                    <li
                      key={solution.need}
                      className="bg-sunken border-line rounded-card flex flex-col gap-2 border p-4"
                    >
                      <p className="eyebrow text-ink-faint">
                        Need {solutionIndex + 1} · <InlineText text={solution.need} />
                      </p>
                      <p className="text-body font-semibold">
                        <InlineText text={solution.answer} />
                      </p>
                      <p className="text-small text-ink-soft">
                        <InlineText text={solution.why} />
                      </p>
                    </li>
                  ))}
                </ol>
              </TextHighlighter>
            </section>

            <section
              id="traps"
              aria-labelledby="traps-heading"
              className="bg-night-soft text-on-night rounded-card flex scroll-mt-20 flex-col gap-4 p-5 sm:p-6"
            >
              <p className="eyebrow text-gold">Wrong answers that look right</p>
              <h2 id="traps-heading" className="text-title">
                Traps
              </h2>
              <ul className="flex flex-col gap-3">
                {study.traps.map((trap) => (
                  <li key={trap} className="text-body text-on-night-soft flex gap-3">
                    <span aria-hidden="true" className="text-gold font-mono">
                      ✕
                    </span>
                    <span>
                      <InlineText text={trap} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <ChapterNotes
              noteKey={noteKey}
              title={`Case study: ${study.company}`}
              initial={note}
              pipEnabled={pipEnabled}
            />

            <section id="drill" aria-label="The drill" className="scroll-mt-20">
              <QuizRun
                course={PCA.slug}
                mode="boss"
                title={`${study.company} drill`}
                story={`The board of ${study.company} doubts your design. Answer ${Math.ceil(CASE_QUESTIONS * PASS_RATIO)} of ${CASE_QUESTIONS} questions right to win them over. Each question is set at this company, so read it against the needs above.`}
                words={{
                  kind: 'Case study drill',
                  start: 'Start the drill',
                  passed: 'Board convinced',
                  meter: 'Board doubts',
                  meterEmpty: 'Convinced',
                  meterUnit: 'doubts',
                  right: 'Correct. One doubt less.',
                  breakdown: 'Score',
                }}
                groups={[
                  {
                    line: { slug: study.slug, short: study.company, weight: 1 },
                    questions: study.questions,
                  },
                ]}
                count={CASE_QUESTIONS}
                passRatio={PASS_RATIO}
                itemId={itemId}
                xp={CASE_XP}
                done={done}
                backHref={listHref}
                backLabel="Back to the case studies"
              />
            </section>

            <nav aria-label="Next case study">
              <Link
                href={next !== undefined ? caseStudyHref(next.slug) : `${PCA.base}/practice/mock`}
                className={cn(buttonStyles({ variant: 'dark', size: 'lg' }), 'w-full')}
              >
                {next !== undefined ? `Next case study: ${next.company}` : 'Sit the mock exam'}
                <Icon name="arrow-right" className="size-4" />
              </Link>
            </nav>
          </article>

          <aside className="flex flex-col gap-4 lg:sticky lg:top-20 lg:col-span-4">
            <section
              aria-labelledby="outline-heading"
              className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5"
            >
              <h2 id="outline-heading" className="text-heading">
                On this case study
              </h2>
              <ol className="flex flex-col gap-1">
                {SECTIONS.map((section, sectionIndex) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="text-small text-ink-soft hover:text-ink hover:bg-sunken rounded-input flex min-h-11 items-center gap-2 px-2"
                    >
                      <span className="text-ink-faint w-5 font-mono">{sectionIndex + 1}</span>
                      {section.label}
                    </a>
                  </li>
                ))}
              </ol>
            </section>
            <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-3 border p-5">
              <h2 className="text-heading">All case studies</h2>
              <ol className="flex flex-col gap-1">
                {CASE_STUDIES.map((item) => {
                  const itemDone = progress.done[caseId(item.slug)] !== undefined;
                  const current = item.slug === study.slug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={caseStudyHref(item.slug)}
                        aria-current={current ? 'page' : undefined}
                        className={cn(
                          'text-small rounded-input flex min-h-11 items-center gap-2 px-2',
                          current
                            ? 'bg-sunken text-ink font-semibold'
                            : 'text-ink-soft hover:text-ink',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'inline-grid size-5 shrink-0 place-items-center rounded-full',
                            hueStyle(item.hue).fill,
                          )}
                        >
                          {itemDone ? <Icon name="check" className="size-3" /> : null}
                        </span>
                        {item.company}
                      </Link>
                    </li>
                  );
                })}
              </ol>
            </section>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
