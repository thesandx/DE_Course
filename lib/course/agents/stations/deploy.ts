/**
 * Station 9: Open the doors. Cloud Run, least privilege, private services. See lib/course/agents/README.md.
 */

import type { AgentStation } from '@/types/agents';

export const station: AgentStation = {
  slug: 'deploy',
  number: 9,
  title: 'Open the doors',
  tag: 'Cloud Run, least privilege, private services',
  hue: 10,
  story:
    'Larder & Line wants Basil on the website before the Christmas bookings open. Until now he has lived in your WSL terminal, talking to a Pass on localhost with your own credentials. Tonight he moves into Google Cloud with his own identity, the back office goes private, and only callers with a Google identity token get through the door.',
  lessons: [
    {
      slug: 'cloud-run',
      title: 'One container for every agent',
      pain: "«adk web» is a developer tool: it serves the dev UI, keeps sessions in memory, and runs as you. You can't put your laptop on the internet, and you don't want the dev UI there either.",
      fix: 'So you use «get_fast_api_app» in a small «main.py»: the same API server «adk api_server» runs, without the dev UI, packed in a container that runs as a non-root user.',
      body: "- «agents_dir» is scanned for folders with an «agent.py» (an «app» or «root_agent» inside). Every one of them is served: that includes «courier» and «digest», not just «basil».\n- «web=False» leaves out the dev UI. The REST endpoints («/list-apps», «/apps/…/sessions», «/run», «/run_sse») stay.\n- «session_service_uri»: unset means in memory. On Cloud Run ADK 2.17 logs that it detected the runtime and chose in-memory storage. Every new instance, every deploy and every scale-to-zero forgets every conversation.\n- **Ignore files**: «.dockerignore» keeps the local «.venv», «.env» and «*.db» out of the image; «.gcloudignore» does the same for «gcloud run deploy --source», which uploads your folder to Cloud Build.\n\n| Sessions on Cloud Run | URI | Survives a restart? |\n|---|---|---|\n| Default | (unset) | No |\n| SQLite file | «sqlite:///basil.db» | No: the container's disk is thrown away, and each instance has its own file |\n| Agent Runtime sessions | «agentengine://<resource id>» | Yes, managed |\n| Cloud SQL Postgres | «postgresql+asyncpg://…» | Yes, you run the database |",
      note: '**Where the popular story is off.** Many tutorials deploy with «adk deploy cloud_run» and stop there. It works, but it generates its own Dockerfile and serves the dev UI unless you pass «--no-with_ui». Owning «main.py» and the Dockerfile means you choose the session store, CORS, the user the container runs as, and what\'s in the image. And "SQLite worked locally" is the most common Cloud Run session bug: it looks fine until the second instance starts.',
      webApp: [
        ['gunicorn app:app behind nginx', "uvicorn main:app with ADK's FastAPI app"],
        ['A Django admin you never expose', 'The ADK dev UI (web=False in production)'],
      ],
      files: [
        {
          name: 'main.py',
          code: '"""Cloud Run entrypoint: ADK\'s FastAPI server (no dev UI) for every agent folder in this repo."""\nimport os\n\nimport uvicorn\nfrom google.adk.cli.fast_api import get_fast_api_app\n\nHERE = os.path.dirname(os.path.abspath(__file__))\n\napp = get_fast_api_app(\n    agents_dir=HERE,\n    web=False,                                                     # API only, no dev UI in production\n    session_service_uri=os.environ.get("SESSION_SERVICE_URI"),     # unset = in memory (lost on restart)\n    allow_origins=[o for o in os.environ.get("ALLOW_ORIGINS", "").split(",") if o],\n    trace_to_cloud=os.environ.get("TRACE_TO_CLOUD") == "1",\n)\n\nif __name__ == "__main__":\n    uvicorn.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", "8080")))',
          notes: [
            [
              'agents_dir=HERE',
              'Every folder with an agent.py under here becomes an app: basil, courier, digest.',
            ],
            ['web=False', 'No dev UI in production.'],
            [
              'session_service_uri=os.environ.get("SESSION_SERVICE_URI")',
              'Unset means in memory. Set it to agentengine://… or a Postgres URL for real sessions.',
            ],
            ['trace_to_cloud=', 'Station 11 turns this on to send spans to Cloud Trace.'],
            [
              'port=int(os.environ.get("PORT", "8080"))',
              'Cloud Run tells the container which port to listen on.',
            ],
          ],
        },
        {
          name: 'Dockerfile',
          code: 'FROM python:3.13-slim\nENV PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1\nWORKDIR /app\nCOPY requirements.txt .\nRUN pip install -r requirements.txt\nCOPY . .\nRUN useradd --uid 10001 basil && chown -R basil /app\nUSER basil\nCMD ["python", "main.py"]',
          notes: [
            [
              'FROM python:3.13-slim',
              'Small base image. Python 3.13 is the newest the pinned wheels all support.',
            ],
            [
              'COPY requirements.txt .',
              "Dependencies first, so code changes don't reinstall them.",
            ],
            ['useradd --uid 10001 basil', 'Never run as root.'],
          ],
        },
        {
          name: 'requirements.txt',
          code: 'google-adk[a2a]==2.17.1\nlitellm==1.96.2\nmcp==2.4.0\naiosqlite==0.22.1\nuvicorn',
          notes: [
            [
              'google-adk[a2a]==2.17.1',
              'Pin exactly: ADK changes fast. The a2a extra is for Station 10.',
            ],
          ],
        },
        {
          name: '.dockerignore',
          code: '.venv/\n__pycache__/\n.adk/\n*.db\n.env\n**/.env\n.git/\ntests/\nhouse_docs/',
          notes: [
            ['.env', 'Secrets and local settings never go in the image.'],
            ['*.db', 'Local SQLite sessions and memory stay local.'],
          ],
        },
        {
          name: '.gcloudignore',
          code: '.venv/\n__pycache__/\n.adk/\n*.db\n.env\n**/.env\n.git/\ntests/\nhouse_docs/',
          notes: [['.venv/', 'Without this, gcloud uploads your whole virtualenv to Cloud Build.']],
        },
      ],
      lab: [
        {
          text: 'Create «main.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'main.py',
        },
        {
          text: 'Create «Dockerfile» in VS Code, or paste this block in the WSL terminal.',
          file: 'Dockerfile',
        },
        {
          text: 'Create «requirements.txt» in VS Code, or paste this block in the WSL terminal.',
          file: 'requirements.txt',
        },
        {
          text: 'Create «.dockerignore» in VS Code, or paste this block in the WSL terminal.',
          file: '.dockerignore',
        },
        {
          text: 'Create «.gcloudignore» in VS Code, or paste this block in the WSL terminal.',
          file: '.gcloudignore',
        },
        {
          text: 'Build the image locally first. A broken image is much faster to debug here than in Cloud Build.',
          code: "docker build -q -t basil:local . && docker images basil:local --format '{{.Repository}}:{{.Tag}} {{.Size}}'",
          output: 'sha256:…\nbasil:local 624MB',
        },
        {
          text: 'Start it on port 8282.',
          code: 'docker run -d --rm --name basil-local -p 8282:8080 basil:local\nsleep 4; curl -s localhost:8282/list-apps; echo',
          output: '["basil","courier","digest"]',
          predict: {
            prompt: 'What will /list-apps return?',
            options: [
              '["basil","courier","digest"]: every folder with an agent.py',
              '["basil"] only, because main.py lives next to it',
              'An empty list until a session exists',
              '404, because web=False turns the API off',
            ],
            answers: [0],
            why: "agents_dir is scanned. If you don't want an agent served by this service, don't ship its folder in this image (or give it its own service).",
          },
        },
        {
          text: 'The API is there without the dev UI. Create a session the way a website would.',
          code: "curl -s -X POST localhost:8282/apps/basil/users/u1/sessions/s1 -H 'Content-Type: application/json' -d '{}'; echo",
          output:
            '{"id":"s1","appName":"basil","userId":"u1","state":{},"events":[],"lastUpdateTime":1797875806.13}',
        },
        {
          text: "Stop the container. Model calls need credentials, and on Cloud Run those come from the service's own identity, which is the next lesson.",
          code: 'docker stop basil-local',
          output: 'basil-local',
        },
        {
          text: 'Commit.',
          code: 'git add -A && git commit -qm "Station 9: container" && git push -q',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            'Basil runs on Cloud Run with session_service_uri=sqlite:///basil.db. What happens on a busy Friday?',
          options: [
            'Each instance has its own empty file, and a deploy or scale-down wipes it, so guests get forgotten mid-conversation',
            'It works: SQLite is a real database',
            'Cloud Run shares the file between instances',
            'ADK refuses to start',
          ],
          answers: [0],
          why: 'Container disks are per instance and temporary. Use a managed session store (Agent Runtime sessions or Cloud SQL) when you need sessions to survive.',
        },
      ],
    },
    {
      slug: 'least-privilege',
      title: 'Least privilege: an identity, a secret, private services',
      pain: 'The quick way is to deploy with the default compute service account, put the API key in an environment variable, and add «--allow-unauthenticated» to both services. Now anyone on the internet can call The Pass and issue refunds, and the key sits in plain text in the service config.',
      fix: "So you give Basil a **runtime service account** with only «roles/aiplatform.user», keep the key in **Secret Manager**, and make both services **private**. Basil calls The Pass with an **ID token** for its URL, and only Basil's identity has «roles/run.invoker» on it.",
      body: '| Layer | What it stops |\n|---|---|\n| «--no-allow-unauthenticated» | Calls without a Google ID token: Cloud Run answers 403 before your code runs |\n| «roles/run.invoker» on pass for basil-runtime only | Other identities in your project calling The Pass |\n| «--set-secrets PASS_API_KEY=pass-api-key:latest» | The key showing up in «gcloud run services describe» or in the repo |\n| Runtime SA with one role | A compromised Basil reading your buckets or deploying services |\n\n«pass_client.py» already handles this: when «PASS_AUDIENCE» is set, it fetches an ID token from the metadata server for that audience and sends it as «Authorization: Bearer …».',
      note: '**Two real surprises from building this course.** A brand-new region in a project can refuse the first deploy with Project failed to initialize in this region due to quota exceeded; deploying to another region worked straight away. And an IAM grant takes about a minute to reach Cloud Run: calls in that minute get 403 even though the policy already shows the binding.',
      webApp: [
        ['An IAM role per Lambda function', 'A runtime service account per Cloud Run service'],
        ['Secrets in .env', 'Secret Manager, mounted as env vars at deploy'],
      ],
      files: [
        {
          name: 'pass/Dockerfile',
          code: 'FROM python:3.13-slim\nENV PYTHONUNBUFFERED=1\nWORKDIR /app\nCOPY pass_api.py .\nUSER 10001\nCMD ["python", "pass_api.py"]',
          notes: [['USER 10001', 'Not root, even for the back office.']],
        },
        {
          name: 'basil/pass_client.py',
          code: '"""Small HTTP client for The Pass. Tools call api(); they never raise for HTTP errors."""\nimport json\nimport os\nimport urllib.error\nimport urllib.request\n\nTIMEOUT_S = float(os.environ.get("PASS_TIMEOUT_S", "5"))\n\n\ndef _id_token(audience: str) -> str:\n    """On Cloud Run, a private service is called with an ID token for its URL (from the metadata server)."""\n    import google.auth.transport.requests\n    import google.oauth2.id_token\n    return google.oauth2.id_token.fetch_id_token(google.auth.transport.requests.Request(), audience)\n\n\ndef api(method: str, path: str, body: dict | None = None) -> tuple[int, dict]:\n    """Calls The Pass and returns (status_code, json_body). Status 0 means unreachable."""\n    url = os.environ.get("PASS_URL", "http://localhost:8090").rstrip("/") + path\n    data = json.dumps(body).encode() if body is not None else None\n    req = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json"})\n    audience = os.environ.get("PASS_AUDIENCE")        # set on Cloud Run: the Pass service URL\n    if audience:\n        req.add_header("Authorization", f"Bearer {_id_token(audience)}")\n    key = os.environ.get("PASS_API_KEY")\n    if key:\n        req.add_header("X-Pass-Key", key)\n    try:\n        with urllib.request.urlopen(req, timeout=TIMEOUT_S) as r:\n            return r.status, json.loads(r.read() or b"{}")\n    except urllib.error.HTTPError as e:\n        try:\n            return e.code, json.loads(e.read() or b"{}")\n        except json.JSONDecodeError:\n            return e.code, {"error": e.reason}\n    except (urllib.error.URLError, TimeoutError) as e:\n        return 0, {"error": f"The Pass is unreachable: {e}"}',
          notes: [
            [
              'def _id_token(audience: str) -> str:',
              "On Cloud Run the metadata server signs a token for the given audience: The Pass's URL.",
            ],
            [
              'audience = os.environ.get("PASS_AUDIENCE")',
              'Unset locally, so nothing changes on your laptop.',
            ],
          ],
          collapsed: true,
          reference: true,
        },
      ],
      lab: [
        {
          text: "Set the variables you'll use from here on. Put them in «~/.brigaderc» if you work over several days.",
          code: 'export P=$(gcloud config get-value project)\nexport REGION=europe-west2            # London. See the quota note below if a deploy fails here.\nexport SA=basil-runtime@$P.iam.gserviceaccount.com\necho "$P $REGION"',
          output: 'my-project europe-west2',
          cloud: true,
        },
        {
          text: 'Enable the services a source deploy needs.',
          code: 'gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com',
          output: 'Operation "operations/acf.p2-…" finished successfully.',
          cloud: true,
        },
        {
          text: "Create Basil's identity with one role.",
          code: 'gcloud iam service-accounts create basil-runtime --display-name="Basil runtime"\ngcloud projects add-iam-policy-binding $P --member=serviceAccount:$SA --role=roles/aiplatform.user --condition=None --format="value(etag)"',
          output:
            'Created service account [basil-runtime].\nUpdated IAM policy for project [my-project].\nBwZjKIHn2bg=',
          cloud: true,
        },
        {
          text: "Make a random API key for The Pass, store it as a secret, and let only Basil's identity read it.",
          code: 'printf "%s" "$(openssl rand -hex 16)" | gcloud secrets create pass-api-key --data-file=- --replication-policy=automatic\ngcloud secrets add-iam-policy-binding pass-api-key --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor --format="value(etag)"',
          output:
            'Created version [1] of the secret [pass-api-key].\nUpdated IAM policy for secret [pass-api-key].\nBwZjKIJ94hs=',
          cloud: true,
        },
        {
          text: 'Create «pass/Dockerfile» in VS Code, or paste this block in the WSL terminal.',
          file: 'pass/Dockerfile',
        },
        {
          text: 'Deploy The Pass, private. Cloud Build builds the image from «pass/»; the first deploy also creates the Artifact Registry repository.',
          code: 'gcloud run deploy pass --source pass --region $REGION --no-allow-unauthenticated \\\n  --service-account $SA --set-secrets PASS_API_KEY=pass-api-key:latest --quiet',
          output:
            'Building using Dockerfile and deploying container to Cloud Run service [pass] in project [my-project] region [europe-west2]\n…\nDone.\nService [pass] revision [pass-00001-x8b] has been deployed and is serving 100 percent of traffic.\nService URL: https://pass-123456789012.europe-west2.run.app',
          cloud: true,
        },
        {
          text: 'A real failure from building this course: the first deploy in a region the project had never used. Nothing is wrong with your code. Set «REGION» to another region (europe-west1, us-central1) and deploy again.',
          code: 'gcloud run deploy pass --source pass --region $REGION …',
          output:
            'Creating Revision.............failed\nDeployment failed\nERROR: (gcloud.run.deploy) Project failed to initialize in this region due to quota exceeded.',
          breakIt: true,
          cloud: true,
        },
        {
          text: 'Keep the URL and try it without a token.',
          code: 'export PASS_URL=$(gcloud run services describe pass --region $REGION --format=\'value(status.url)\')\ncurl -s -o /dev/null -w "%{http_code}\\n" $PASS_URL/menu',
          output: '403',
          predict: {
            prompt: 'What does curl get from the private Pass without a token?',
            options: [
              '403 from Cloud Run, before pass_api.py sees the request',
              '401 from pass_api.py: missing X-Pass-Key',
              '200: the menu is public',
              'A redirect to a Google sign-in page',
            ],
            answers: [0],
            why: "Cloud Run's front end checks the ID token and the invoker role first. Your code never runs.",
          },
          cloud: true,
        },
        {
          text: "Let Basil's identity, and only it, call The Pass.",
          code: 'gcloud run services add-iam-policy-binding pass --region $REGION --member=serviceAccount:$SA --role=roles/run.invoker --format="value(etag)"',
          output: 'BwZjKJFKCHY=',
          cloud: true,
        },
        {
          text: "Deploy Basil from the repo root, with The Pass's URL as both the address and the token audience.",
          code: 'gcloud run deploy basil --source . --region $REGION --no-allow-unauthenticated \\\n  --service-account $SA --memory 1Gi \\\n  --set-env-vars GOOGLE_GENAI_USE_VERTEXAI=TRUE,GOOGLE_CLOUD_PROJECT=$P,GOOGLE_CLOUD_LOCATION=global,BASIL_PROVIDER=vertex,PASS_URL=$PASS_URL,PASS_AUDIENCE=$PASS_URL \\\n  --set-secrets PASS_API_KEY=pass-api-key:latest --quiet',
          output:
            '…\nDone.\nService [basil] revision [basil-00001-rc2] has been deployed and is serving 100 percent of traffic.\nService URL: https://basil-123456789012.europe-west2.run.app',
          cloud: true,
        },
        {
          text: 'Call Basil the way a backend would: with an ID token. Your own user has «run.invoker» as project owner.',
          code: 'export BASIL_URL=$(gcloud run services describe basil --region $REGION --format=\'value(status.url)\')\nTOKEN=$(gcloud auth print-identity-token)\ncurl -s -o /dev/null -w "no token: %{http_code}\\n" $BASIL_URL/list-apps\ncurl -s -H "Authorization: Bearer $TOKEN" $BASIL_URL/list-apps; echo',
          output: 'no token: 403\n["basil","courier","digest"]',
          cloud: true,
        },
        {
          text: "Ask an allergen question straight after the invoker grant. Within about a minute, IAM hasn't reached Cloud Run yet, so the kitchen's get_menu calls get 403 and Basil falls back to the duty manager. The Pass's request log shows the reason.",
          code: 'curl -s -X POST -H "Authorization: Bearer $TOKEN" -H \'Content-Type: application/json\' $BASIL_URL/apps/basil/users/u1/sessions/s1 -d \'{}\' > /dev/null\ncurl -s -X POST -H "Authorization: Bearer $TOKEN" -H \'Content-Type: application/json\' $BASIL_URL/run \\\n  -d \'{"appName":"basil","userId":"u1","sessionId":"s1","newMessage":{"role":"user","parts":[{"text":"Is the crab toast ok for an egg allergy?"}]}}\' \\\n  | python3 -c \'import json,sys; [print(e["author"], "->", p.get("functionCall",{}).get("name") or p.get("text","")[:200]) for e in json.load(sys.stdin) for p in e.get("content",{}).get("parts",[]) if not p.get("thought")]\'\ngcloud logging read \'resource.type="cloud_run_revision" AND resource.labels.service_name="pass" AND httpRequest.status=403\' --limit 2 --freshness 10m --format="value(httpRequest.status,textPayload)"',
          output:
            "basil -> transfer_to_agent\nkitchen -> get_menu\nkitchen -> get_menu\nkitchen -> I'm sorry, I cannot confirm the allergens for the crab toast at the moment. Please contact the duty manager on 020 7946 0321 for assistance.\n403\tThe request was not authenticated. … The IAM principal lacks {run.routes.invoke} permission. …",
          breakIt: true,
          cloud: true,
        },
        {
          text: 'Wait a minute and ask again in a new session.',
          code: 'curl -s -X POST -H "Authorization: Bearer $TOKEN" -H \'Content-Type: application/json\' $BASIL_URL/apps/basil/users/u1/sessions/s2 -d \'{}\' > /dev/null\ncurl -s -X POST -H "Authorization: Bearer $TOKEN" -H \'Content-Type: application/json\' $BASIL_URL/run \\\n  -d \'{"appName":"basil","userId":"u1","sessionId":"s2","newMessage":{"role":"user","parts":[{"text":"Is the crab toast ok for an egg allergy?"}]}}\' \\\n  | python3 -c \'import json,sys; [print(e["author"], "->", p.get("functionCall",{}).get("name") or p.get("text","")[:200]) for e in json.load(sys.stdin) for p in e.get("content",{}).get("parts",[]) if not p.get("thought")]\'',
          output:
            'basil -> transfer_to_agent\nkitchen -> get_menu\nkitchen -> The Cornish crab on toast contains eggs, as well as crustaceans and gluten, so it would not be suitable for an egg allergy.\nPlease note that our kitchen also handles nuts.',
          cloud: true,
        },
        {
          text: "Read Basil's startup logs. Two lines from ADK matter: sessions are in memory, and transfers defeat prompt caching.",
          code: 'gcloud logging read \'resource.type="cloud_run_revision" AND resource.labels.service_name="basil" AND (textPayload:"in-memory" OR textPayload:"context_cache_config")\' --limit 2 --freshness 30m --format="value(textPayload)"',
          output:
            'App "basil" can transfer between agents but has no context_cache_config. Every transfer swaps the system instruction and the tool set, so the request prefix changes and the whole prompt is re-sent uncached after each transfer. Set context_cache_config on the app to give each agent its own cache.\nDetected Cloud Run/Kubernetes runtime; using in-memory services instead of local .adk storage. Set ADK_FORCE_LOCAL_STORAGE=1 to force local storage.',
          cloud: true,
        },
        {
          text: 'Save the URLs for later stations and commit.',
          code: 'echo "export PASS_URL=$PASS_URL BASIL_URL=$BASIL_URL REGION=$REGION" >> ~/.brigaderc\ngit add -A && git commit -qm "Station 9: on Cloud Run" && git push -q',
        },
      ],
      checks: [
        {
          type: 'match',
          prompt: 'Match each protection to what it stops.',
          pairs: [
            ['--no-allow-unauthenticated', 'Anonymous calls from the internet'],
            ['run.invoker on pass for basil-runtime', 'Other identities calling the back office'],
            ['--set-secrets', 'The API key showing in the service config'],
            [
              'A runtime SA with only aiplatform.user',
              'A compromised agent touching other resources',
            ],
          ],
          why: 'Each layer closes a different door. Together they mean a leaked Basil URL alone is useless.',
        },
      ],
    },
  ],
  mission: {
    title: 'Doors that stay shut',
    brief: 'Prove the deployment is as private as you think, and make sessions survive.',
    tasks: [
      'Show that your own user can call Basil but cannot call The Pass directly without impersonating basil-runtime (read the IAM policy of both services)',
      "Confirm the API key isn't visible in «gcloud run services describe basil» (only the secret reference is)",
      "Set «--min-instances 0» explicitly and read the service's YAML to confirm idle costs nothing",
      'Give Basil a session store that survives a redeploy: an Agent Runtime instance («agentengine://») or Cloud SQL, set through «SESSION_SERVICE_URI»',
      'Prove it: create session s9, redeploy with a changed env var, GET the session back',
    ],
    hint: "For Agent Runtime sessions you need a reasoning engine resource: create one with the vertexai SDK's agent_engines.create() (no agent code needed), then use its numeric ID. The runtime SA needs aiplatform.user, which it has.",
    solution:
      'gcloud run services get-iam-policy pass --region $REGION\ngcloud run services describe basil --region $REGION --format=yaml | grep -A3 PASS_API_KEY\n# Sessions (not run while building this course: check the current Agent Runtime docs):\npython - <<\'PY\'\nimport vertexai\nclient = vertexai.Client(project="my-project", location="europe-west2")\nengine = client.agent_engines.create()\nprint(engine.api_resource.name)    # projects/…/reasoningEngines/1234567890\nPY\ngcloud run services update basil --region $REGION --update-env-vars SESSION_SERVICE_URI=agentengine://1234567890\nTOKEN=$(gcloud auth print-identity-token)\ncurl -s -X POST -H "Authorization: Bearer $TOKEN" -H \'Content-Type: application/json\' $BASIL_URL/apps/basil/users/u1/sessions/s9 -d \'{}\'\ngcloud run services update basil --region $REGION --update-env-vars REDEPLOY=1\ncurl -s -H "Authorization: Bearer $TOKEN" $BASIL_URL/apps/basil/users/u1/sessions/s9',
  },
  cleanup:
    '# Keep both services: Stations 10-12 use them. Idle Cloud Run with min-instances 0 costs nothing.\ndocker rmi basil:local 2>/dev/null; true',
};
