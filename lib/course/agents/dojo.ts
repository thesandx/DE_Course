/**
 * The CLI dojo: a job to do, then the command to type from memory.
 */

import type { DojoTask } from '@/types/agents';

export const DOJO: readonly DojoTask[] = [
  {
    task: 'Create Application Default Credentials for local Python code',
    answer: 'gcloud auth application-default login',
    need: ['^gcloud auth application-default login$'],
    output:
      'Credentials saved to file: [/home/you/.config/gcloud/application_default_credentials.json]',
  },
  {
    task: 'Set the active project to my-project',
    answer: 'gcloud config set project my-project',
    need: ['^gcloud config set project my-project$'],
    output: 'Updated property [core/project].',
  },
  {
    task: 'Enable the Agent Platform (Vertex AI) API',
    answer: 'gcloud services enable aiplatform.googleapis.com',
    need: ['^gcloud services enable\\b', 'aiplatform\\.googleapis\\.com'],
    output: 'Operation "operations/acat.p2-…" finished successfully.',
  },
  {
    task: 'Start the ADK dev UI from the repo root',
    answer: 'adk web',
    need: ['^adk web\\b'],
    output: 'INFO: Uvicorn running on http://127.0.0.1:8000',
  },
  {
    task: 'Start the dev UI with SQLite sessions in basil.db',
    answer: 'adk web --session_service_uri sqlite:///basil.db',
    need: ['^adk web\\b', '--session_service_uri[ =]sqlite:///basil\\.db'],
    output: 'INFO: Uvicorn running on http://127.0.0.1:8000',
  },
  {
    task: 'Serve the agents as a REST API (no UI)',
    answer: 'adk api_server',
    need: ['^adk api_server\\b'],
    output: 'INFO: Uvicorn running on http://127.0.0.1:8000',
  },
  {
    task: 'Chat with Basil in the terminal',
    answer: 'adk run basil',
    need: ['^adk run basil$'],
    output: '[user]: ',
  },
  {
    task: 'List the apps served on localhost:8000',
    answer: 'curl -s localhost:8000/list-apps',
    need: ['^curl\\b', 'localhost:8000/list-apps'],
    output: '["basil","courier","digest"]',
  },
  {
    task: 'Run the tasting menu eval with its config, one case at a time',
    answer:
      'adk eval basil basil/eval/tasting.evalset.json --config_file_path basil/eval/test_config.json --parallelism 1',
    need: [
      '^adk eval basil\\b',
      'basil/eval/tasting\\.evalset\\.json',
      '--config_file_path[ =]basil/eval/test_config\\.json',
      '--parallelism[ =]1',
    ],
    output: 'Eval Run Summary\nbasil-tasting-menu:\n  Tests passed: 8\n  Tests failed: 0',
  },
  {
    task: 'Run the eval twice per case to catch flaky answers',
    answer: 'adk eval basil basil/eval/tasting.evalset.json --num_runs 2',
    need: ['^adk eval basil\\b', 'tasting\\.evalset\\.json', '--num_runs[ =]2'],
    output: 'Tests passed: 16',
  },
  {
    task: 'Run the unit tests quietly',
    answer: 'python -m pytest -q tests',
    need: ['pytest', '-q', 'tests'],
    output: '6 passed in 1.15s',
  },
  {
    task: "Point gcloud's Model Armor commands at the europe-west2 endpoint",
    answer:
      'gcloud config set api_endpoint_overrides/modelarmor https://modelarmor.europe-west2.rep.googleapis.com/',
    need: [
      '^gcloud config set api_endpoint_overrides/modelarmor\\b',
      'modelarmor\\.europe-west2\\.rep\\.googleapis\\.com',
    ],
    output: 'Updated property [api_endpoint_overrides/modelarmor].',
  },
  {
    task: 'Remove that endpoint override again',
    answer: 'gcloud config unset api_endpoint_overrides/modelarmor',
    need: ['^gcloud config unset api_endpoint_overrides/modelarmor$'],
    output: 'Unset property [api_endpoint_overrides/modelarmor].',
  },
  {
    task: 'Create the basil-runtime service account',
    answer: 'gcloud iam service-accounts create basil-runtime',
    need: ['^gcloud iam service-accounts create basil-runtime\\b'],
    output: 'Created service account [basil-runtime].',
  },
  {
    task: 'Grant $SA the Vertex AI user role on project $P (no condition)',
    answer:
      'gcloud projects add-iam-policy-binding $P --member=serviceAccount:$SA --role=roles/aiplatform.user --condition=None',
    need: [
      '^gcloud projects add-iam-policy-binding \\$P\\b',
      '--member[ =]serviceAccount:\\$SA',
      '--role[ =]roles/aiplatform\\.user',
    ],
    output: 'Updated IAM policy for project [my-project].',
  },
  {
    task: 'Create the secret pass-api-key from standard input',
    answer: 'gcloud secrets create pass-api-key --data-file=-',
    need: ['^gcloud secrets create pass-api-key\\b', '--data-file[ =]-'],
    output: 'Created version [1] of the secret [pass-api-key].',
  },
  {
    task: 'Let $SA read the secret pass-api-key',
    answer:
      'gcloud secrets add-iam-policy-binding pass-api-key --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor',
    need: [
      '^gcloud secrets add-iam-policy-binding pass-api-key\\b',
      'serviceAccount:\\$SA',
      'roles/secretmanager\\.secretAccessor',
    ],
    output: 'Updated IAM policy for secret [pass-api-key].',
  },
  {
    task: 'Deploy the pass/ folder as private service pass in $REGION',
    answer: 'gcloud run deploy pass --source pass --region $REGION --no-allow-unauthenticated',
    need: [
      '^gcloud run deploy pass\\b',
      '--source[ =]pass\\b',
      '--region[ =]\\$REGION',
      '--no-allow-unauthenticated',
    ],
    output:
      'Service [pass] revision [pass-00001-x8b] has been deployed and is serving 100 percent of traffic.',
  },
  {
    task: 'Let $SA invoke the pass service in $REGION',
    answer:
      'gcloud run services add-iam-policy-binding pass --region $REGION --member=serviceAccount:$SA --role=roles/run.invoker',
    need: [
      '^gcloud run services add-iam-policy-binding pass\\b',
      '--region[ =]\\$REGION',
      'serviceAccount:\\$SA',
      'roles/run\\.invoker',
    ],
    output: 'Updated IAM policy for service [pass].',
  },
  {
    task: 'Print the URL of service basil in $REGION',
    answer: "gcloud run services describe basil --region $REGION --format='value(status.url)'",
    need: ['^gcloud run services describe basil\\b', '--region[ =]\\$REGION', 'status\\.url'],
    output: 'https://basil-123456789012.europe-west2.run.app',
  },
  {
    task: 'Print an identity token for your user',
    answer: 'gcloud auth print-identity-token',
    need: ['^gcloud auth print-identity-token$'],
    output: 'eyJhbGciOiJSUzI1NiIs…',
  },
  {
    task: 'Call $BASIL_URL/list-apps with the token in $TOKEN',
    answer: 'curl -s -H "Authorization: Bearer $TOKEN" $BASIL_URL/list-apps',
    need: ['^curl\\b', 'Authorization: Bearer \\$TOKEN', '\\$BASIL_URL/list-apps'],
    output: '["basil","courier","digest"]',
  },
  {
    task: "Read the last 5 TURN lines from basil's logs",
    answer:
      'gcloud logging read \'resource.labels.service_name="basil" AND jsonPayload.event="TURN"\' --limit 5',
    need: ['^gcloud logging read\\b', 'jsonPayload\\.event="TURN"', '--limit[ =]5'],
    output: '{"event": "TURN", "latency_ms": 10218, "total_tokens": 5056, …}',
  },
  {
    task: 'Create the basil_turn_latency metric from turn_latency.yaml',
    answer: 'gcloud logging metrics create basil_turn_latency --config-from-file=turn_latency.yaml',
    need: [
      '^gcloud logging metrics create basil_turn_latency\\b',
      '--config-from-file[ =]turn_latency\\.yaml',
    ],
    output: 'Created [basil_turn_latency].',
  },
  {
    task: "List basil's revisions in $REGION",
    answer: 'gcloud run revisions list --service basil --region $REGION',
    need: ['^gcloud run revisions list\\b', '--service[ =]basil', '--region[ =]\\$REGION'],
    output: 'basil-00003-abc  yes\nbasil-00002-xyz',
  },
  {
    task: 'Send all traffic to revision basil-00002-xyz',
    answer:
      'gcloud run services update-traffic basil --region $REGION --to-revisions=basil-00002-xyz=100',
    need: ['^gcloud run services update-traffic basil\\b', '--to-revisions[ =]basil-00002-xyz=100'],
    output: 'Traffic: 100% basil-00002-xyz',
  },
  {
    task: 'Set env var BASIL_PROVIDER=openrouter on basil without redeploying code',
    answer:
      'gcloud run services update basil --region $REGION --update-env-vars BASIL_PROVIDER=openrouter',
    need: [
      '^gcloud run services update basil\\b',
      '--update-env-vars[ =]BASIL_PROVIDER=openrouter',
    ],
    output: 'Service [basil] revision [basil-00004-def] has been deployed.',
  },
  {
    task: "Start the courier's A2A server on port 8001",
    answer: 'uvicorn courier.agent:a2a_app --port 8001',
    need: ['^uvicorn courier\\.agent:a2a_app\\b', '--port[ =]8001'],
    output: 'INFO: Uvicorn running on http://127.0.0.1:8001',
  },
  {
    task: "Fetch the courier's agent card",
    answer: 'curl -s localhost:8001/.well-known/agent-card.json',
    need: ['^curl\\b', 'localhost:8001/\\.well-known/agent-card\\.json'],
    output: '{"name": "swift_couriers", …}',
  },
  {
    task: 'Start the cellar MCP server over HTTP',
    answer: 'python cellar/server.py http',
    need: ['^python3? cellar/server\\.py http$'],
    output: 'INFO: Uvicorn running on http://0.0.0.0:8070',
  },
  {
    task: 'Put The Pass into flaky mode on localhost:8090',
    answer: 'curl -s -X POST localhost:8090/chaos -d \'{"mode":"flaky"}\'',
    need: ['^curl\\b', '-X POST', 'localhost:8090/chaos', 'flaky'],
    output: '{"chaos": "flaky"}',
  },
  {
    task: 'List OpenRouter models that support tool calling',
    answer: "curl -s 'https://openrouter.ai/api/v1/models?supported_parameters=tools'",
    need: ['^curl\\b', 'openrouter\\.ai/api/v1/models', 'supported_parameters=tools'],
    output: '{"data":[{"id":"anthropic/claude-haiku-5.5", …',
  },
  {
    task: 'Enable the APIs a Cloud Run source deploy needs (run, cloudbuild, artifactregistry)',
    answer:
      'gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com',
    need: [
      '^gcloud services enable\\b',
      'run\\.googleapis\\.com',
      'cloudbuild\\.googleapis\\.com',
      'artifactregistry\\.googleapis\\.com',
    ],
    output: 'Operation finished successfully.',
  },
  {
    task: 'Open a pull request with the commit messages as its text',
    answer: 'gh pr create --fill',
    need: ['^gh pr create\\b', '--fill'],
    output: 'https://github.com/you/brigade/pull/7',
  },
];
