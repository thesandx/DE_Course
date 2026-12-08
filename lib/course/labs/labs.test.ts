import { describe, expect, it } from 'vitest';

import { getLesson, isKnownItem, TRACKS, xpForItem } from '@/lib/course/catalog';
import {
  breakSteps,
  breakStepsLabel,
  composeProject,
  DOCKER_LAB_XP,
  DOCKER_LABS,
  dockerLabId,
  dockerLabPlan,
  dockerLabTicks,
  filesScript,
  filesStep,
  getDockerLab,
  labFolder,
  labLessons,
  setupStep,
  verifyNothingLeft,
  writeFileCommand,
} from '@/lib/course/labs';
import { parseMarkdown } from '@/lib/course/markdown';
import type { DockerLab } from '@/types/course';

/** Every text the page renders as course Markdown. */
function prose(lab: DockerLab): string[] {
  const steps = [...lab.steps, ...lab.cleanup].flatMap((step) => [
    step.body,
    step.check ?? '',
    step.ui ?? '',
    step.predict ?? '',
  ]);
  return [lab.scenario, lab.standIn ?? '', ...steps];
}

/** The images that the lab's files run or build from, without the ones the lab builds. */
function imagesInFiles(lab: DockerLab): string[] {
  const refs = lab.files.flatMap((file) => {
    const pattern = file.name.endsWith('Dockerfile')
      ? /^FROM\s+(\S+)/gm
      : file.name.endsWith('.yaml')
        ? /^\s*image:\s+(\S+)/gm
        : undefined;
    return pattern === undefined
      ? []
      : [...file.content.matchAll(pattern)].map((match) => match[1] ?? '');
  });
  return [...new Set(refs.filter((ref) => !ref.startsWith(composeProject(lab.track))))];
}

describe('the Docker labs', () => {
  it('has exactly one lab for every track, in study order', () => {
    expect(DOCKER_LABS.map((lab) => lab.track)).toEqual(TRACKS.map((track) => track.slug));
  });

  it('gives every browser page its own port in the 18xxx range', () => {
    const ports = DOCKER_LABS.flatMap((lab) => lab.ports.map((port) => port.port));
    expect(new Set(ports).size).toBe(ports.length);
    for (const port of ports) {
      expect(port).toBeGreaterThanOrEqual(18_000);
      expect(port).toBeLessThan(19_000);
    }
  });

  for (const lab of DOCKER_LABS) {
    describe(`lab ${lab.track}`, () => {
      it('practises lessons that exist in its track', () => {
        // Only the first step may be plain setup, with no lesson of its own.
        for (const step of lab.steps.slice(1)) {
          expect(step.lessons.length, step.title).toBeGreaterThan(0);
        }
        expect(labLessons(lab).length).toBeGreaterThanOrEqual(3);
        for (const step of lab.steps) {
          for (const slug of step.lessons) {
            expect(getLesson(lab.track, slug), `${step.title}: ${slug}`).toBeDefined();
          }
        }
      });

      it('breaks something on purpose at least once', () => {
        expect(breakSteps(lab)).toBeGreaterThan(0);
      });

      it('gives every step commands and the output to expect', () => {
        for (const step of [...lab.steps, ...lab.cleanup]) {
          expect(step.shell, step.title).toBeTruthy();
          expect(step.check, step.title).toBeTruthy();
        }
      });

      it('is finished: no placeholder is left', () => {
        expect(JSON.stringify(lab)).not.toContain('TODO');
        expect(lab.title.length).toBeGreaterThan(10);
        expect(lab.minutes).toBeGreaterThan(0);
        expect(lab.memoryGb).toBeGreaterThan(0);
      });

      it('pins every image to a fixed tag and lists every image it uses', () => {
        for (const image of lab.images) {
          expect(image.ref).toMatch(/^[a-z0-9./_-]+:[A-Za-z0-9._-]+$/);
          expect(image.ref.endsWith(':latest')).toBe(false);
        }
        const listed = lab.images.map((image) => image.ref);
        expect(imagesInFiles(lab).filter((ref) => !listed.includes(ref))).toEqual([]);
      });

      it('runs as its own Compose project', () => {
        const compose = lab.files.find((file) => file.name === 'compose.yaml');
        expect(compose?.content.startsWith(`name: ${composeProject(lab.track)}\n`)).toBe(true);
      });

      it('has files with safe, unique names that a heredoc can write', () => {
        const names = lab.files.map((file) => file.name);
        expect(new Set(names).size).toBe(names.length);
        for (const file of lab.files) {
          expect(file.name).toMatch(/^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/);
          expect(file.content.split('\n')).not.toContain('EOF');
        }
      });

      it('cleans up from the lab folder and proves nothing is left', () => {
        expect(lab.cleanup.length).toBeGreaterThan(0);
        expect(lab.cleanup.every((step) => step.lessons.length === 0)).toBe(true);
        const shell = lab.cleanup.map((step) => step.shell ?? '').join('\n');
        expect(shell).toContain(`cd ${labFolder(lab.track)}`);
        expect(shell).toMatch(/docker compose .*down/);
        expect(lab.verify).toBe(verifyNothingLeft(lab.track));
      });

      it('writes its prose in the course dialect', () => {
        for (const text of prose(lab)) {
          expect(() => parseMarkdown(text)).not.toThrow();
          expect(text).not.toContain('`');
        }
      });
    });
  }
});

