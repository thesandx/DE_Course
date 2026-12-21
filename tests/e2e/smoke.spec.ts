import { expect, test } from '@playwright/test';

/**
 * Smoke tests: the built app serves, and keeps its site-wide promises.
 *
 * Assertions are about structure, not copy, so they survive the home page
 * being replaced. They need no cloud account: nothing here reads Firestore or
 * Cloud Storage, and sign-in is unconfigured, which is the fail-closed state.
 */

test('the home page renders with a title and exactly one h1', async ({ page }) => {
  const response = await page.goto('/');

  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(/\S/);
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('main')).toBeVisible();
});

test('the page never scrolls sideways', async ({ page }) => {
  for (const path of ['/', '/design', '/sign-in']) {
    await page.goto(path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0);
  }
});

test('an unknown URL answers 404 with the not-found page', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist');

  expect(response?.status()).toBe(404);
  await expect(page.locator('h1')).toHaveCount(1);
});

test('every response carries the security headers', async ({ request }) => {
  const response = await request.get('/');
  const headers = response.headers();

  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  // The Spotlight studio may ask for the camera and the microphone; nothing else may.
  expect(headers['permissions-policy']).toBe(
    'camera=(self), microphone=(self), geolocation=(), browsing-topics=()',
  );
  expect(headers['x-powered-by']).toBeUndefined();
});

test('the health endpoint answers ok and is never cached', async ({ request }) => {
  const response = await request.get('/api/health');

  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toContain('no-store');
  expect(await response.json()).toMatchObject({ status: 'ok' });
});

test('a write without a session is refused with 401', async ({ request }) => {
  const response = await request.patch('/api/profile', { data: { displayName: 'Mallory' } });

  expect(response.status()).toBe(401);
  expect(await response.json()).toMatchObject({ error: 'unauthenticated' });
});

test('course pages send a signed-out visitor to sign in', async ({ page }) => {
  for (const path of [
    '/de/tracks',
    '/de/problems',
    '/de/tracks/sql/window-functions',
    '/de/companies/uber',
    '/gcp/lines',
    '/gcp/practice/mock',
    '/k8s/ports',
    '/k8s/ports/workloads/deployments',
    '/k8s/practice/dojo',
    '/spotlight/acts',
    '/spotlight/acts/voice/pace-and-pause',
    '/spotlight/studio/mic',
    '/gcp-architect',
    '/gcp-architect/lines/security/security-design',
    '/gcp-architect/case-studies/cymbal-retail',
    '/gcp-architect/practice/mock',
    '/agents',
    '/agents/stations/tools',
    '/agents/practice/dojo',
  ]) {
    await page.goto(path);
    await expect(page, `redirect from ${path}`).toHaveURL(/\/sign-in\?next=/);
  }
});

test('the Spotlight coach refuses a caller without a session', async ({ request }) => {
  const response = await request.post('/api/spotlight/coach', {
    data: {
      mode: 'guest',
      guest: 0,
      turns: [{ who: 'host', text: 'Hello?' }],
      model: 'deepseek/deepseek-v4.1-flash-1214',
    },
  });

  expect(response.status()).toBe(401);
});

test('Mic Lab takes are private: no session, no list, no save, no recording', async ({
  request,
}) => {
  const take = '/api/spotlight/takes/AbCdEfGhIjKlMnOpQrSt';
  expect((await request.get('/api/spotlight/takes')).status()).toBe(401);
  expect((await request.post('/api/spotlight/takes', { data: {} })).status()).toBe(401);
  expect((await request.get(`${take}/video`, { maxRedirects: 0 })).status()).toBe(401);
  expect((await request.get(`${take}/audio`, { maxRedirects: 0 })).status()).toBe(401);
  const sound = await request.put(`${take}/audio`, {
    headers: { 'content-type': 'audio/webm' },
    data: Buffer.from([0x1a, 0x45, 0xdf, 0xa3]),
  });
  expect(sound.status()).toBe(401);
  // Speech-to-text costs money: no session, no call.
  expect((await request.post(`${take}/transcribe`)).status()).toBe(401);
});

test('saving progress without a session is refused with 401', async ({ request }) => {
  const response = await request.post('/api/progress', {
    data: { course: 'de', itemId: 'problem:not-in-null-trap', done: true },
  });

  expect(response.status()).toBe(401);
});

test('the old single-course paths move permanently to the DE course', async ({ request }) => {
  for (const [from, to] of [
    ['/tracks', '/de/tracks'],
    ['/problems/latest-trip-status', '/de/problems/latest-trip-status'],
    ['/companies/uber', '/de/companies/uber'],
  ] as const) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status(), `status for ${from}`).toBe(308);
    expect(response.headers()['location'], `target for ${from}`).toBe(to);
  }
});

test('joining a course without a session is refused with 401', async ({ request }) => {
  const response = await request.post('/api/enrollments', { data: { course: 'gcp' } });

  expect(response.status()).toBe(401);
});
