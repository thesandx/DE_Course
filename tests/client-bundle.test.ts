// @vitest-environment node
/**
 * Course text stays on the server. A Client Component, and everything it
 * imports, is sent to the phone. The course catalogues hold the text of every
 * lesson, so one import of a catalogue from client code puts megabytes of
 * JavaScript on every page that uses that component.
 *
 * This happened twice: the highlighter imported a regular expression from
 * `lib/notes/targets.ts`, and `DifficultyTag` imported three words from
 * `lib/course/catalog.ts`. Each lesson page then sent about 1.1 MB (gzip) of
 * course text. The check walks the static imports of every `'use client'`
 * file and fails when one reaches a catalogue.
 *
 * Fix a failure by moving the small value the component needs into its own
 * module (see `lib/course/difficulty.ts`), or by passing it as a prop from a
 * Server Component. Type-only imports are erased at build time and are allowed.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');

const rel = (path: string): string => relative(ROOT, path).split(sep).join('/');

function walk(dir: string, match: (path: string) => boolean): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path, match);
    return match(path) ? [path] : [];
  });
}

/** Modules that hold whole courses. Client code must never reach one. */
const FORBIDDEN: readonly RegExp[] = [
  /^lib\/course\/catalog\.ts$/,
  /^lib\/course\/tracks\//,
  /^lib\/course\/runnables\//,
  /^lib\/course\/labs\//,
  /^lib\/course\/(gcp|gcp-architect|k8s|spotlight|agents)\/catalog\.ts$/,
  /^lib\/course\/(gcp|gcp-architect)\/(lines|questions|case-studies|labs)\b/,
  /^lib\/course\/k8s\/ports\//,
  /^lib\/course\/spotlight\/acts\//,
  /^lib\/course\/agents\/stations\//,
  /^lib\/notes\/targets\.ts$/,
  /^lib\/course\/search-index\.ts$/,
];

function resolveImport(spec: string, from: string): string | undefined {
  let base: string;
  if (spec.startsWith('@/')) base = join(ROOT, spec.slice(2));
  else if (spec.startsWith('.')) base = resolve(dirname(from), spec);
  else return undefined;
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ];
  return candidates.find((path) => existsSync(path) && statSync(path).isFile());
}

/** Static value imports and re-exports. `import type` and `export type` are skipped. */
const IMPORT = /^(?:import|export)\s+(?!type\b)[^;]*?\bfrom\s+'([^']+)'/gms;

function imports(file: string): string[] {
  const source = readFileSync(file, 'utf8');
  return [...source.matchAll(IMPORT)].flatMap((match) => {
    const spec = match[1];
    const path = spec === undefined ? undefined : resolveImport(spec, file);
    return path === undefined ? [] : [path];
  });
}

/** The import chain from `entry` to the first forbidden module, or undefined. */
function leak(entry: string): string[] | undefined {
  const parent = new Map<string, string | undefined>([[entry, undefined]]);
  const queue = [entry];
  while (queue.length > 0) {
    const current = queue.shift();
    if (current === undefined) break;
    for (const next of imports(current)) {
      if (parent.has(next)) continue;
      parent.set(next, current);
      if (FORBIDDEN.some((pattern) => pattern.test(rel(next)))) {
        const chain: string[] = [];
        for (let at: string | undefined = next; at !== undefined; at = parent.get(at)) {
          chain.unshift(rel(at));
        }
        return chain;
      }
      queue.push(next);
    }
  }
  return undefined;
}

const CLIENT_FILES = ['app', 'components', 'hooks']
  .flatMap((dir) =>
    walk(join(ROOT, dir), (path) => /\.tsx?$/.test(path) && !/\.test\.tsx?$/.test(path)),
  )
  .filter((path) => /^['"]use client['"]/.test(readFileSync(path, 'utf8').trimStart()));

describe('client bundle', () => {
  it('finds the client components it checks', () => {
    expect(CLIENT_FILES.length).toBeGreaterThan(20);
  });

  it('never imports a course catalogue from client code', () => {
    const leaks = CLIENT_FILES.flatMap((file) => {
      const chain = leak(file);
      return chain === undefined ? [] : [chain.join(' -> ')];
    });
    expect(leaks).toEqual([]);
  });

  it('catches a client file that imports a catalogue', () => {
    // A known server module that reaches the catalogue proves the walk works.
    const chain = leak(join(ROOT, 'lib/course/hub.ts'));
    expect(chain?.at(-1)).toMatch(/^lib\/course\//);
  });
});
