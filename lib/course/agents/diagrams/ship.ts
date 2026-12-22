/**
 * Diagrams for stations 9 to 12: deploy, suppliers, ops and the capstone.
 * Keyed by `<station>/<lesson>`. See lib/course/agents/README.md > Diagrams.
 */

import type { AgentDiagram } from '@/types/agents';

export const DIAGRAMS: Readonly<Record<string, AgentDiagram>> = {
  'deploy/cloud-run': {
    kind: 'flow',
    title: 'From main.py to every agent',
    steps: [
      { label: 'main.py', note: 'Calls «get_fast_api_app».', tone: 'sky' },
      { label: 'FastAPI app', note: '«web=False»: no dev UI.', tone: 'brand' },
      { label: 'Every agent folder', note: 'basil, digest and courier.', tone: 'teal' },
      { label: '$PORT', note: 'Cloud Run sets it.', tone: 'iris' },
    ],
    edges: ['builds', 'serves', 'listens on'],
    caption:
      'Everything under «agents_dir» is served, not only Basil. Sessions stay in memory until you set a session store, so each deploy forgets every conversation.',
  },
  'deploy/least-privilege': {
    kind: 'boundary',
    title: 'Two private services, one identity',
    inside: {
      label: 'Private on Cloud Run',
      boxes: [
        {
          label: 'basil',
          note: 'Runs as basil-runtime.',
          tone: 'brand',
          chips: ['aiplatform.user', 'secretAccessor'],
        },
        {
          label: 'pass',
          note: 'Accepts calls from basil-runtime only.',
          tone: 'teal',
          chips: ['run.invoker'],
        },
      ],
    },
    outside: [
      { label: 'Your backend, with an ID token', note: 'Reaches basil.', verdict: 'allowed' },
      { label: 'Anyone with no token', note: '403 before your code runs.', verdict: 'blocked' },
      { label: 'Another service account', note: '403 on pass.', verdict: 'blocked' },
    ],
    caption:
      'Cloud Run checks the ID token before your code starts. A new role takes about a minute to work, so a 403 straight after a grant is normal.',
  },
  'suppliers/mcp': {
    kind: 'flow',
    title: 'A tool that someone else serves',
    steps: [
      { label: 'kitchen', note: 'Asks for a wine.', tone: 'brand' },
      { label: 'McpToolset', note: 'Lists the tools of the server.', tone: 'iris' },
      { label: 'Cellar server', note: 'The wine merchant runs it.', tone: 'teal' },
      { label: 'pair_wine', note: 'Returns text you must not trust.', tone: 'medium' },
    ],
    edges: ['calls', 'stdio or HTTP', 'runs'],
    caption:
      'The merchant updates its server and Basil gets the change with no new deploy. Use «tool_filter» to show the agent only the tools it needs.',
  },
  'suppliers/a2a': {
    kind: 'flow',
    title: 'An agent that someone else owns',
    steps: [
      { label: 'orders', note: 'The guest asks for the driver.', tone: 'brand' },
      { label: 'swift_couriers', note: 'A RemoteA2aAgent, used as a sub-agent.', tone: 'iris' },
      { label: 'Courier service', note: 'Their model, their loop.', tone: 'teal' },
    ],
    edges: ['transfer_to_agent', 'A2A JSON-RPC'],
    caption:
      'With MCP your model picks a tool. With A2A their agent decides. The partner gets the conversation, not only the last question, so choose what it may see.',
  },
  'ops/telemetry': {
    kind: 'flow',
    title: 'From one line to an alert',
    steps: [
      { label: 'TelemetryPlugin', note: 'Sees every tool and every turn.', tone: 'brand' },
      { label: 'stdout', note: 'One JSON line.', tone: 'plain' },
      { label: 'jsonPayload', note: 'In Cloud Logging.', tone: 'sky' },
      { label: 'Log-based metric', note: 'Latency, tokens, tool errors.', tone: 'teal' },
      { label: 'Chart and alert', note: 'You know before the owner does.', tone: 'iris' },
    ],
    edges: ['print(json)', 'Cloud Run', 'counted by', 'drives'],
    caption:
      'Log IDs and numbers, never the words of the guest. Logs tell you that a turn was slow. Traces tell you which step was slow.',
  },
  'ops/cicd': {
    kind: 'flow',
    title: 'A deploy with no key to steal',
    steps: [
      { label: 'Workflow run', note: 'GitHub makes a short-lived token.', tone: 'plain' },
      { label: 'WIF provider', note: 'Trusts your repository only.', tone: 'brand' },
      { label: 'basil-deployer', note: 'Can deploy. Cannot read secrets.', tone: 'iris' },
      { label: 'basil-runtime', note: 'Basil runs as this account.', tone: 'teal' },
    ],
    edges: ['OIDC token', 'impersonates', 'deploys as'],
    caption:
      'WIF means Workload Identity Federation. Set the attribute condition: without it, a workflow in another repository could ask for your identity.',
  },
  'capstone/chaos': {
    kind: 'decision',
    title: 'Read the lines, then pick the fix',
    questions: [
      {
        ask: 'Is it a write, such as a refund?',
        yes: { label: 'Never retry', note: 'Tell the guest. A person checks.', tone: 'hard' },
      },
      {
        ask: 'Does every call time out?',
        yes: {
          label: 'Raise the timeout',
          note: 'Then fix the slow backend.',
          tone: 'brand',
        },
      },
      {
        ask: 'Do about half of the calls fail with 503?',
        yes: { label: 'Retry the reads', note: 'With backoff and jitter.', tone: 'easy' },
      },
      {
        ask: 'Are the tools fine, but the model answers 429?',
        yes: { label: 'Retry the model', note: 'Or switch the provider.', tone: 'iris' },
      },
    ],
    otherwise: { label: 'Open a trace', note: 'Find the slow step.', tone: 'plain' },
    caption:
      'Retries help when failures are random. They make a steady timeout worse. A refund that timed out may still have worked, so a retry can pay twice.',
  },
  'capstone/cost-and-ship': {
    kind: 'flow',
    title: 'Find the waste, prove it, ship it',
    steps: [
      { label: 'TURN lines', note: 'Tokens for each turn.', tone: 'sky' },
      { label: 'Find the waste', note: 'Thinking tokens bill as output.', tone: 'medium' },
      { label: 'thinking_level="low"', note: 'On the desks that need less.', tone: 'brand' },
      { label: 'adk eval', note: 'Prove that nothing broke.', tone: 'iris' },
      { label: 'Merge', note: 'GitHub deploys it.', tone: 'easy' },
    ],
    edges: ['price', 'cut', 'taste', 'ship'],
    caption:
      'Output costs six times more than input here. A refusal that thinks for 3,000 tokens costs more than a refund with three tool calls. Measure before and after.',
  },
};
