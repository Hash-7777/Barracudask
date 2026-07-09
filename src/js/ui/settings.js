// ==============================================================
// ui/settings.js — Settings modal
//
// AI provider + model + key (localStorage via HR.keychain), local
// Ollama host, online/offline mode, and globe imagery. Mirrors the
// HashCortx settings pattern.
// ==============================================================

window.HR = window.HR || {};

HR.settings = (function () {
  "use strict";

  let modal, providerSel, modelInput, keyInput, keyRow, keyStatus,
      ollamaRow, ollamaInput, modelList;

  function providerOptions() {
    return HR.agent.PROVIDER_ORDER.map((id) => {
      const p = HR.agent.PROVIDERS[id];
      return `<option value="${id}">${p.label}</option>`;
    }).join("");
  }

  function reflectProvider(id) {
    const p = HR.agent.PROVIDERS[id];
    if (!p) return;
    modelInput.placeholder = p.defaultModel;
    // Ollama needs a host, not a key.
    const isOllama = p.kind === "ollama";
    keyRow.style.display = isOllama ? "none" : "";
    ollamaRow.style.display = isOllama ? "" : "none";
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
    // connectivity + imagery radios
    modal.querySelectorAll('input[name="conn"]').forEach(
      (r) => (r.checked = r.value === st.connectivity)
    );
    modal.querySelectorAll('input[name="imagery"]').forEach(
      (r) => (r.checked = r.value === st.imagery)
    );
    providerSel.value = st.provider;
    modelInput.value = st.model || "";
    ollamaInput.value = st.ollamaHost || "http://127.0.0.1:11434";
    reflectProvider(st.provider);
    modal.classList.add("open");
  }

  function close() {
    modal.classList.remove("open");
  }

  async function saveKey() {
    const id = providerSel.value;
    const p = HR.agent.PROVIDERS[id];
    if (!p || !p.keyName) return;
    await HR.keychain.store(p.keyName, keyInput.value.trim());
    keyStatus.textContent = keyInput.value.trim() ? "saved" : "not set";
    keyStatus.className = "key-status " + (keyInput.value.trim() ? "ok" : "");
    keyInput.value = "";
  }

  async function loadModels() {
    const id = providerSel.value;
    modelList.innerHTML = "";
    const models = await HR.agent.listModels(id);
    modelList.innerHTML = models.map((m) => `<option value="${m}"></option>`).join("");
  }

  function save() {
    const st = HR.state;
    st.connectivity = modal.querySelector('input[name="conn"]:checked').value;
    st.imagery = modal.querySelector('input[name="imagery"]:checked').value;
    st.provider = providerSel.value;
    st.model = modelInput.value.trim();
    st.ollamaHost = ollamaInput.value.trim() || "http://127.0.0.1:11434";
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

    const ollamaPreset = document.getElementById("setOllamaPreset");
    if (ollamaPreset)
      ollamaPreset.addEventListener("change", () => {
        if (ollamaPreset.value) { ollamaInput.value = ollamaPreset.value; ollamaPreset.value = ""; }
      });

    providerSel.innerHTML = providerOptions();
    providerSel.addEventListener("change", () => reflectProvider(providerSel.value));

    document.getElementById("setSaveKey").addEventListener("click", saveKey);
    document.getElementById("setLoadModels").addEventListener("click", loadModels);
    document.getElementById("setSave").addEventListener("click", save);
    document.getElementById("setClose").addEventListener("click", close);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) close();
    });
    document.getElementById("openSettings").addEventListener("click", open);
  }

  return { init, open, close };
})();
