import { describe, expect, it } from 'vitest';

import { labPlan, setupStep } from '@/lib/course/gcp/labs';
import { parseMarkdown } from '@/lib/course/markdown';
import { LAB_XP, labId } from '@/lib/course/metro';

import { PCA } from './catalog';

/** Names a lab's shell code reads as `$NAME`, which something must set first. */
function readVars(code: string): string[] {
  return [...code.matchAll(/\$([A-Z][A-Z0-9_]*)/g)].map((match) => match[1] ?? '');
}

/** Names the shell code sets itself, with `export NAME=` or `NAME=`. */
function setVars(code: string): string[] {
  return [...code.matchAll(/(?:^|\s)(?:export\s+)?([A-Z][A-Z0-9_]*)=/gm)].map(
    (match) => match[1] ?? '',
  );
}

describe('the PCA labs', () => {
  it('has exactly one lab for every station, in study order', () => {
    expect(PCA.labs.map((lab) => lab.station)).toEqual(
      PCA.allStations().map((ref) => ref.station.slug),
    );
  });

  for (const ref of PCA.allStations()) {
    const lab = PCA.getLab(ref.station.slug);

    describe(`lab ${ref.station.code}`, () => {
      it('exists', () => {
        expect(lab).toBeDefined();
      });
      if (lab === undefined) return;

      it('practises every concept of its station', () => {
        const practised = new Set(lab.steps.flatMap((step) => step.concepts));
        const all = ref.station.concepts.map((_, index) => index + 1);
        expect(all.filter((number) => !practised.has(number))).toEqual([]);
        expect([...practised].filter((number) => !all.includes(number))).toEqual([]);
      });

      it('ends with a cleanup and a way to prove nothing is left', () => {
        expect(lab.cleanup.length).toBeGreaterThan(0);
        expect(lab.cleanup.every((step) => step.concepts.length === 0)).toBe(true);
        expect(lab.verify).toMatch(/left/);
        expect(lab.verifyConsole).toMatch(/^1\. /);
      });

      it('gives every step a way to do it, and a console path and result for every command', () => {
        const plan = labPlan(lab);
        for (const step of lab.steps) {
          const doable = step.console ?? step.shell ?? step.sql;
          expect(doable !== undefined || step.check !== undefined, step.title).toBe(true);
        }
        for (const step of [...plan.steps, ...plan.cleanup]) {
          if ((step.shell ?? step.sql) !== undefined)
            expect(step.console, step.title).toBeDefined();
          if (step.console !== undefined) expect(step.see, step.title).toBeDefined();
        }
        expect(lab.cleanup.filter((step) => step.console === undefined)).toEqual([]);
      });

      it('names every resource with its lab prefix', () => {
        const prefix = `pca${ref.station.code.replace('.', '')}`;
        expect(lab.creates.some((item) => item.includes(prefix))).toBe(true);
        expect(lab.verify).toContain(prefix);
      });

      it('sets every shell variable before it reads it', () => {
        const setup = setupStep(lab).shell ?? '';
        const code = [...lab.steps, ...lab.cleanup].map((step) => step.shell ?? '').join('\n');
        const known = new Set([...setVars(setup), ...setVars(code), 'HOME']);
        const unknown = readVars(`${code}\n${lab.verify}`).filter((name) => !known.has(name));
        expect([...new Set(unknown)]).toEqual([]);
      });

      it('has sample files with safe, unique names', () => {
        const names = lab.files.map((file) => file.name);
        expect(new Set(names).size).toBe(names.length);
        for (const file of lab.files) {
          expect(file.name).toMatch(/^[A-Za-z0-9._-]+$/);
          expect(file.content.split('\n')).not.toContain('EOF');
        }
      });

      it('writes its prose in the course dialect', () => {
        const prose = [...lab.steps, ...lab.cleanup].flatMap((step) => [
          step.body,
          step.console ?? '',
          step.check ?? '',
          step.see ?? '',
        ]);
        for (const text of [...prose, lab.cost, lab.verifyConsole]) {
          expect(() => parseMarkdown(text)).not.toThrow();
          expect(text).not.toContain('`');
        }
      });
    });
  }

  it('values a lab at LAB_XP and refuses unknown ids', () => {
    expect(PCA.xpForItem(labId('storage-systems'))).toBe(LAB_XP);
    expect(PCA.isKnownItem('lab:no-such-station')).toBe(false);
  });
});
