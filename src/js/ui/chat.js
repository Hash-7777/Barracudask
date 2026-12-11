// ==============================================================
// ui/chat.js — Fish specialist chat (right panel)
//
// Sends a question to HR.agent.ask() and shows the run as it happens:
// each tool the specialist uses appears as a step (with a check or a
// warning when it ends), then the answer. Stop ends a run at once.
//
// Markdown is rendered from escaped text only, so nothing a model or a
// live source writes can become markup.
// ==============================================================

window.HR = window.HR || {};

HR.chat = (function () {
  "use strict";

  let messagesEl, inputEl, formEl, sendBtn;
  let history = []; // earlier turns: { role, content }
  let run = null;   // { ctrl } while the specialist is working

  const esc = (s) => HR.esc(s);

  // ── Minimal, safe markdown → HTML (escape first, then format) ──
  function inline(t) {
    return t
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[\s(])_([^_]+)_(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
      .replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>");
  }
  function md(text) {
    const lines = esc(text).split("\n");
    const out = [];
    let list = null, para = [];
    const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join("<br>"))}</p>`); para = []; } };
    const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.tag}>`); list = null; } };
    for (const raw of lines) {
      const line = raw.trimEnd();
      const bullet = line.match(/^\s*(?:[-*•])\s+(.*)$/);
      const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
      const heading = line.match(/^\s*#{1,4}\s+(.*)$/);
      if (bullet || numbered) {
        flushPara();
        const tag = bullet ? "ul" : "ol";
        if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
        list.items.push((bullet || numbered)[1]);
      } else if (heading) {
        flushPara(); flushList();
        out.push(`<p class="md-h">${inline(heading[1])}</p>`);
      } else if (!line.trim()) {
        flushPara(); flushList();
      } else {
        flushList();
        para.push(line);
      }
    }
    flushPara(); flushList();
    return out.join("") || "<p></p>";
  }

  function scrollDown() {
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function bubble(role, html, meta) {
    const div = document.createElement("div");
    div.className = `msg msg-${role}`;
    div.innerHTML =
      `<div class="bubble">${html}</div>` +
      (meta ? `<div class="msg-meta">${esc(meta)}</div>` : "");
    messagesEl.appendChild(div);
    scrollDown();
    return div;
  }

  // ── The live list of steps for one run ─────────────────────────
  function stepList() {
    const wrap = document.createElement("div");
    wrap.className = "msg msg-assistant run";
    wrap.innerHTML = `<ol class="steps"></ol>`;
    messagesEl.appendChild(wrap);
    const ol = wrap.querySelector(".steps");
    let thinking = null;
    function add(s) {
      if (s.kind === "thinking") {
        if (!thinking) {
          thinking = document.createElement("li");
          thinking.className = "step thinking";
          ol.appendChild(thinking);
        }
        thinking.innerHTML = `${HR.icon("spinner", "step-ico spin")}<span>${esc(s.label)}</span>`;
        ol.appendChild(thinking); // keep it last
        scrollDown();
        return { done() {} };
      }
      const li = document.createElement("li");
      li.className = `step ${s.kind}`;
      li.innerHTML = `${HR.icon(s.kind === "notice" ? "alert" : "spinner", "step-ico" + (s.kind === "notice" ? "" : " spin"))}<span>${esc(s.label)}</span>`;
      ol.insertBefore(li, thinking && thinking.parentNode === ol ? thinking : null);
      scrollDown();
      return {
        done(ok, note) {
          if (s.kind === "notice") return;
          li.classList.add(ok ? "ok" : "bad");
          li.querySelector(".step-ico").outerHTML = HR.icon(ok ? "check" : "alert", "step-ico");
          if (!ok && note) li.title = note;
        },
      };
    }
    function finish() {
      if (thinking) thinking.remove();
      if (!ol.children.length) wrap.remove();
      else wrap.classList.add("finished");
    }
    return { add, finish };
  }

  function setBusy(busy) {
    sendBtn.classList.toggle("stop", busy);
    sendBtn.title = busy ? "Stop (Esc)" : "Send";
    sendBtn.setAttribute("aria-label", sendBtn.title);
    sendBtn.innerHTML = HR.icon(busy ? "stop" : "send");
  }

  function metaLine(reply) {
    if (reply.model === "local") return "local mode";
    const parts = [reply.providerLabel, shortModel(reply.model)];
    if (reply.tools) parts.push(`${reply.tools} tool${reply.tools === 1 ? "" : "s"}`);
    if (!reply.toolsMode) parts.push("no tool calling");
    if (reply.failedOver && reply.failedOver.length) parts.push(`after ${reply.failedOver.map((f) => f.provider).join(", ")} failed`);
    return parts.filter(Boolean).join(" · ");
  }
  function shortModel(m) {
    if (!m) return "";
    const s = String(m).split("/").pop();
    return s.length > 30 ? s.slice(0, 28) + "…" : s;
  }

  async function send(text) {
    text = String(text || "").trim();
    if (!text) return;
    if (run) return;
    const chips = messagesEl.querySelector(".chip-row");
    if (chips) chips.remove();
    bubble("user", md(text));
    const prior = history.slice();
    history.push({ role: "user", content: text });

    const ctrl = new AbortController();
    run = { ctrl };
    setBusy(true);
    const steps = stepList();
    try {
      const reply = await HR.agent.ask(text, prior, { signal: ctrl.signal, onStep: steps.add });
      steps.finish();
      bubble("assistant", md(reply.text), metaLine(reply));
      history.push({ role: "assistant", content: reply.text });
    } catch (err) {
      steps.finish();
      if (err && err.name === "AbortError") {
        bubble("assistant", md("_Stopped._"), "");
        history.pop();
      } else {
        const detail = (err && err.message) || String(err);
        bubble("assistant",
          md("I couldn't reach a model. Check the key or the model in **Settings**, or start Ollama.") +
          `<details class="err"><summary>Details</summary><pre>${esc(detail.slice(0, 1200))}</pre></details>`,
          "error");
        history.pop();
      }
    } finally {
      run = null;
      setBusy(false);
      inputEl.focus();
    }
  }

  function stop() {
    if (run) run.ctrl.abort();
  }

  function clear() {
    stop();
    history = [];
    messagesEl.innerHTML = "";
    greet();
  }

  function greet() {
    bubble(
      "assistant",
      md("I'm your **fish specialist**. Ask about any fish, any spot or today's water, and I'll show it on the globe as I answer."),
      "Barracudask"
    );
    const chips = document.createElement("div");
    chips.className = "chip-row";
    [
      "Show me the bluefin tuna's migration",
      "What can I catch near Hurghada?",
      "How is the water in the Florida Keys right now?",
      "Where do great barracuda live?",
    ].forEach((t) => {
      const c = document.createElement("button");
      c.className = "chip";
      c.type = "button";
      c.textContent = t;
      c.addEventListener("click", () => send(t));
      chips.appendChild(c);
    });
    messagesEl.appendChild(chips);
  }

  function autoGrow() {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(140, inputEl.scrollHeight) + "px";
  }

  function init() {
    messagesEl = document.getElementById("chatMessages");
    inputEl = document.getElementById("chatInput");
    formEl = document.getElementById("chatForm");
    sendBtn = document.getElementById("chatSend");
    if (!formEl) return;

    formEl.addEventListener("submit", (e) => {
      e.preventDefault();
      if (run) { stop(); return; }
      const t = inputEl.value;
      inputEl.value = "";
      autoGrow();
      send(t);
    });
    inputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        formEl.requestSubmit();
      }
    });
    inputEl.addEventListener("input", autoGrow);
    const clearBtn = document.getElementById("clearChat");
    if (clearBtn) clearBtn.addEventListener("click", clear);

    setBusy(false);
    greet();
  }

  function systemNote(text) {
    if (messagesEl) bubble("assistant", md(text), "Barracudask");
  }

  return { init, send, stop, clear, systemNote };
})();
