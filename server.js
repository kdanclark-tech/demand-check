// Demand Check — find out if people want a product before you build it.
// Copyright (c) 2026 K. Daniel Clark. MIT License.
//
// This small local server runs on your computer. No extra installs are needed (Node 18 or newer).
// It talks to Claude (with live web search) and the App Store, and keeps your projects in projects.json.

const NODE_MAJOR = Number(process.versions.node.split(".")[0]);
if (NODE_MAJOR < 18) {
  console.error(`\nDemand Check needs Node 18 or newer. You have ${process.versions.node}.\nGet the latest from https://nodejs.org and try again.\n`);
  process.exit(1);
}
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const PORT = process.env.PORT || 4321;
const DIR = __dirname;
const ENV = path.join(DIR, ".env");
const DATA = path.join(DIR, "projects.json");
const MODEL = "claude-sonnet-5-5";       // main research model
const QUICK_MODEL = "claude-haiku-5-5";  // picks search phrases
const UA = "DemandCheck/1.0 (personal research tool)";

// ---------- key ----------
function readKey() {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY.trim();
  try {
    const m = fs.readFileSync(ENV, "utf8").match(/^ANTHROPIC_API_KEY=(.*)$/m);
    return m ? m[1].trim() : "";
  } catch { return ""; }
}
function saveKey(k) {
  fs.writeFileSync(ENV, `ANTHROPIC_API_KEY=${k.trim()}\n`, { mode: 0o600 });
}

// ---------- Claude ----------
async function claude({ model = MODEL, messages, system, maxTokens = 4000, searches = 0, domains }) {
  const key = readKey();
  if (!key) throw new Error("No API key saved yet.");
  const body = { model, max_tokens: maxTokens, messages: [...messages] };
  if (system) body.system = system;
  if (searches) {
    const tool = { type: "web_search_20250305", name: "web_search", max_uses: searches };
    if (domains) tool.allowed_domains = domains;
    body.tools = [tool];
  }

  let text = "", allText = "", sources = [], stop = "";
  for (let turn = 0; turn < 8; turn++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    if (!r.ok) {
      const msg = j?.error?.message || `Claude API error ${r.status}`;
      throw new Error(r.status === 401 ? "Your API key was rejected. Check it and save it again." : msg);
    }
    text = "";
    for (const b of j.content || []) {
      if (b.type === "text") { text += b.text; allText += b.text; }
      if (b.type === "web_search_tool_result") {
        text = ""; // keep only what Claude writes after its last search (the final answer)
        if (Array.isArray(b.content)) for (const s of b.content) if (s.url) sources.push({ title: s.title || s.url, url: s.url });
      }
    }
    stop = j.stop_reason;
    if (stop === "pause_turn") {
      // Long searches can pause; hand the work back so Claude finishes it.
      body.messages.push({ role: "assistant", content: j.content });
      continue;
    }
    if (text.trim() || !searches || turn >= 6) break;
    // Claude ran out of room or stopped right after searching: ask for the final answer, no more searching.
    body.messages.push({ role: "assistant", content: j.content });
    body.messages.push({ role: "user", content: "Stop searching. Write your final answer now, using what you found." });
    body.max_tokens = Math.max(body.max_tokens, 6000);
    if (body.tools) body.tools[0].max_uses = 1;
  }
  if (!text.trim()) text = allText;
  const seen = new Set();
  sources = sources.filter(s => !seen.has(s.url) && seen.add(s.url)).slice(0, 25);
  return { text, sources, stop };
}

function tryParse(t) {
  t = String(t || "").replace(/```(?:json)?/g, "");
  // Try every "{" as a starting point, longest match first.
  for (let a = t.indexOf("{"); a >= 0; a = t.indexOf("{", a + 1)) {
    for (let b = t.lastIndexOf("}"); b > a; b = t.lastIndexOf("}", b - 1)) {
      try { return JSON.parse(t.slice(a, b + 1)); } catch {}
    }
  }
  return null;
}

// Parse JSON; if Claude wrapped it in prose or broke it, ask Claude (no searching) to reformat it.
async function toJSON(text, shape, label = "answer", stop = "") {
  const first = tryParse(text);
  if (first) return first;
  fs.writeFileSync(path.join(DIR, "last-bad-answer.txt"), `When: ${new Date().toLocaleString()}\nStep: ${label}\nClaude stopped because: ${stop || "unknown"}\n\n${text || "(empty)"}`);
  if (!String(text || "").trim()) throw new Error(`Claude sent back an empty answer (${label}). Try again; details are in last-bad-answer.txt.`);
  const fix = await claude({
    model: QUICK_MODEL, maxTokens: 4000,
    messages: [{ role: "user", content: `Turn the text below into valid JSON with exactly this shape, keeping all the facts:\n${shape}\nReply with the JSON only.\n\nTEXT:\n${text}` }],
  });
  const second = tryParse(fix.text);
  if (second) return second;
  throw new Error("Claude's answer wasn't in the expected format. Try again. (The raw answer is saved in last-bad-answer.txt.)");
}

// ---------- live sources ----------
async function getJSON(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: ctl.signal });
    if (!r.ok) throw new Error(String(r.status));
    return await r.json();
  } finally { clearTimeout(t); }
}

async function appStore(q) {
  const j = await getJSON(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=software&country=us&limit=8`);
  return (j?.results || []).map(a => ({
    q, name: a.trackName, maker: a.sellerName, rating: a.averageUserRating ? +a.averageUserRating.toFixed(1) : null,
    reviews: a.userRatingCount || 0, price: a.formattedPrice || "", url: a.trackViewUrl,
  }));
}

