/**
 * Small helpers for the lab steps of the course on AI agents. Pure.
 */

import type { AgentFile, AgentLabStep, AgentLesson, AgentStation } from '@/types/agents';

/** The learner's project folder. Every station adds files to it. */
export const LAB_ROOT = '~/brigade';

/**
 * The command that writes one lesson file into the project folder. The
 * heredoc is quoted, so the shell pastes the file as it is and expands nothing.
 */
export function fileCommand(file: AgentFile): string {
  const slash = file.name.lastIndexOf('/');
  const sub = slash >= 0 ? `/${file.name.slice(0, slash)}` : '';
  return [
    `mkdir -p ${LAB_ROOT}${sub} && cd ${LAB_ROOT}`,
    `cat <<'EOF' > ${file.name}`,
    file.code,
    'EOF',
  ].join('\n');
}

/** The file a step writes, or undefined when the step runs commands. */
export function stepFile(lesson: AgentLesson, step: AgentLabStep): AgentFile | undefined {
  return step.file === undefined ? undefined : lesson.files.find((file) => file.name === step.file);
}

/** Where a step runs: the label on its code block. */
export function stepPlace(step: AgentLabStep): string {
  if (step.secondTerminal === true) return 'WSL · terminal 2';
  if (step.cloud === true) return 'WSL · gcloud, your project';
  return 'WSL · bash';
}

/** The tick id of a lab step. Stable while the lesson keeps its step order. */
export function stepTick(index: number): string {
  return `step-${index + 1}`;
}

/** The tick ids of a mission: one per task, then the cleanup. */
export function missionTicks(station: AgentStation): { tasks: string[]; cleanup: string } {
  return {
    tasks: station.mission.tasks.map((_, index) => `task-${index + 1}`),
    cleanup: 'cleanup',
  };
}
