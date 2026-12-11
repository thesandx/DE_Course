import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { CourseDiagram, DiagramBox } from '@/types/gcp';

import { CASE_STUDIES, PCA } from './catalog';
import { DIAGRAMS } from './diagrams';

const all: CourseDiagram[] = [
  ...Object.values(DIAGRAMS).flat(),
  ...CASE_STUDIES.map((study) => study.diagram),
];

/** Every box a diagram draws. */
function boxes(diagram: CourseDiagram): DiagramBox[] {
  switch (diagram.kind) {
    case 'flow':
      return [...diagram.steps, ...(diagram.fork?.boxes ?? [])];
    case 'decision':
      return [...diagram.questions.map((question) => question.yes), diagram.otherwise];
    case 'layers':
      return [...diagram.layers];
    case 'spectrum':
      return [...diagram.stops];
    case 'compare':
      return [...diagram.columns];
    case 'hub':
      return [diagram.center, ...diagram.spokes];
    case 'boundary':
      return [...diagram.inside.boxes, ...diagram.outside];
    default:
      return [];
  }
}

/** The text a diagram shows, enough to catch markers that break the page. */
function texts(diagram: CourseDiagram): string[] {
  const base = [diagram.title, diagram.caption, diagram.scenario ?? '', ...(diagram.walk ?? [])];
  const boxText = boxes(diagram).flatMap((box) => [
    box.label,
    box.note ?? '',
    ...(box.chips ?? []),
  ]);
  const extra =
    diagram.kind === 'pairs'
      ? [diagram.left, diagram.right, ...diagram.pairs.flat()]
      : diagram.kind === 'timeline'
        ? diagram.lanes.flatMap((lane) => [
            lane.label,
            ...(lane.spans ?? []).map((s) => s.label ?? ''),
          ])
        : diagram.kind === 'decision'
          ? diagram.questions.map((question) => question.ask)
          : diagram.kind === 'flow'
            ? [...(diagram.edges ?? []), diagram.fork?.label ?? '']
            : [];
  return [...base, ...boxText, ...extra];
}

describe('PCA concept diagrams', () => {
  it('gives every concept of every station exactly one diagram', () => {
    for (const { station } of PCA.allStations()) {
      station.concepts.forEach((concept, index) => {
        expect(
          PCA.conceptDiagrams(station.slug, index + 1),
          `${station.slug}: ${concept.title}`,
        ).toHaveLength(1);
      });
    }
  });

  it('keys diagrams by real stations and real concept numbers', () => {
    const stations = new Map(PCA.allStations().map(({ station }) => [station.slug, station]));
    for (const [slug, diagrams] of Object.entries(DIAGRAMS)) {
      const station = stations.get(slug);
      expect(station, slug).toBeDefined();
      for (const diagram of diagrams) {
        expect(diagram.concept).toBeGreaterThanOrEqual(1);
        expect(diagram.concept).toBeLessThanOrEqual(station?.concepts.length ?? 0);
      }
    }
  });

  it('keeps every diagram complete and small enough for a phone', () => {
    for (const diagram of all) {
      const name = diagram.title;
      expect(diagram.title.length, name).toBeLessThanOrEqual(60);
      expect(diagram.caption.length, name).toBeGreaterThan(20);
      if (diagram.kind === 'flow') {
        expect(diagram.steps.length + (diagram.fork === undefined ? 0 : 1), name).toBeGreaterThan(
          1,
        );
        expect(diagram.steps.length, name).toBeLessThanOrEqual(6);
        expect((diagram.edges ?? []).length, name).toBeLessThan(diagram.steps.length);
      }
      if (diagram.kind === 'decision') expect(diagram.questions.length, name).toBeGreaterThan(1);
      if (diagram.kind === 'spectrum') expect(diagram.stops.length, name).toBeLessThanOrEqual(5);
      if (diagram.kind === 'compare') expect(diagram.columns.length, name).toBeLessThanOrEqual(4);
      if (diagram.kind === 'timeline') {
        for (const span of diagram.lanes.flatMap((lane) => lane.spans ?? [])) {
          expect(span.start, name).toBeGreaterThanOrEqual(0);
          expect(span.end, name).toBeLessThanOrEqual(100);
          expect(span.end, name).toBeGreaterThan(span.start);
        }
      }
    }
  });

  it('uses no backticks, template markers or duplicate labels', () => {
    for (const diagram of all) {
      for (const text of texts(diagram)) expect(text, diagram.title).not.toMatch(/`|\$\{/);
      const labels = boxes(diagram)
        .filter((box) => diagram.kind !== 'flow' || diagram.fork?.boxes.includes(box))
        .map((box) => box.label);
      expect(new Set(labels).size, diagram.title).toBe(labels.length);
    }
  });

  it('tells the full story: a scenario, a numbered walk-through, and real icons', () => {
    for (const diagram of all) {
      const name = diagram.title;
      expect(diagram.scenario?.length ?? 0, name).toBeGreaterThan(60);
      const walk = diagram.walk ?? [];
      expect(walk.length, name).toBeGreaterThanOrEqual(2);
      for (const line of walk) expect(line.length, name).toBeGreaterThan(20);
      for (const box of boxes(diagram)) {
        if (box.n !== undefined)
          expect(box.n, `${name}: ${box.label}`).toBeLessThanOrEqual(walk.length);
        if (box.icon !== undefined) {
          expect(
            existsSync(join(process.cwd(), 'public', 'gcp', 'icons', `${box.icon}.svg`)),
            `${name}: ${box.icon}`,
          ).toBe(true);
        }
      }
      if (diagram.kind === 'pairs') {
        for (const pair of diagram.pairs) {
          const icon = pair[2];
          if (icon !== undefined) {
            expect(
              existsSync(join(process.cwd(), 'public', 'gcp', 'icons', `${icon}.svg`)),
              icon,
            ).toBe(true);
          }
        }
      }
    }
  });
});
