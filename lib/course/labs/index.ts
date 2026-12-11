/**
 * The Docker labs of the DE course: one hands-on lab per track, run on the
 * learner's own machine. Pure data and pure functions. The rules for writing
 * a lab are in `lib/course/README.md` > Docker labs.
 */

import { LAB as ai } from '@/lib/course/labs/ai';
import { LAB as architecture } from '@/lib/course/labs/architecture';
import { LAB as behavioral } from '@/lib/course/labs/behavioral';
import { LAB as cloud } from '@/lib/course/labs/cloud';
import { LAB as databases } from '@/lib/course/labs/databases';
import { LAB as dbt } from '@/lib/course/labs/dbt';
import { LAB as dsa } from '@/lib/course/labs/dsa';
import { LAB as governance } from '@/lib/course/labs/governance';
import { LAB as lakehouse } from '@/lib/course/labs/lakehouse';
import { LAB as modeling } from '@/lib/course/labs/modeling';
import { LAB as orchestration } from '@/lib/course/labs/orchestration';
import { LAB as playbook } from '@/lib/course/labs/playbook';
import { LAB as python } from '@/lib/course/labs/python';
import { LAB as quality } from '@/lib/course/labs/quality';
import { labFolder } from '@/lib/course/labs/shared';
import { LAB as snowflakeDatabricks } from '@/lib/course/labs/snowflake-databricks';
import { LAB as spark } from '@/lib/course/labs/spark';
import { LAB as sql } from '@/lib/course/labs/sql';
import { LAB as staff } from '@/lib/course/labs/staff';
import { LAB as streaming } from '@/lib/course/labs/streaming';
import { LAB as systemDesign } from '@/lib/course/labs/system-design';
import type { DockerLab, DockerLabFile, DockerLabStep } from '@/types/course';

export { composeProject, labFolder, verifyNothingLeft } from '@/lib/course/labs/shared';

/** Every lab. The page lists them in the study order of the tracks. */
export const DOCKER_LABS: readonly DockerLab[] = [
  playbook,
  databases,
  sql,
  python,
  dsa,
  modeling,
  spark,
  orchestration,
  dbt,
  streaming,
  lakehouse,
  snowflakeDatabricks,
  cloud,
  quality,
  governance,
  architecture,
  systemDesign,
  ai,
  behavioral,
  staff,
];

/** A lab is worth this much XP. Labs do not count toward loop readiness. */
export const DOCKER_LAB_XP = 100;

/** The progress id of a track's lab. Do not rename a track slug after release. */
export function dockerLabId(track: string): string {
  return `lab:${track}`;
}

export function getDockerLab(track: string): DockerLab | undefined {
  return DOCKER_LABS.find((lab) => lab.track === track);
}

/** The shell command that writes one lab file, making its folder first when it has one. */
export function writeFileCommand(file: DockerLabFile): string {
  const slash = file.name.lastIndexOf('/');
  const mkdir = slash > 0 ? `mkdir -p ${file.name.slice(0, slash)} && ` : '';
  return `${mkdir}cat > ${file.name} <<'EOF'\n${file.content}\nEOF`;
}

/** The first step of every lab: check Docker, make the folder, pull the images. */
export function setupStep(lab: DockerLab): DockerLabStep {
  const folder = labFolder(lab.track);
  const shell = [
    "docker version --format 'Docker Engine {{.Server.Version}}'",
    'docker compose version',
    `mkdir -p ${folder} && cd ${folder}`,
    ...lab.images.map((image) => `docker pull ${image.ref}`),
  ].join('\n');
  return {
    title: 'Check Docker and pull the images',
    body: `Open your WSL terminal (Ubuntu). Every command in this lab runs there, from the lab folder «${folder}». Keep the folder in your Linux home, not under «/mnt/c»: files on the Windows drive are slow inside containers and can get Windows line endings. The pulls download once and are reused by every later run.`,
    lessons: [],
    shell,
    check: `The first line prints «Docker Engine 27» or newer, and the second prints «Docker Compose version v2» or newer. Each pull ends with «Status: Downloaded newer image» or «Image is up to date». If the first line says «Cannot connect to the Docker daemon», start Docker Desktop (with WSL integration on for your distro), or run «sudo service docker start» if you installed Docker Engine inside WSL.`,
  };
}

/** The step that writes every lab file into the lab folder. */
export function filesStep(lab: DockerLab): DockerLabStep {
  const folder = labFolder(lab.track);
  return {
    title: 'Write the lab files',
    body: 'Everything the lab needs is below: the Compose file, any Dockerfile, the scripts and the sample data. Paste the whole block into the terminal. Each file is written with a quoted heredoc, so nothing in it is expanded by your shell. To look at a file later, run «cat» on it or open the folder in VS Code with «code .».',
    lessons: [],
    shell: [`cd ${folder}`, ...lab.files.map(writeFileCommand), 'find . -type f | sort'].join(
      '\n\n',
    ),
    check: `«find» lists ${lab.files.map((file) => `«./${file.name}»`).join(', ')}.`,
  };
}

/**
 * The same files as one script, for the download link: a learner can run it
 * instead of pasting the block. It stops at the first error.
 */
export function filesScript(lab: DockerLab): string {
  const folder = labFolder(lab.track).replace('~', '$HOME');
  return [
    '#!/usr/bin/env bash',
    `# Writes the files of the DE course lab "${lab.title}" into ${labFolder(lab.track)}.`,
    'set -euo pipefail',
    `mkdir -p "${folder}"`,
    `cd "${folder}"`,
    ...lab.files.map(writeFileCommand),
    `echo "Wrote ${lab.files.length} files into ${labFolder(lab.track)}"`,
    '',
  ].join('\n');
}

/** Every step the learner ticks, in order: setup, files, the lab steps, then cleanup. */
export interface DockerLabPlan {
  steps: readonly DockerLabStep[];
  cleanup: readonly DockerLabStep[];
}

export function dockerLabPlan(lab: DockerLab): DockerLabPlan {
  return { steps: [setupStep(lab), filesStep(lab), ...lab.steps], cleanup: lab.cleanup };
}

/** The tick ids of a lab's steps and cleanup steps, for the checklist state. */
export function dockerLabTicks(plan: DockerLabPlan): { steps: string[]; cleanup: string[] } {
  return {
    steps: plan.steps.map((_, index) => `step-${index + 1}`),
    cleanup: plan.cleanup.map((_, index) => `cleanup-${index + 1}`),
  };
}

/** The track's lessons that the lab practises, in the order the steps first use them. */
export function labLessons(lab: DockerLab): string[] {
  return [...new Set(lab.steps.flatMap((step) => step.lessons))];
}

/** How many steps break something on purpose. */
export function breakSteps(lab: DockerLab): number {
  return lab.steps.filter((step) => step.kind === 'break').length;
}

/** "1 break-it step" or "3 break-it steps", for a lab card. */
export function breakStepsLabel(lab: DockerLab): string {
  const count = breakSteps(lab);
  return `${count} break-it ${count === 1 ? 'step' : 'steps'}`;
}
