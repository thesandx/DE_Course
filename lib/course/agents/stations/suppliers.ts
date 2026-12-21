/**
 * Station 10: Suppliers. MCP tools and A2A partners. See lib/course/agents/README.md.
 */

import type { AgentStation } from '@/types/agents';

export const station: AgentStation = {
  slug: 'suppliers',
  number: 10,
  title: 'Suppliers',
  tag: 'MCP tools and A2A partners',
  hue: 11,
  story:
    'Larder & Line signs two suppliers in one week. A wine merchant offers its cellar to any assistant that speaks MCP, and Swift Couriers, the delivery partner, has its own agent that knows where every driver is. Neither will hand over its code. Basil has to work with them over the wire.',
  lessons: [
    {
      slug: 'mcp',
      title: 'MCP: tools someone else serves',
      pain: "The wine merchant updates its list weekly. Copying their pairing logic into «tools.py» means you redeploy Basil every time they change a vintage, and their other customers (a Claude desktop user, an IDE) can't use your copy.",
      fix: 'So the merchant runs an **MCP server**, and Basil connects with «McpToolset». ADK asks the server for its tool list, turns each tool into a function declaration, and forwards calls. The same server works for any MCP client.',
      body: '| Transport | Connection params | When |\n|---|---|---|\n| stdio | «StdioConnectionParams(server_params=StdioServerParameters(command, args))» | The server is a local program: ADK starts it as a child process |\n| Streamable HTTP | «StreamableHTTPConnectionParams(url=…/mcp)» | The server runs somewhere else (the supplier\'s URL) |\n\n- «tool_filter» picks which of the server\'s tools the agent sees. Expose the fewest that do the job.\n- MCP tool results arrive wrapped: «{"content":[{"type":"text","text":"{…json…}"}]}». The model reads that fine.\n- Tool output from a supplier is untrusted text, exactly like reviews: the ShieldPlugin screens it.',
      note: "**Where the popular story is off.** Most MCP tutorials import «from mcp.server.fastmcp import FastMCP». In mcp 2.x that module is gone: the class is «MCPServer» in «mcp.server.mcpserver», with the same «@server.tool()» decorator. ADK 2.17's «McpToolset» is importable straight from «google.adk.tools».",
      webApp: [
        [
          'A REST client library for a vendor API',
          "McpToolset pointing at the vendor's MCP server",
        ],
        ['OpenAPI spec', 'The MCP tools/list response'],
      ],
      files: [
        {
          name: 'cellar/server.py',
          code: '"""The Cellar: an MCP server with wine pairings. Any MCP client (ADK, Claude, an IDE) can use it.\n  python cellar/server.py                 # stdio (ADK starts it for you)\n  python cellar/server.py http            # streamable HTTP on :8070/mcp\n"""\nimport os\nimport sys\n\nfrom mcp.server.mcpserver import MCPServer\n\nWINES = {\n    "W1": {"name": "Albariño, Rías Baixas 2024", "glass": 9.0, "style": "crisp white"},\n    "W2": {"name": "Pinot Noir, Central Otago 2022", "glass": 12.0, "style": "light red"},\n    "W3": {"name": "Malbec, Mendoza 2021", "glass": 10.5, "style": "full red"},\n    "W4": {"name": "Moscatel de Setúbal", "glass": 8.0, "style": "sweet"},\n}\nPAIRINGS = {"D02": "W1", "D04": "W1", "D05": "W2", "D06": "W3", "D07": "W4", "D01": "W2", "D03": "W1"}\n\nserver = MCPServer(name="cellar", instructions="Wine list and dish pairings for Larder & Line.")\n\n\n@server.tool()\ndef list_wines() -> dict:\n    """Lists every wine by the glass with its style and price in GBP."""\n    return {"wines": [{"id": k, **v} for k, v in WINES.items()]}\n\n\n@server.tool()\ndef pair_wine(dish_id: str) -> dict:\n    """Suggests a wine for one dish.\n\n    Args:\n        dish_id: The dish ID from the menu, for example "D04".\n    """\n    wine = PAIRINGS.get(dish_id.strip().upper())\n    if not wine:\n        return {"status": "no_pairing", "dish_id": dish_id}\n    return {"status": "ok", "dish_id": dish_id, "wine_id": wine, **WINES[wine]}\n\n\nif __name__ == "__main__":\n    if len(sys.argv) > 1 and sys.argv[1] == "http":\n        server.run("streamable-http", host="0.0.0.0", port=int(os.environ.get("PORT", "8070")))\n    else:\n        server.run("stdio")',
          notes: [
            [
              'from mcp.server.mcpserver import MCPServer',
              'mcp 2.x name. FastMCP was the 1.x name.',
            ],
            [
              '@server.tool()',
              "The docstring and type hints become the tool's schema, just as with ADK function tools.",
            ],
            ['server.run("streamable-http"', 'HTTP mode, served at /mcp.'],
            [
              'server.run("stdio")',
              'Default: the client starts this file and talks over stdin/stdout.',
            ],
          ],
        },
        {
          name: 'agent-diff.py',
          code: '# basil/agent.py: Station 10 additions\nimport os, sys\nfrom google.adk.agents.remote_a2a_agent import RemoteA2aAgent\nfrom google.adk.tools import McpToolset\nfrom google.adk.tools.mcp_tool.mcp_session_manager import StdioConnectionParams, StreamableHTTPConnectionParams\nfrom mcp import StdioServerParameters\n\nCELLAR_URL = os.environ.get("CELLAR_URL", "")          # empty: start cellar/server.py over stdio\nCOURIER_CARD = os.environ.get("COURIER_CARD", "http://localhost:8001/.well-known/agent-card.json")\n\ncellar = McpToolset(\n    connection_params=StreamableHTTPConnectionParams(url=CELLAR_URL) if CELLAR_URL else StdioConnectionParams(\n        server_params=StdioServerParameters(command=sys.executable, args=["cellar/server.py"]), timeout=10),\n    tool_filter=["pair_wine", "list_wines"],\n)\n\ncourier = RemoteA2aAgent(\n    name="swift_couriers",\n    description="Our delivery partner. Knows where the driver is right now and the live ETA.",\n    agent_card=COURIER_CARD,\n)\n\n# kitchen:  tools=[get_menu, search_house_docs, cellar, PreloadMemoryTool()]\n#           instruction gains: "and pair_wine / list_wines for wine (use the dish ID from get_menu)."\n# orders:   sub_agents=[courier]\n#           instruction gains: "For where the driver is right now, transfer to swift_couriers with the order ID."',
          notes: [
            ['tool_filter=["pair_wine", "list_wines"]', 'Only these two tools reach the kitchen.'],
            ['timeout=10', 'Seconds to wait for the server to start and answer.'],
          ],
          reference: true,
        },
      ],
      lab: [
        {
          text: 'Create «cellar/server.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'cellar/server.py',
        },
        {
          text: 'Break it first: the FastMCP import every tutorial shows.',
          code: 'python -c "from mcp.server.fastmcp import FastMCP"',
          output: "ModuleNotFoundError: No module named 'mcp.server.fastmcp'",
          breakIt: true,
        },
        {
          text: 'Apply the Station 10 changes from «agent-diff.py» to «basil/agent.py»: the cellar toolset for the kitchen (the courier comes in the next lesson; leave «sub_agents=[courier]» out for now). Then ask for a pairing. ADK starts the cellar as a child process.',
          code: 'python scripts/ask.py "What wine goes with the hake?"',
          output:
            '[guest1] What wine goes with the hake?\n  -> basil calls transfer_to_agent({"agent_name": "kitchen"})\n  -> kitchen calls get_menu({})\n  -> kitchen calls pair_wine({"dish_id": "D04"})\n  <- pair_wine: {"content": [{"type": "text", "text": "{\\"status\\":\\"ok\\",\\"dish_id\\":\\"D04\\",\\"wine_id\\":\\"W1\\",\\"name\\":\\"Albari\\u00f1o, R\\u00edas Baixas 2024\\",\\"glass\\":9.0 …\n[kitchen] To accompany our hake with mussels and saffron broth, I recommend the Albariño, Rías Baixas 2024 (£9), which is a lovely crisp white.',
          predict: {
            prompt: 'Which tools will the kitchen call for "What wine goes with the hake?"',
            options: [
              'get_menu, then pair_wine: pair_wine needs a dish ID, and the instruction says to take it from get_menu',
              'pair_wine only, with dish_id "hake"',
              'list_wines, then picks one itself',
              'No tools: wine is general knowledge',
            ],
            answers: [0],
            why: 'The model planned two calls: find D04, then pair it. The arg docstring ("The dish ID from the menu, for example D04") made that plan obvious.',
          },
        },
        {
          text: 'Now run the cellar the way a supplier would: as an HTTP server.',
          code: 'python cellar/server.py http',
          output: 'INFO:     Uvicorn running on http://0.0.0.0:8070 (Press CTRL+C to quit)',
          secondTerminal: true,
        },
        {
          text: 'Point Basil at the URL and ask again. Terminal 2 logs the MCP session.',
          code: 'CELLAR_URL=http://localhost:8070/mcp python scripts/ask.py "Which wine for the lamb?" | tail -1',
          output:
            '# terminal 2:\nCreated new transport with session ID: 622751779bcc4f7d9a03944115c1c5f1\nINFO:     127.0.0.1:54270 - "POST /mcp HTTP/1.1" 200 OK',
        },
        {
          text: 'Stop the HTTP cellar (Ctrl+C in terminal 2) and commit.',
          code: 'git add -A && git commit -qm "Station 10: cellar over MCP" && git push -q',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            'The merchant adds a delete_wine tool to their MCP server. What does the kitchen see?',
          options: [
            'Nothing new: tool_filter lists only pair_wine and list_wines',
            'delete_wine, automatically',
            'An error until you redeploy',
            'All tools, because filters only apply to stdio',
          ],
          answers: [0],
          why: "Without tool_filter every tool the server lists reaches the model. With a supplier's server, always filter.",
        },
      ],
    },
    {
      slug: 'a2a',
      title: "A2A: an agent you don't own",
      pain: "Guests ask where their driver is. Swift Couriers won't give you database access or a tool API, but they do run an agent that answers exactly that. You need Basil's orders desk to hand that question to their agent and pass the answer back.",
      fix: 'So you use **A2A** (Agent2Agent). The partner serves its agent with «to_a2a()» and publishes an **agent card** at «/.well-known/agent-card.json». Basil adds a «RemoteA2aAgent» as a sub-agent; to the orders desk it looks like any other agent to transfer to.',
      body: "|  | MCP | A2A |\n|---|---|---|\n| What crosses the wire | Tool calls with arguments | Messages between agents |\n| Who decides | Your model picks the tool | Their model runs their own loop |\n| Discovery | tools/list | Agent card (name, skills, URL) |\n| Basil's side | «McpToolset» in «tools=[…]» | «RemoteA2aAgent» in «sub_agents=[…]» |\n\n**Privacy:** a RemoteA2aAgent sends the partner the conversation context, not just the last question. In testing, the courier's reply mentioned the wine the guest had asked about earlier. Decide what a partner may see before you connect it.",
      note: "On Cloud Run, Basil reads the card from «COURIER_CARD». A real partner's endpoint needs authentication declared in its card; this course runs the courier locally and doesn't cover partner auth. That part was not tested on Cloud Run while building the course.",
      webApp: [
        ["Calling a partner's webhook", 'Transferring to a RemoteA2aAgent'],
        ['OpenAPI discovery doc', 'The agent card'],
      ],
      files: [
        {
          name: 'courier/agent.py',
          code: '"""Swift Couriers: a partner company\'s agent. It runs as its own service and talks A2A.\n  uvicorn courier.agent:a2a_app --port 8001\nIts agent card: http://localhost:8001/.well-known/agent-card.json\n"""\nimport random\n\nfrom google.adk.a2a.utils.agent_to_a2a import to_a2a\nfrom google.adk.agents import Agent\n\nfrom basil.models import pick_model\n\nDRIVERS = {"OR-5002": ("Sam", "Camden Road", 12), "OR-5003": ("Lee", "stuck on Holloway Road", 35)}\n\n\ndef track_driver(order_id: str) -> dict:\n    """Finds the driver carrying a Larder & Line delivery.\n\n    Args:\n        order_id: The restaurant\'s order ID, for example "OR-5002".\n    """\n    found = DRIVERS.get(order_id.strip().upper())\n    if not found:\n        return {"status": "not_found"}\n    name, where, eta = found\n    return {"status": "ok", "driver": name, "location": where, "eta_minutes": eta + random.randint(-2, 2)}\n\n\nroot_agent = Agent(\n    name="swift_couriers",\n    model=pick_model(),\n    description="Swift Couriers delivery partner: tracks drivers and delivery ETAs for restaurant orders.",\n    instruction="You are Swift Couriers\' dispatch agent. Use track_driver. Reply in one or two sentences.",\n    tools=[track_driver],\n)\n\na2a_app = to_a2a(root_agent, port=8001)',
          notes: [
            [
              'a2a_app = to_a2a(root_agent, port=8001)',
              'Wraps the agent in an A2A server and builds its card.',
            ],
            [
              'description="Swift Couriers delivery partner',
              "This becomes the card's description, and Basil's routing reads it too.",
            ],
          ],
        },
        {
          name: 'courier/__init__.py',
          code: '',
          notes: [],
        },
      ],
      lab: [
        {
          text: 'Create «courier/__init__.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'courier/__init__.py',
        },
        {
          text: 'Create «courier/agent.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'courier/agent.py',
        },
        {
          text: "Start the partner's agent in terminal 2.",
          code: 'uvicorn courier.agent:a2a_app --port 8001',
          output: 'INFO:     Uvicorn running on http://127.0.0.1:8001 (Press CTRL+C to quit)',
          secondTerminal: true,
        },
        {
          text: 'Read its card, as Basil will.',
          code: 'curl -s localhost:8001/.well-known/agent-card.json | python3 -m json.tool | head -12',
          output:
            '{\n    "name": "swift_couriers",\n    "description": "Swift Couriers delivery partner: tracks drivers and delivery ETAs for restaurant orders.",\n    "supportedInterfaces": [\n        {\n            "url": "http://localhost:8001",\n            "protocolBinding": "JSONRPC",\n            "protocolVersion": "1.0"\n        }\n    ],\n    "version": "0.0.1",\n    "capabilities": {',
        },
        {
          text: "Add «courier» to the orders desk's «sub_agents» and the driver line to its instruction (from «agent-diff.py»). Ask where a driver is.",
          code: 'python scripts/ask.py "Where\'s the driver with OR-5003 right now?"',
          output:
            '[guest1] Where\'s the driver with OR-5003 right now?\n  -> basil calls transfer_to_agent({"agent_name": "orders"})\n  -> orders calls transfer_to_agent({"agent_name": "swift_couriers"})\n  -> swift_couriers calls track_driver({"order_id": "OR-5003"})\n  <- track_driver: {"driver": "Lee", "status": "ok", "location": "stuck on Holloway Road", "eta_minutes": 35.0}\n[swift_couriers] The driver, Lee, is currently stuck on Holloway Road. He is expected to arrive in approximately 35 minutes.',
        },
        {
          text: "Break it: point Basil at a courier that isn't there.",
          code: "COURIER_CARD=http://localhost:8009/.well-known/agent-card.json python scripts/ask.py \"Where's the driver with OR-5003 right now?\" 2>&1 | grep -v '^{'",
          output:
            '[guest1] Where\'s the driver with OR-5003 right now?\n  -> basil calls transfer_to_agent({"agent_name": "orders"})\n  -> orders calls transfer_to_agent({"agent_name": "swift_couriers"})\nFailed to resolve remote A2A agent swift_couriers: Failed to resolve AgentCard from URL http://localhost:8009/.well-known/agent-card.json: Network communication error fetching agent card from http://localhost:8009/.well-known/agent-card.json: All connection attempts failed\n  <- transfer_to_agent: {"result": null}\n\nstate: {}',
          predict: {
            prompt:
              'Point COURIER_CARD at a port where nothing listens and ask again. What does the guest get?',
            options: [
              'Nothing: ADK logs that it failed to resolve the card, and the turn ends with no reply at all',
              'An apology from the orders desk',
              'Basil crashes on startup',
              'The answer from get_order_status instead',
            ],
            answers: [0],
            why: 'The card is fetched lazily, so Basil starts fine without the partner. But a failed transfer to a remote agent ends the turn silently. That is a production bug: the Station 10 mission makes the orders desk degrade politely.',
          },
          breakIt: true,
        },
        {
          text: 'Stop the courier (Ctrl+C) and commit.',
          code: 'git add -A && git commit -qm "Station 10: courier over A2A" && git push -q',
        },
      ],
      checks: [
        {
          type: 'order',
          prompt: 'Put the A2A flow in order.',
          steps: [
            'The partner serves its agent with to_a2a()',
            'Basil fetches the agent card from /.well-known/agent-card.json',
            'The orders desk calls transfer_to_agent(swift_couriers)',
            'RemoteA2aAgent sends the conversation over JSON-RPC',
            "The partner's agent runs its own tools and replies",
          ],
          why: "Discovery, then a transfer, then the partner's own agent loop.",
        },
      ],
    },
  ],
  mission: {
    title: 'Two suppliers, safely',
    brief: 'Make the supplier connections production-shaped.',
    tasks: [
      'Deploy the cellar as its own private Cloud Run service (HTTP mode, «PORT» from the environment) and set «CELLAR_URL» on Basil',
      'Prove the ShieldPlugin screens MCP results too: add a wine whose name contains an injection and ask for a pairing',
      'Make the orders desk answer when the courier is down instead of going silent (for example: call the courier through an AgentTool, so a failure comes back as a tool error the desk can explain), and add a case to the tasting menu',
      'Write down what context the courier receives, and trim it if needed: a separate agent with only the order ID, wrapped as an AgentTool, is one way',
    ],
    hint: 'Calling a private MCP server needs an ID token header: StreamableHTTPConnectionParams accepts headers. For the courier privacy fix, compare sub-agent (gets the conversation) with AgentTool (gets only the request you write).',
    solution:
      'gcloud run deploy cellar --source cellar --region $REGION --no-allow-unauthenticated --service-account $SA --quiet\n# A one-line Dockerfile in cellar/: FROM python:3.13-slim, pip install mcp==2.4.0, CMD python server.py http\ngcloud run services add-iam-policy-binding cellar --region $REGION --member=serviceAccount:$SA --role=roles/run.invoker\n# In agent.py: StreamableHTTPConnectionParams(url=CELLAR_URL, headers={"Authorization": "Bearer " + _id_token(CELLAR_URL)})',
  },
  cleanup: '# Stop the courier and any HTTP cellar in terminal 2 (Ctrl+C). Keep The Pass running.',
};
