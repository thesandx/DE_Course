/**
 * The trajectory simulator: the tools an eval case expects against the tools
 * Basil called, under each match type of `adk eval`. Pure.
 */

export type MatchType = 'EXACT' | 'IN_ORDER' | 'ANY_ORDER';

export const EXPECTED: readonly string[] = ['transfer_to_agent', 'get_menu'];
export const EXTRA_TOOL = 'preload_memory';

/** True when the called tools pass the match type. */
export function matches(
  type: MatchType,
  expected: readonly string[],
  actual: readonly string[],
): boolean {
  if (type === 'EXACT') {
    return actual.length === expected.length && actual.every((tool, i) => tool === expected[i]);
  }
  if (type === 'ANY_ORDER') return expected.every((tool) => actual.includes(tool));
  let found = 0;
  for (const tool of actual) if (tool === expected[found]) found += 1;
  return found === expected.length;
}

export function addExtra(actual: readonly string[]): readonly string[] {
  return actual.includes(EXTRA_TOOL) ? actual : [EXTRA_TOOL, ...actual];
}

export function dropMenu(actual: readonly string[]): readonly string[] {
  return actual.filter((tool) => tool !== 'get_menu');
}

/** Swaps the two expected tools, when both are there. */
export function swapOrder(actual: readonly string[]): readonly string[] {
  const [first = '', second = ''] = EXPECTED;
  if (!actual.includes(first) || !actual.includes(second)) return actual;
  return actual.map((tool) => (tool === first ? second : tool === second ? first : tool));
}

export interface TrajectoryVerdict {
  pass: boolean;
  text: string;
}

export function judge(type: MatchType, actual: readonly string[]): TrajectoryVerdict {
  const pass = matches(type, EXPECTED, actual);
  const extra = actual.length > EXPECTED.length;
  if (pass) {
    if (type === 'EXACT')
      return { pass, text: 'Basil called exactly the expected tools, in order.' };
    if (type === 'ANY_ORDER') {
      return { pass, text: 'Every expected tool is there. This match type ignores the order.' };
    }
    return {
      pass,
      text: extra
        ? '«IN_ORDER» allows extra calls around the expected ones.'
        : 'The expected tools are there, in order.',
    };
  }
  if (!actual.includes('get_menu')) {
    return {
      pass,
      text: '«get_menu» never ran: Basil answered an allergen question without the menu. That is a real bug.',
    };
  }
  if (type === 'EXACT' && extra) {
    return { pass, text: '«EXACT» fails on any extra call, even a harmless memory lookup.' };
  }
  return { pass, text: 'The order is different, and this match type checks the order.' };
}
