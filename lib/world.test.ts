import { afterEach, describe, expect, it } from 'vitest';

import { isWorld, WORLD_INIT_SCRIPT, worldForPath, WORLDS } from './world';

describe('worldForPath', () => {
  it('reads the world from the first part of the path', () => {
    expect(worldForPath('/de')).toBe('de');
    expect(worldForPath('/de/tracks/sql')).toBe('de');
    expect(worldForPath('/gcp/lines/design')).toBe('gcp');
    expect(worldForPath('/gcp-architect/case-studies/ehr-healthcare')).toBe('gcp-architect');
    expect(worldForPath('/k8s/ports')).toBe('k8s');
    expect(worldForPath('/spotlight/studio/mic')).toBe('spotlight');
    expect(worldForPath('/agents/stations')).toBe('agents');
  });

  it('keeps the hub, the profile and the design page on the campus', () => {
    expect(worldForPath('/')).toBeNull();
    expect(worldForPath('/profile')).toBeNull();
    expect(worldForPath('/notes')).toBeNull();
    expect(worldForPath('/design')).toBeNull();
  });

  it('knows only the listed worlds', () => {
    expect(isWorld('de')).toBe(true);
    expect(isWorld('gcp-architect')).toBe(true);
    expect(isWorld('profile')).toBe(false);
  });
});

describe('WORLD_INIT_SCRIPT', () => {
  const root = document.documentElement;

  afterEach(() => {
    root.removeAttribute('data-world');
    window.history.replaceState(null, '', '/');
  });

  it.each([...WORLDS.map((world) => `/${world}/x`), '/', '/profile', '/gcp-architects'])(
    'agrees with worldForPath on %s',
    (path) => {
      window.history.replaceState(null, '', path);
      new Function(WORLD_INIT_SCRIPT)();
      expect(root.getAttribute('data-world')).toBe(worldForPath(path));
    },
  );

  it('lists the same worlds as WORLDS', () => {
    expect(WORLD_INIT_SCRIPT).toContain(WORLDS.map((world) => `'${world}'`).join(','));
  });
});
