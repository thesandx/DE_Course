/**
 * The "which ADK piece fits?" deck: a situation, then the piece that fits it.
 */

import type { SprintRound } from '@/types/gcp';

export const SPRINT: readonly SprintRound[] = [
  {
    scenario: 'Let Python libraries use your Google login',
    answer: 'gcloud auth application-default login',
    distractors: ['gcloud auth login', 'gcloud init', 'gcloud config set account'],
  },
  {
    scenario: 'Gemini location for Gemini 3 preview',
    answer: 'global',
    distractors: ['europe-west2', 'us-central1', 'eu'],
  },
  {
    scenario: "Run Basil's dev UI",
    answer: 'adk web',
    distractors: ['adk run', 'adk api_server', 'adk deploy'],
  },
  {
    scenario: 'Serve agents as a REST API locally',
    answer: 'adk api_server',
    distractors: ['adk web', 'adk eval', 'uvicorn basil'],
  },
  {
    scenario: 'Hand the agent a Python function',
    answer: 'tools=[get_menu]',
    distractors: ['sub_agents=[get_menu]', 'instruction=get_menu', 'plugins=[get_menu]'],
  },
  {
    scenario: 'Where the model learns when to use a tool',
    answer: 'The docstring',
    distractors: ['The return type', 'The file name', 'The runner'],
  },
  {
    scenario: 'Key visible to every user',
    answer: 'app:specials',
    distractors: ['user:specials', 'specials', 'temp:specials'],
  },
  {
    scenario: 'Key that lasts one turn',
    answer: 'temp:draft',
    distractors: ['app:draft', 'user:draft', 'draft'],
  },
  {
    scenario: 'Key that follows one guest across sessions',
    answer: 'user:guest_name',
    distractors: ['guest_name', 'app:guest_name', 'temp:guest_name'],
  },
  {
    scenario: 'Optional placeholder in an instruction',
    answer: '{user:guest_name?}',
    distractors: ['{user:guest_name}', 'f"{guest_name}"', '$guest_name'],
  },
  {
    scenario: 'Persist sessions locally',
    answer: '--session_service_uri sqlite:///basil.db',
    distractors: ['--memory', '--persist', '--db basil'],
  },
  {
    scenario: 'Ask the guest before a refund',
    answer: 'FunctionTool(..., require_confirmation=...)',
    distractors: ['before_agent_callback', 'output_key', 'LoopAgent'],
  },
  {
    scenario: 'Block a tool call by rule',
    answer: 'before_tool_callback',
    distractors: ['after_model_callback', 'on_event', 'output_key'],
  },
  {
    scenario: 'Retry 429s from Gemini',
    answer: 'retry_options=HttpRetryOptions(...)',
    distractors: ['num_retries in the instruction', 'A LoopAgent', '--retry'],
  },
  {
    scenario: 'Route to a specialist that takes over',
    answer: 'sub_agents',
    distractors: ['AgentTool', 'tools', 'plugins'],
  },
  {
    scenario: 'Call an agent like a function',
    answer: 'AgentTool',
    distractors: ['sub_agents', 'RemoteA2aAgent', 'SequentialAgent'],
  },
  {
    scenario: 'Run steps in a fixed order',
    answer: 'SequentialAgent',
    distractors: ['ParallelAgent', 'LoopAgent', 'AgentTool'],
  },
  {
    scenario: 'Stop a LoopAgent from inside',
    answer: 'exit_loop',
    distractors: ['break', 'transfer_to_agent', 'return None'],
  },
  {
    scenario: 'Hooks for every agent in the app',
    answer: 'A plugin',
    distractors: ['An agent callback', 'A sub-agent', 'An instruction'],
  },
  {
    scenario: 'Indirect prompt injection arrives via',
    answer: 'Tool output',
    distractors: ['The system prompt', 'The session ID', 'The model weights'],
  },
  {
    scenario: 'Managed prompt screening on GCP',
    answer: 'Model Armor',
    distractors: ['Cloud Armor', 'Secret Manager', 'IAP'],
  },
  {
    scenario: 'Run the eval set',
    answer: 'adk eval',
    distractors: ['adk test', 'pytest basil', 'adk web --eval'],
  },
  {
    scenario: 'Score meaning, not word overlap',
    answer: 'final_response_match_v2',
    distractors: ['response_match_score', 'tool_trajectory_avg_score', 'ROUGE-1'],
  },
  {
    scenario: 'Fail a red-team case on any stray tool',
    answer: 'match_type EXACT',
    distractors: ['IN_ORDER', 'ANY_ORDER', 'ignore_args'],
  },
  {
    scenario: 'Catch flaky eval cases',
    answer: '--num_runs 3',
    distractors: ['--parallelism 8', '--print_detailed_results', '--threshold 1'],
  },
  {
    scenario: 'Production API server without dev UI',
    answer: 'get_fast_api_app(web=False)',
    distractors: ['adk web --prod', 'adk api_server --ui', 'FastAPI()'],
  },
  {
    scenario: 'Survives Cloud Run restarts',
    answer: 'agentengine:// sessions',
    distractors: ['sqlite:///basil.db', 'in-memory', 'temp: state'],
  },
  {
    scenario: 'Make Cloud Run private',
    answer: '--no-allow-unauthenticated',
    distractors: ['--private', '--ingress internal-only', '--auth'],
  },
  {
    scenario: 'Let only Basil call The Pass',
    answer: 'roles/run.invoker on pass for basil-runtime',
    distractors: ['roles/run.admin', 'Owner', 'allUsers'],
  },
  {
    scenario: 'Keep the API key out of config',
    answer: '--set-secrets',
    distractors: ['--set-env-vars', '--labels', '--update-env-vars'],
  },
  {
    scenario: 'Header Basil sends to private Pass',
    answer: 'Authorization: Bearer (ID token)',
    distractors: ['X-API-Key only', 'Cookie', 'None'],
  },
  {
    scenario: 'MCP server class in mcp 2.x',
    answer: 'MCPServer',
    distractors: ['FastMCP', 'McpServer2', 'FastAPI'],
  },
  {
    scenario: 'Connect Basil to an MCP server',
    answer: 'McpToolset',
    distractors: ['RemoteA2aAgent', 'AgentTool', 'FunctionTool'],
  },
  {
    scenario: 'Limit which MCP tools Basil sees',
    answer: 'tool_filter',
    distractors: ['allowed_tools', 'exclude', 'scopes'],
  },
  {
    scenario: "Use a partner's agent",
    answer: 'RemoteA2aAgent',
    distractors: ['McpToolset', 'AgentTool', 'LiteLlm'],
  },
  {
    scenario: 'Where an A2A card lives',
    answer: '/.well-known/agent-card.json',
    distractors: ['/card', '/a2a/info', '/.well-known/openid-configuration'],
  },
  {
    scenario: 'Serve an ADK agent over A2A',
    answer: 'to_a2a(agent)',
    distractors: ['adk web --a2a only', 'McpToolset', 'get_fast_api_app'],
  },
  {
    scenario: 'Structured log on Cloud Run',
    answer: 'One JSON line on stdout',
    distractors: ['print(dict)', 'A text file', 'logging.basicConfig'],
  },
  {
    scenario: 'Count tool errors from logs',
    answer: 'Log-based counter metric',
    distractors: ['Cloud Trace', 'Error Reporting', 'BigQuery'],
  },
  {
    scenario: 'Deploy from GitHub without keys',
    answer: 'Workload Identity Federation',
    distractors: ['A JSON key secret', 'A PAT', 'gcloud auth login in CI'],
  },
  {
    scenario: 'Workflow permission for WIF',
    answer: 'id-token: write',
    distractors: ['contents: write', 'actions: write', 'secrets: read'],
  },
  {
    scenario: 'Safe to retry automatically',
    answer: 'GET /menu after 503',
    distractors: ['POST /refunds after timeout', 'POST /bookings', 'GET after 404'],
  },
  {
    scenario: 'Biggest cost lever for reasoning-heavy turns',
    answer: 'thinking_level',
    distractors: ['Region', 'Fewer sessions', 'Shorter IDs'],
  },
  {
    scenario: 'Roll back Cloud Run fast',
    answer: 'update-traffic --to-revisions',
    distractors: ['Redeploy', 'Delete revision', 'Scale to zero'],
  },
  {
    scenario: 'Switch Basil to OpenRouter',
    answer: 'BASIL_PROVIDER=openrouter',
    distractors: ['GOOGLE_GENAI_USE_VERTEXAI=TRUE', '--provider', 'model="openrouter"'],
  },
];
