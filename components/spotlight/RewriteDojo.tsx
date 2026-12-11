'use client';

import { useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import { outcomeMessage, useRecordProgress } from '@/hooks/useRecordProgress';
import {
  isRewriteRight,
  MAX_REWRITE_LENGTH,
  normalizeRewrite,
  rewriteHint,
  rewriteScore,
} from '@/lib/course/spotlight/rewrite-check';
import { cn } from '@/lib/utils';
import type { RewriteTask } from '@/types/spotlight';

export interface RewriteDojoProps {
  tasks: readonly RewriteTask[];
  /** The progress id of each task, in the same order. */
  ids: readonly string[];
  /** The ids of the tasks the learner already solved. */
  solved: readonly string[];
  xpPerTask: number;
}

type Result =
  | { kind: 'idle' }
  | { kind: 'right'; typed: string }
  | { kind: 'wrong'; passed: number; total: number }
  | { kind: 'shown' };

/**
 * The rewrite dojo: a foggy or India-only sentence appears, and the learner
 * writes it in plain global English. The check accepts any wording that
 * keeps the meaning and drops the habit. Say the rewrite out loud before you
 * check it. A solved task is saved once, for XP.
 */
export function RewriteDojo({ tasks, ids, solved, xpPerTask }: RewriteDojoProps) {
  const solvedSet = new Set(solved);
  const firstOpen = ids.findIndex((id) => !solvedSet.has(id));
  const [position, setPosition] = useState(firstOpen < 0 ? 0 : firstOpen);
  const [typed, setTyped] = useState('');
  const [tries, setTries] = useState(0);
  const [result, setResult] = useState<Result>({ kind: 'idle' });
  const [error, setError] = useState<string | null>(null);
  const { record, busy } = useRecordProgress('spotlight');

  const task = tasks[position];
  const id = ids[position];
  if (task === undefined || id === undefined) return null;

  function go(next: number): void {
    setPosition(((next % tasks.length) + tasks.length) % tasks.length);
    setTyped('');
    setTries(0);
    setResult({ kind: 'idle' });
    setError(null);
  }

  async function check(): Promise<void> {
    if (task === undefined || id === undefined || normalizeRewrite(typed) === '') return;
    if (!isRewriteRight(task, typed)) {
      setTries(tries + 1);
      setResult({ kind: 'wrong', ...rewriteScore(task, typed) });
      return;
    }
    setResult({ kind: 'right', typed: normalizeRewrite(typed) });
    if (!solvedSet.has(id)) setError(outcomeMessage(await record(id, true)));
  }

  return (
    <div className="flex flex-col gap-5">
      <Progress
        label="Rewrites solved"
        value={(solvedSet.size / tasks.length) * 100}
        valueText={`${solvedSet.size} of ${tasks.length}`}
      />

      <section className="bg-surface border-line rounded-card shadow-card flex flex-col gap-4 border p-5 sm:p-6">
        <p className="eyebrow text-ink-faint">
          Task {position + 1} of {tasks.length}
          {solvedSet.has(id) && <span className="text-easy"> · Solved</span>}
        </p>
        <h2 className="text-title break-words">{task.task}</h2>

        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void check();
          }}
        >
          <label className="flex flex-col gap-2">
            <span className="text-small text-ink-soft">Your rewrite. Say it out loud first.</span>
            <textarea
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              maxLength={MAX_REWRITE_LENGTH}
              rows={2}
              autoCapitalize="sentences"
              placeholder="Write it in plain, global English"
              className="bg-sunken border-line rounded-input text-body placeholder:text-ink-faint focus:border-ink min-h-12 border px-4 py-3 outline-none"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <Button type="submit" disabled={busy || typed.trim() === ''}>
              {busy ? 'Saving' : 'Check'}
            </Button>
            <Button variant="secondary" onClick={() => setResult({ kind: 'shown' })}>
              Show answer
            </Button>
            <Button variant="quiet" onClick={() => go(position + 1)}>
              Skip
            </Button>
          </div>
        </form>

        <div aria-live="polite" className="flex flex-col gap-3">
          {result.kind === 'right' && (
            <>
              <p className="bg-easy-soft rounded-input text-body p-4">
                <strong className="text-easy">Clear.</strong> {task.output}
                {!solvedSet.has(id) && error === null ? ` +${xpPerTask} XP` : ''}
              </p>
              <p className="text-small text-ink-soft">
                One more way to say it: <span className="text-ink">{task.answer}</span>
              </p>
              <div>
                <Button variant="dark" onClick={() => go(position + 1)}>
                  Next task
                </Button>
              </div>
            </>
          )}
          {result.kind === 'wrong' && (
            <p className="text-small bg-hard-soft text-hard rounded-input animate-wobble p-3">
              <strong>Not quite.</strong> Your rewrite passes {result.passed} of {result.total}{' '}
              checks.{' '}
              {tries >= 2
                ? `One answer starts: ${rewriteHint(task, tries)}`
                : 'Drop the old habit and keep the meaning.'}
            </p>
          )}
          {result.kind === 'shown' && (
            <p className="text-small text-ink-soft bg-sunken rounded-input p-3">
              One answer: <span className="text-ink">{task.answer}</span> {task.output} Write it in
              your own words to bank the XP.
            </p>
          )}
          {error !== null && (
            <Alert tone="danger" title="Not saved">
              {error}
            </Alert>
          )}
        </div>
      </section>

      <nav aria-label="Tasks">
        <ul className="flex flex-wrap gap-2">
          {tasks.map((item, index) => {
            const itemId = ids[index] ?? '';
            return (
              <li key={item.task}>
                <button
                  type="button"
                  aria-current={index === position ? 'true' : undefined}
                  aria-label={`Task ${index + 1}: ${item.task}${solvedSet.has(itemId) ? ' (solved)' : ''}`}
                  onClick={() => go(index)}
                  className={cn(
                    'rounded-input text-small inline-grid size-11 place-items-center border font-mono font-semibold',
                    index === position
                      ? 'bg-ink text-on-ink border-ink'
                      : solvedSet.has(itemId)
                        ? 'bg-easy-soft text-easy border-easy-bar'
                        : 'bg-surface border-line text-ink-soft hover:text-ink',
                  )}
                >
                  {index + 1}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