describe('Docker lab rules', () => {
  it('values a lab at DOCKER_LAB_XP and refuses unknown ids', () => {
    expect(xpForItem(dockerLabId('sql'))).toBe(DOCKER_LAB_XP);
    expect(isKnownItem(dockerLabId('sql'))).toBe(true);
    expect(isKnownItem('lab:no-such-track')).toBe(false);
    expect(isKnownItem('lab:sql:extra')).toBe(false);
  });

  it('counts the break-it steps in words', () => {
    const lab = getDockerLab('ai');
    if (lab === undefined) throw new Error('missing lab');
    expect(breakStepsLabel(lab)).toBe('4 break-it steps');
    expect(breakStepsLabel({ ...lab, steps: lab.steps.slice(0, 4) })).toBe('1 break-it step');
  });

  it('finds a lab by its track', () => {
    expect(getDockerLab('ai')?.track).toBe('ai');
    expect(getDockerLab('no-such-track')).toBeUndefined();
  });

  it('starts each plan with the setup and the files, then the lab steps', () => {
    const lab = getDockerLab('ai');
    if (lab === undefined) throw new Error('missing lab');
    const plan = dockerLabPlan(lab);
    expect(plan.steps).toHaveLength(lab.steps.length + 2);
    expect(plan.steps[0]?.shell).toContain('docker pull pgvector/pgvector:1.0.0-pg18');
    expect(plan.steps[0]?.shell).toContain('mkdir -p ~/de-labs/ai && cd ~/de-labs/ai');
    expect(plan.steps[1]).toEqual(filesStep(lab));
    expect(plan.steps[1]?.check).toContain('«./compose.yaml»');
    expect(dockerLabTicks(plan).steps[0]).toBe('step-1');
    expect(dockerLabTicks(plan).cleanup).toEqual(['cleanup-1']);
    expect(setupStep(lab).lessons).toEqual([]);
  });

  it('lists the lessons a lab practises once each, in step order', () => {
    const lab = getDockerLab('ai');
    if (lab === undefined) throw new Error('missing lab');
    const lessons = labLessons(lab);
    expect(new Set(lessons).size).toBe(lessons.length);
    expect(lessons[0]).toBe(lab.steps[0]?.lessons[0]);
  });

  it('writes a file with a quoted heredoc, making its folder first', () => {
    expect(writeFileCommand({ name: 'a.csv', about: '', content: 'x,$HOME' })).toBe(
      "cat > a.csv <<'EOF'\nx,$HOME\nEOF",
    );
    expect(writeFileCommand({ name: 'dags/a.py', about: '', content: 'x' })).toBe(
      "mkdir -p dags && cat > dags/a.py <<'EOF'\nx\nEOF",
    );
  });

  it('builds a download script that stops at the first error', () => {
    const lab = getDockerLab('sql');
    if (lab === undefined) throw new Error('missing lab');
    const script = filesScript(lab);
    expect(script.startsWith('#!/usr/bin/env bash\n')).toBe(true);
    expect(script).toContain('set -euo pipefail');
    expect(script).toContain('cd "$HOME/de-labs/sql"');
    expect(script).toContain(`Wrote ${lab.files.length} files`);
  });
});
