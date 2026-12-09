/* ============================================================
   Tool engine: renders a uniform, fully client-side tool UI
   from declarations registered in window.TOOL_REGISTRY.
   ============================================================ */
window.TOOL_REGISTRY = window.TOOL_REGISTRY || [];
window.registerTool = d => window.TOOL_REGISTRY.push(d);

function renderTool() {
  const app = document.getElementById("tool-app");
  if (!app) return;
  const def = window.TOOL_REGISTRY.find(t => t.slug === app.dataset.tool);
  if (!def) { app.innerHTML = '<p class="notice err">Tool definition not found.</p>'; return; }
  const fields = (def.fields || []).map(f => {
    const id = "f_" + f.name;
    let ctrl;
    if (f.type === "textarea")
      ctrl = `<textarea id="${id}" name="${f.name}" placeholder="${f.ph || ""}">${f.default || ""}</textarea>`;
    else if (f.type === "select")
      ctrl = `<select id="${id}" name="${f.name}">${f.options.map(o =>
        `<option value="${o[0]}" ${o[0] === f.default ? "selected" : ""}>${o[1]}</option>`).join("")}</select>`;
    else if (f.type === "checkbox")
      ctrl = `<div class="checkbox-row"><input type="checkbox" id="${id}" name="${f.name}" ${f.default ? "checked" : ""}><label for="${id}">${f.label}</label></div>`;
    else if (f.type === "file")
      ctrl = `<input type="file" id="${id}" name="${f.name}" ${f.accept ? `accept="${f.accept}"` : ""}>`;
    else
      ctrl = `<input type="${f.type === "number" ? "number" : "text"}" id="${id}" name="${f.name}"
        value="${f.default || ""}" placeholder="${f.ph || ""}" ${f.type === "number" ? `min="${f.min || 0}"` : ""}>`;
    const label = f.type === "checkbox" ? "" : `<label for="${id}">${f.label}</label>`;
    const hint = f.hint ? `<div class="hint">${f.hint}</div>` : "";
    return `<div class="field ${f.full ? "full" : ""}">${label}${ctrl}${hint}</div>`;
  }).join("");

  app.innerHTML = `
    <form class="tool-form" autocomplete="off">
      <div class="form-grid">${fields}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:6px">
        <button type="submit" class="btn btn-primary">▶ Run Tool</button>
        <button type="button" class="btn" data-action="clear">Clear</button>
        <button type="button" class="btn" data-action="sample">Load Sample</button>
      </div>
    </form>
    <div class="ad-slot mrec" style="margin:22px 0 4px">Advertisement</div>
    <div class="output-wrap" style="margin-top:14px">
      <button class="btn btn-sm copy-btn" type="button" data-action="copy">Copy</button>
      <div class="output empty" id="tool-output">Result will appear here — all processing happens in your browser, nothing is uploaded.</div>
    </div>`;

  const form = app.querySelector(".tool-form");
  const out = app.querySelector("#tool-output");
  const getValues = () => {
    const v = {};
    (def.fields || []).forEach(f => {
      const el = form.querySelector("#f_" + f.name);
      if (f.type === "checkbox") v[f.name] = el.checked;
      else if (f.type === "file") v[f.name] = el.files[0] || null;
      else v[f.name] = el.value;
    });
    return v;
  };
  const setOut = (txt, isHtml) => {
    out.classList.remove("empty");
    if (isHtml) out.innerHTML = txt; else out.textContent = txt;
  };
  let lastResult = "";
  form.addEventListener("submit", async e => {
    e.preventDefault();
    try {
      const r = await def.run(getValues(), setOut);
      if (typeof r === "string") { lastResult = r; setOut(r); }
      if (r === undefined) lastResult = out.textContent;
      trackEvent("tool_run", { slug: def.slug });
    } catch (err) {
      setOut("Error: " + (err.message || err));
    }
  });
  app.querySelector('[data-action="clear"]').addEventListener("click", () => {
    form.reset(); out.textContent = ""; out.classList.add("empty");
  });
  app.querySelector('[data-action="sample"]').addEventListener("click", () => {
    (def.fields || []).forEach(f => {
      const el = form.querySelector("#f_" + f.name);
      if (f.sample !== undefined && f.type !== "file") {
        if (f.type === "checkbox") el.checked = !!f.sample; else el.value = f.sample;
      }
    });
  });
  app.querySelector('[data-action="copy"]').addEventListener("click", e => {
    if (lastResult) TU.copyText(lastResult, e.target);
  });
}
document.addEventListener("DOMContentLoaded", renderTool);
