/**
 * Diagrams for stations 0 to 4: setup, the first agent, tools, grounding and
 * memory. Keyed by `<station>/<lesson>`. See lib/course/agents/README.md >
 * Diagrams.
 */

import type { AgentDiagram } from '@/types/agents';

export const DIAGRAMS: Readonly<Record<string, AgentDiagram>> = {
  'setup/wsl-station': {
    kind: 'flow',
    title: 'How your Python code reaches Gemini',
    steps: [
      { label: 'Your code', note: 'ADK in a virtual environment.', tone: 'sky' },
      { label: 'google-genai', note: 'The client library under ADK.', tone: 'plain' },
      { label: 'Vertex AI', note: 'Your project, your bill, your quota.', tone: 'iris' },
      { label: 'Gemini 3 Flash', note: 'Served from the «global» location.', tone: 'brand' },
    ],
    edges: ['calls', 'signs in with ADC', 'runs'],
    caption:
      'Your code signs in with Application Default Credentials, not with your gcloud login. If gcloud works and Python does not, the missing piece is «gcloud auth application-default login».',
  },
  'setup/back-office': {
    kind: 'hub',
    title: 'One back office for the whole course',
    center: {
      label: 'The Pass',
      note: 'A small HTTP API on port 8090.',
      tone: 'brand',
      chips: ['one JSON log line per request'],
    },
    spokes: [
      { label: 'Menu and tables', note: 'Bookings that fill up.', tone: 'teal' },
      { label: 'Orders and refunds', note: 'Refunds with rules.', tone: 'sky' },
      { label: 'House documents', note: 'Policies to search.', tone: 'iris' },
      { label: 'Reviews', note: 'One of them is poisoned.', tone: 'hard' },
      { label: 'Chaos switch', note: 'Slow, flaky or down.', tone: 'medium' },
    ],
    caption:
      'Basil reaches The Pass only through tools, the way a real agent reaches the APIs of your company. The chaos switch lets you practise failure before a guest finds it.',
  },
  'setup/model-switch': {
    kind: 'flow',
    title: 'One function picks the model',
    steps: [
      { label: 'BASIL_PROVIDER', note: 'One environment variable.', tone: 'plain' },
      { label: 'pick_model()', note: 'The only place that names a model.', tone: 'brand' },
    ],
    edges: ['read by'],
    fork: {
      label: 'returns',
      boxes: [
        { label: 'Gemini(…)', note: 'Vertex AI, with ADC. The default.', tone: 'iris' },
        { label: 'LiteLlm("openrouter/…")', note: 'Any vendor, with an API key.', tone: 'teal' },
      ],
    },
    caption:
      'Every agent calls «pick_model()», so a switch of vendor is one variable. Built-in Gemini tools, such as Agent Search, stop working on an OpenRouter model.',
  },
  'first-agent/agent-loop': {
    kind: 'layers',
    title: 'What an agent is made of',
    layers: [
      { label: 'The loop', note: 'ADK calls the model until it answers with text.', tone: 'brand' },
      {
        label: 'Instruction',
        note: 'Who Basil is and his rules. Read on every turn.',
        tone: 'teal',
      },
      { label: 'Model', note: 'Gemini, or any model from «pick_model()».', tone: 'iris' },
      { label: 'Description', note: 'What other agents read to route to him.', tone: 'sky' },
    ],
    caption:
      'An agent is a model, an instruction and a loop. The model has no clock and no facts about your restaurant: the instruction and the tools must give them.',
  },
  'first-agent/runner-sessions': {
    kind: 'flow',
    title: 'One message through the Runner',
    steps: [
      { label: 'new_message', note: 'From a user, for a session.', tone: 'plain' },
      { label: 'Runner', note: 'Runs the agent loop.', tone: 'brand' },
      { label: 'Events', note: 'Text, tool calls, results, state changes.', tone: 'sky' },
      { label: 'Session', note: 'All events, plus a «state» dict.', tone: 'teal' },
    ],
    edges: ['run_async', 'streams', 'stored in'],
    caption:
      'The dev UI, your script and Cloud Run all do the same thing: they give a message to a Runner and read the events. An in-memory session is gone when the process ends.',
  },
  'first-agent/instructions': {
    kind: 'layers',
    title: 'The station card, top to bottom',
    layers: [
      { label: 'Identity', note: 'You are Basil, the host.', tone: 'sky' },
      { label: 'Facts', note: "Today's date and the opening hours.", tone: 'teal' },
      { label: 'Job', note: 'Tables, menu, allergens, deliveries.', tone: 'iris' },
      { label: 'Hard rules', note: 'Never guess allergens. Decline off-topic.', tone: 'hard' },
      { label: 'When unsure', note: "Give the duty manager's number.", tone: 'brand' },
    ],
    rail: 'One rule per line',
    caption:
      'Give the model the facts it cannot know, and tell it what to do when it is not sure. ADK fills «{user:guest_name?}» from the state before each model call.',
  },
  'tools/function-tools': {
    kind: 'flow',
    title: 'What happens when Basil uses a tool',
    steps: [
      { label: 'Model', note: 'Reads the tool schemas.', tone: 'iris' },
      { label: 'function_call', note: '«check_table(date, time, party)»', tone: 'sky' },
      { label: 'Your function', note: 'ADK runs the Python code.', tone: 'brand' },
      { label: 'function_response', note: 'The dict that you return.', tone: 'teal' },
      { label: 'Model', note: 'Reads the result and answers.', tone: 'iris' },
    ],
    edges: ['asks for', 'ADK runs', 'returns', 'back to'],
    caption:
      'The model never runs anything. It asks, ADK runs your function, and the model reads the result. The name, the type hints and the docstring are all it knows about the tool.',
  },
  'tools/tool-failures': {
    kind: 'pairs',
    title: 'What happened, and what the tool returns',
    left: 'The Pass',
    right: 'The tool returns',
    pairs: [
      ['200 OK', 'status: ok, with the data nested'],
      ['404 not found', 'status: not_found'],
      ['409 slot is full', 'status: unavailable, with other times'],
      ['5xx or a timeout', 'status: error, with a plain message'],
    ],
    caption:
      'A tool that raises ends the turn. A tool that returns a status lets the model say something useful. Nest the data, so a «status» key from the backend cannot replace yours.',
  },
  'tools/tool-context': {
    kind: 'flow',
    title: 'How a booking is remembered',
    steps: [
      { label: 'book_table', note: 'The booking succeeds.', tone: 'sky' },
      { label: 'tool_context.state', note: 'Writes «user:last_booking».', tone: 'brand' },
      { label: 'state_delta', note: 'Saved with the event.', tone: 'teal' },
      { label: 'Instruction', note: '«{user:last_booking?}» is filled in.', tone: 'iris' },
    ],
    edges: ['writes', 'becomes', 'next turn'],
    caption:
      'Write to the state before the «return». A write after it never runs, nothing fails, and the state stays empty.',
  },
  'grounding/retrieve-then-answer': {
    kind: 'flow',
    title: 'Retrieve first, then answer',
    steps: [
      { label: 'Guest question', note: '"Can we cancel for free?"', tone: 'plain' },
      { label: 'search_house_docs', note: 'Finds the best passages.', tone: 'sky' },
      { label: 'Passages', note: 'With the name of the document.', tone: 'teal' },
      { label: 'Answer + Source', note: 'Only from the passages.', tone: 'brand' },
    ],
    edges: ['calls', 'returns', 'model reads'],
    caption:
      'Two rules make this work: answer only from the passages, and treat «no_match» as "I don\'t know". Without the second rule, a model can fill the gap from memory.',
  },
  'grounding/agent-search': {
    kind: 'flow',
    title: 'A librarian agent in front of Agent Search',
    steps: [
      { label: 'basil', note: 'Has the function tools.', tone: 'brand' },
      { label: 'librarian', note: 'An AgentTool with one job.', tone: 'iris' },
      { label: 'VertexAiSearchTool', note: 'Runs inside the Gemini call.', tone: 'sky' },
      { label: 'Data store', note: 'Your documents, ranked by Google.', tone: 'teal' },
    ],
    edges: ['calls', 'uses', 'searches'],
    caption:
      'A built-in search tool stays alone in its own small agent, and Basil calls that agent like a function. The «data_store_id» must be the full path, not only the ID.',
  },
  'memory/state-scopes': {
    kind: 'compare',
    title: 'The prefix of a key sets who can read it',
    columns: [
      {
        label: 'no prefix',
        note: 'This session',
        tone: 'sky',
        points: ['The booking you talk about now', 'Gone in a new chat'],
        chips: ['party_size'],
      },
      {
        label: 'user:',
        note: 'This guest, every session',
        tone: 'brand',
        points: ['Name and last booking', 'Other guests never see it'],
        chips: ['user:guest_name'],
      },
      {
        label: 'app:',
        note: 'Every guest',
        tone: 'teal',
        points: ["Tonight's specials", 'Never put guest data here'],
        chips: ['app:specials'],
      },
      {
        label: 'temp:',
        note: 'This turn only',
        tone: 'medium',
        points: ['Scratch values', 'Never saved'],
        chips: ['temp:draft'],
      },
    ],
    caption:
      'Choose the smallest scope that works. A scope lasts only as long as the session service: in memory, even «user:» keys die with the process.',
  },
  'memory/durable-sessions': {
    kind: 'spectrum',
    title: 'Where sessions can live',
    from: 'Lost on restart',
    to: 'Shared and managed',
    stops: [
      { label: 'In memory', note: 'For tests.', tone: 'hard' },
      { label: 'SQLite file', note: 'Your laptop, one process.', tone: 'medium' },
      { label: 'Cloud SQL', note: 'Every instance, your database.', tone: 'easy' },
      { label: 'Agent Runtime', note: 'Google runs it for you.', tone: 'brand' },
    ],
    caption:
      'The agent code does not change, only the URI. SQLite on Cloud Run is a trap: each instance has its own disk, and that disk disappears with the instance.',
  },
  'memory/long-term-memory': {
    kind: 'flow',
    title: 'From one chat to the next',
    steps: [
      { label: 'The turn ends', note: 'Whoever answered.', tone: 'plain' },
      { label: 'MemoryPlugin', note: '«after_run_callback»', tone: 'brand' },
      { label: 'Memory service', note: 'Keeps the conversation.', tone: 'teal' },
      { label: 'PreloadMemoryTool', note: 'Searches on every new turn.', tone: 'iris' },
    ],
    edges: ['runs', 'saves to', 'next chat'],
    caption:
      'State is for facts you can name. Memory is for things a guest said once, weeks ago. Save it from a plugin: an agent callback goes silent once a specialist answers.',
  },
};
