/**
 * The agent loop simulator: one turn of Basil, event by event. The learner
 * picks a guest message and can take the back office down. Pure.
 */

export type LoopMessage = 'allergen' | 'table' | 'hello';

export interface LoopTurn {
  message: LoopMessage;
  /** True when The Pass, the back office, does not answer. */
  down: boolean;
  /** How many events of the turn have happened. */
  step: number;
}

export interface LoopEvent {
  kind: 'user' | 'model' | 'call' | 'tool' | 'answer';
  label: string;
  detail: string;
  /** What this event means. Inline markers only. */
  why: string;
}

interface Script {
  question: string;
  answer: string;
  tool?: { call: string; ok: string; failed: string; apology: string };
}

const SCRIPTS: Readonly<Record<LoopMessage, Script>> = {
  allergen: {
    question: 'Is the hake safe for a nut allergy?',
    answer:
      "The hake contains fish, molluscs and celery. It doesn't list nuts, but our kitchen handles nuts.",
    tool: {
      call: 'get_menu({})',
      ok: '{"status": "ok", "dishes": [… hake: fish, molluscs, celery …]}',
      failed: '{"status": "error", "message": "The menu is unavailable right now."}',
      apology:
        "I can't reach the menu right now, so I can't confirm allergens. Please call 020 7946 0321.",
    },
  },
  table: {
    question: 'Table for 3 on Wednesday at 19:30?',
    answer: '19:30 is full. I can offer 18:30, 19:00 or 20:00. Would one of those work?',
    tool: {
      call: 'check_table({"date": "2026-12-23", "time": "19:30", "party": 3})',
      ok: '{"status": "ok", "available": false, "alternatives": ["19:00", "20:00", "18:30"]}',
      failed: '{"status": "error", "message": "Bookings are unavailable right now."}',
      apology: "I can't check tables right now. Please try again shortly or call us.",
    },
  },
  hello: {
    question: 'Hi Basil!',
    answer: 'Hello! Welcome to Larder & Line. How can I help?',
  },
};

export function startTurn(message: LoopMessage, down: boolean): LoopTurn {
  return { message, down, step: 0 };
}

/** Every event of the turn, in order. */
export function turnEvents({ message, down }: Pick<LoopTurn, 'message' | 'down'>): LoopEvent[] {
  const script = SCRIPTS[message];
  const opening: LoopEvent[] = [
    {
      kind: 'user',
      label: 'user',
      detail: script.question,
      why: 'ADK adds the message to the session as the first event.',
    },
    {
      kind: 'model',
      label: 'model call 1',
      detail: 'instruction + history + tool schemas',
      why: 'ADK builds the request. The model decides if it needs a tool.',
    },
  ];
  const { tool } = script;
  if (tool === undefined) {
    return [
      ...opening,
      {
        kind: 'answer',
        label: 'basil: text',
        detail: script.answer,
        why: 'No tool was needed: one model call, one answer.',
      },
    ];
  }
  return [
    ...opening,
    {
      kind: 'call',
      label: 'basil: function_call',
      detail: tool.call,
      why: "The model asks for a tool. It doesn't run anything itself.",
    },
    {
      kind: 'tool',
      label: 'function_response',
      detail: down ? tool.failed : tool.ok,
      why: down
        ? 'The tool caught the failure and returned a status, so the turn does not crash.'
        : 'ADK ran your Python function and wrapped its dict as a **function_response**.',
    },
    {
      kind: 'model',
      label: 'model call 2',
      detail: 'the history now holds the tool result',
      why: 'A second model call reads the result.',
    },
    {
      kind: 'answer',
      label: 'basil: text',
      detail: down ? tool.apology : script.answer,
      why: 'The turn ends when the model answers without asking for a tool.',
    },
  ];
}

export function nextEvent(turn: LoopTurn): LoopTurn {
  return { ...turn, step: Math.min(turn.step + 1, turnEvents(turn).length) };
}

export function isTurnDone(turn: LoopTurn): boolean {
  return turn.step >= turnEvents(turn).length;
}

export interface LoopCounts {
  model: number;
  tool: number;
  events: number;
}

/** What the turn has cost so far. A model call is not an event of the session. */
export function turnCounts(turn: LoopTurn): LoopCounts {
  const seen = turnEvents(turn).slice(0, turn.step);
  const model = seen.filter((event) => event.kind === 'model').length;
  return {
    model,
    tool: seen.filter((event) => event.kind === 'tool').length,
    events: seen.length - model,
  };
}