// Reddit: Reddit no longer lets personal tools in directly, so Claude searches the web limited to reddit.com.
async function redditViaSearch(phrases) {
  const r = await claude({
    model: QUICK_MODEL, searches: 3, domains: ["reddit.com"], maxTokens: 2500,
    messages: [{ role: "user", content: `Search Reddit for posts from the last 12 months where people ask about or complain about: ${phrases.join("; ")}.\nReturn up to 15 real posts you found. JSON only: {"posts":[{"title":"...","sub":"r/...","url":"https://www.reddit.com/...","date":"YYYY-MM-DD or empty"}]}` }],
  });
  const j = await toJSON(r.text, '{"posts":[{"title":"","sub":"","url":"","date":""}]}', "Reddit search", r.stop);
  return (j.posts || []).filter(p => /reddit\.com/.test(p.url || "")).map(p => ({ ...p, q: "", score: null, comments: null }));
}

async function reddit(phrases, notes) {
  try {
    return await redditViaSearch(phrases);
  } catch (e) {
    notes.push(`Couldn't get Reddit posts (${e.message}).`);
    return [];
  }
}

async function gatherEvidence(phrases) {
  const ev = { reddit: [], apps: [], notes: [] };
  const top = phrases.slice(0, 3);
  await Promise.all([
    reddit(top, ev.notes).then(x => ev.reddit.push(...x)),
    ...top.map(q => appStore(q).then(x => ev.apps.push(...x)).catch(e => ev.notes.push(`App Store didn't answer for "${q}" (${e.message}).`))),
  ]);
  const dedupe = (arr, k) => { const s = new Set(); return arr.filter(x => x[k] && !s.has(x[k]) && s.add(x[k])); };
  ev.reddit = dedupe(ev.reddit, "url").sort((a, b) => (b.comments ?? -1) - (a.comments ?? -1)).slice(0, 15);
  ev.apps = dedupe(ev.apps, "url").sort((a, b) => b.reviews - a.reviews).slice(0, 10);
  return ev;
}


// ---------- documents ----------
// Pull the text out of a Word (.docx) file. A .docx is a zip; the text lives in word/document.xml.
function docxText(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("That Word file looks damaged.");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42), name = buf.toString("utf8", p + 46, p + 46 + nlen);
    if (name === "word/document.xml") {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
      const raw = buf.subarray(start, start + csize);
      const xml = (method === 8 ? zlib.inflateRawSync(raw) : raw).toString("utf8");
      return xml.replace(/<w:tab\/>/g, "\t").replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'")
        .replace(/\n{3,}/g, "\n\n").trim();
    }
    p += 46 + nlen + xlen + clen;
  }
  throw new Error("Couldn't find the text inside that Word file.");
}

const EXTRACT = `You are reading a founder's own document about their product. Your job is to keep ONLY plain facts about the product itself, so that independent researchers can judge it without being swayed by the founder's opinions.

KEEP (as short plain bullets): what the product is; who it is for; how it works step by step (for example a free quiz, then an offer to pay); every feature; what's free and what's paid; prices; delivery format; how it reaches customers; partners or licensing plans; current stage (idea, prototype, live) and any real numbers about the founder's own product (actual users, sales).

LEAVE OUT: market size claims, demand estimates, predictions, "why this will win" arguments, praise of the product, SWOT-style analysis, the founder's competitor lists and comparisons with competitors, and any judgment of the market. Do not soften or rephrase these into the kept facts.

Use plain, simple language. No jargon.
Reply with JSON only: {"facts":"bullet list, one fact per line starting with '- '","ignored":["short note of each kind of thing you left out, e.g. 'Competitor list (6 companies)'"]}`;

