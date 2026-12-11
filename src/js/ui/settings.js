// ==============================================================
// ui/settings.js — Settings modal
//
// AI provider, model and key (localStorage via HR.keychain), the local
// Ollama host, online/offline mode, and globe imagery. "Automatic" uses
// the first provider that has a key, and the others as failover.
// ==============================================================

window.HR = window.HR || {};

HR.settings = (function () {
  "use strict";

  let modal, providerSel, modelInput, keyInput, keyRow, keyStatus,
      ollamaRow, ollamaInput, modelList, testOut, keyLink;

  function providerOptions() {
    return `<option value="auto">Automatic (first provider with a key)</option>` +
      HR.agent.PROVIDER_ORDER.map((id) => {
        const p = HR.agent.PROVIDERS[id];
        return `<option value="${id}">${HR.esc(p.label)}${p.bridge && !HR.isTauri ? " (desktop app only)" : ""}</option>`;
      }).join("");
  }

  async function keyCount() {
    let n = 0;
    for (const id of HR.agent.PROVIDER_ORDER) {
      const p = HR.agent.PROVIDERS[id];
      if (p.keyName && (await HR.keychain.retrieve(p.keyName))) n++;
    }
    return n;
  }

  function reflectProvider(id) {
    testOut.textContent = "";
    testOut.className = "set-hint test-out";
    if (id === "auto") {
      keyRow.style.display = "none";
      ollamaRow.style.display = "none";
      modelInput.disabled = true;
      modelInput.placeholder = "Chosen per provider";
      keyCount().then((n) => {
        testOut.textContent = n
          ? `${n} provider key${n === 1 ? "" : "s"} saved. The first answers; the others take over if it fails.`
          : "No keys saved yet. Pick a provider above to add one.";
      });
      return;
    }
    const p = HR.agent.PROVIDERS[id];
    if (!p) return;
    modelInput.disabled = false;
    modelInput.placeholder = p.kind === "ollama" ? "Automatic: an installed model" : "Automatic: a current model";
    const isOllama = p.kind === "ollama";
    keyRow.style.display = isOllama ? "none" : "";
    ollamaRow.style.display = isOllama ? "" : "none";
    keyLink.hidden = !p.keyUrl;
    keyLink.dataset.ext = p.keyUrl || "";
    if (!isOllama) {
      keyInput.value = "";
      keyStatus.textContent = "…";
      HR.keychain.retrieve(p.keyName).then((k) => {
        keyStatus.textContent = k ? "saved" : "not set";
        keyStatus.className = "key-status " + (k ? "ok" : "");
      });
    }
  }

  function open() {
    const st = HR.state;
    modal.querySelectorAll('input[name="conn"]').forEach((r) => (r.checked = r.value === st.connectivity));
    modal.querySelectorAll('input[name="imagery"]').forEach((r) => (r.checked = r.value === st.imagery));
    providerSel.value = HR.agent.PROVIDERS[st.provider] ? st.provider : "auto";
    modelInput.value = st.model || "";
    ollamaInput.value = st.ollamaHost || "http://127.0.0.1:11434";
    reflectProvider(providerSel.value);
    modal.classList.add("open");
    setTimeout(() => providerSel.focus(), 30);
  }

  function close() {
    modal.classList.remove("open");
  }
  const isOpen = () => !!(modal && modal.classList.contains("open"));

  async function saveKey() {
    const id = providerSel.value;
    const p = HR.agent.PROVIDERS[id];
    if (!p || !p.keyName) return;
    const v = keyInput.value.trim();
    await HR.keychain.store(p.keyName, v);
    keyStatus.textContent = v ? "saved" : "not set";
    keyStatus.className = "key-status " + (v ? "ok" : "");
    keyInput.value = "";
    HR.models.forget(id);
    HR.app.applySettings();
  }

  async function loadModels() {
    const id = providerSel.value;
    modelList.innerHTML = "";
    if (id === "auto") return;
    testOut.textContent = "Loading models…";
    const models = await HR.agent.listModels(id);
    modelList.innerHTML = models.map((m) => `<option value="${HR.esc(m)}"></option>`).join("");
    testOut.textContent = models.length ? `${models.length} models available. Start typing in Model to pick one.` : "No model list from this provider (check the key).";
  }

  async function test() {
    const id = providerSel.value;
    if (id === "auto") return;
    // Test what is on screen: save the host or a typed key first.
    if (keyInput.value.trim()) await saveKey();
    if (HR.agent.PROVIDERS[id].kind === "ollama") HR.state.ollamaHost = ollamaInput.value.trim() || HR.state.ollamaHost;
    testOut.className = "set-hint test-out";
    testOut.textContent = "Testing…";
    const prev = { provider: HR.state.provider, model: HR.state.model };
    HR.state.provider = id;
    HR.state.model = modelInput.value.trim();
    const r = await HR.agent.test(id);
    Object.assign(HR.state, prev);
    testOut.textContent = r.message.slice(0, 260);
    testOut.className = "set-hint test-out " + (r.ok ? "ok" : "bad");
  }

  function save() {
    const st = HR.state;
    st.connectivity = modal.querySelector('input[name="conn"]:checked').value;
    st.imagery = modal.querySelector('input[name="imagery"]:checked').value;
    if (st.provider !== providerSel.value) HR.models.forget(providerSel.value);
    st.provider = providerSel.value;
    st.model = providerSel.value === "auto" ? "" : modelInput.value.trim();
    st.ollamaHost = (ollamaInput.value.trim() || "http://127.0.0.1:11434").replace(/\/+$/, "");
    HR.app.saveState();
    HR.app.applySettings();
    close();
  }

  function init() {
    modal = document.getElementById("settingsModal");
    if (!modal) return;
    providerSel = document.getElementById("setProvider");
    modelInput = document.getElementById("setModel");
    modelList = document.getElementById("setModelList");
    keyInput = document.getElementById("setKey");
    keyRow = document.getElementById("setKeyRow");
    keyStatus = document.getElementById("setKeyStatus");
    ollamaRow = document.getElementById("setOllamaRow");
    ollamaInput = document.getElementById("setOllama");
    testOut = document.getElementById("setTestOut");
    keyLink = document.getElementById("setKeyLink");

    const ollamaPreset = document.getElementById("setOllamaPreset");
    ollamaPreset.addEventListener("change", () => {
      if (ollamaPreset.value) { ollamaInput.value = ollamaPreset.value; ollamaPreset.value = ""; }
    });

    providerSel.innerHTML = providerOptions();
    providerSel.addEventListener("change", () => { modelInput.value = ""; reflectProvider(providerSel.value); });
    keyInput.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); saveKey(); } });
    keyLink.addEventListener("click", (e) => { e.preventDefault(); HR.openExternal(keyLink.dataset.ext); });

    document.getElementById("setSaveKey").addEventListener("click", saveKey);
    document.getElementById("setLoadModels").addEventListener("click", loadModels);
    document.getElementById("setTest").addEventListener("click", test);
    document.getElementById("setSave").addEventListener("click", save);
    document.getElementById("setClose").addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
    document.getElementById("openSettings").addEventListener("click", open);
  }

  return { init, open, close, isOpen };
})();
