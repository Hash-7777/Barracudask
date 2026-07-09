// ==============================================================
// ui/chat.js — Fish specialist chat (right sidebar)
//
// Sends the user's message to HR.agent.ask(), renders the reply,
// then hands the returned globe actions to HR.app.runActions() so
// the earth reacts to what the agent said.
// ==============================================================

window.HR = window.HR || {};

HR.chat = (function () {
  "use strict";

  let messagesEl, inputEl, formEl, sendBtn;
  const history = []; // {role, content}
  let busy = false;

  // ── Minimal, safe markdown → HTML (escape first, then format) ──
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }
  function md(text) {
    let h = esc(text);
    h = h.replace(/`([^`]+)`/g, "<code>$1</code>");
    h = h.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    h = h.replace(/(^|[\s(])_([^_]+)_(?=[\s).,!?]|$)/g, "$1<em>$2</em>");
    h = h.replace(/(^|[\s(])\*([^*]+)\*(?=[\s).,!?]|$)/g, "$1<em>$2</em>");
    // simple bullet lines
    h = h.replace(/^(?:•|-)\s+(.*)$/gm, "<li>$1</li>");
    h = h.replace(/(<li>[\s\S]*?<\/li>)/g, "<ul>$1</ul>");
    h = h.replace(/\n{2,}/g, "</p><p>");
    h = h.replace(/\n/g, "<br>");
    return `<p>${h}</p>`;
  }

  function bubble(role, html, meta) {
    const div = document.createElement("div");
    div.className = `msg msg-${role}`;
    div.innerHTML =
      `<div class="bubble">${html}</div>` +
      (meta ? `<div class="msg-meta">${esc(meta)}</div>` : "");
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  function typing() {
    const div = document.createElement("div");
    div.className = "msg msg-assistant typing";
    div.innerHTML = `<div class="bubble"><span class="dot"></span><span class="dot"></span><span class="dot"></span></div>`;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
    return div;
  }

  async function send(text) {
    if (busy || !text.trim()) return;
    busy = true;
    sendBtn.disabled = true;
    bubble("user", md(text));
    history.push({ role: "user", content: text });
    const typer = typing();

    try {
      const reply = await HR.agent.ask(text, history);
      typer.remove();
      const label =
        reply.model === "local"
          ? "local mode"
          : `${modelLabel(reply.model)}`;
      bubble("assistant", md(reply.text), label);
      history.push({ role: "assistant", content: reply.text });
      if (reply.actions && reply.actions.length) {
        HR.app.runActions(reply.actions);
      }
    } catch (err) {
      typer.remove();
      bubble(
        "assistant",
        md(
          "I couldn't reach the model. Check your provider key or Ollama in **Settings**.\n\n`" +
            (err && err.message ? err.message : String(err)) +
            "`"
        ),
        "error"
      );
    } finally {
      busy = false;
      sendBtn.disabled = false;
      inputEl.focus();
    }
  }

  function modelLabel(m) {
    if (!m) return "";
    return m.length > 34 ? m.slice(0, 32) + "…" : m;
  }

  function greet() {
    bubble(
      "assistant",
      md(
        "Hi! I'm your **fish specialist**. Ask me about any fish — what it is, where to catch it, or how it migrates — and I'll fly the globe to show you.\n\nTry one of these:"
      ),
      "Barracudask"
    );
    const chips = document.createElement("div");
    chips.className = "chip-row";
    [
      "Show me the bluefin tuna's migration",
      "Where do I catch striped bass?",
      "Tell me about the European eel's journey",
      "How does a barracuda live?",
    ].forEach((t) => {
      const c = document.createElement("button");
      c.className = "chip";
      c.textContent = t;
      c.addEventListener("click", () => {
        inputEl.value = t;
        formEl.dispatchEvent(new Event("submit", { cancelable: true }));
      });
      chips.appendChild(c);
    });
    messagesEl.appendChild(chips);
  }

  function init() {
    messagesEl = document.getElementById("chatMessages");
    inputEl = document.getElementById("chatInput");
    formEl = document.getElementById("chatForm");
    sendBtn = document.getElementById("chatSend");
    if (!formEl) return;

    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      const t = inputEl.value;
      inputEl.value = "";
      send(t);
    });
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        formEl.dispatchEvent(new Event("submit", { cancelable: true }));
      }
    });

    greet();
  }

  // Let other parts of the app drop a message in (e.g. clicking a fish).
  function systemNote(text) {
    if (messagesEl) bubble("assistant", md(text), "Barracudask");
  }

  return { init, send, systemNote };
})();
