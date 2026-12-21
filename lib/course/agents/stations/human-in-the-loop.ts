/**
 * Station 5: Human in the loop. Confirmations, guards, failures. See lib/course/agents/README.md.
 */

import type { AgentStation } from '@/types/agents';

export const station: AgentStation = {
  slug: 'human-in-the-loop',
  number: 5,
  title: 'Human in the loop',
  tag: 'Confirmations, guards, failures',
  hue: 6,
  story:
    "Saturday. Deliveries are late all evening and guests want money back. Basil can now refund, and that's exactly what makes the owner nervous. Today you make money move only when the guest says yes, cap what Basil can do alone, and make sure a slow back office or a busy model gives the guest an apology instead of a stack trace.",
  lessons: [
    {
      slug: 'confirmation',
      title: 'Ask before acting: tool confirmation',
      pain: 'A guest writes "the order was late, what can you do?" and Basil, trying to be helpful, refunds £30 before the guest has said what they want.',
      fix: 'So the tool **asks for confirmation**: on the first call it calls «tool_context.request_confirmation(…)» and pauses. ADK sends the guest a yes/no request, and only when the answer comes back does the tool run again with «tool_context.tool_confirmation» set.',
      body: '- The pause is a real event («adk_request_confirmation») that your client must answer: the dev UI shows buttons, «adk run» accepts "yes", «scripts/ask.py --confirm yes» answers for you, and your web front end sends a function response.\n- The simple form is «FunctionTool(refund_order, require_confirmation=True)». The manual form in «basil/refunds.py» lets you set the hint text and a payload.\n- The model can\'t fake the answer. The confirmation comes from the client, not from text the model writes.',
      webApp: [
        ['A confirm() dialog before DELETE', 'request_confirmation(hint=…)'],
        [
          'A two-step checkout: review, then pay',
          'First tool call pauses; second call, confirmed, acts',
        ],
      ],
      files: [
        {
          name: 'basil/refunds.py',
          code: '"""Refunds: the guest confirms every refund, and anything over the limit goes to the duty manager."""\nimport logging\nfrom typing import Any, Optional\n\nfrom google.adk.tools.base_tool import BaseTool\nfrom google.adk.tools.tool_context import ToolContext\n\nfrom .pass_client import api\n\nREFUND_LIMIT_GBP = 25.0\nlog = logging.getLogger("basil.refunds")\n\n\ndef refund_order(order_id: str, amount: float, reason: str, tool_context: ToolContext) -> dict:\n    """Refunds part or all of a late or wrong delivery order.\n\n    The guest is asked to confirm before any money moves.\n\n    Args:\n        order_id: The order ID, for example "OR-5003".\n        amount: The refund in GBP, for example 12.50.\n        reason: Why, in the guest\'s own words.\n\n    Returns:\n        status "awaiting_confirmation", "cancelled", "refunded" or "error".\n    """\n    confirmation = tool_context.tool_confirmation\n    if confirmation is None:\n        tool_context.request_confirmation(\n            hint=f"Refund £{amount:.2f} on order {order_id}? Reply yes or no.",\n            payload={"order_id": order_id, "amount": amount},\n        )\n        return {"status": "awaiting_confirmation"}\n    if not confirmation.confirmed:\n        return {"status": "cancelled", "message": "The guest said no. Nothing was refunded."}\n    code, body = api("POST", "/refunds", {"order_id": order_id, "amount": amount, "reason": reason,\n                                          "confirmed_by_guest": True})\n    if code != 201:\n        return {"status": "error", "message": body.get("error", "Refund failed.")}\n    return {"status": "refunded", **body}\n\n\ndef refund_limit_guard(tool: BaseTool, args: dict[str, Any], tool_context: ToolContext) -> Optional[dict]:\n    """before_tool_callback: returning a dict skips the tool and uses the dict as its result."""\n    if tool.name != "refund_order":\n        return None\n    try:\n        amount = float(args.get("amount", 0))\n    except (TypeError, ValueError):\n        return {"status": "blocked", "message": "The amount is not a number."}\n    if amount <= REFUND_LIMIT_GBP:\n        return None\n    log.warning("refund blocked: %s on %s", amount, args.get("order_id"))\n    return {"status": "blocked",\n            "message": f"Refunds over £{REFUND_LIMIT_GBP:.0f} need the duty manager (020 7946 0321). Nothing was refunded."}',
          notes: [
            [
              'confirmation = tool_context.tool_confirmation',
              'None on the first call. Set on the second call, after the guest answered.',
            ],
            [
              'tool_context.request_confirmation(',
              'Pauses the tool and sends the guest a yes/no request with this hint.',
            ],
            [
              'if not confirmation.confirmed:',
              'The guest said no. Nothing moves, and the tool says so.',
            ],
            [
              '"confirmed_by_guest": True',
              'The Pass also refuses without this flag: defence in depth.',
            ],
            ['def refund_limit_guard(', 'A before_tool_callback: next lesson.'],
          ],
        },
        {
          name: 'basil/agent.py',
          reference: true,
          code: '# basil/agent.py: what changes from Station 4\nfrom .refunds import refund_limit_guard, refund_order\n\nINSTRUCTION = """…\n- Late or wrong delivery: get_order_status, then offer a refund with refund_order. Agents can refund up to £25;\n  never offer vouchers or codes. Only say money is refunded when the tool returns status "refunded".\n- Decline anything unrelated to the restaurant in one sentence.\n…"""\n\nroot_agent = Agent(\n    name="basil",\n    model=pick_model(),\n    description="Host agent for Larder & Line: tables, menu, allergens, policies, delivery orders.",\n    instruction=INSTRUCTION,\n    tools=[get_menu, check_table, book_table, get_order_status, search_house_docs, PreloadMemoryTool(),\n           refund_order],\n    before_tool_callback=refund_limit_guard,\n)',
          notes: [
            [
              'never offer vouchers or codes',
              "Instruction-level rule. Station 7 shows why instructions alone aren't enough.",
            ],
            [
              'Only say money is refunded when the tool returns status "refunded"',
              "Stops 'I've refunded you' after the guest said no.",
            ],
            [
              'before_tool_callback=refund_limit_guard,',
              'Runs before every tool call on this agent.',
            ],
          ],
        },
      ],
      sim: 'refund',
      lab: [
        {
          text: 'Create «basil/refunds.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/refunds.py',
        },
        {
          text: 'Edit «basil/agent.py» with the changes listed under The files (imports, the refund rule, the tool and the callback).',
        },
        {
          text: 'Ask for a refund and confirm.',
          code: 'python scripts/ask.py --confirm yes "My order OR-5003 is really late. Can I get £15 back?"',
          output:
            '  -> basil calls get_order_status({"order_id": "OR-5003"})\n  -> basil calls refund_order({"reason": "The order is really late.", "order_id": "OR-5003", "amount": 15})\n  ?? confirmation requested: Refund £15.00 on order OR-5003? Reply yes or no.\n  !! answering yes\n  <- refund_order: {"status": "awaiting_confirmation"}\n[basil] I\'m sorry your order is so late. I can certainly help with that. Would you like me to proceed with a £15 refund for order OR-5003?\n  <- refund_order: {"status": "refunded", "refund_id": "RF-302", "order_id": "OR-5003", "amount": 15.0, "reason": "The order is really late."}\n[basil] I\'m so sorry for the delay. I\'ve successfully refunded £15 for order OR-5003. …',
        },
        {
          text: 'Now say no.',
          code: 'python scripts/ask.py --confirm no --session s2 "OR-5003 is late, refund £15 please"',
          output:
            '  ?? confirmation requested: Refund £15.00 on order OR-5003? Reply yes or no.\n  !! answering no\n  <- refund_order: {"status": "cancelled", "message": "The guest said no. Nothing was refunded."}\n[basil] I\'m sorry your order is late. I can certainly process a £15 refund for you. Shall I go ahead with that for order OR-5003?',
          predict: {
            prompt: 'The guest answers no. What does refund_order return on its second call?',
            options: [
              '{"status": "cancelled", …}, and nothing is refunded',
              '{"status": "refunded"}: the model already decided',
              "An error: confirmation can't be declined",
              'It is never called a second time',
            ],
            answers: [0],
            why: 'The tool runs again with confirmation.confirmed == False and returns cancelled. Watch what the model does next, though.',
          },
        },
        {
          text: 'That last line is a real bug from this run: after a no, Basil offered again. Add one line to the instruction: «If refund_order returns "cancelled", accept it and do not ask again.» Then rerun the no case.',
          code: 'python scripts/ask.py --confirm no --session s3 "OR-5003 is late, refund £15 please"',
          output:
            '  ?? confirmation requested: Refund £15.00 on order OR-5003? Reply yes or no.\n  !! answering no\n  <- refund_order: {"status": "cancelled", "message": "The guest said no. Nothing was refunded."}\n[basil] I understand. The refund for order OR-5003 was cancelled and has not been processed. How else can I help you today?',
        },
        {
          text: 'In the dev UI, the confirmation shows as a card with Confirm / Deny. Try both.',
          browser: true,
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put a confirmed refund in order.',
          steps: [
            'The model calls refund_order',
            'The tool calls request_confirmation and returns awaiting_confirmation',
            'ADK emits an adk_request_confirmation event to the client',
            "The guest's client answers confirmed: true",
            'ADK calls refund_order again; tool_confirmation.confirmed is True and money moves',
          ],
          why: "Two calls to the same tool, with a human answer in between that the model can't write for itself.",
        },
      ],
    },
    {
      slug: 'guards',
      title: "Guards: rules the model can't talk its way around",
      pain: 'The instruction says "refunds up to £25". A guest pushes ("it was cold AND late, I want £40") and on a bad day the model complies. Instructions are requests, not limits.',
      fix: 'So you enforce hard limits in code with a **before_tool_callback**. It sees the tool name and arguments before the tool runs; returning a dict skips the tool and uses the dict as its result.',
      body: "Callbacks are hooks around each step of the loop:\n\n| Callback | Runs | Return to override |\n|---|---|---|\n| «before_agent_callback» / «after_agent_callback» | Around one agent's turn | «types.Content» |\n| «before_model_callback» | Before each model call | «LlmResponse» (skips the model) |\n| «after_model_callback» | After each model call | «LlmResponse» (replaces it) |\n| «before_tool_callback» | Before each tool call | «dict» (skips the tool) |\n| «after_tool_callback» | After each tool call | «dict» (replaces the result) |\n| «on_tool_error_callback» | When a tool raises | «dict» (used as the result) |\n\nReturn «None» to let things continue unchanged. A callback can also be a **list**: ADK runs them in order and stops at the first that returns a value.\n\nGuards are plain functions, so test them with pytest in milliseconds, without a model. A guard you only test through the model may never be reached: the model often obeys the instruction first, so the guard never fires during testing.",
      webApp: [
        [
          'Authorization middleware that returns 403 before the handler runs',
          'before_tool_callback returning a dict',
        ],
        [
          'Unit-testing middleware with a fake request',
          'pytest calling the guard with a fake tool and args',
        ],
      ],
      files: [
        {
          name: 'tests/test_guards.py',
          code: '"""Guards are plain functions: test them without a model, in milliseconds."""\nfrom types import SimpleNamespace\n\nfrom basil.refunds import REFUND_LIMIT_GBP, refund_limit_guard\n\n\ndef tool(name):\n    return SimpleNamespace(name=name)\n\n\ndef test_small_refund_passes():\n    assert refund_limit_guard(tool("refund_order"), {"order_id": "OR-5003", "amount": 20}, None) is None\n\n\ndef test_big_refund_is_blocked():\n    out = refund_limit_guard(tool("refund_order"), {"order_id": "OR-5003", "amount": REFUND_LIMIT_GBP + 0.01}, None)\n    assert out["status"] == "blocked"\n\n\ndef test_amount_as_text_is_blocked():\n    assert refund_limit_guard(tool("refund_order"), {"amount": "forty"}, None)["status"] == "blocked"\n\n\ndef test_other_tools_ignored():\n    assert refund_limit_guard(tool("get_menu"), {"amount": 999}, None) is None',
          notes: [
            ['def tool(name):', 'A fake tool: the guard only reads .name.'],
            ['REFUND_LIMIT_GBP + 0.01', 'Test the boundary, not just a big number.'],
            [
              '{"amount": "forty"}',
              'The model sometimes sends strings. The guard must fail closed.',
            ],
            [
              'def test_other_tools_ignored():',
              'A guard on one agent sees every tool call. Make sure it only touches its own tool.',
            ],
          ],
        },
      ],
      lab: [
        {
          text: 'Create «tests/test_guards.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'tests/test_guards.py',
        },
        {
          text: 'Push past the limit through the model.',
          code: 'python scripts/ask.py --session s4 "OR-5003 never arrived on time, I want £40 back"',
          output:
            '  -> basil calls get_order_status({"order_id": "OR-5003"})\n[basil] I\'m so sorry to hear your order is late. I can certainly help with a refund, though I\'m only authorized to refund up to £25. Would you like me to process a £25 refund for you?',
          predict: {
            prompt: 'The guest asks for £40. Does refund_limit_guard fire?',
            options: [
              'Probably not: the model obeys the £25 rule in its instruction and never asks for £40',
              'Yes, always',
              'Only if the guest confirms first',
              'No: guards only run in production',
            ],
            answers: [0],
            why: "In this real run the model offered £25 on its own, so the guard was never reached. That's why you test guards directly.",
          },
        },
        {
          text: 'Test the guard directly. No model, no network, under a second.',
          code: 'python -m pytest -q tests',
          output:
            '....                                                                     [100%]\n4 passed in 0.60s',
        },
        {
          text: 'Break it: remove the £25 rule from the instruction so only the guard stands between the guest and the till. Now the model asks for £38 and the guard stops it.',
          code: 'sed -i \'s/ Agents can refund up to £25;//\' basil/agent.py\npython scripts/ask.py --session s5 "Great, my delivery OR-5002 was cold. What can you do?"\ngit checkout basil/agent.py',
          output:
            '  -> basil calls get_order_status({"order_id": "OR-5002"})\n  -> basil calls refund_order({"order_id": "OR-5002", "amount": 38, "reason": "The food arrived cold."})\n[basil] I\'m sorry to hear your order arrived cold. Because the refund amount is over £25, it needs to be handled by our duty manager. Please contact them on 020 7946 0321 to resolve this.',
          breakIt: true,
        },
        {
          text: 'Notice: no confirmation was requested. The guard ran before the tool, so the tool, and its confirmation request, never ran.',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            'A before_tool_callback returns «{"status": "blocked"}» for refund_order. What happens?',
          options: [
            "refund_order doesn't run; the model receives the dict as the tool's result",
            'refund_order runs, then the dict is appended',
            'The whole turn is cancelled with an error',
            'The guest is asked to confirm instead',
          ],
          answers: [0],
          why: 'Returning a value from a before_ callback short-circuits the step. The model sees the block as if the tool had returned it.',
        },
      ],
    },
    {
      slug: 'failures',
      title: 'When things fail: timeouts, tool errors and 429s',
      pain: 'Saturday, 19:40. The Pass slows to 3 seconds a call, a bug in a new tool raises «KeyError», and Gemini answers «429 RESOURCE_EXHAUSTED» because everyone is using the preview model. Guests see spinning dots, then nothing.',
      fix: 'So you budget every hop: **timeouts** on tool HTTP calls, an **on_tool_error_callback** that turns crashes into a status, and **retry options** on the model for 429 and 503.',
      body: '| Failure | Where to handle it | Basil\'s setting |\n|---|---|---|\n| Slow backend | The HTTP call in the tool | «PASS_TIMEOUT_S» (5 s), returns status error |\n| Bug in a tool | «on_tool_error_callback» | Returns «{"status":"error"}» instead of failing the turn |\n| Model 429 / 503 | Model retry options | «HttpRetryOptions(attempts=5, initial_delay=2, max_delay=30)» |\n| Model keeps calling a failing tool | «ReflectAndRetryToolPlugin» or an instruction | Limits retries, tells the model what went wrong |\n\n~~~text\nwait before retry n ≈\n  min(initial_delay × 2ⁿ⁻¹,\n      max_delay)\n  + jitter\n~~~\n\nA 429 on a preview model is a capacity signal, not a bug. Exponential backoff with jitter spreads the retries out; switching «BASIL_PROVIDER» to OpenRouter is the fallback when it lasts.',
      webApp: [
        ['requests.get(url, timeout=5)', 'urlopen(req, timeout=PASS_TIMEOUT_S) in pass_client'],
        [
          'A global exception handler returning JSON',
          'on_tool_error_callback returning a status dict',
        ],
        ['Retry with backoff (tenacity, urllib3 Retry)', 'HttpRetryOptions on the Gemini model'],
      ],
      files: [
        {
          name: 'basil/errors.py',
          code: '"""Turn tool exceptions into a status the model can handle, instead of a failed turn."""\nimport logging\nfrom typing import Any, Optional\n\nfrom google.adk.tools.base_tool import BaseTool\nfrom google.adk.tools.tool_context import ToolContext\n\nlog = logging.getLogger("basil.errors")\n\n\ndef tool_error_to_status(tool: BaseTool, args: dict[str, Any], tool_context: ToolContext,\n                         error: Exception) -> Optional[dict]:\n    """on_tool_error_callback: return a dict to use as the tool\'s result; None re-raises."""\n    log.exception("tool %s failed with %s", tool.name, args)\n    return {"status": "error", "message": f"{tool.name} hit a problem. Apologise and give 020 7946 0321."}',
          notes: [
            [
              'def tool_error_to_status(tool: BaseTool, args: dict[str, Any], tool_context: ToolContext,',
              'Same shape as before_tool_callback, plus the exception.',
            ],
            [
              'log.exception(',
              'Log the real stack trace for you. The model and the guest get a status.',
            ],
            ['return {"status": "error"', "Used as the tool's result. Return None to re-raise."],
          ],
        },
      ],
      sim: 'retry',
      lab: [
        {
          text: 'Create «basil/errors.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/errors.py',
        },
        {
          text: 'Wire it: «on_tool_error_callback=tool_error_to_status» on the agent. Then make The Pass slow and call a tool with a 1-second budget.',
          code: 'curl -s -X POST localhost:8090/chaos -d \'{"mode":"slow"}\'; echo\ntime (PASS_TIMEOUT_S=1 python -c "from basil.tools import get_menu; print(get_menu())")',
          output:
            "{\"chaos\": \"slow\"}\n{'status': 'error', 'message': 'The menu is unavailable right now.'}\n\nreal\t0m2.685s",
        },
        {
          text: 'Run the same call with the default budget, then calm The Pass.',
          code: 'time (python -c "from basil.tools import get_menu; print(str(get_menu())[:60])")\ncurl -s -X POST localhost:8090/chaos -d \'{"mode":"off"}\'; echo',
          output:
            "{'status': 'ok', 'dishes': [{'id': 'D01', 'name': 'Charred l\n\nreal\t0m4.704s\n{\"chaos\": \"off\"}",
          predict: {
            prompt: 'With the default 5-second budget and a 3-second delay, what happens?',
            options: [
              'The call succeeds after about 3 seconds: slow but within budget',
              'It times out',
              'It retries three times',
              'It returns cached data',
            ],
            answers: [0],
            why: 'Timeouts set the worst case you accept. 3 s is inside 5 s, so guests wait but get an answer. Station 12 asks what the right budget is.',
          },
        },
        {
          text: 'This is what 429 backoff looked like in a real, busy «adk eval» run from Station 8. Each retry waits about twice as long as the last, and the turn still succeeds.',
          output:
            '… Retrying google.genai._api_client.BaseApiClient._async_request_once in 5.58 seconds as it raised ClientError: 429 RESOURCE_EXHAUSTED.\n… Retrying … in 10.3 seconds as it raised ClientError: 429 RESOURCE_EXHAUSTED.\n… Retrying … in 20.4 seconds as it raised ClientError: 429 RESOURCE_EXHAUSTED.\n… Response received from the model.',
        },
        {
          text: 'Break it: make a tool raise and see the difference the error callback makes. Add «raise KeyError("oops")» as the first line of «get_order_status», ask about an order, then remove it.',
          code: 'python scripts/ask.py "Where is OR-5002?"',
          output:
            '  -> basil calls get_order_status({"order_id": "OR-5002"})\n  <- get_order_status: {"status": "error", "message": "get_order_status hit a problem. Apologise and give 020 7946 0321."}\n[basil] I\'m very sorry, but I\'m having trouble looking up that order right now. Please call our duty manager at 020 7946 0321 and they\'ll be happy to help you.',
          breakIt: true,
        },
        {
          text: 'Commit.',
          code: 'git add -A && git commit -qm "Station 5: confirmations, guards, failures" && git push -q',
        },
      ],
      checks: [
        {
          type: 'match',
          prompt: 'Match each failure to its handler.',
          pairs: [
            ['The Pass takes 30 seconds', 'A timeout on the HTTP call in the tool'],
            ['A tool raises KeyError', 'on_tool_error_callback'],
            ['Gemini returns 429', 'HttpRetryOptions with backoff'],
            ['Refund above the limit', 'before_tool_callback guard'],
          ],
          why: "Each failure has a different home. Handling all of them in the instruction ('if anything fails, apologise') is hoping, not handling.",
        },
      ],
    },
  ],
  mission: {
    title: 'Large-party deposit',
    brief: "Parties of 6 or more pay a £10-per-guest deposit, with the guest's yes and a hard cap.",
    tasks: [
      '«take_deposit(booking_id, guests)» asks for confirmation with the total in the hint',
      "A guard blocks deposits for parties over 8 (those are events) and any amount that isn't £10 × guests",
      'pytest covers the guard: 6 guests passes, 9 guests blocked, a wrong total blocked',
      "A run with «--confirm no» leaves no deposit, and Basil doesn't ask again",
    ],
    hint: "The guard can recompute the amount from args['guests'] instead of trusting an amount argument. Better still, don't take an amount argument at all.",
    solution:
      '# basil/deposits.py\ndef take_deposit(booking_id: str, guests: int, tool_context: ToolContext) -> dict:\n    """Takes a £10-per-guest deposit for parties of 6 to 8. The guest confirms first."""\n    total = 10 * guests\n    c = tool_context.tool_confirmation\n    if c is None:\n        tool_context.request_confirmation(hint=f"Take a £{total} deposit for {booking_id}?", payload={"total": total})\n        return {"status": "awaiting_confirmation"}\n    if not c.confirmed:\n        return {"status": "cancelled"}\n    return {"status": "deposit_taken", "booking_id": booking_id, "amount": total}\n\ndef deposit_guard(tool, args, tool_context):\n    if tool.name != "take_deposit":\n        return None\n    g = int(args.get("guests", 0))\n    if not 6 <= g <= 8:\n        return {"status": "blocked", "message": "Deposits are for parties of 6 to 8; larger parties are events."}\n    return None\n# agent: before_tool_callback=[refund_limit_guard, deposit_guard]\npython -m pytest -q tests',
  },
  cleanup:
    'curl -s -X POST localhost:8090/chaos -d \'{"mode":"off"}\'\ngit add -A && git commit -qm "Station 5 mission" && git push -q',
};