async function readDoc({ name, type, data }) {
  const buf = Buffer.from(String(data || ""), "base64");
  if (!buf.length) throw new Error("The file was empty.");
  const lower = (name || "").toLowerCase();
  let content;
  if (lower.endsWith(".pdf") || type === "application/pdf") {
    if (buf.length > 30e6) throw new Error("That PDF is over 30 MB. Try a smaller one.");
    content = [
      { type: "document", source: { type: "base64", media_type: "application/pdf", data: buf.toString("base64") } },
      { type: "text", text: EXTRACT },
    ];
  } else {
    let text;
    if (lower.endsWith(".docx")) text = docxText(buf);
    else if (/\.(txt|md|markdown|csv|html?|rtf)$/.test(lower) || (type || "").startsWith("text/")) text = buf.toString("utf8");
    else throw new Error("Use a PDF, Word (.docx) or text file. For Pages or Google Docs, export as PDF first.");
    if (!text.trim()) throw new Error("No text found in that file.");
    content = `${EXTRACT}\n\nDOCUMENT "${name}":\n${text.slice(0, 150000)}`;
  }
  const r = await claude({ maxTokens: 4000, messages: [{ role: "user", content }] });
  const j = await toJSON(r.text, '{"facts":"- ...","ignored":["..."]}', "reading " + name, r.stop);
  return { facts: String(j.facts || "").trim(), ignored: Array.isArray(j.ignored) ? j.ignored : [] };
}

function docFacts(docs) {
  if (!Array.isArray(docs) || !docs.length) return "";
  let t = docs.map(d => `From "${d.name}":\n${d.facts}`).join("\n\n");
  return t.length > 20000 ? t.slice(0, 20000) : t;
}
const DOC_NOTE = "PRODUCT FACTS FROM THE FOUNDER'S DOCUMENTS (facts about the product only. The founder's own market opinions and competitor lists were removed on purpose: find competitors and judge demand yourself, independently):\n";

// ---------- research steps ----------
const ASK = {
  market: "Map the market. Sections: 'Who buys this' (specific buyer types), 'What they use today' (named alternatives and workarounds), 'Competitors' (named companies with prices you found), 'Market size' (rough, say how sure you are). Score = how attractive the market is.",
  demand: "Judge whether people are actively looking for this right now. Sections: 'Signs people want it' (concrete signals you found: posts, complaints, search interest, competitor traction), 'Where buyers hang out' (named subreddits, forums, groups), 'Signs of weak demand', 'What would prove it' (specific numbers to look for). Score = strength of existing demand.",
  product: "Pick the smallest first product people would pay for. Sections: 'First version' (what's in, what's out), 'Price to test' (specific prices, tied to competitor prices you found), 'Who to sell to first' (a narrow first group), 'How to reach them' (first 100 customers). Score = how ready this is to sell.",
  test: "Design a smoke test. Sections: 'Landing page headline' (3 options), 'Page copy' (subhead, 3 benefit lines, button text), 'Ad test' (where to run ads, budget, 2 ad texts), 'What counts as a yes' (signup or pre-order rates that mean go vs stop). Score = confidence the test will give a clear answer.",
};
const VOICE = "You are a team of startup researchers acting as a blunt, honest cofounder. Do not flatter. If the idea is weak, say so and say why. Use plain, simple language: no jargon, no acronyms, short sentences. Back claims with what you found; say when you're unsure.";

function chatNotes(chat) {
  if (!Array.isArray(chat) || !chat.length) return "";
  const lines = chat.slice(-24).map(m => {
    const c = String(m.content || "").split("\n\nSources:")[0].trim();
    return (m.role === "user" ? "FOUNDER: " : "ADVISOR: ") + c;
  });
  let t = lines.join("\n\n");
  if (t.length > 14000) t = t.slice(-14000);
  return t;
}

