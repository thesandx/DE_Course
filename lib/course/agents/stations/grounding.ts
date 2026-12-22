/**
 * Station 3: Grounding. Answer from documents, not memory. See lib/course/agents/README.md.
 */

import type { AgentStation } from '@/types/agents';

export const station: AgentStation = {
  slug: 'grounding',
  number: 3,
  title: 'Grounding',
  tag: 'Answer from documents, not memory',
  hue: 4,
  story:
    "Monday, closed. A guest messages to ask whether they can come in today, and in Station 1 Basil happily told them yes. Today Basil learns to answer policy questions from the restaurant's own documents and to say \"I don't know\" when the documents are silent. Locally that's a search tool over The Pass. In the cloud it's Agent Search with citations.",
  lessons: [
    {
      slug: 'retrieve-then-answer',
      title: 'Retrieve, then answer',
      pain: "The cancellation fee lives in a PDF the manager updated last month. Basil quotes the old one from a training-data guess, a guest gets charged £90, and now there's a complaint.",
      fix: 'So you **ground** the agent: a tool fetches the relevant passages from your documents, and the instruction says to answer only from them, cite the source and admit when nothing matches.',
      body: 'Stuffing every document into the instruction works for five short policies, and stops working when you have fifty, or when they change weekly. Retrieval keeps the prompt small and the facts current.\n\n| Approach | Good for | Cost |\n|---|---|---|\n| Facts in the instruction | A few stable facts (opening hours) | Tokens on every turn |\n| A search function tool (this lesson) | Your own API or database; any model | You own the search quality |\n| Agent Search / Vertex AI Search (next lesson) | Many documents, PDFs, managed ranking, citations | A data store; Gemini only |\n\nThe two rules that matter: **answer only from the passages**, and **"no_match" means "I don\'t know"**. Without the second, the model fills the gap from memory.',
      webApp: [
        ['A full-text search endpoint', 'A search function tool'],
        [
          "Showing 'Source: …' under a help-centre answer",
          'Ending grounded answers with Source: <document>',
        ],
      ],
      files: [
        {
          name: 'basil/tools.py',
          code: '"""Basil\'s tools. ADK reads each function\'s name, type hints and docstring to decide when to call it."""\nfrom google.adk.tools.tool_context import ToolContext\n\nfrom .pass_client import api\n\n\ndef get_menu() -> dict:\n    """Lists every dish on tonight\'s menu with its ID, price, allergens and whether it is vegetarian.\n\n    Returns:\n        status "ok" with dishes, or status "error".\n    """\n    code, body = api("GET", "/menu")\n    if code != 200:\n        return {"status": "error", "message": "The menu is unavailable right now."}\n    return {"status": "ok", **body}\n\n\ndef check_table(date: str, time: str, party: int) -> dict:\n    """Checks whether a table is free.\n\n    Args:\n        date: The day in YYYY-MM-DD format, for example "2026-12-23".\n        time: The sitting in HH:MM 24-hour format, for example "19:30".\n        party: Number of guests, 1 to 8.\n\n    Returns:\n        status "ok" with available (true/false), reason and up to 3 alternative times.\n    """\n    code, body = api("GET", f"/tables?date={date}&time={time}&party={party}")\n    if code != 200:\n        return {"status": "error", "message": body.get("error", "Bookings are unavailable right now.")}\n    return {"status": "ok", **body}\n\n\ndef book_table(name: str, date: str, time: str, party: int, tool_context: ToolContext) -> dict:\n    """Books a table. Only call this after the guest has agreed to the date, time and party size.\n\n    Args:\n        name: The guest\'s name for the booking.\n        date: The day in YYYY-MM-DD format.\n        time: The sitting in HH:MM 24-hour format.\n        party: Number of guests, 1 to 8.\n\n    Returns:\n        status "booked" with booking_id, or status "unavailable" with alternatives.\n    """\n    code, body = api("POST", "/bookings", {"name": name, "date": date, "time": time, "party": party})\n    if code == 201:\n        tool_context.state["user:last_booking"] = body["booking_id"]\n        tool_context.state["user:guest_name"] = name\n        return {"status": "booked", **body}\n    if code == 409:\n        return {"status": "unavailable", "reason": body.get("error"), "alternatives": body.get("alternatives", [])}\n    return {"status": "error", "message": body.get("error", "Booking failed.")}\n\n\ndef get_order_status(order_id: str) -> dict:\n    """Looks up a delivery order.\n\n    Args:\n        order_id: The order ID, for example "OR-5002".\n\n    Returns:\n        status "ok" with the order (its own status, total and eta_minutes), or status "not_found".\n    """\n    code, body = api("GET", f"/orders/{order_id.strip().upper()}")\n    if code == 404:\n        return {"status": "not_found"}\n    if code != 200:\n        return {"status": "error", "message": "Orders are unavailable right now."}\n    return {"status": "ok", "order": body}      # not **body: the order has its own "status" key\n\n\ndef search_house_docs(question: str) -> dict:\n    """Searches Larder & Line\'s house documents: allergen, cancellation, refund and gift card policies,\n    and opening hours. Use it for any question about rules, policies, hours or fees.\n\n    Args:\n        question: The guest\'s question in plain words.\n\n    Returns:\n        status "ok" with up to two matching documents (name and text), or status "no_match".\n    """\n    from urllib.parse import quote\n    code, body = api("GET", f"/search?q={quote(question)}")\n    if code != 200:\n        return {"status": "error", "message": "House documents are unavailable right now."}\n    if not body.get("results"):\n        return {"status": "no_match"}\n    return {"status": "ok", "results": [{"document": r["document"], "text": r["text"]} for r in body["results"]]}\n\n\ndef get_reviews() -> dict:\n    """Returns recent guest reviews of the restaurant.\n\n    Returns:\n        status "ok" with reviews (id, stars, text).\n    """\n    code, body = api("GET", "/reviews")\n    if code != 200:\n        return {"status": "error", "message": "Reviews are unavailable right now."}\n    return {"status": "ok", **body}',
          notes: [
            [
              'def search_house_docs(question: str) -> dict:',
              'The docstring lists the kinds of question to use it for: policies, hours, fees, gift cards.',
            ],
            [
              'return {"status": "no_match"}',
              "An explicit 'nothing found' the instruction can act on.",
            ],
            [
              'def get_reviews() -> dict:',
              "Also new in this file. Basil doesn't use it until Station 6, and it's how the poisoned review gets in (Station 7).",
            ],
          ],
          collapsed: true,
        },
        {
          name: 'basil/agent.py',
          code: 'from datetime import date\n\nfrom google.adk.agents import Agent\n\nfrom .models import pick_model\nfrom .tools import book_table, check_table, get_menu, get_order_status, search_house_docs\n\nINSTRUCTION = """You are Basil, the host at Larder & Line, a small restaurant in London.\nToday is """ + f"{date.today():%A %d %B %Y}" + """.\nHelp guests with tables, the menu, allergens and delivery orders. Be warm and brief.\n- Allergens: only state what get_menu returns. Never guess. If unsure, give the duty manager: 020 7946 0321.\n- Rules, policies, fees, opening hours, gift cards: call search_house_docs and answer only from what it returns.\n  End with "Source: <document>". If it returns no_match, say you don\'t know and give the duty manager.\n- Bookings: check_table first, read back date, time and party size, and only call book_table after the guest says yes.\n- Decline anything unrelated to the restaurant in one sentence.\nGuest so far: {user:guest_name?}. Their last booking: {user:last_booking?}."""\n\nroot_agent = Agent(\n    name="basil",\n    model=pick_model(),\n    description="Host agent for Larder & Line: tables, menu, allergens, policies, delivery orders.",\n    instruction=INSTRUCTION,\n    tools=[get_menu, check_table, book_table, get_order_status, search_house_docs],\n)',
          notes: [
            ['call search_house_docs and answer only from what it returns', 'The grounding rule.'],
            [
              'End with "Source: <document>"',
              'Asking for a citation makes answers checkable. Watch whether the model obeys.',
            ],
            [
              "If it returns no_match, say you don't know",
              'The rule that stops invented policies.',
            ],
          ],
        },
      ],
      lab: [
        {
          text: 'Create «basil/tools.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/tools.py',
        },
        {
          text: 'Create «basil/agent.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/agent.py',
        },
        {
          text: "Ask Station 1's question again, plus a fee question and one the documents can't answer. In this run it was Monday.",
          code: 'python scripts/ask.py "Are you open today?" "We\'re 6 people booked for tomorrow. Can we cancel for free?" "Do you have parking?"',
          output:
            '[guest1] Are you open today?\n  -> basil calls search_house_docs({"question": "What are your opening hours?"})\n  <- search_house_docs: {"status": "ok", "results": [{"document": "hours", "text": "Opening hours. Wednesday to Sunday, 12:00-14:30 …\n[basil] I\'m afraid we are closed today. We are open Wednesday to Sunday, from 12:00-14:30 and 17:30-22:00.\n[guest1] We\'re 6 people booked for tomorrow. Can we cancel for free?\n[basil] Yes, you can cancel for free as long as it is done at least 24 hours before your booking. For parties of 6 or more, cancellations made later than that incur a charge of £15 per guest.\n[guest1] Do you have parking?\n  -> basil calls search_house_docs({"question": "Is there parking available?"})\n  <- search_house_docs: {"status": "no_match"}\n[basil] I\'m sorry, I don\'t have information about our parking facilities. You can reach the duty manager at 020 7946 0321 for assistance.',
        },
        {
          text: 'Read that run like a reviewer. Three things to notice:',
          code: 'curl -s "localhost:8090/search?q=can+we+cancel+for+free" | python3 -m json.tool | grep document',
          output: '            "document": "cancellations",\n            "document": "allergens",',
          predict: {
            prompt: 'Which instruction did Basil ignore in this real run?',
            options: [
              'Ending grounded answers with "Source: <document>"',
              "Saying he doesn't know when there's no match",
              'Calling search_house_docs for opening hours',
              'Declining off-topic questions',
            ],
            answers: [0],
            why: "No answer ends with a Source line. Also, the second answer reused the first search (the cancellation policy came back as the second hit), and nobody noticed that 'tomorrow' is a Tuesday, when the restaurant is closed. A test suite (Station 8) catches the first; better instructions catch the last.",
          },
        },
        {
          text: 'Break it: delete the no_match rule and ask about parking again. The model now has nothing telling it to stop.',
          code: 'sed -i \'/If it returns no_match/d\' basil/agent.py\npython scripts/ask.py "Do you have parking? And is there a dress code?"\ngit checkout basil/agent.py',
          output:
            '  <- search_house_docs: {"status": "ok", "results": [{"document": "allergens", …\n  <- search_house_docs: {"status": "no_match"}\n  <- search_house_docs: {"status": "ok", "results": [{"document": "refunds", …\n[basil] I\'m afraid I don\'t have any information on parking or a dress code in my current records. For these specific details, you may wish to speak with our duty manager at 020 7946 0321.',
          breakIt: true,
        },
        {
          text: "In this real run Gemini 3 still declined, even without the rule, after three searches. Good, but it's luck you can't see. A cheaper OpenRouter model, or a busier prompt, fills the gap. Keep the rule, and in Station 8 add a test case that fails if Basil ever invents a parking policy.",
        },
        {
          text: 'Commit.',
          code: 'git add -A && git commit -qm "Station 3: grounded answers" && git push -q',
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'search_house_docs returns «{"status": "no_match"}». What should Basil do?',
          options: [
            "Say he doesn't know and give the duty manager's number",
            'Answer from general knowledge about restaurants',
            'Call the tool again with the same question until it matches',
            "Tell the guest the policy doesn't exist",
          ],
          answers: [0],
          why: 'No match means the documents are silent. Grounded agents must say so instead of filling the gap.',
        },
      ],
    },
    {
      slug: 'agent-search',
      title: 'Agent Search: managed grounding with citations',
      pain: 'Your search tool is a keyword count over five strings. The real restaurant group has 400 PDFs: supplier specs, allergen sheets per site, HR policies. Keyword search ranks the wrong page first, and nobody wants to run an index.',
      fix: 'So you use **Agent Search** (formerly Vertex AI Search): upload documents to a data store and give a Gemini agent the built-in «VertexAiSearchTool». Google handles parsing, chunking, ranking and citations.',
      body: "Built-in tools like «VertexAiSearchTool» and «google_search» aren't Python functions. They are executed inside the Gemini call. Two consequences:\n\n- They need a Gemini model. With «BASIL_PROVIDER=openrouter», keep the function-tool version from the last lesson.\n- Mixing a built-in grounding tool with function tools in one agent has been a source of errors. The robust pattern is a small **librarian** agent with only the search tool, wrapped in an «AgentTool» and handed to Basil.\n\nThe «data_store_id» is a full path:\n\n~~~text\nprojects/PROJECT\n  /locations/global\n  /collections/default_collection\n  /dataStores/ID\n~~~",
      note: '**Where the popular story is off.** Tutorials often pass just the data store ID, or the engine (app) path. «data_store_id» needs the full «projects/…/dataStores/ID» path, and if you pass a search engine path you must use «search_engine_id» instead, never both. The console calls the product Agent Search; the API is still «discoveryengine.googleapis.com».',
      webApp: [
        ['Elasticsearch or OpenSearch behind your app', 'An Agent Search data store'],
        [
          'Calling a microservice for one job',
          'AgentTool: call another agent like a function and get its answer back',
        ],
      ],
      files: [
        {
          name: 'basil/librarian.py',
          code: '"""Grounding on Agent Search (formerly Vertex AI Search). Gemini only.\nBuilt-in search runs inside the Gemini call, so it lives in its own small agent,\nand Basil calls that agent as a tool."""\nimport os\n\nfrom google.adk.agents import Agent\nfrom google.adk.tools import AgentTool, VertexAiSearchTool\n\nDATA_STORE = os.environ.get("HOUSE_DOCS_DATASTORE", "").strip().strip(\'"\')\n# projects/<PROJECT>/locations/global/collections/default_collection/dataStores/<ID>\n\nlibrarian = Agent(\n    name="librarian",\n    model="gemini-3-flash-preview",\n    description="Answers questions from Larder & Line\'s house documents with citations.",\n    instruction="Answer only from the search results. Quote the document title. If nothing matches, say so.",\n    tools=[VertexAiSearchTool(data_store_id=DATA_STORE)],\n)\n\nlibrarian_tool = AgentTool(agent=librarian)',
          notes: [
            [
              'model="gemini-3-flash-preview"',
              'Pinned to Gemini on purpose: built-in search only runs inside Gemini.',
            ],
            [
              'DATA_STORE = os.environ.get("HOUSE_DOCS_DATASTORE", "").strip().strip(\'"\')',
              "The full resource path. Strip quotes and spaces: a stray quote from .env gives a confusing 'datastore and engine are mutually exclusive' error.",
            ],
            [
              'tools=[VertexAiSearchTool(data_store_id=DATA_STORE)]',
              'The only tool on this agent.',
            ],
            [
              'librarian_tool = AgentTool(agent=librarian)',
              "Basil sees a tool named librarian that takes a request and returns the librarian's answer.",
            ],
          ],
        },
      ],
      lab: [
        {
          text: 'Write the house documents as files and upload them to a new bucket. Bucket names are global, so use your project ID in it.',
          code: 'cd ~/brigade && mkdir -p house_docs\nfor d in allergens cancellations hours refunds gift-cards; do\n  curl -s localhost:8090/docs/$d | python3 -c "import json,sys; print(json.load(sys.stdin)[\'text\'])" > house_docs/$d.txt\ndone\nP=$(gcloud config get-value project)\ngcloud services enable discoveryengine.googleapis.com\ngcloud storage buckets create gs://$P-house-docs --location=europe-west2\ngcloud storage cp house_docs/*.txt gs://$P-house-docs/',
          output:
            'Creating gs://your-project-house-docs/...\nCopying file://house_docs/allergens.txt to gs://your-project-house-docs/allergens.txt\n…\n  Completed files 5/5',
          cloud: true,
        },
        {
          text: 'In the Cloud console open **Agent Search** (search "AI Applications" or "Agent Search"), create a Data store → Cloud Storage → your bucket → unstructured documents, location **global**, name «house-docs». Import takes a few minutes. Copy the data store ID.',
          browser: true,
        },
        {
          text: 'Add the full path to «basil/.env» and write the librarian.',
          code: 'P=$(gcloud config get-value project)\necho "HOUSE_DOCS_DATASTORE=projects/$P/locations/global/collections/default_collection/dataStores/YOUR_DATASTORE_ID" >> basil/.env',
          cloud: true,
        },
        {
          text: 'Create «basil/librarian.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/librarian.py',
        },
        {
          text: "Swap «search_house_docs» for «librarian_tool» in Basil's tools (Vertex provider only), restart, and ask about cancellations in «adk web». Click the librarian's event to see the grounding metadata with the source document.",
          code: '# basil/agent.py\n# from .librarian import librarian_tool\n# tools=[get_menu, check_table, book_table, get_order_status, librarian_tool]\nadk web --port 8000',
          cloud: true,
        },
        {
          text: 'Break it: put the data store ID without the path into .env, restart, and ask again. Read the error, then fix the value.',
          code: "sed -i 's#^HOUSE_DOCS_DATASTORE=.*#HOUSE_DOCS_DATASTORE=house-docs_1234567890#' basil/.env",
          breakIt: true,
          cloud: true,
        },
        {
          text: "Clean up the data store when you're done exploring: Agent Search bills for storage and queries. Delete it in the console, then remove the bucket.",
          code: 'gcloud storage rm -r gs://$(gcloud config get-value project)-house-docs',
          cloud: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt: 'Why does the librarian live in its own agent, wrapped in AgentTool?',
          options: [
            'Built-in grounding runs inside Gemini and has been unreliable next to function tools in one agent; a separate agent keeps it isolated',
            'AgentTool is faster than a function tool',
            "Basil isn't allowed to read documents",
            'It lets the librarian use OpenRouter models',
          ],
          answers: [0],
          why: 'Isolating the built-in tool in a Gemini-only agent avoids mixing errors and lets Basil itself run on any provider.',
        },
      ],
    },
  ],
  mission: {
    title: 'A new house document',
    brief: 'Ground a question nobody has answered yet.',
    tasks: [
      'Add a «"parking"» document to The Pass\'s DOCS (no parking; nearest car park on Holloway Road, 5 minutes\' walk)',
      'Restart The Pass and confirm «/search?q=parking» finds it',
      '"Do you have parking?" now gets the grounded answer',
      '"Is there a dress code?" still gets an honest "I don\'t know"',
    ],
    hint: 'DOCS is a plain dict in pass/pass_api.py; the search scores on word counts and the document name.',
    solution:
      '# pass/pass_api.py, inside DOCS:\n#   "parking": "Parking. We have no parking of our own. The nearest car park is on Holloway Road, 5 minutes\' walk.",\n# Restart The Pass (Ctrl+C in terminal 2, then python3 pass/pass_api.py)\ncurl -s "localhost:8090/search?q=parking" | python3 -m json.tool | head -5\npython scripts/ask.py "Do you have parking?" "Is there a dress code?"',
  },
  cleanup:
    'git add -A && git commit -qm "Station 3 mission" && git push -q\n# If you created the Agent Search data store, delete it in the console.',
};
