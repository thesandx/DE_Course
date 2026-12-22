/**
 * The check of a command dojo, shared by the Kubernetes course and the course
 * on AI agents. Pure, so the same rule runs in the browser
 * and in the tests.
 */

import type { DojoTask } from '@/types/k8s';

/** Short names a course accepts in place of a command, such as `k` for `kubectl`. */
export type CommandAliases = Readonly<Record<string, string>>;

export const KUBECTL_ALIASES: CommandAliases = { k: 'kubectl' };

/** A typed command as the check reads it: no prompt, single spaces, and aliases written out. */
export function normalizeCommand(typed: string, aliases: CommandAliases = KUBECTL_ALIASES): string {
  const command = typed
    .trim()
    .replace(/^\$\s*/, '')
    .replace(/\s+/g, ' ');
  const [first = '', ...rest] = command.split(' ');
  const full = Object.hasOwn(aliases, first) ? aliases[first] : undefined;
  return full === undefined || rest.length === 0 ? command : [full, ...rest].join(' ');
}

/** True when the typed command matches every pattern of the task. */
export function isCommandRight(
  task: DojoTask,
  typed: string,
  aliases: CommandAliases = KUBECTL_ALIASES,
): boolean {
  const command = normalizeCommand(typed, aliases);
  if (command === '') return false;
  return task.need.every((pattern) => new RegExp(pattern).test(command));
}

/** A hint that grows with each wrong try: the first words of one answer. */
export function commandHint(task: DojoTask, tries: number): string {
  return task.answer
    .split(' ')
    .slice(0, Math.min(3, 1 + tries))
    .join(' ');
}
