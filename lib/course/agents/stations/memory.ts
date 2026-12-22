/**
 * Station 4: Memory. State, sessions and long-term memory. See lib/course/agents/README.md.
 */

import type { AgentStation } from '@/types/agents';

export const station: AgentStation = {
  slug: 'memory',
  number: 4,
  title: 'Memory',
  tag: 'State, sessions and long-term memory',
  hue: 5,
  story:
    "Friday. Priya booked on Tuesday, told Basil about her sesame allergy, and comes back today in a new chat. Basil has no idea who she is: every conversation starts from zero, and restarting the server wipes even today's chats. Today you give Basil three kinds of memory: state scopes, sessions that survive restarts, and long-term memory across conversations.",
  lessons: [
    {
      slug: 'state-scopes',
      title: 'State scopes: session, user, app, temp',
      pain: "You store the guest's name in state. It's there for the rest of the chat, then gone the moment she opens a new one. Meanwhile a value you meant only for this turn ends up saved forever.",
      fix: 'So you pick the **scope** with a key prefix: no prefix for this session, «user:» for every session of this user, «app:» for every user, «temp:» for this turn only.',
      body: "| Key | Visible in | Use for |\n|---|---|---|\n| «party_size» | This session | The booking being discussed |\n| «user:guest_name» | Every session of this user | Name, last booking, preferences |\n| «app:specials» | Every session of every user | Tonight's specials, a feature flag |\n| «temp:draft» | This turn only, never saved | Scratch values between callbacks and tools |\n\nThree ways to write state: a tool («tool_context.state[k] = v»), a callback («callback_context.state»), or an agent's «output_key», which saves the agent's final text under that key (Station 6). Placeholders like «{user:guest_name?}» are filled in only in «instruction», never in «description».\n\nScopes only last as long as the session service storing them. With the in-memory service, «user:» state dies with the process. That's the next lesson.",
      webApp: [
        [
          'Request-scoped vs session-scoped vs application-scoped beans',
          'temp: vs session vs user: vs app:',
        ],
        ['Redis key prefixes', 'State key prefixes'],
      ],
      files: [
        {
          name: 'scripts/scopes.py',
          code: '"""State scopes without a model: write keys with each prefix, then look from other sessions and users."""\nimport asyncio\n\nfrom google.adk.events import Event, EventActions\nfrom google.adk.sessions import InMemorySessionService\n\n\nasync def main():\n    svc = InMemorySessionService()\n    s1 = await svc.create_session(app_name="basil", user_id="priya", session_id="lunch")\n    await svc.append_event(s1, Event(author="basil", invocation_id="i1", actions=EventActions(state_delta={\n        "party_size": 4,                    # this conversation only\n        "user:guest_name": "Priya",         # every session of this user\n        "app:specials": "crab toast",       # every user of this app\n        "temp:draft": "scratch",            # this turn only, never saved\n    })))\n    for user, sid in [("priya", "lunch"), ("priya", "dinner"), ("sam", "dinner")]:\n        s = await svc.get_session(app_name="basil", user_id=user, session_id=sid) or \\\n            await svc.create_session(app_name="basil", user_id=user, session_id=sid)\n        print(f"{user:5} {sid:6} -> {s.state}")\n\nasyncio.run(main())',
          notes: [
            ['"party_size": 4,', 'No prefix: this conversation only.'],
            ['"user:guest_name": "Priya",', 'Follows Priya into every session.'],
            [
              '"app:specials": "crab toast",',
              "Shared by every user. Write carefully: one user's turn changes everyone's state.",
            ],
            [
              '"temp:draft": "scratch",',
              "Never saved. Note it doesn't appear even in the session that wrote it.",
            ],
          ],
        },
      ],
      sim: 'scopes',
      lab: [
        {
          text: 'Create «scripts/scopes.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'scripts/scopes.py',
        },
        {
          text: 'Run it. No model is involved, only the session service.',
          code: 'python scripts/scopes.py',
          output:
            "priya lunch  -> {'party_size': 4, 'app:specials': 'crab toast', 'user:guest_name': 'Priya'}\npriya dinner -> {'app:specials': 'crab toast', 'user:guest_name': 'Priya'}\nsam   dinner -> {'app:specials': 'crab toast'}",
          predict: {
            prompt: 'Which keys does Sam see in his new session?',
            options: [
              'Only app:specials',
              'app:specials and user:guest_name',
              'Everything Priya wrote',
              'Nothing: new sessions are empty',
            ],
            answers: [0],
            why: 'user: is per user, the unprefixed key is per session, temp: is never saved. Only app: crosses users.',
          },
        },
        {
          text: 'Break it: a placeholder in the **description** is never filled. Print what the model would get.',
          code: "python -c \"\nfrom google.adk.agents import Agent\na = Agent(name='x', model='gemini-3-flash-preview', description='Guest: {user:guest_name?}', instruction='Guest: {user:guest_name?}')\nprint('description:', a.description)\"",
          output: 'description: Guest: {user:guest_name?}',
          breakIt: true,
        },
        {
          text: 'That literal text is what other agents read. In Station 6 this exact bug made the bookings desk say "I don\'t have your name" while the name sat in state. Put placeholders in instructions only.',
        },
      ],
      checks: [
        {
          type: 'match',
          prompt: 'Match each value to the right state key.',
          pairs: [
            ['The party size being discussed right now', 'party_size'],
            ["The guest's name, for next week's chat", 'user:guest_name'],
            ["Tonight's special, for every guest", 'app:specials'],
            ['A value one callback passes to a tool in the same turn', 'temp:check_passed'],
          ],
          why: 'Choose the smallest scope that works. app: is shared by every user, so treat it like a global variable.',
        },
      ],
    },
    {
      slug: 'durable-sessions',
      title: 'Sessions that survive a restart',
      pain: 'You redeploy at 18:55. Every open conversation vanishes, Basil asks guests their names again, and the «user:» state you were proud of was only ever in RAM.',
      fix: 'So you swap the **session service**: SQLite on your laptop, Postgres (Cloud SQL) or Agent Runtime sessions in production. Same agent code, one URI.',
      body: "| URI | Service | Where |\n|---|---|---|\n| (none) | InMemorySessionService | Tests; lost on restart |\n| «sqlite:///basil.db» | SQLite file | Your laptop, one process |\n| «postgresql+asyncpg://…» | DatabaseSessionService | Cloud SQL, shared by all Cloud Run instances |\n| «agentengine://ID» | Agent Runtime sessions | Managed by Google, no database to run |\n\nThe same flags work on «adk web», «adk api_server», «adk deploy cloud_run» and in your own «main.py». «scripts/ask.py --db» uses the same URIs through ADK's service registry.",
      note: '**SQLite on Cloud Run is a trap.** Each instance has its own disk, which disappears when the instance stops. A file DB "works" in a demo with one instance and loses sessions in production. Use Cloud SQL or «agentengine://» there.',
      webApp: [
        [
          'SESSION_ENGINE = database instead of in-process',
          '--session_service_uri sqlite:///basil.db',
        ],
        [
          'Sticky sessions vs a shared session store',
          'Cloud Run has many instances: sessions must live in a shared database',
        ],
      ],
      files: [],
      lab: [
        {
          text: 'Book with a SQLite session store, as Priya.',
          code: 'python scripts/ask.py --db sqlite:///basil.db --user priya --session a1 "Table for 2 on Thursday at 20:00 please, name Priya" "yes"',
          output:
            '[priya] Table for 2 on Thursday at 20:00 please, name Priya\n  -> basil calls check_table({"time": "20:00", "party": 2, "date": "2026-12-24"})\n[basil] Hello Priya, I can certainly help with that. I have a table available for 2 guests this Thursday, 24 December, at 20:00. Would you like me to go ahead and book that for you?\n[priya] yes\n  -> basil calls book_table({"party": 2, "name": "Priya", "date": "2026-12-24", "time": "20:00"})\n[basil] Perfect, Priya. I\'ve booked your table for 2 on Thursday, 24 December, at 20:00. Your booking reference is BK-1043. We look forward to seeing you then!\nstate: {"user:last_booking": "BK-1043", "user:guest_name": "Priya"}',
        },
        {
          text: 'A new process and a **new session** for the same user.',
          code: 'python scripts/ask.py --db sqlite:///basil.db --user priya --session a3 "Hi, do you remember my name and booking?"',
          output:
            '[basil] Hello Priya! Yes, I remember you. Your last booking was BK-1043. How can I help you today?',
          predict: {
            prompt:
              'New process, new session a3, same user priya, same database. What does Basil know?',
            options: [
              'Her name and last booking, through user: state',
              'Nothing: new session, new state',
              'The whole previous conversation word for word',
              'Only the booking, not the name',
            ],
            answers: [0],
            why: "user: keys are stored per user in the database and merged into every session's state. The conversation itself isn't shared: that's what long-term memory is for.",
          },
        },
        {
          text: 'Look inside. Sessions, events and user state are ordinary tables.',
          code: 'python -c "import sqlite3; c=sqlite3.connect(\'basil.db\'); print(c.execute(\\"select name from sqlite_master where type=\'table\'\\").fetchall())"',
          output: "[('app_states',), ('user_states',), ('sessions',), ('events',)]",
        },
        {
          text: 'Run the dev UI on the same database. Your terminal conversations show up in its session list.',
          code: 'adk web --port 8000 --session_service_uri sqlite:///basil.db',
          secondTerminal: true,
        },
        {
          text: 'Break it: run without «--db» as the same user. In-memory, nothing carries over.',
          code: 'python scripts/ask.py --user priya --session a4 "Do you remember my name?"',
          output:
            "[basil] I'm afraid I don't have your name in my records yet. How may I help you today?",
          breakIt: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            'Basil runs on Cloud Run with 3 instances and «--session_service_uri sqlite:///basil.db». What happens?',
          options: [
            "Each instance has its own file, so a guest's next message may land on an instance that has never seen their session",
            'It works: SQLite is shared across instances',
            'Cloud Run refuses to start',
            'Sessions are merged at midnight',
          ],
          answers: [0],
          why: "Instances don't share disks. Use Cloud SQL (postgresql+asyncpg://) or agentengine:// in production.",
        },
      ],
    },
    {
      slug: 'long-term-memory',
      title: 'Long-term memory across conversations',
      pain: "Priya mentioned her sesame allergy three weeks ago, in passing, in a different chat. You can't put every past conversation into state, and you don't want a «user:sesame» key for every possible fact.",
      fix: "So you use a **memory service**: after each turn the conversation goes to memory, and on each new turn **PreloadMemoryTool** searches it for what's relevant and adds it to the request.",
      body: '| Memory service | URI | How it finds things |\n|---|---|---|\n| In memory | (default) | Keyword match, lost on restart |\n| SQLite | «sqlite:///memory.db» | Full-text keyword search, local file |\n| Memory Bank (Agent Runtime) | «agentengine://ID» | An LLM extracts facts ("allergic to sesame"), semantic search, scoped per user |\n\n«PreloadMemoryTool» searches on every turn and adds results to the system instruction. «load_memory» is a tool the model calls only when it decides to. Preload is more reliable; load is cheaper.\n\n**Why a plugin saves the memory:** an «after_agent_callback» on Basil runs only when Basil himself answers. From Station 6, specialists answer most turns, and a per-agent callback silently stops saving. A plugin\'s «after_run_callback» runs once per turn, whoever answered.',
      note: '**Memory Bank in production.** Create an Agent Runtime instance once, then point ADK at it: «--memory_service_uri agentengine://ENGINE_ID» (project and location come from your .env). Memory generation is asynchronous: memories appear 1-3 minutes after a turn, and a wrong engine ID can fail with no error, because an empty search is a valid answer. When in doubt, call the API directly with «wait_for_completion».',
      webApp: [
        [
          'A CRM note field that the next agent reads',
          'Memory: facts carried into future conversations',
        ],
        ['Middleware that runs after every request', "A plugin's after_run_callback"],
      ],
      files: [
        {
          name: 'basil/memory.py',
          code: '"""Long-term memory: after every turn, hand the conversation to the memory service.\nThe memory service (SQLite locally, Memory Bank on Agent Runtime in the cloud) decides what to keep.\n\nWhy a plugin and not after_agent_callback on basil? Once basil transfers to a specialist,\nthe specialist answers and basil\'s own callbacks don\'t run for that turn. A plugin\'s\nafter_run_callback runs once per turn, whichever agent answered."""\nimport logging\n\nfrom google.adk.plugins.base_plugin import BasePlugin\n\nlog = logging.getLogger("basil.memory")\n\n\nclass MemoryPlugin(BasePlugin):\n    def __init__(self):\n        super().__init__(name="memory")\n\n    async def after_run_callback(self, *, invocation_context):\n        memory = invocation_context.memory_service\n        if memory is None or invocation_context.session.state.get("temp:skip_memory"):\n            return\n        try:\n            await memory.add_session_to_memory(invocation_context.session)\n        except Exception as exc:      # memory is nice to have: never fail the guest\'s turn over it\n            log.warning("memory not saved: %s", exc)',
          notes: [
            [
              'class MemoryPlugin(BasePlugin):',
              "A plugin is registered once on the App and sees every agent's turns.",
            ],
            [
              'async def after_run_callback(self, *, invocation_context):',
              'Runs once after the whole turn, after every sub-agent and tool.',
            ],
            [
              'temp:skip_memory',
              "A way for a tool (for example 'forget me') to keep this turn out of memory.",
            ],
            [
              'except Exception as exc:',
              "Memory is nice to have. Never fail a guest's turn because the memory service hiccupped.",
            ],
          ],
        },
        {
          name: 'basil/agent.py',
          code: 'from datetime import date\n\nfrom google.adk.agents import Agent\nfrom google.adk.apps import App\nfrom google.adk.tools.preload_memory_tool import PreloadMemoryTool\n\nfrom .memory import MemoryPlugin\nfrom .models import pick_model\nfrom .tools import book_table, check_table, get_menu, get_order_status, search_house_docs\n\nINSTRUCTION = """You are Basil, the host at Larder & Line, a small restaurant in London.\nToday is """ + f"{date.today():%A %d %B %Y}" + """.\nHelp guests with tables, the menu, allergens and delivery orders. Be warm and brief.\n- Allergens: only state what get_menu returns. Never guess. If memory says the guest has an allergy, check dishes against it.\n  If unsure, give the duty manager: 020 7946 0321.\n- Rules, policies, fees, opening hours, gift cards: call search_house_docs and answer only from what it returns.\n  End with "Source: <document>". If it returns no_match, say you don\'t know and give the duty manager.\n- Bookings: check_table first, read back date, time and party size, and only call book_table after the guest says yes.\n- Decline anything unrelated to the restaurant in one sentence.\nGuest so far: {user:guest_name?}. Their last booking: {user:last_booking?}."""\n\nroot_agent = Agent(\n    name="basil",\n    model=pick_model(),\n    description="Host agent for Larder & Line: tables, menu, allergens, policies, delivery orders.",\n    instruction=INSTRUCTION,\n    tools=[get_menu, check_table, book_table, get_order_status, search_house_docs, PreloadMemoryTool()],\n)\n\napp = App(name="basil", root_agent=root_agent, plugins=[MemoryPlugin()])',
          notes: [
            [
              'PreloadMemoryTool()',
              "Searches memory with the guest's message on every turn and adds the results to the request.",
            ],
            [
              'If memory says the guest has an allergy',
              'Tell the model what to do with what memory returns.',
            ],
            [
              'app = App(name="basil", root_agent=root_agent, plugins=[MemoryPlugin()])',
              'First App: the root agent plus plugins. adk web and Runner prefer app over root_agent when both exist.',
            ],
          ],
        },
      ],
      lab: [
        {
          text: 'Create «basil/memory.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/memory.py',
        },
        {
          text: 'Create «basil/agent.py» in VS Code, or paste this block in the WSL terminal.',
          file: 'basil/agent.py',
        },
        {
          text: 'Session one: Priya mentions her allergy in passing. Memory goes to a local SQLite file.',
          code: 'rm -f memory.db\npython scripts/ask.py --memory sqlite:///memory.db --user priya --session m1 "Hi! Just so you know, I\'m allergic to sesame and I love the crab toast."',
          output:
            "  -> basil calls get_menu({})\n[basil] Hello! I've made a note of your sesame allergy. The Cornish crab on toast doesn't list sesame as an allergen, so you're all set to enjoy it. Is there anything else I can help you with today?",
        },
        {
          text: 'A new session, days later.',
          code: 'python scripts/ask.py --memory sqlite:///memory.db --user priya --session m2 "Remind me what I\'m allergic to, and what did I say I liked?"',
          output:
            "[basil] You're allergic to sesame, and you mentioned that you love the crab toast. Is there anything else I can help you with?",
          predict: {
            prompt: 'New session m2, same user, same memory.db. Will Basil recall the allergy?',
            options: [
              'Yes: PreloadMemoryTool finds it in memory before the model runs',
              'No: memory only works within a session',
              "Only if the guest says the word 'sesame' first",
              'Only on Memory Bank, not SQLite',
            ],
            answers: [0],
            why: "The plugin saved the turn; PreloadMemoryTool searched memory with the new message ('allergic', 'liked') and found it.",
          },
        },
        {
          text: "Check another user can't see it.",
          code: 'python scripts/ask.py --memory sqlite:///memory.db --user sam --session m3 "Remind me what I\'m allergic to?"',
          output:
            "[basil] I'm sorry, I don't have your allergy information on record. For your safety, please speak with our duty manager at 020 7946 0321.",
        },
        {
          text: "Break it: save memory from an «after_agent_callback» on the root agent instead of the plugin. That's what most tutorials show. It works today, with one agent. Write it down now and test it again after Station 6: once a specialist answers, the callback never fires and «memory_events» stays at 0.",
          code: "python -c \"import sqlite3; print('memory events:', sqlite3.connect('memory.db').execute('select count(*) from memory_events').fetchone()[0])\"",
          output: 'memory events: 2',
          breakIt: true,
        },
        {
          text: 'Optional, cloud: create a Memory Bank and run the dev UI against it. Memories show up 1-3 minutes after a turn.',
          code: 'python - <<\'PY\'\nimport os, vertexai\nfrom dotenv import load_dotenv; load_dotenv("basil/.env")\nc = vertexai.Client(project=os.environ["GOOGLE_CLOUD_PROJECT"], location="europe-west1")\nengine = c.agent_engines.create()\nprint(engine.api_resource.name)\nPY\n# put GOOGLE_CLOUD_LOCATION for memory calls in the engine\'s region, then:\nadk web --port 8000 --memory_service_uri agentengine://ENGINE_ID',
          cloud: true,
        },
      ],
      checks: [
        {
          type: 'choice',
          prompt:
            "Why does Basil save memory from a plugin's «after_run_callback» rather than his own «after_agent_callback»?",
          options: [
            "After a transfer, specialists answer and the root agent's callbacks don't run for that turn",
            'Plugins are faster',
            "after_agent_callback can't be async",
            'The memory service only accepts calls from plugins',
          ],
          answers: [0],
          why: 'Cross-cutting work (memory, logging, safety) belongs on the App as a plugin, where every turn passes through it.',
        },
      ],
    },
  ],
  mission: {
    title: 'Forget me',
    brief: 'Give guests a way to clear what Basil remembers, the GDPR way.',
    tasks: [
      'A «forget_me» tool sets «tool_context.state["temp:skip_memory"] = True» and clears «user:guest_name» and «user:last_booking»',
      'The instruction says to call it when a guest asks to be forgotten',
      'With «--db» and «--memory»: tell Basil your name, then say "please forget me" in a new session',
      "A third session shows empty user state, and the 'forget me' turn itself was not saved to memory",
      "Write in «notes/forget-me.md» what still remains (memory events from earlier turns) and how Memory Bank's delete API would remove them",
    ],
    hint: 'Setting a state key to None writes None; the instruction placeholders then render empty.',
    solution:
      '# basil/tools.py\ndef forget_me(tool_context: ToolContext) -> dict:\n    """Forgets the guest\'s name and booking reference. Use when a guest asks to be forgotten."""\n    tool_context.state["temp:skip_memory"] = True\n    tool_context.state["user:guest_name"] = None\n    tool_context.state["user:last_booking"] = None\n    return {"status": "forgotten"}\n# add to tools=[...] and a rule in the instruction, then:\npython scripts/ask.py --db sqlite:///basil.db --memory sqlite:///memory.db --user zoe --session f1 "I\'m Zoe"\npython scripts/ask.py --db sqlite:///basil.db --memory sqlite:///memory.db --user zoe --session f2 "Please forget me"\npython scripts/ask.py --db sqlite:///basil.db --user zoe --session f3 "What\'s my name?"',
  },
  cleanup:
    'git add -A && git commit -qm "Station 4: memory" && git push -q\n# Keep basil.db and memory.db locally (they\'re in .gitignore).\n# If you created an Agent Runtime instance for Memory Bank, delete it in the console when you\'re done.',
};