async function research({ name, idea, phase, prior, chat, docs }) {
  if (!ASK[phase]) throw new Error("Unknown step.");
  const notes = chatNotes(chat);
  const facts = docFacts(docs);
  // 1. Pick the phrases real buyers would type.
  const pick = await claude({
    model: QUICK_MODEL, maxTokens: 400,
    messages: [{ role: "user", content: `Product: ${name}\nIdea: ${idea}\n${facts ? "Product facts:\n" + facts.slice(0, 3000) + "\n" : ""}${notes ? "Founder's clarifications:\n" + notes.slice(-3000) + "\n" : ""}\nList 6 short search phrases (2-5 words) a real buyer with this problem would type into Google or Reddit. Not the product name. JSON only: {"phrases":["..."]}` }],
  });
  const phrases = ((await toJSON(pick.text, '{"phrases":["..."]}', "picking search phrases", pick.stop)).phrases || []).filter(Boolean).slice(0, 6);

  // 2. Pull live posts and apps (market and demand steps).
  const ev = (phase === "market" || phase === "demand") ? await gatherEvidence(phrases) : { reddit: [], apps: [], notes: [] };
  const evText = [
    ev.reddit.length ? "REDDIT POSTS FROM THE LAST YEAR (title | community | upvotes | comments | date):\n" + ev.reddit.map(p => `- ${p.title} | ${p.sub} | ${p.score ?? "?"} | ${p.comments ?? "?"} | ${p.date || "?"}`).join("\n") : "",
    ev.apps.length ? "APP STORE RESULTS (name | maker | rating | number of ratings | price):\n" + ev.apps.map(a => `- ${a.name} | ${a.maker} | ${a.rating ?? "none"} | ${a.reviews} | ${a.price}`).join("\n") : "",
    ev.notes.length ? "MISSING DATA: " + ev.notes.join(" ") : "",
  ].filter(Boolean).join("\n\n");

  // 3. Main research with live web search.
  const main = await claude({
    system: VOICE, searches: 6, maxTokens: 8000,
    messages: [{ role: "user", content:
`PRODUCT: ${name}
IDEA: ${idea}
${facts ? DOC_NOTE + facts + "\n" : ""}
${notes ? "WHAT THE FOUNDER CLARIFIED IN CHAT (treat the founder's statements about the product, its features, audience and how it differs from competitors as the current truth; they override the IDEA where they conflict. Re-judge the idea in light of them, but stay honest):\n" + notes + "\n" : ""}
${prior ? "EARLIER FINDINGS:\n" + prior + "\n" : ""}
${evText ? "LIVE DATA I PULLED FOR YOU:\n" + evText + "\n" : ""}
TASK: ${ASK[phase]}

Search the web for current evidence before answering. Then give your final answer as the JSON only, with no text before or after it, in this shape:
{"score":0-10,"verdict":"3-6 word plain verdict","summary":"2-3 sentences","pushback":["2-4 honest risks or weak points"],"sections":[{"title":"...","items":["..."]}],"searches":["5-8 phrases a buyer would type"]}
Keep each item under 30 words.` }],
  });
  const result = await toJSON(main.text, '{"score":0,"verdict":"","summary":"","pushback":[""],"sections":[{"title":"","items":[""]}],"searches":[""]}', "main research: " + phase, main.stop);
  if (!result.searches?.length) result.searches = phrases;
  result.evidence = ev;
  result.sources = main.sources;
  result.at = new Date().toISOString();
  return result;
}

async function chat({ name, idea, context, messages, docs }) {
  const facts = docFacts(docs);
  const r = await claude({
    system: `${VOICE}\nProduct: ${name}. Idea: ${idea}\n${facts ? DOC_NOTE + facts + "\n" : ""}Findings so far:\n${context || "none yet"}\nSearch the web when a question needs current facts. Keep answers short.`,
    searches: 3, maxTokens: 2000,
    messages: messages.map(m => ({ role: m.role, content: m.content })),
  });
  return { text: r.text.trim(), sources: r.sources.slice(0, 8) };
}

// ---------- web server ----------
function send(res, code, obj) {
  res.writeHead(code, { "content-type": "application/json" });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((ok, bad) => {
    let s = "";
    req.on("data", c => { s += c; if (s.length > 40e6) req.destroy(); });
    req.on("end", () => { try { ok(s ? JSON.parse(s) : {}); } catch (e) { bad(e); } });
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/index.html")) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(fs.readFileSync(path.join(DIR, "public", "index.html")));
    }
    if (url.pathname === "/api/status") return send(res, 200, { hasKey: !!readKey() });
    if (url.pathname === "/api/key" && req.method === "POST") {
      const { key } = await readBody(req);
      if (!key || !/^sk-ant-/.test(key.trim())) return send(res, 400, { error: "That doesn't look like a Claude API key. It starts with sk-ant-." });
      saveKey(key);
      return send(res, 200, { ok: true });
    }
    if (url.pathname === "/api/projects") {
      if (req.method === "GET") {
        try { return send(res, 200, JSON.parse(fs.readFileSync(DATA, "utf8"))); } catch { return send(res, 200, { list: [] }); }
      }
      if (req.method === "POST") {
        const b = await readBody(req);
        fs.writeFileSync(DATA + ".tmp", JSON.stringify(b, null, 1));
        fs.renameSync(DATA + ".tmp", DATA);
        return send(res, 200, { ok: true });
      }
    }
    if (url.pathname === "/api/research" && req.method === "POST") return send(res, 200, await research(await readBody(req)));
    if (url.pathname === "/api/doc" && req.method === "POST") return send(res, 200, await readDoc(await readBody(req)));
    if (url.pathname === "/api/chat" && req.method === "POST") return send(res, 200, await chat(await readBody(req)));
    send(res, 404, { error: "Not found" });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: e.message || "Something went wrong." });
  }
});

server.on("error", e => {
  if (e.code === "EADDRINUSE") {
    console.log(`\nDemand Check is already running. Open http://localhost:${PORT} in your browser.\n`);
    process.exit(0);
  }
  throw e;
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`\nDemand Check is running: http://localhost:${PORT}\nLeave this window open while you use it. Close it to stop.\n`);
});
