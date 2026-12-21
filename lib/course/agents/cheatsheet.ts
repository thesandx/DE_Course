/**
 * The cheatsheet: web app ideas beside their ADK match, and the commands and
 * APIs of the labs.
 */

import type { CheatGroup, WebAppRow } from '@/types/agents';

export const ROSETTA: readonly WebAppRow[] = [
  {
    webApp: 'Web request handler',
    adk: 'Agent turn (Runner.run_async)',
    note: 'One request can make several model and tool calls',
  },
  {
    webApp: 'Controller routes',
    adk: 'Sub-agent descriptions',
    note: 'The model routes by reading them',
  },
  {
    webApp: 'Service method',
    adk: 'Function tool',
    note: 'Docstring and type hints are the contract',
  },
  {
    webApp: 'HTTP session',
    adk: 'ADK session',
    note: 'One conversation: events plus state',
  },
  {
    webApp: 'Cookie / user profile',
    adk: 'user: state and memory',
    note: 'Follows one guest across sessions',
  },
  {
    webApp: 'App config',
    adk: 'app: state',
    note: 'Visible to every user',
  },
  {
    webApp: 'Request-scoped variable',
    adk: 'temp: state',
    note: 'Gone after the turn',
  },
  {
    webApp: 'Middleware',
    adk: 'Plugin',
    note: 'Sees every agent, model and tool call',
  },
  {
    webApp: 'Validation layer',
    adk: 'before_tool_callback guard',
    note: "Rules the model can't argue with",
  },
  {
    webApp: 'WAF / input sanitising',
    adk: 'ShieldPlugin + Model Armor',
    note: 'Screens prompts and tool output',
  },
  {
    webApp: 'Unit + integration tests',
    adk: 'pytest + adk eval',
    note: 'Code paths and model behaviour',
  },
  {
    webApp: 'Vendor SDK',
    adk: 'MCP server + McpToolset',
    note: 'Discovered tools, any client',
  },
  {
    webApp: 'Partner webhook',
    adk: 'A2A + RemoteA2aAgent',
    note: 'Their agent, their loop',
  },
  {
    webApp: 'gunicorn app',
    adk: 'get_fast_api_app in main.py',
    note: 'No dev UI in production',
  },
  {
    webApp: 'Access logs + APM',
    adk: 'TURN / TOOL_RESULT lines + Cloud Trace',
    note: 'Per-turn latency, tokens, tool errors',
  },
  {
    webApp: 'Cost per request',
    adk: 'Tokens per turn × price',
    note: 'Thinking tokens bill as output',
  },
];

export const COMMANDS: readonly CheatGroup[] = [
  {
    group: 'Set up (WSL)',
    items: [
      {
        command: 'gcloud auth login',
        does: 'Log the CLI in',
      },
      {
        command: 'gcloud auth application-default login',
        does: 'ADC for Python/ADK',
      },
      {
        command: 'gcloud config set project ID',
        does: 'Active project',
      },
      {
        command: 'gcloud services enable aiplatform.googleapis.com',
        does: 'Agent Platform API',
      },
      {
        command: 'python pass/pass_api.py',
        does: 'Start The Pass on :8090',
      },
    ],
  },
  {
    group: 'Run Basil',
    items: [
      {
        command: 'adk web',
        does: 'Dev UI (from brigade/)',
      },
      {
        command: 'adk web --session_service_uri sqlite:///basil.db',
        does: 'Dev UI with saved sessions',
      },
      {
        command: 'adk api_server',
        does: 'REST API locally',
      },
      {
        command: 'python scripts/ask.py "…"',
        does: 'One-shot chat with tool trace',
      },
      {
        command: 'BASIL_PROVIDER=openrouter',
        does: 'Switch model provider',
      },
    ],
  },
  {
    group: 'Test and evaluate',
    items: [
      {
        command: 'python -m pytest -q tests',
        does: 'Guards and clients',
      },
      {
        command:
          'adk eval basil basil/eval/tasting.evalset.json --config_file_path basil/eval/test_config.json --parallelism 1',
        does: 'Tasting menu',
      },
      {
        command: '--num_runs 2 --print_detailed_results',
        does: 'Flaky cases, full detail',
      },
    ],
  },
  {
    group: 'Cloud Run',
    items: [
      {
        command:
          'gcloud run deploy basil --source . --region $REGION --no-allow-unauthenticated --service-account $SA',
        does: 'Private deploy',
      },
      {
        command: '--set-secrets PASS_API_KEY=pass-api-key:latest',
        does: 'Secret as env var',
      },
      {
        command: 'gcloud auth print-identity-token',
        does: 'Token for curl',
      },
      {
        command: 'gcloud run services update-traffic basil --to-revisions=REV=100',
        does: 'Roll back',
      },
    ],
  },
  {
    group: 'Observe',
    items: [
      {
        command: 'gcloud logging read \'jsonPayload.event="TURN"\' --limit 5',
        does: 'Recent turns',
      },
      {
        command: 'gcloud logging metrics create NAME --config-from-file=F.yaml',
        does: 'Log-based metric',
      },
      {
        command: 'TRACE_TO_CLOUD=1',
        does: 'Spans to Cloud Trace',
      },
    ],
  },
  {
    group: 'Suppliers',
    items: [
      {
        command: 'python cellar/server.py http',
        does: 'MCP over HTTP on :8070/mcp',
      },
      {
        command: 'uvicorn courier.agent:a2a_app --port 8001',
        does: 'A2A partner',
      },
      {
        command: 'curl localhost:8001/.well-known/agent-card.json',
        does: 'Agent card',
      },
    ],
  },
  {
    group: 'Chaos',
    items: [
      {
        command: 'curl -X POST localhost:8090/chaos -d \'{"mode":"slow"}\'',
        does: '3 s per request',
      },
      {
        command: '… "flaky"',
        does: 'Half 503s',
      },
      {
        command: '… "down" / "off"',
        does: 'All 503 / normal',
      },
    ],
  },
];
