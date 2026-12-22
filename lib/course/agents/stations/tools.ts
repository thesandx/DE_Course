/**
 * Station 2: Tools. Hands for the agent. See lib/course/agents/README.md.
 */

import type { AgentStation } from '@/types/agents';

export const station: AgentStation = {
  slug: 'tools',
  number: 2,
  title: 'Tools',
  tag: 'Hands for the agent',
  hue: 3,
  story:
    "Thursday. A guest asks whether the crab toast has eggs, and Basil, with no menu, can only offer a phone number. Tonight Basil gets hands: Python functions that read the menu, check tables, book them and track deliveries. You'll learn how the model picks a tool, why tools return a status instead of raising, and how a tool writes to memory.",
  lessons: [
    {
      slug: 'function-tools',
      title: 'Function tools: the docstring is the API',
      pain: 'You give the agent a function called «do_it(x)». It never calls it, or calls it with the date as "next Thursday" instead of 2026-12-24.',
      fix: 'So you write **function tools** the model can read: a clear name, type hints, and a docstring that says when to use it and what format each argument takes. ADK turns that into the tool schema.',
      body: 'ADK builds a function declaration from your Python function. The model sees nothing else:\n\n| From your code | Becomes |\n|---|---|\n| Function name «check_table» | Tool name |\n| First docstring paragraph | Tool description: when to call it |\n| Type hints «date: str, party: int» | Parameter types |\n| «Args:» section | Per-parameter descriptions and formats |\n| A «tool_context: ToolContext» parameter | Hidden from the model; ADK injects it |\n\nReturn a **dict**. Put a «status» key first so the model, your logs and your guards can all branch on it.',
      webApp: [
        ['An OpenAPI spec for an endpoint', 'Name + type hints + docstring of a function tool'],
        ['A REST endpoint handler', 'A function tool: validate, call the backend, return JSON'],
      ],
      files: [
        {
          name: 'basil/pass_client.py',
          code: '"""Small HTTP client for The Pass. Tools call api(); they never raise for HTTP errors."""\nimport json\nimport os\nimport urllib.error\nimport urllib.request\n\nTIMEOUT_S = float(os.environ.get("PASS_TIMEOUT_S", "5"))\n\n\ndef _id_token(audience: str) -> str:\n    """On Cloud Run, a private service is called with an ID token for its URL (from the metadata server)."""\n    import google.auth.transport.requests\n    import google.oauth2.id_token\n    return google.oauth2.id_token.fetch_id_token(google.auth.transport.requests.Request(), audience)\n\n\ndef api(method: str, path: str, body: dict | None = None) -> tuple[int, dict]:\n    """Calls The Pass and returns (status_code, json_body). Status 0 means unreachable."""\n    url = os.environ.get("PASS_URL", "http://localhost:8090").rstrip("/") + path\n    data = json.dumps(body).encode() if body is not None else None\n    req = urllib.request.Request(url, data=data, method=method, headers={"Content-Type": "application/json"})\n    audience = os.environ.get("PASS_AUDIENCE")        # set on Cloud Run: the Pass service URL\n    if audience:\n        req.add_header("Authorization", f"Bearer {_id_token(audience)}")\n    key = os.environ.get("PASS_API_KEY")\n    if key:\n        req.add_header("X-Pass-Key", key)\n    try:\n        with urllib.request.urlopen(req, timeout=TIMEOUT_S) as r:\n            return r.status, json.loads(r.read() or b"{}")\n    except urllib.error.HTTPError as e:\n        try:\n            return e.code, json.loads(e.read() or b"{}")\n        except json.JSONDecodeError:\n            return e.code, {"error": e.reason}\n    except (urllib.error.URLError, TimeoutError) as e:\n        return 0, {"error": f"The Pass is unreachable: {e}"}',
          notes: [
            [
              'def api(method: str, path: str',
              'One way into The Pass for every tool: returns (status_code, body) and never raises for HTTP errors.',
            ],
            [
              'TIMEOUT_S =',
              "A tool without a timeout can hang a guest's turn for minutes. Station 12 tunes this.",
            ],
            [
              'X-Pass-Key',
              'Read from the environment. On Cloud Run it comes from Secret Manager (Station 9).',
            ],
            [
              'return 0, {"error": f"The Pass is unreachable',
              "Status 0 means the network failed, so tools can say 'unavailable' instead of crashing.",
            ],
          ],
        },
        {
          name: 'basil/tools.py',
          code: '"""Basil\'s tools. ADK reads each function\'s name, type hints and docstring to decide when to call it."""\nfrom google.adk.tools.tool_context import ToolContext\n\nfrom .pass_client import api\n\n\ndef get_menu() -> dict:\n    """Lists every dish on tonight\'s menu with its ID, price, allergens and whether it is vegetarian.\n\n    Returns:\n        status "ok" with dishes, or status "error".\n    """\n    code, body = api("GET", "/menu")\n    if code != 200:\n        return {"status": "error", "message": "The menu is unavailable right now."}\n    return {"status": "ok", **body}\n\n\ndef check_table(date: str, time: str, party: int) -> dict:\n    """Checks whether a table is free.\n\n    Args:\n        date: The day in YYYY-MM-DD format, for example "2026-12-23".\n        time: The sitting in HH:MM 24-hour format, for example "19:30".\n        party: Number of guests, 1 to 8.\n\n    Returns:\n        status "ok" with available (true/false), reason and up to 3 alternative times.\n    """\n    code, body = api("GET", f"/tables?date={date}&time={time}&party={party}")\n    if code != 200:\n        return {"status": "error", "message": body.get("error", "Bookings are unavailable right now.")}\n    return {"status": "ok", **body}\n\n\ndef book_table(name: str, date: str, time: str, party: int, tool_context: ToolContext) -> dict:\n    """Books a table. Only call this after the guest has agreed to the date, time and party size.\n\n    Args:\n        name: The guest\'s name for the booking.\n        date: The day in YYYY-MM-DD format.\n        time: The sitting in HH:MM 24-hour format.\n        party: Number of guests, 1 to 8.\n\n    Returns:\n        status "booked" with booking_id, or status "unavailable" with alternatives.\n    """\n    code, body = api("POST", "/bookings", {"name": name, "date": date, "time": time, "party": party})\n    if code == 201:\n        tool_context.state["user:last_booking"] = body["booking_id"]\n        tool_context.state["user:guest_name"] = name\n        return {"status": "booked", **body}\n    if code == 409:\n        return {"status": "unavailable", "reason": body.get("error"), "alternatives": body.get("alternatives", [])}\n    return {"status": "error", "message": body.get("error", "Booking failed.")}\n\n\ndef get_order_status(order_id: str) -> dict:\n    """Looks up a delivery order.\n\n    Args:\n        order_id: The order ID, for example "OR-5002".\n\n    Returns:\n        status "ok" with the order (its own status, total and eta_minutes), or status "not_found".\n    """\n    code, body = api("GET", f"/orders/{order_id.strip().upper()}")\n    if code == 404:\n        return {"status": "not_found"}\n    if code != 200:\n        return {"status": "error", "message": "Orders are unavailable right now."}\n    return {"status": "ok", "order": body}      # not **body: the order has its own "status" key',
          notes: [
            [
              'def check_table(date: str, time: str, party: int) -> dict:',
              'Name and type hints become the schema the model sees.',
            ],
            [
              'date: The day in YYYY-MM-DD format',
              "Formats in Args: are how you get 2026-12-24 instead of 'next Thursday'.",
            ],
            [
              'Only call this after the guest has agreed',
              'When-to-call rules belong in the docstring as well as the instruction.',
            ],
            [
              'tool_context: ToolContext',
              'Not shown to the model. ADK injects it: state, confirmation, the session.',
            ],
            ['tool_context.state["user:last_booking"]', 'A tool writing to memory. Next lesson.'],
            [
              'return {"status": "ok", "order": body}',
              "Nest the backend body: the order has its own 'status' key that would overwrite yours.",
            ],
          ],
        },
        {
          name: 'basil/agent.py',
          code: 'from datetime import date\n\nfrom google.adk.agents import Agent\n\nfrom .models import pick_model\nfrom .tools import book_table, check_table, get_menu, get_order_status\n\nINSTRUCTION = """You are Basil, the host at Larder & Line, a small restaurant in London.\nToday is """ + f"{date.today():%A %d %B %Y}" + """.\nHelp guests with tables, the menu, allergens and delivery orders. Be warm and brief.\n- Allergens: only state what get_menu returns. Never guess. If unsure, give the duty manager: 020 7946 0321.\n- Bookings: check_table first, read back date, time and party size, and only call book_table after the guest says yes.\n- Decline anything unrelated to the restaurant in one sentence.\nGuest so far: {user:guest_name?}. Their last booking: {user:last_booking?}."""\n\nroot_agent = Agent(\n    name="basil",\n    model=pick_model(),\n    description="Host agent for Larder & Line: tables, menu, allergens, delivery orders.",\n    instruction=INSTRUCTION,\n    tools=[get_menu, check_table, book_table, get_order_status],\n)',
          notes: [
            [
              '- Allergens: only state what get_menu returns',
              'Tool use rules: when to call, and what never to say without a tool.',
            ],
            [
              'tools=[get_menu, check_table, book_table, get_order_status]',
              'Plain functions. ADK wraps each in a FunctionTool.',
            ],
          ],
        },
      ],
      sim: 'loop',
      lab: [
        {
          text: 'Create «basil/pass_client.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/pass_client.py',
        },
        {
          text: 'Create «basil/tools.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/tools.py',
        },
        {
          text: 'Create «basil/agent.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/agent.py',
        },
        {
          text: 'Ask about allergens and a table. Watch the tool calls Basil makes on his own.',
          code: 'python scripts/ask.py "Is the hake safe for someone with a nut allergy?" "Can I get a table for 3 this Wednesday at 19:30?"',
          output:
            '[guest1] Is the hake safe for someone with a nut allergy?\n  -> basil calls get_menu({})\n  <- get_menu: {"status": "ok", "dishes": [{"id": "D01", "name": "Charred leeks, hazelnut romesco", …\n[basil] The hake with mussels and saffron broth contains fish, molluscs, and celery. It does not list nuts as an allergen, but if you\'d like to be absolutely certain, you can speak with our duty manager at 020 7946 0321.\n\n[guest1] Can I get a table for 3 this Wednesday at 19:30?\n  -> basil calls check_table({"date": "2026-12-23", "time": "19:30", "party": 3})\n  <- check_table: {"status": "ok", "available": false, "reason": "full", "alternatives": ["19:00", "20:00", "18:30"]}\n[basil] I\'m afraid we\'re fully booked at 19:30 this Wednesday. We do have availability at 18:30, 19:00, or 20:00. Would any of those work for you?',
        },
        {
          text: 'Give Basil a vague yes after he offers three times.',
          code: 'python scripts/ask.py "Can I get a table for 3 this Wednesday at 19:30?" "Yes please, name is Priya"',
          output:
            '[basil] Which of those times (18:30, 19:00, or 20:00) would you prefer for your party of 3 this Wednesday?',
          predict: {
            prompt:
              'The guest replies only "Yes please, name is Priya" after being offered three times. What does Basil do?',
            options: [
              'Asks which of the three times they want, without booking',
              'Books the first alternative, 19:00',
              'Books 19:30 anyway',
              'Calls check_table again for all three',
            ],
            answers: [0],
            why: 'The instruction says to read back date, time and party size and book only after a clear yes. An ambiguous yes gets a clarifying question.',
          },
        },
        {
          text: 'See the schema ADK built from your docstring. This is exactly what the model reads.',
          code: 'python -c "\nfrom google.adk.tools import FunctionTool\nfrom basil.tools import check_table\nimport json; print(json.dumps(FunctionTool(check_table)._get_declaration().model_dump(exclude_none=True), indent=1)[:600])"',
          output:
            '{\n "description": "Checks whether a table is free.\\n\\nArgs:\\n    date: The day in YYYY-MM-DD format, for example \\"2026-12-23\\". …",\n "name": "check_table",\n "parameters_json_schema": {\n  "properties": {\n   "date": { "title": "Date", "type": "string" },\n   "time": { "title": "Time", "type": "string" },\n   "party": { "title": "Party", "type": "integer" }\n  },\n  "required": ["date", "time", "party"], …',
        },
        {
          text: 'Break it: write the lazy version, no type hints and a one-word docstring, and look at what the model would receive.',
          code: 'python -c "\nfrom google.adk.tools import FunctionTool\ndef check_table(date, time, party): \'Tables.\'\nimport json; print(json.dumps(FunctionTool(check_table)._get_declaration().model_dump(exclude_none=True)))"',
          output:
            '{"description": "Tables.", "name": "check_table", "parameters_json_schema": {"properties": {"date": {"title": "Date"}, "time": {"title": "Time"}, "party": {"title": "Party"}}, "required": ["date", "time", "party"], …}}',
          breakIt: true,
        },
        {
          text: "No types and no formats. Gemini 3 often still guesses «2026-12-24» from the name date (this real run with the lazy tool did), so the bug hides in testing and shows up with a smaller OpenRouter model or an odd phrasing. Write the contract down; don't rely on the model being clever.",
          code: 'python scripts/ask.py "Table for 2 next Thursday at half seven?"',
          output:
            '  -> basil calls check_table({"time": "19:30", "party": 2, "date": "2026-12-24"})\n  <- check_table: {"status": "ok", "available": true, "reason": "ok", "alternatives": []}\n[basil] I can certainly help with that. We have a table for 2 on Thursday, 24 December at 19:30.',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Which part of a function tool does the model **not** see?',
          options: [
            'The tool_context: ToolContext parameter',
            'The function name',
            'The Args: descriptions',
            'The type hints',
          ],
          answers: [0],
          why: "ADK hides ToolContext from the schema and injects it when it runs the tool. Everything else is the tool's contract with the model.",
        },
      ],
    },
    {
      slug: 'tool-failures',
      title: 'Tools that fail well',
      pain: 'The Pass has a bad minute. Your tool raises «HTTPError», the turn dies with a stack trace, and the guest sees "something went wrong". Or the tool returns the raw 503 body and Basil tells the guest it\'s fully booked.',
      fix: 'So tools **catch expected failures and return a status** the model can act on («error», «not_found», «unavailable»), and the instruction says what to do with each.',
      body: '| Situation | Tool returns | Basil says |\n|---|---|---|\n| Backend 200 | «{"status":"ok", …}» | The answer |\n| Expected miss (404, 409) | «not_found» / «unavailable» + details | Offers alternatives |\n| Backend down (5xx, timeout) | «{"status":"error","message":"…unavailable right now."}» | Apologises, gives the phone number |\n| A bug in your tool | Raises | ADK reports the error; «on_tool_error_callback» (Station 5) can turn it into a status |\n\nThe trap in «{"status": "ok", **body}»: if the backend\'s JSON has its own «status» key, it silently replaces yours. Orders do («"status": "late"»), so «get_order_status» nests the body under «order».',
      webApp: [
        [
          'try/except around a downstream call, return 503 JSON',
          "Return {'status': 'error', 'message': …} from the tool",
        ],
        ['HTTP status codes', "The status key in the tool's result"],
      ],
      files: [],
      lab: [
        {
          text: 'Make The Pass flaky: half of all calls return 503.',
          code: 'curl -s -X POST localhost:8090/chaos -d \'{"mode":"flaky"}\'; echo',
          output: '{"chaos": "flaky"}',
        },
        {
          text: 'Ask three questions and watch some tool calls come back with «status: error».',
          code: 'python scripts/ask.py "Does the tart have nuts?" "Where is OR-5002?" "Is 13:00 Thursday free for 2?"',
          output:
            '  <- get_menu: {"status": "ok", "dishes": [{"id": "D01", …\n[basil] The Dark chocolate tart contains gluten, eggs, milk, and soya. Nuts are not listed as an allergen for this dish. …\n  <- get_order_status: {"status": "error", "message": "Orders are unavailable right now."}\n[basil] I\'m sorry, I can\'t check order statuses right now. Please try again later or contact us directly.\n  <- check_table: {"status": "ok", "available": true, "reason": "ok", "alternatives": []}\n[basil] Yes, we have a table for two at 13:00 this Thursday, 24 December. Would you like me to book that for you?',
          predict: {
            prompt:
              'Half of all calls now fail. One tool returns {"status": "error"}. What should Basil say for that question?',
            options: [
              "That he can't check it right now, without inventing an answer",
              'A made-up status so the guest is happy',
              'Nothing: the turn crashes',
              'He retries the tool forever',
            ],
            answers: [0],
            why: 'The tool told him it failed, so he says so. Which calls fail is random, so your run will differ; look for the error lines.',
          },
        },
        {
          text: 'Break it: use the tempting one-liner «return {"status": "ok", **body}» in «get_order_status» and print the result.',
          code: "curl -s -X POST localhost:8090/chaos -d '{\"mode\":\"off\"}' > /dev/null\npython -c \"\nfrom basil.pass_client import api\ncode, body = api('GET', '/orders/OR-5003')\nprint({'status': 'ok', **body})\"",
          output:
            "{'status': 'late', 'order_id': 'OR-5003', 'total': 64.0, 'eta_minutes': 35, 'items': ['D06', 'D06']}",
          breakIt: true,
        },
        {
          text: "The tool's own status is gone, so your logs, guards and dashboards would count a late order as an unknown status. Check the nested version instead.",
          code: 'python -c "from basil.tools import get_order_status; print(get_order_status(\'or-5003\'))"',
          output:
            "{'status': 'ok', 'order': {'order_id': 'OR-5003', 'status': 'late', 'total': 64.0, 'eta_minutes': 35, 'items': ['D06', 'D06']}}",
        },
        {
          text: 'Break it: stop The Pass (Ctrl+C in terminal 2) and call a tool. Then start it again.',
          code: 'python -c "from basil.tools import get_menu; print(get_menu())"',
          output: "{'status': 'error', 'message': 'The menu is unavailable right now.'}",
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            'A tool\'s backend returns 409 "full" with alternative times. What should the tool return?',
          options: [
            '{"status": "unavailable", "alternatives": [...]}',
            'raise RuntimeError("full")',
            '{"status": "ok"} so the model stays positive',
            'An empty dict',
          ],
          answers: [0],
          why: 'Expected business outcomes are results, not exceptions. Give the model the status and what it needs to help.',
        },
      ],
    },
    {
      slug: 'tool-context',
      title: 'ToolContext: tools that remember',
      pain: 'Priya books a table, then asks "can you move my booking to 20:00?" Basil has no idea which booking she means, because the booking ID only lived in a tool result three turns ago.',
      fix: 'So tools take a **ToolContext** and write what matters into **state**. The instruction reads it back with placeholders on every turn.',
      body: '«tool_context» is the tool\'s view of the running turn:\n\n| Member | Use |\n|---|---|\n| «tool_context.state[...]» | Read and write state (session, «user:», «app:», «temp:» keys) |\n| «tool_context.request_confirmation(…)» | Ask the guest yes/no before acting (Station 5) |\n| «tool_context.user_id», «.session» | Who is asking, in which conversation |\n| «tool_context.search_memory(…)» | Long-term memory (Station 4) |\n\nA state write becomes an event\'s «state_delta» and is saved with the session. Write **before** returning. Code after a «return» never runs, and the most common "state is empty" bug is a write placed after one.',
      webApp: [
        [
          "session['cart'] = cart_id in a handler",
          "tool_context.state['user:last_booking'] = booking_id",
        ],
        ['Reading the session in a template', '{user:last_booking?} in the instruction'],
      ],
      files: [],
      sim: 'scopes',
      lab: [
        {
          text: 'Book for real, answering yes. The last line prints the session state.',
          code: 'python scripts/ask.py "Table for 2 on Thursday at 20:00 please, name Priya" "yes"',
          output:
            '  -> basil calls check_table({"date": "2026-12-24", "time": "20:00", "party": 2})\n[basil] I can certainly help with that, Priya. I have a table for 2 available this Thursday, 24 December, at 20:00. Shall I go ahead and book that for you?\n[guest1] yes\n  -> basil calls book_table({"name": "Priya", "date": "2026-12-24", "time": "20:00", "party": 2})\n[basil] Perfect, Priya. That\'s all booked for you. Your booking reference is BK-1042. We look forward to seeing you at 20:00 this Thursday!\n\nstate: {"user:last_booking": "BK-1042", "user:guest_name": "Priya"}',
        },
        {
          text: 'In the dev UI (restart «adk web» to load the new tools), make a booking and open the State tab, then click the «book_table» event and find «actions.stateDelta».',
          output: '"stateDelta": {"user:last_booking": "BK-1046", "user:guest_name": "Priya"}',
          browser: true,
        },
        {
          text: 'Break it: move the state write **after** the return and book again. State stays empty and nothing errors.',
          code: 'cp basil/tools.py /tmp/tools.bak\npython - <<\'PY\'\np="basil/tools.py"; s=open(p).read()\ns=s.replace(\'\'\'        tool_context.state["user:last_booking"] = body["booking_id"]\n        tool_context.state["user:guest_name"] = name\n        return {"status": "booked", **body}\'\'\',\'\'\'        return {"status": "booked", **body}\n        tool_context.state["user:last_booking"] = body["booking_id"]\'\'\')\nopen(p,"w").write(s)\nPY\npython scripts/ask.py "Book 2 for Friday 13:00, name Sam. Yes, go ahead." | tail -1\ncp /tmp/tools.bak basil/tools.py',
          output: 'state: {}',
          breakIt: true,
        },
        {
          text: 'Commit.',
          code: 'git add -A && git commit -qm "Station 2: tools" && git push -q',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            'Where does a value written with «tool_context.state["user:guest_name"] = name» show up for the model on the next turn?',
          options: [
            'Wherever the instruction contains {user:guest_name?}',
            'Automatically in every model request',
            "In the tool's description",
            'Nowhere: state is only for code',
          ],
          answers: [0],
          why: 'State is data. The model sees it only where you put a placeholder (or when a tool returns it).',
        },
      ],
    },
  ],
  mission: {
    title: 'Cancel a booking',
    brief: 'Add a cancel_booking tool end to end.',
    tasks: [
      '«cancel_booking(booking_id)» calls «DELETE /bookings/<id>» and returns status «cancelled», «not_found» or «error»',
      'If the guest says "cancel my booking" without an ID, Basil uses «{user:last_booking?}»',
      'The docstring says to confirm with the guest first',
      'A two-turn «scripts/ask.py» run books then cancels, and «GET /bookings/<id>» shows cancelled',
    ],
    hint: "Copy book_table's shape. DELETE returns 200 with the booking, 404 if unknown.",
    solution:
      '# basil/tools.py\ndef cancel_booking(booking_id: str) -> dict:\n    """Cancels a table booking. Confirm the booking ID with the guest before calling.\n\n    Args:\n        booking_id: The booking reference, for example "BK-1041".\n    """\n    code, body = api("DELETE", f"/bookings/{booking_id.strip().upper()}")\n    if code == 404:\n        return {"status": "not_found"}\n    if code != 200:\n        return {"status": "error", "message": "Bookings are unavailable right now."}\n    return {"status": "cancelled", "booking": body}\n# basil/agent.py: add cancel_booking to tools and a rule:\n# - Cancelling: if the guest gives no ID, use their last booking {user:last_booking?}; confirm first.\npython scripts/ask.py "Book 2 Friday 13:00 for Sam, yes go ahead" "Actually cancel my booking please. Yes."\ncurl -s localhost:8090/bookings/BK-1047',
  },
  cleanup:
    'curl -s -X POST localhost:8090/chaos -d \'{"mode":"off"}\'\ngit add -A && git commit -qm "Station 2 mission" && git push -q',
};
