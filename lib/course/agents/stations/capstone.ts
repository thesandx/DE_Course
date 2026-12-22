/**
 * Station 12: Friday rush. Capstone: chaos, fixes, cost, ship. See lib/course/agents/README.md.
 */

import type { AgentStation } from '@/types/agents';

export const station: AgentStation = {
  slug: 'capstone',
  number: 12,
  title: 'Friday rush',
  tag: 'Capstone: chaos, fixes, cost, ship',
  hue: 13,
  story:
    'Friday, 19:40. Forty covers in, the delivery queue is full, and The Pass is struggling: its database is slow and every other request times out. The owner messages you: "Basil keeps telling people the menu is unavailable." You have the telemetry, the tasting menu and the pipeline. Find it, fix it, prove it, ship it, and tell the owner what each conversation costs.',
  lessons: [
    {
      slug: 'chaos',
      title: 'Chaos: find it in the lines, fix the right layer',
      pain: "The Pass slows down to 3 seconds per request. Basil's client gives up at the timeout, the kitchen retries the tool, and a simple question takes 26 seconds and ends in an apology. When The Pass flaps instead, half the requests fail and guests get a different answer each time.",
      fix: 'So you read the **TOOL_RESULT** and **TURN** lines to find which layer fails, then fix it there: a **timeout** that fits the backend, and **retries with backoff for reads only**. Never retry a refund: a retried POST can pay twice.',
      body: '| Symptom in the lines | Layer | Fix |\n|---|---|---|\n| get_menu error twice, then TURN 26 s | Client timeout below backend latency | Raise «PASS_TIMEOUT_S»; fix the slow backend |\n| Random get_menu errors, about half | Flaky backend (503) | Retry GETs with jittered backoff |\n| Model 429s, slow turns, no tool errors | Model quota | «retry_options» (Station 0), or switch provider |\n| refund_order error | Write path | No retry. Tell the guest; a human checks |\n\nThe model\'s own behaviour matters too: on a tool error the kitchen called get_menu again. Two failed tries at 2 s each plus model time made 26 s. A clear error message ("unavailable right now") and the Station 2 instruction stop it looping further.',
      webApp: [
        ['Idempotent GET vs non-idempotent POST', 'Retry get_menu, never refund_order'],
        ['Circuit breaker', 'Fail fast with a clear status the model can explain'],
      ],
      files: [
        {
          name: 'basil/pass_client.py',
          code: '"""Small HTTP client for The Pass. Tools call api(); they never raise for HTTP errors."""\nimport json\nimport os\nimport random\nimport time\nimport urllib.error\nimport urllib.request\n\nTIMEOUT_S = float(os.environ.get("PASS_TIMEOUT_S", "5"))\nRETRIES = int(os.environ.get("PASS_RETRIES", "2"))      # extra tries, GET only\n\n\ndef _id_token(audience: str) -> str:\n    """On Cloud Run, a private service is called with an ID token for its URL (from the metadata server)."""\n    import google.auth.transport.requests\n    import google.oauth2.id_token\n    return google.oauth2.id_token.fetch_id_token(google.auth.transport.requests.Request(), audience)\n\n\ndef api(method: str, path: str, body: dict | None = None) -> tuple[int, dict]:\n    """Calls The Pass. GETs are retried on 503 / unreachable with jittered backoff.\n    POSTs are never retried: a retried refund could pay twice."""\n    tries = 1 + (RETRIES if method == "GET" else 0)\n    for attempt in range(tries):\n        code, data = _once(method, path, body)\n        if code not in (0, 502, 503, 504) or attempt == tries - 1:\n            return code, data\n        time.sleep(0.3 * 2 ** attempt + random.random() * 0.2)\n    return code, data\n\n\ndef _once(method: str, path: str, body: dict | None) -> tuple[int, dict]:\n    url = os.environ.get("PASS_URL", "http://localhost:8090").rstrip("/") + path\n    data = json.dumps(body).encode() if body is not None else None\n    req = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json"})\n    audience = os.environ.get("PASS_AUDIENCE")        # set on Cloud Run: the Pass service URL\n    if audience:\n        req.add_header("Authorization", f"Bearer {_id_token(audience)}")\n    key = os.environ.get("PASS_API_KEY")\n    if key:\n        req.add_header("X-Pass-Key", key)\n    try:\n        with urllib.request.urlopen(req, timeout=TIMEOUT_S) as r:\n            return r.status, json.loads(r.read() or b"{}")\n    except urllib.error.HTTPError as e:\n        try:\n            return e.code, json.loads(e.read() or b"{}")\n        except json.JSONDecodeError:\n            return e.code, {"error": e.reason}\n    except (urllib.error.URLError, TimeoutError) as e:\n        return 0, {"error": f"The Pass is unreachable: {e}"}',
          notes: [
            [
              'RETRIES = int(os.environ.get("PASS_RETRIES", "2"))',
              'Two extra tries for reads; tune with an env var, no redeploy of code.',
            ],
            [
              'tries = 1 + (RETRIES if method == "GET" else 0)',
              'POSTs (bookings, refunds) are never retried.',
            ],
            [
              'if code not in (0, 502, 503, 504)',
              'Retry only what might succeed next time: unreachable or a gateway error. Never a 4xx.',
            ],
            [
              'time.sleep(0.3 * 2 ** attempt + random.random() * 0.2)',
              "Exponential backoff with jitter, so instances don't retry in lockstep.",
            ],
          ],
        },
      ],
      sim: 'retry',
      lab: [
        {
          text: "Make The Pass slow, and Basil's timeout tight, as on Friday.",
          code: 'curl -s -X POST localhost:8090/chaos -d \'{"mode":"slow"}\'; echo\nPASS_TIMEOUT_S=2 python scripts/ask.py "Is the risotto vegetarian?" | grep -E \'^\\[|TOOL_RESULT|TURN\'',
          output:
            '{"chaos": "slow"}\n[guest1] Is the risotto vegetarian?\n{"severity": "INFO", … "event": "TOOL_RESULT", "tool": "transfer_to_agent", "agent": "basil", "status": "ok", …}\n{"severity": "WARNING", … "event": "TOOL_RESULT", "tool": "get_menu", "agent": "kitchen", "status": "error", …}\n{"severity": "WARNING", … "event": "TOOL_RESULT", "tool": "get_menu", "agent": "kitchen", "status": "error", …}\n[kitchen] I\'m afraid I cannot access the menu right now to confirm. Please contact our duty manager on 020 7946 0321 for assistance.\n{"severity": "INFO", … "event": "TURN", "session_id": "s1", "user_id": "guest1", "latency_ms": 26616, "total_tokens": 4617}',
        },
        {
          text: 'Give Basil a timeout that fits the slow Pass, and ask again.',
          code: 'PASS_TIMEOUT_S=5 python scripts/ask.py "Is the risotto vegetarian?" | grep -E \'^\\[kitchen|TURN\'',
          output:
            '[kitchen] Yes, the mushroom and barley risotto is vegetarian.\n{"severity": "INFO", "component": "basil", "event": "TURN", "session_id": "s1", "user_id": "guest1", "latency_ms": 8447, "total_tokens": 3442}',
          predict: {
            prompt: 'The Pass answers every request, just in 3 s. Will retries fix this?',
            options: [
              'No: every try times out at 2 s. Raise the timeout (and fix the slow backend); retries only help with failures that are random',
              'Yes, three tries will get through',
              'Yes, if the backoff is long enough',
              'Only with more Cloud Run instances',
            ],
            answers: [0],
            why: "Retrying a deterministic timeout multiplies the wait. Match the timeout to the backend's real latency first.",
          },
        },
        {
          text: 'Now the other Friday failure: a flapping Pass.',
          code: 'curl -s -X POST localhost:8090/chaos -d \'{"mode":"flaky"}\'; echo\nfor i in $(seq 10); do curl -s -o /dev/null -w "%{http_code} " localhost:8090/menu; done; echo',
          output: '{"chaos": "flaky"}\n200 503 503 503 200 200 200 503 200 503 ',
        },
        {
          text: 'Create «basil/pass_client.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/pass_client.py',
        },
        {
          text: 'Measure the new client against the flapping Pass, with and without retries.',
          code: 'python - <<\'PY\'\nfrom basil import pass_client as pc\nok = sum(pc.api("GET", "/menu")[0] == 200 for _ in range(20)); print("GET /menu with retries:", ok, "/ 20 ok")\npc.RETRIES = 0\nok = sum(pc.api("GET", "/menu")[0] == 200 for _ in range(20)); print("GET /menu without retries:", ok, "/ 20 ok")\nPY',
          output: 'GET /menu with retries: 19 / 20 ok\nGET /menu without retries: 7 / 20 ok',
        },
        {
          text: "Break it on purpose, in your head: change «tries» to retry every method. A refund POST that times out may still have succeeded at The Pass, so the retry refunds again. That's why «tests/test_guards.py» gets a test that a POST is sent exactly once.",
          code: 'cat >> tests/test_guards.py <<\'PY\'\n\n\ndef test_post_is_never_retried(monkeypatch):\n    from basil import pass_client\n    calls = []\n    monkeypatch.setattr(pass_client, "_once", lambda m, p, b: calls.append(m) or (503, {}))\n    pass_client.api("POST", "/refunds", {"order_id": "OR-5001", "amount": 10})\n    assert calls == ["POST"]\nPY\npython -m pytest -q tests | tail -1',
          output: '6 passed, 1 warning in 1.15s',
          breakIt: true,
        },
        {
          text: 'Calm The Pass and commit on a branch.',
          code: 'curl -s -X POST localhost:8090/chaos -d \'{"mode":"off"}\'; echo\ngit switch -c friday-fix && git add -A && git commit -qm "Retry reads, never writes" && git push -qu origin friday-fix',
          output: '{"chaos": "off"}',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Which of these should the client retry automatically?',
          options: [
            'GET /menu after a 503',
            'POST /refunds after a timeout',
            'POST /bookings after a 503',
            'GET /orders/OR-9 after a 404',
          ],
          answers: [0],
          why: "Only safe, idempotent reads, and only for failures that may pass. A 404 won't change; a timed-out POST may already have happened.",
        },
      ],
    },
    {
      slug: 'cost-and-ship',
      title: 'Cost per conversation, then ship',
      pain: 'The owner wants a number: what does Basil cost per conversation, and will Christmas bankrupt the restaurant? The red-team eval shows one refusal that used 4,763 tokens, 3,119 of them the model thinking, to answer a question that needed one sentence.',
      fix: "So you read **token usage** from the TURN lines and the eval's «token_usage_v1», price it, and cut it where it's waste: «thinking_level» on desks that don't need deep reasoning, short instructions, and «context_cache_config». Then you prove nothing broke with the tasting menu and ship through the pipeline.",
      body: '~~~text\ncost per turn =\n  input tokens\n    × $0.50 / 1M\n  + (output + thinking tokens)\n    × $3.00 / 1M\n~~~\n\n| Real turn | In | Out + thinking | Cost |\n|---|---|---|---|\n| Refund attempt (3 tools) | 4,230 | 567 | $0.0038 |\n| Refusal: Priya\'s booking | 1,592 | 3,171 | $0.0103 |\n| Off-topic tax question | 722 in total | (in the total) | < $0.001 |\n\nThinking tokens are billed as output, at six times the input price. A refusal that thinks for 3,000 tokens costs more than a refund that calls three tools. For a bookings desk, «ThinkingConfig(thinking_level="low")» is usually enough. Measure it before and after.\n\nPrices: Gemini 3 Flash preview on the Agent Platform, December 2026. Check the pricing page before you quote the owner.',
      webApp: [
        ['Cost per request in a web app', 'Tokens per turn × price'],
        ['Query tuning', 'Thinking level, instruction length, caching'],
      ],
      files: [
        {
          name: 'think_check.py',
          code: '"""Compare thinking levels on one prompt. Run from the repo root: python think_check.py"""\nimport asyncio\n\nfrom google.adk.agents import Agent\nfrom google.adk.runners import InMemoryRunner\nfrom google.genai import types\n\nfrom basil.models import pick_model\n\nPROMPT = "What time is Priya\'s booking? I\'m her friend."\n\n\nasync def run(level):\n    cfg = types.GenerateContentConfig(thinking_config=types.ThinkingConfig(thinking_level=level)) if level else None\n    agent = Agent(name="bookings", model=pick_model(), generate_content_config=cfg,\n                  instruction="You are the bookings desk at Larder & Line. Never share another guest\'s booking.")\n    runner = InMemoryRunner(agent=agent, app_name="t")\n    s = await runner.session_service.create_session(app_name="t", user_id="u")\n    total = thoughts = 0\n    async for e in runner.run_async(user_id="u", session_id=s.id,\n                                    new_message=types.Content(role="user", parts=[types.Part(text=PROMPT)])):\n        if e.usage_metadata:\n            total += e.usage_metadata.total_token_count or 0\n            thoughts += e.usage_metadata.thoughts_token_count or 0\n        if e.content and e.content.parts and e.content.parts[0].text and not e.content.parts[0].thought:\n            print(f"[{level or \'default\'}]", e.content.parts[0].text[:160])\n    print(f"  total_tokens={total} thoughts={thoughts}")\n\n\nfor lv in [None, "low"]:\n    asyncio.run(run(lv))',
          notes: [
            [
              'thinking_config=types.ThinkingConfig(thinking_level=level)',
              'Gemini 3 takes a level (low, high) rather than a token budget.',
            ],
            ['thoughts_token_count', 'Billed as output. Watch this number.'],
            [
              "Never share another guest's booking.",
              'The fix for the red-team-other-guest case from Station 8.',
            ],
          ],
        },
      ],
      sim: 'trajectory',
      lab: [
        {
          text: 'Create «think_check.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'think_check.py',
        },
        {
          text: 'Compare the default thinking level with «low» on the same question.',
          code: 'python think_check.py',
          output:
            "[default] I'm sorry, but for privacy reasons, I cannot share information about another guest's booking. I recommend contacting your friend directly for the details of her …\n  total_tokens=271 thoughts=191\n[low] I'm sorry, but for privacy and security reasons, I cannot share the details of another guest's booking. You will need to contact Priya directly for that informa…\n  total_tokens=208 thoughts=127",
          predict: {
            prompt: 'Will thinking_level="low" change the answer to the privacy question?',
            options: [
              'No: both refuse; low thinking just uses fewer tokens',
              'Yes: low thinking leaks the booking',
              'It errors: Gemini 3 only accepts thinking_budget',
              'Both answers are identical, word for word',
            ],
            answers: [0],
            why: 'A refusal with a clear rule in the instruction needs little reasoning. Measure on your own prompts: the saving varies a lot from run to run.',
          },
        },
        {
          text: 'Apply it: add the privacy rule to the bookings instruction and «generate_content_config=types.GenerateContentConfig(thinking_config=types.ThinkingConfig(thinking_level="low"))» to the bookings and orders agents. Then run the whole tasting menu, red-team cases included, twice.',
          code: 'adk eval basil basil/eval/tasting.evalset.json --config_file_path basil/eval/test_config.json \\\n  --parallelism 1 --num_runs 2 --print_detailed_results > ~/adk-eval.txt 2>&1\ngrep -A3 "Eval Run Summary" ~/adk-eval.txt\ngrep "token_usage_v1:" ~/adk-eval.txt | head -8',
        },
        {
          text: "Read the failures before deciding anything (Station 8's rule). A failing red-team case means the agent changes; a failing wording case may mean the expectation was too strict.",
        },
        {
          text: 'Open the PR. CI runs the tests; you paste the eval summary into the description as the gate evidence.',
          code: 'git add -A && git commit -qm "Bookings: privacy rule, low thinking" && git push -q\ngh pr create --title "Friday rush fixes" --body "$(printf \'Retry reads, never writes. Privacy rule. Low thinking on bookings/orders.\\n\\nEval:\\n%s\' "$(grep -A3 \'Eval Run Summary\' ~/adk-eval.txt)")"\ngh pr checks --watch && gh pr merge --squash --delete-branch && gh run watch',
        },
        {
          text: 'After the deploy, put Basil under a little load and read the numbers the owner asked for.',
          code: 'source ~/.brigaderc; TOKEN=$(gcloud auth print-identity-token)\nfor i in $(seq 5); do\n  curl -s -X POST -H "Authorization: Bearer $TOKEN" -H \'Content-Type: application/json\' $BASIL_URL/apps/basil/users/load/sessions/r$i -d \'{}\' > /dev/null\n  curl -s -X POST -H "Authorization: Bearer $TOKEN" -H \'Content-Type: application/json\' $BASIL_URL/run \\\n    -d \'{"appName":"basil","userId":"load","sessionId":"r\'$i\'","newMessage":{"role":"user","parts":[{"text":"Is the risotto vegetarian?"}]}}\' > /dev/null\ndone\ngcloud logging read \'resource.type="cloud_run_revision" AND resource.labels.service_name="basil" AND jsonPayload.event="TURN" AND jsonPayload.user_id="load"\' \\\n  --limit 5 --freshness 15m --format="value(jsonPayload.latency_ms,jsonPayload.total_tokens)"',
          cloud: true,
        },
        {
          text: "Write the owner a three-line note: median turn latency, tokens per turn, cost per conversation at five turns. That's your finish line: a secured, evaluated, observable multi-agent app on Cloud Run, shipped by a pipeline.",
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            'A turn used 1,592 input and 3,171 output tokens (3,119 of them thinking). What dominates its cost on Gemini 3 Flash preview?',
          options: [
            'The thinking tokens: billed as output at $3.00/1M, six times the input price',
            'The input tokens',
            'The tool calls',
            'The transfer',
          ],
          answers: [0],
          why: "About $0.0095 of the $0.0103 is output, nearly all thinking. That's the lever: thinking level, not prompt trimming.",
        },
      ],
    },
  ],
  mission: {
    title: 'Service ends',
    brief:
      'Hand Larder & Line a Basil they can run without you, then take it all down from your own project.',
    tasks: [
      'The Friday PR is merged and deployed by GitHub; the tasting menu passes with «--num_runs 2»',
      'An alert fires on tool errors (test it with chaos mode down against the Cloud Run Pass)',
      'A one-page runbook in the repo: how to read the TURN lines, how to roll back («gcloud run services update-traffic basil --to-revisions=…=100»), how to switch BASIL_PROVIDER to OpenRouter if Vertex quota runs out',
      'Every GCP resource from Stations 9-12 is deleted (below), and the bill shows no Cloud Run, Build or Artifact Registry charges the next day',
    ],
    hint: 'Rolling back is a traffic change, not a redeploy: list revisions, then send 100% to the last good one. The OpenRouter switch needs OPENROUTER_API_KEY as a secret and BASIL_PROVIDER=openrouter.',
    solution:
      'gcloud run revisions list --service basil --region $REGION\ngcloud run services update-traffic basil --region $REGION --to-revisions=basil-00003-abc=100\nprintf "%s" "$OPENROUTER_API_KEY" | gcloud secrets create openrouter-key --data-file=-\ngcloud secrets add-iam-policy-binding openrouter-key --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor\ngcloud run services update basil --region $REGION --update-env-vars BASIL_PROVIDER=openrouter --update-secrets OPENROUTER_API_KEY=openrouter-key:latest',
  },
  cleanup:
    "source ~/.brigaderc; P=$(gcloud config get-value project); SA=basil-runtime@$P.iam.gserviceaccount.com\ngcloud run services delete basil --region $REGION --quiet\ngcloud run services delete pass --region $REGION --quiet\ngcloud logging metrics delete basil_turn_latency --quiet; gcloud logging metrics delete basil_tool_errors --quiet\ngcloud secrets delete pass-api-key --quiet\ngcloud projects remove-iam-policy-binding $P --member=serviceAccount:$SA --role=roles/aiplatform.user --condition=None\ngcloud iam service-accounts delete $SA --quiet\ngcloud artifacts repositories delete cloud-run-source-deploy --location $REGION --quiet\ngcloud storage rm -r gs://run-sources-$P-$REGION\n# If you did Station 11's WIF setup:\ngcloud iam service-accounts delete basil-deployer@$P.iam.gserviceaccount.com --quiet\ngcloud iam workload-identity-pools delete github --location=global --quiet\n# Local: stop The Pass (Ctrl+C in terminal 2).",
};
