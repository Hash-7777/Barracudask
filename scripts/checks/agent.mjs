// ==============================================================
// The fish specialist's run — checks
//
// Loads the real agent files (prompt, transport, models, tools, run) with
// the real atlas, and answers their requests with a scripted stand-in
// model, one per provider shape. The app and the globe are stand-ins that
// write down what they were asked to draw.
//
// Held here: each provider's request carries the tools and the earlier
// tool turns in its own shape; a tool call runs and its result goes back;
// Gemini's own parts are replayed as they came; a model without tool
// calling is retried with the text protocol and its actions run; a failing
// provider hands over to the next one with a key; a retired model is
// replaced from the live list; Stop ends a run; local mode answers with
// no provider at all.
//
// Run with: node scripts/checks/agent.mjs
// ==============================================================
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const src = (p) => readFileSync(join(here, '..', '..', 'src', p), 'utf8');

let pass = 0, fail = 0;
function ok(label, cond, detail = '') {
  if (cond) { pass++; console.log(`  ok    ${label}`); }
  else { fail++; console.log(`  FAIL  ${label}${detail ? ' — ' + detail : ''}`); }
}

function makeWorld({ keys = {}, provider = 'auto', online = true } = {}) {
  const store = new Map();
  const drawn = [];
  const requests = [];
  let script = []; // functions (url, body) => { status, json }
  const sandbox = {
    console, setTimeout, clearTimeout, AbortController, JSON, Promise, Date, Math,
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    navigator: { onLine: online },
    async fetch(url, init = {}) {
      if (init.signal && init.signal.aborted) { const e = new Error('aborted'); e.name = 'AbortError'; throw e; }
      const body = init.body ? JSON.parse(init.body) : null;
      requests.push({ url: String(url), body, headers: init.headers || {} });
      const next = script.shift();
      if (!next) return { ok: false, status: 500, text: async () => 'no scripted reply', json: async () => ({}) };
      const r = await next(String(url), body, init);
      return { ok: r.status >= 200 && r.status < 300, status: r.status, json: async () => r.json, text: async () => JSON.stringify(r.json || r.text || '') };
    },
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  for (const f of ['platform/index.js', 'platform/tauri/keychain.js',
    'js/data/fish/pelagic.js', 'js/data/fish/reef-demersal.js', 'js/data/fish/diadromous.js', 'js/data/fish/freshwater.js', 'js/data/fish/registry.js',
    'js/data/providers.js', 'js/agent/prompt.js', 'js/agent/transport.js', 'js/agent/models.js', 'js/agent/tools.js', 'js/agent/index.js']) {
    vm.runInContext(src(f), sandbox, { filename: f });
  }
  const HR = sandbox.HR;
  HR.state = { provider, model: '', connectivity: online ? 'online' : 'offline', ollamaHost: 'http://127.0.0.1:11434' };
  for (const [k, v] of Object.entries(keys)) HR.keychain.store(k, v);
  HR.usageLog = { append: () => {} };
  HR.sources = {
    online: () => online,
    geocode: async () => [{ name: 'Hurghada', country: 'Egypt', lat: 27.2574, lng: 33.8129 }],
    fishNear: async (lat, lng) => ({ lat, lng, radiusKm: 50, speciesTotal: 2, species: [{ scientific: 'Sphyraena barracuda', records: 9 }] }),
    conditions: async (lat, lng) => ({ lat, lng, sea: { waveHeightM: 0.5 } }),
    searchSpecies: async () => [],
  };
  HR.globe = { flyTo: (...a) => drawn.push(['flyTo', ...a]), home: () => drawn.push(['home']) };
  HR.app = {
    selectFish: (id) => { const f = HR.fishById(id) || HR.findFish(id); if (f) drawn.push(['showFish', f.id]); return f; },
    lookupSpecies: async (name) => { drawn.push(['lookup', name]); return { scientific: 'Sphyraena barracuda', common: 'Great barracuda', occurrences: [{ lat: 1, lng: 2, month: 3 }], totalRecords: 10, countries: [], wiki: null, source: 'GBIF' }; },
    showArea: (...a) => drawn.push(['area', ...a]),
    markPlaces: (s) => { drawn.push(['places', s.length]); return s.length; },
    setLiveMonth: (m) => drawn.push(['month', m]),
    clearDetail: () => {},
    runActions: async (acts) => { for (const a of acts) drawn.push(['action', a.type, a.id || a.name]); },
  };
  return { HR, drawn, requests, script: (s) => { script = s; } };
}

const steps = () => { const log = []; return { log, onStep: (s) => { log.push(s.label); return { done() {} }; } }; };
const json = (status, body) => ({ status, json: body });

// ── 1. OpenAI-compatible: a tool call, then an answer ─────────────
{
  const w = makeWorld({ keys: { groqKey: 'gsk_test' } });
  w.HR.state.provider = 'groq';
  w.HR.state.model = 'llama-3.3-70b-versatile';
  w.script([
    () => json(200, { choices: [{ message: { content: '', tool_calls: [{ id: 'c1', type: 'function', function: { name: 'show_fish', arguments: '{"id":"great-barracuda"}' } }] } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }),
    () => json(200, { choices: [{ message: { content: 'The **great barracuda** lives on reefs.' } }] }),
  ]);
  const s = steps();
  const r = await w.HR.agent.ask('where do barracuda live', [], { onStep: s.onStep });
  ok('openai: answer text comes back', r.text.includes('great barracuda'));
  ok('openai: the tool drew the fish', w.drawn.some((d) => d[0] === 'showFish' && d[1] === 'great-barracuda'));
  const first = w.requests[0].body, second = w.requests[1].body;
  ok('openai: tools are sent as functions', Array.isArray(first.tools) && first.tools[0].type === 'function' && first.tool_choice === 'auto');
  ok('openai: the question is sent once', first.messages.filter((m) => m.role === 'user').length === 1);
  const asst = second.messages.find((m) => m.role === 'assistant');
  const tool = second.messages.find((m) => m.role === 'tool');
  ok('openai: the call is replayed with its id', asst && asst.tool_calls[0].id === 'c1' && asst.tool_calls[0].function.name === 'show_fish');
  ok('openai: the result answers that id', tool && tool.tool_call_id === 'c1' && tool.content.includes('Sphyraena barracuda'));
  ok('openai: the step list names the tool', s.log.some((l) => /Showing Great Barracuda/.test(l)));
  ok('openai: the key goes in a bearer header only', w.requests[0].headers.Authorization === 'Bearer gsk_test' && !w.requests[0].url.includes('gsk_test'));
}

// ── 2. Anthropic: tool_use, results grouped in one user turn ──────
{
  const w = makeWorld({ keys: { anthropicKey: 'sk-ant-test' } });
  w.HR.state.provider = 'anthropic';
  w.HR.state.model = 'claude-haiku-4-5';
  w.script([
    () => json(200, { content: [{ type: 'text', text: 'Looking.' }, { type: 'tool_use', id: 't1', name: 'find_place', input: { name: 'Hurghada' } }, { type: 'tool_use', id: 't2', name: 'fishing_conditions', input: { place: 'Hurghada' } }] }),
    () => json(200, { content: [{ type: 'text', text: 'Calm water, 0.5 m waves.' }] }),
  ]);
  const r = await w.HR.agent.ask('how is the water at Hurghada', [], {});
  const b = w.requests[1].body;
  ok('anthropic: system prompt is separate', typeof w.requests[0].body.system === 'string' && !w.requests[0].body.messages.some((m) => m.role === 'system'));
  ok('anthropic: tools carry input_schema', w.requests[0].body.tools[0].input_schema.type === 'object');
  const results = b.messages[b.messages.length - 1];
  ok('anthropic: both results travel in one user turn', results.role === 'user' && results.content.length === 2 && results.content.every((x) => x.type === 'tool_result'));
  ok('anthropic: tool_use ids match', results.content[0].tool_use_id === 't1' && results.content[1].tool_use_id === 't2');
  ok('anthropic: answer returned', r.text.includes('0.5 m'));
  ok('anthropic: browser header present', w.requests[0].headers['anthropic-dangerous-direct-browser-access'] === 'true');
}

// ── 3. Gemini: key in a header, the model's own parts replayed ────
{
  const w = makeWorld({ keys: { geminiKey: 'AIza-test' } });
  w.HR.state.provider = 'gemini';
  w.HR.state.model = 'gemini-2.5-flash';
  const signed = { functionCall: { name: 'lookup_species', args: { name: 'barracuda' } }, thoughtSignature: 'sig123' };
  w.script([
    () => json(200, { candidates: [{ content: { parts: [signed] } }] }),
    () => json(200, { candidates: [{ content: { parts: [{ text: 'Here it is.' }] } }] }),
  ]);
  await w.HR.agent.ask('barracuda records', [], {});
  ok('gemini: key is not in the address', !w.requests[0].url.includes('AIza') && w.requests[0].headers['x-goog-api-key'] === 'AIza-test');
  const contents = w.requests[1].body.contents;
  const model = contents.find((c) => c.role === 'model');
  ok('gemini: the signed call is replayed unchanged', model && model.parts[0].thoughtSignature === 'sig123');
  const resp = contents[contents.length - 1].parts[0].functionResponse;
  ok('gemini: the result answers by name', resp && resp.name === 'lookup_species' && resp.response.result.scientific === 'Sphyraena barracuda');
}

// ── 4. No tool calling: retried with the text protocol ────────────
{
  const w = makeWorld();
  w.HR.state.provider = 'ollama';
  w.HR.state.model = 'tiny';
  w.script([
    () => ({ status: 400, json: { error: 'registry.ollama.ai/library/tiny does not support tools' } }),
    () => json(200, { message: { content: 'Bluefin cross the Atlantic.\n```json\n{"actions":[{"type":"showFish","id":"atlantic-bluefin-tuna"}]}\n```' } }),
  ]);
  const r = await w.HR.agent.ask('bluefin migration', [], {});
  ok('text mode: second request has no tools', !w.requests[1].body.tools);
  ok('text mode: the action block is not shown', !r.text.includes('```') && r.text.includes('Atlantic'));
  ok('text mode: its actions ran', w.drawn.some((d) => d[0] === 'action' && d[1] === 'showFish'));
  w.script([() => json(200, { message: { content: 'Again.' } })]);
  await w.HR.agent.ask('again', [], {});
  ok('text mode: next question goes straight to text', !w.requests[2].body.tools);
}

// ── 5. Failover: a rate-limited provider hands over ───────────────
{
  const w = makeWorld({ keys: { groqKey: 'gsk_a', openaiKey: 'sk-test' } });
  w.HR.state.provider = 'auto';
  w.HR.models.choose('groq', []); // pure
  w.script([
    () => json(200, { data: [{ id: 'llama-3.3-70b-versatile' }] }),        // groq model list
    () => ({ status: 429, json: { error: 'rate limit' } }),                 // groq chat
    () => json(200, { data: [{ id: 'gpt-4.1-mini' }, { id: 'gpt-4o-mini' }] }), // openai model list
    () => json(200, { choices: [{ message: { content: 'Answered elsewhere.' } }] }),
  ]);
  const r = await w.HR.agent.ask('hi', [], {});
  ok('failover: another provider answered', r.provider === 'openai' && r.text === 'Answered elsewhere.');
  ok('failover: the reply says who failed', r.failedOver.length === 1 && r.failedOver[0].provider === 'Groq');
  ok('models: a current model was picked from the list', w.requests[3].body.model === 'gpt-4.1-mini');
}

// ── 6. A retired model is replaced from the live list ────────────
{
  const w = makeWorld({ keys: { groqKey: 'gsk_a' } });
  w.HR.state.provider = 'groq';
  w.script([
    () => json(200, { data: [{ id: 'llama-3.3-70b-versatile' }] }),
    () => ({ status: 400, json: { error: { message: 'The model `llama-3.3-70b-versatile` has been decommissioned' } } }),
    () => json(200, { data: [{ id: 'openai/gpt-oss-120b' }] }),
    () => json(200, { choices: [{ message: { content: 'Fine.' } }] }),
  ]);
  const r = await w.HR.agent.ask('hi', [], {});
  ok('retired model: a fresh pick answers', r.text === 'Fine.' && r.model === 'openai/gpt-oss-120b');
}

// ── 7. Stop ends the run ──────────────────────────────────────────
{
  const w = makeWorld({ keys: { groqKey: 'gsk_a' } });
  w.HR.state.provider = 'groq';
  w.HR.state.model = 'm';
  const ctrl = new AbortController();
  w.script([() => { ctrl.abort(); return json(200, { choices: [{ message: { content: '', tool_calls: [{ id: 'x', function: { name: 'show_fish', arguments: '{"id":"walleye"}' } }] } }] }); }]);
  let stopped = false;
  try { await w.HR.agent.ask('walleye', [], { signal: ctrl.signal }); } catch (e) { stopped = e.name === 'AbortError'; }
  ok('stop: the run ends with AbortError', stopped);
  ok('stop: no tool ran after stop', !w.drawn.some((d) => d[0] === 'showFish'));
}

// ── 8. Local mode, no provider ────────────────────────────────────
{
  const w = makeWorld();
  const r = await w.HR.agent.ask('Where do I catch striped bass?', [], {});
  ok('local: an atlas fish is shown', w.drawn.some((d) => d[0] === 'showFish' && d[1] === 'striped-bass') && r.model === 'local');
  const r2 = await w.HR.agent.ask('lionfish', [], {});
  ok('local: any other fish is looked up live', w.drawn.some((d) => d[0] === 'lookup' && d[1] === 'lionfish') && r2.model === 'local');
}

// ── 9. Tools refuse coordinates that are not on the earth ────────
{
  const w = makeWorld();
  const bad = await w.HR.agentTools.run('fly_to', { lat: 200, lng: 0 });
  const unknown = await w.HR.agentTools.run('no_such_tool', {});
  const near = await w.HR.agentTools.run('fish_near', { place: 'Hurghada' });
  ok('tools: out-of-range coordinates are an error', !!bad.error);
  ok('tools: an unknown tool is an error, not a throw', !!unknown.error);
  ok('tools: fish_near resolves the place and outlines it', near.place === 'Hurghada, Egypt' && w.drawn.some((d) => d[0] === 'area'));
}

// ── 10. Model choice is current, not hard-coded ──────────────────
{
  const w = makeWorld();
  const c = w.HR.models.choose;
  ok('models: newest flash wins', c('gemini', ['gemini-2.0-flash', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.5-flash-preview-05-20']) === 'gemini-2.5-flash');
  ok('models: newest haiku wins', c('anthropic', ['claude-3-5-haiku-20241022', 'claude-haiku-4-5-20251001', 'claude-haiku-4-5', 'claude-sonnet-4-5']) === 'claude-haiku-4-5');
  ok('models: embeddings are never picked', c('openai', ['text-embedding-3-small']) === null);
}

console.log(`\nagent: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
