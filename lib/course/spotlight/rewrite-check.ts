/**
 * Checks a rewrite in the rewrite dojo. Each task lists regular expressions
 * (`need`); a rewrite is right when it matches every one, without regard to
 * case. So "Please handle this" and "Could you take care of this?" both
 * pass, and a rewrite that keeps the old shortcut fails. Pure.
 */

import type { RewriteTask } from '@/types/spotlight';

/** The longest rewrite the dojo reads. A rewrite is one or two sentences. */
export const MAX_REWRITE_LENGTH = 400;

/** One line, single spaces, no space at the ends. */
export function normalizeRewrite(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_REWRITE_LENGTH);
}

function matches(pattern: string, text: string): boolean {
  try {
    return new RegExp(pattern, 'i').test(text);
  } catch {
    // A broken pattern is a content bug; a test checks every pattern compiles.
    return false;
  }
}

/** How many of the task's checks the rewrite passes. */
export function rewriteScore(task: RewriteTask, text: string): { passed: number; total: number } {
  const clean = normalizeRewrite(text);
  return {
    passed: task.need.filter((pattern) => matches(pattern, clean)).length,
    total: task.need.length,
  };
}

export function isRewriteRight(task: RewriteTask, text: string): boolean {
  const clean = normalizeRewrite(text);
  if (clean === '') return false;
  const { passed, total } = rewriteScore(task, clean);
  return passed === total;
}

/** After a few tries: the first words of one good answer. */
export function rewriteHint(task: RewriteTask, tries: number): string {
  const words = task.answer.split(' ');
  const shown = Math.min(words.length - 1, Math.max(1, tries - 1));
  return `${words.slice(0, shown).join(' ')} …`;
}
