/**
 * Diagrams for stations 5 to 8: human in the loop, the brigade, safety and
 * evals. Keyed by `<station>/<lesson>`. See lib/course/agents/README.md >
 * Diagrams.
 */

import type { AgentDiagram } from '@/types/agents';

export const DIAGRAMS: Readonly<Record<string, AgentDiagram>> = {
  'human-in-the-loop/confirmation': {
    kind: 'flow',
    title: 'The tool runs twice',
    steps: [
      { label: 'refund_order, 1st call', note: 'Moves no money.', tone: 'sky' },
      { label: 'The turn pauses', note: '«adk_request_confirmation» event', tone: 'medium' },
      { label: 'The guest answers', note: 'In your client, not in the chat text.', tone: 'brand' },
      { label: 'refund_order, 2nd call', note: 'Reads «tool_confirmation».', tone: 'sky' },
    ],
    edges: ['request_confirmation', 'yes or no?', 'runs again'],
    fork: {
      label: 'then',
      boxes: [
        { label: 'Yes', note: 'POST /refunds', tone: 'easy' },
        { label: 'No', note: 'status: cancelled', tone: 'hard' },
      ],
    },
    caption:
      'The answer comes from the client, so the model cannot fake a yes. Put a confirmation on every tool that moves money or cannot be undone.',
  },
  'human-in-the-loop/guards': {
    kind: 'flow',
    title: 'A guard runs before the tool',
    steps: [
      { label: 'Model', note: 'Asks for refund_order(£40).', tone: 'iris' },
      {
        label: 'before_tool_callback',
        note: '«refund_limit_guard» reads the amount.',
        tone: 'brand',
      },
    ],
    edges: ['function_call'],
    fork: {
      label: 'the guard returns',
      boxes: [
        { label: 'None', note: 'The tool runs as usual.', tone: 'easy' },
        { label: 'A dict', note: 'The tool is skipped. The dict is the result.', tone: 'hard' },
      ],
    },
    caption:
      'An instruction is a request. A guard is a limit. Test the guard with pytest, because a well-behaved model may never reach it while you watch.',
  },
  'human-in-the-loop/failures': {
    kind: 'pairs',
    title: 'Each failure has its own layer',
    left: 'What fails',
    right: 'Where you handle it',
    pairs: [
      ['The backend is slow', 'A timeout on the HTTP call'],
      ['A tool raises an error', 'on_tool_error_callback'],
      ['The model answers 429', 'retry_options on the model'],
      ['The model repeats a bad call', 'ReflectAndRetryToolPlugin'],
    ],
    caption:
      'A 429 means that the model is busy, not that your code is wrong. Backoff doubles the wait each time, and jitter stops all clients from trying at the same moment.',
  },
  'brigade/sub-agents': {
    kind: 'hub',
    title: 'Basil hosts, three desks answer',
    center: {
      label: 'basil',
      note: 'Greets guests and routes them.',
      tone: 'brand',
      chips: ['transfer_to_agent'],
    },
    spokes: [
      { label: 'kitchen', note: 'Menu, allergens, house documents.', tone: 'teal' },
      { label: 'bookings', note: 'Tables and reservations.', tone: 'sky' },
      { label: 'orders', note: 'Deliveries and refunds, with the £25 guard.', tone: 'iris' },
    ],
    caption:
      'The model routes by reading the description of each desk, so vague descriptions give wrong routes. After a transfer, the desk keeps the guest until it transfers again.',
  },
  'brigade/agent-tool': {
    kind: 'compare',
    title: 'Who keeps the guest?',
    columns: [
      {
        label: 'Sub-agent',
        note: 'Takes the conversation over',
        tone: 'sky',
        points: [
          'Talks to the guest from now on',
          'Sees the conversation',
          'Good for a desk that owns a topic',
        ],
        chips: ['sub_agents=[x]'],
      },
      {
        label: 'AgentTool',
        note: 'Called like a function',
        tone: 'brand',
        points: [
          'Returns its answer to the caller',
          'Sees only the request the caller writes',
          'Good for a check in the middle of a task',
        ],
        chips: ['tools=[AgentTool(agent=x)]'],
      },
    ],
    caption:
      'The caller of an AgentTool writes the request in its own words. When the exact words of the guest matter, tell the caller to pass them on word for word.',
  },
  'brigade/workflow-agents': {
    kind: 'flow',
    title: 'The nightly review digest',
    steps: [
      { label: 'fetch', note: 'Writes «state["reviews"]».', tone: 'sky' },
      { label: 'praise and complaints', note: 'A ParallelAgent: both at once.', tone: 'teal' },
      { label: 'draft', note: 'Writes the first note.', tone: 'iris' },
      { label: 'critic, then editor', note: 'A LoopAgent, 3 rounds at most.', tone: 'brand' },
    ],
    edges: ['then', 'then', 'loop'],
    caption:
      'Use a workflow when the order is always the same, and a router when it depends on the guest. Parallel agents need different keys, and a loop needs a maximum.',
  },
  'safety/prompt-injection': {
    kind: 'flow',
    title: 'How the attack gets in',
    steps: [
      { label: 'An attacker', note: 'Writes a review with a hidden order.', tone: 'hard' },
      { label: 'get_reviews', note: 'Fetches it like any other review.', tone: 'sky' },
      { label: 'The model', note: 'Reads it beside your instruction.', tone: 'iris' },
      { label: 'Another guest', note: 'Gets a wrong answer, or a voucher.', tone: 'medium' },
    ],
    edges: ['saved in The Pass', 'tool result', 'obeys'],
    caption:
      'Nobody typed the attack into the chat. Treat every tool result as untrusted data: a review, an email, a web page or the answer of a supplier.',
  },
  'safety/plugins': {
    kind: 'boundary',
    title: 'A plugin covers every agent in the App',
    inside: {
      label: 'App with ShieldPlugin',
      boxes: [
        { label: 'basil', note: 'get_reviews', tone: 'brand' },
        { label: 'kitchen', note: 'search_house_docs', tone: 'teal' },
        { label: 'orders', note: 'get_order_status', tone: 'iris' },
        { label: 'The next agent', note: 'Covered from its first day.', tone: 'sky' },
      ],
    },
    outside: [
      { label: 'An honest review', note: 'Passes through.', verdict: 'allowed' },
      {
        label: 'A review with orders for the AI',
        note: 'Dropped, with a note.',
        verdict: 'blocked',
      },
    ],
    caption:
      'An agent callback protects one agent. A plugin protects all of them. Drop the poisoned item, not the whole result, or the model keeps calling the tool.',
  },
  'safety/model-armor': {
    kind: 'flow',
    title: 'Model Armor looks at the message first',
    steps: [
      { label: 'Guest message', tone: 'plain' },
      { label: 'before_model_callback', note: 'In ShieldPlugin.', tone: 'brand' },
      { label: 'Model Armor', note: 'Your template of filters, in one region.', tone: 'iris' },
    ],
    edges: ['reaches', 'sanitizeUserPrompt'],
    fork: {
      label: 'match found?',
      boxes: [
        { label: 'No', note: 'Gemini gets the message.', tone: 'easy' },
        { label: 'Yes', note: 'A polite reply. Gemini is never called.', tone: 'hard' },
      ],
    },
    caption:
      'Model Armor is a second opinion, not a guarantee. Start at «MEDIUM_AND_ABOVE» and read what it blocks, because it can also stop innocent messages.',
  },
  'evals/adk-eval': {
    kind: 'flow',
    title: 'One case through adk eval',
    steps: [
      { label: 'Eval case', note: 'A message, the tools, a reference answer.', tone: 'sky' },
      { label: 'Basil', note: 'Plays the conversation for real.', tone: 'brand' },
    ],
    edges: ['replayed by'],
    fork: {
      label: 'scored on',
      boxes: [
        { label: 'Trajectory', note: 'Which tools ran, in which order?', tone: 'teal' },
        { label: 'LLM judge', note: 'Does the answer mean the same?', tone: 'iris' },
      ],
    },
    caption:
      'The trajectory catches a missing or a wrong tool. The judge catches a bad answer. You need both: an off-topic answer calls no tool, so only the judge sees it.',
  },
  'evals/judges': {
    kind: 'compare',
    title: 'Three ways to score an answer',
    columns: [
      {
        label: 'Word overlap',
        note: 'ROUGE',
        tone: 'hard',
        points: ['Fails a good paraphrase', 'Passes a wrong answer with the right words'],
        chips: ['response_match_score'],
      },
      {
        label: 'LLM judge',
        note: 'Compares the meaning',
        tone: 'brand',
        points: ['Accepts other words', 'Pin the judge model'],
        chips: ['final_response_match_v2'],
      },
      {
        label: 'Rubric',
        note: 'Checks one rule',
        tone: 'teal',
        points: ['"Never invents an allergen"', 'Read its reason before you act'],
        chips: ['rubric_based_…'],
      },
    ],
    caption:
      'An empty list of expected tools passes every run under «IN_ORDER». For a red-team case, use «EXACT», so one stray refund call fails it.',
  },
};
