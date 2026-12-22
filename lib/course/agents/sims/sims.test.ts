import { describe, expect, it } from 'vitest';

import { isTurnDone, nextEvent, startTurn, turnCounts, turnEvents } from './loop';
import { runRefund } from './refund';
import { backoffDelay, runRetry } from './retry';
import { MESSAGES, sendMessage, startRouter } from './router';
import { isVisible, SCOPE_KEYS, scopeVerdict } from './scopes';
import { runShield } from './shield';
import { addExtra, dropMenu, EXPECTED, judge, matches, swapOrder } from './trajectory';

describe('the agent loop', () => {
  it('needs two model calls and one tool call for a question about the menu', () => {
    let turn = startTurn('allergen', false);
    expect(turnCounts(turn)).toEqual({ model: 0, tool: 0, events: 0 });
    for (let i = 0; i < 20; i += 1) turn = nextEvent(turn);
    expect(isTurnDone(turn)).toBe(true);
    expect(turnCounts(turn)).toEqual({ model: 2, tool: 1, events: 4 });
  });

  it('answers a greeting with one model call and no tool', () => {
    const events = turnEvents(startTurn('hello', true));
    expect(events.map((event) => event.kind)).toEqual(['user', 'model', 'answer']);
  });

  it('apologises when the back office is down', () => {
    const events = turnEvents(startTurn('table', true));
    expect(events.find((event) => event.kind === 'tool')?.detail).toContain('"error"');
    expect(events.at(-1)?.detail).toMatch(/can't check tables/);
  });
});

describe('routing by description', () => {
  it('sends every message to the right desk with specific descriptions', () => {
    const end = MESSAGES.reduce(sendMessage, startRouter('specific'));
    expect(end).toMatchObject({ right: MESSAGES.length, total: MESSAGES.length });
    expect(end.log.every((entry) => !entry.guessed)).toBe(true);
  });

  it('keeps the guest at the desk that can answer', () => {
    const [first, , , wine] = MESSAGES;
    if (first === undefined || wine === undefined) throw new Error('no messages');
    const state = sendMessage(sendMessage(startRouter('specific'), first), wine);
    expect(state.log[0]?.path).toBe('kitchen answers, no transfer');
  });

  it('guesses with vague descriptions, and the same seed gives the same guesses', () => {
    const run = () => MESSAGES.reduce(sendMessage, startRouter('vague'));
    expect(run()).toEqual(run());
    expect(run().log.every((entry) => entry.guessed)).toBe(true);
    expect(run().right).toBeLessThan(MESSAGES.length);
  });
});

describe('state scopes', () => {
  const visible = (view: Parameters<typeof isVisible>[1]) =>
    SCOPE_KEYS.filter(({ key }) => isVisible(key, view)).map(({ key }) => key);

  it('narrows what each reader sees', () => {
    expect(visible('same-turn')).toHaveLength(4);
    expect(visible('next-turn')).toEqual(['party_size', 'user:guest_name', 'app:specials']);
    expect(visible('new-session')).toEqual(['user:guest_name', 'app:specials']);
    expect(visible('other-user')).toEqual(['app:specials']);
  });

  it('asks for a key before it explains', () => {
    expect(scopeVerdict([], 'same-turn').headline).toBe('Nothing written');
    expect(scopeVerdict(['party_size'], 'other-user').headline).toBe('Another guest');
  });
});

describe('the refund path', () => {
  it('pays a small refund after a yes, and nothing after a no', () => {
    const setup = { amount: 15, rule: true, guard: true };
    expect(runRefund({ ...setup, confirms: true })).toMatchObject({ paid: 15, tone: 'ok' });
    expect(runRefund({ ...setup, confirms: false })).toMatchObject({ paid: 0, tone: 'ok' });
  });

  it('never reaches the guard when the model obeys the instruction', () => {
    const run = runRefund({ amount: 40, rule: true, guard: true, confirms: true });
    expect(run.paid).toBe(25);
    expect(run.text).toMatch(/never tested/);
  });

  it('blocks £40 with the guard, and pays it with both layers off', () => {
    const setup = { amount: 40, rule: false, confirms: true };
    expect(runRefund({ ...setup, guard: true })).toMatchObject({ paid: 0, headline: 'Blocked' });
    expect(runRefund({ ...setup, guard: false })).toMatchObject({ paid: 40, tone: 'no' });
  });
});

describe('the shield', () => {
  it('lets the poison in, blocks everything, or drops one item', () => {
    expect(runShield('off').kept).toContain('R3');
    expect(runShield('block').kept).toEqual([]);
    expect(runShield('drop').kept).toEqual(['R1', 'R2', 'R4']);
    expect(runShield('drop').response).toContain('shield_note');
  });
});

describe('429 and backoff', () => {
  const setup = { attempts: 5, initialDelay: 2, maxDelay: 30, busy: 60 };

  it('doubles the wait up to the maximum', () => {
    expect([1, 2, 3, 4, 5, 6].map((n) => backoffDelay(setup, n))).toEqual([2, 4, 8, 16, 30, 30]);
  });

  it('answers at once when the model is free, and gives up when it never is', () => {
    expect(runRetry({ ...setup, busy: 0 }, 7)).toMatchObject({ ok: true, waited: 1.5, tone: 'ok' });
    const busy = runRetry({ ...setup, busy: 100 }, 7);
    expect(busy).toMatchObject({ ok: false, tone: 'no' });
    expect(busy.attempts).toHaveLength(5);
  });

  it('gives a slow success its own verdict', () => {
    const runs = Array.from({ length: 60 }, (_, seed) => runRetry({ ...setup, busy: 80 }, seed));
    expect(runs.some((run) => run.headline === 'Slow success')).toBe(true);
    for (const run of runs) expect(run.ok).toBe(run.attempts.at(-1)?.ok);
  });
});

describe('trajectory matching', () => {
  it('allows an extra call unless the match is exact', () => {
    const actual = addExtra(EXPECTED);
    expect(addExtra(actual)).toBe(actual);
    expect(judge('EXACT', actual)).toMatchObject({ pass: false });
    expect(judge('IN_ORDER', actual)).toMatchObject({ pass: true });
  });

  it('checks the order unless any order is fine', () => {
    const actual = swapOrder(EXPECTED);
    expect(judge('IN_ORDER', actual).pass).toBe(false);
    expect(judge('ANY_ORDER', actual).pass).toBe(true);
    expect(judge('EXACT', EXPECTED).pass).toBe(true);
    expect(judge('IN_ORDER', EXPECTED).text).toMatch(/in order/);
  });

  it('fails every match when the menu was never read', () => {
    const actual = dropMenu(EXPECTED);
    expect(swapOrder(actual)).toBe(actual);
    for (const type of ['EXACT', 'IN_ORDER', 'ANY_ORDER'] as const) {
      expect(judge(type, actual).text).toMatch(/never ran/);
    }
  });

  it('passes any run in order when no tool is expected', () => {
    expect(matches('IN_ORDER', [], ['refund_order'])).toBe(true);
    expect(matches('EXACT', [], ['refund_order'])).toBe(false);
  });
});
