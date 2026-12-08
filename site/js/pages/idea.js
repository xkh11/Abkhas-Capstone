W.boot(async function () {
  const { t, icon, esc, cats, catName, catByCode, suggestCategory, evaluate, toast, qs } = W;
  const content = document.getElementById("content");
  const ideas = await DB.listIdeas();
  let idea = ideas.find(i => i.id === qs("id")) || { id: "idea-" + Date.now(), customers: [] };
  let suggestion = null;

  const TECH = ["web", "mobile", "backend", "data", "ai", "security", "design"];
  const BIZ = ["sales", "marketing", "finance", "hr", "pm", "legal"];
  const CITIES = { ar: ["الرياض", "جدة", "الدمام", "مكة المكرمة", "المدينة المنورة", "الخبر", "أبها", "تبوك", "أخرى"], en: ["Riyadh", "Jeddah", "Dammam", "Makkah", "Madinah", "Khobar", "Abha", "Tabuk", "Other"] };

  const chips = (name, list, selected) => `<div class="chips">${list.map(s => `<label class="chip"><input type="checkbox" name="${name}" value="${s}" ${selected.includes(s) ? "checked" : ""}><span>${t("skill." + s)}</span></label>`).join("")}</div>`;
  const radios = (name, opts, val) => `<div class="chips">${opts.map(([v, k]) => `<label class="chip"><input type="radio" name="${name}" value="${v}" ${val === v ? "checked" : ""}><span>${t(k)}</span></label>`).join("")}</div>`;
  const why = k => `<span class="hint">${t(k)}</span>`;

  function readDetails(f) {
    const all = n => [...f.querySelectorAll(`[name="${n}"]:checked`)].map(i => i.value);
    const one = n => (f.querySelector(`[name="${n}"]:checked`) || {}).value || "";
    return { capital: f.capital.value.trim(), hours: f.hours.value.trim(), timeline: one("timeline"), tech: all("tech"), biz: all("biz"), risk: one("risk"), city: f.city.value, stage: one("stage") };
  }

  function read() {
    const f = document.getElementById("ideaForm");
    return { ...idea, details: readDetails(f), name: f.iname.value.trim(), desc: f.desc.value.trim(), category: f.category.value, problem: f.problem.value.trim(),
      features: f.features.value.trim(), notes: f.notes.value.trim(), customers: [...f.querySelectorAll('[name="cust"]:checked')].map(i => i.value) };
  }
  function validate(d) {
    const f = document.getElementById("ideaForm");
    const checks = [[f.iname, !d.name], [f.desc, d.desc.length < 20], [f.category, !d.category]];
    checks.forEach(([el, bad]) => el.closest(".field").classList.toggle("invalid", bad));
    return checks.every(c => !c[1]);
  }

  function validateResources(form, details) {
    const valid = ["capital", "hours"].map(name => {
      const value = details[name].replace(/,/g, "");
      const ok = value === "" || /^\d+(\.\d+)?$/.test(value);
      form.elements[name].closest(".field").classList.toggle("invalid", !ok);
      if (ok) details[name] = value;
      return ok;
    });
    return valid.every(Boolean);
  }

  function render() {
    const i = idea, p = i.details || {}, city = CITIES[W.lang()];
    const cust = [["small", "idea.cust.small"], ["mid", "idea.cust.mid"], ["large", "idea.cust.large"], ["gov", "idea.cust.gov"]];
    content.innerHTML = `
      <header class="page-head frontend-idea-head"><div>
        <p>${t("welcome.idea.title")}</p><h1>${t("idea.title")}</h1><p>${t("idea.sub")}</p>
      </div></header>
      <nav class="idea-section-links" aria-label="${t("idea.title")}">
        <a class="btn btn-outline btn-sm" href="#idea-details">${t("welcome.idea.title")}</a>
        <a class="btn btn-outline btn-sm" href="#founder-resources">${t("profile.s1")}</a>
        <a class="btn btn-outline btn-sm" href="#founder-skills">${t("profile.s2")}</a>
        <a class="btn btn-outline btn-sm" href="#founder-plan">${t("profile.s3")}</a>
      </nav>
      <form id="ideaForm" novalidate>
        <div class="form-section" id="idea-details">
          <div class="field"><label for="iname">${t("idea.name")}</label><input class="input" id="iname" name="iname" value="${esc(i.name || "")}" placeholder="${t("idea.namePh")}"><span class="error-text">${t("common.required")}</span></div>
          <div class="field"><label for="desc">${t("idea.desc")}</label><textarea class="textarea" id="desc" name="desc" placeholder="${t("idea.descPh")}">${esc(i.desc || "")}</textarea><span class="error-text">${t("idea.err.desc")}</span></div>
          <div class="field"><label for="category">${t("idea.category")}</label>
            <div class="row" style="flex-wrap:nowrap"><select class="select" id="category" name="category"><option value="">${t("common.selectCategory")}</option>${cats.map(c => `<option value="${c.code}" ${i.category === c.code ? "selected" : ""}>${c.code} — ${esc(catName(c))}</option>`).join("")}</select>
            <button class="btn btn-outline" type="button" id="suggestBtn">${icon("bolt", 16)} ${t("idea.suggest")}</button></div>
            <span class="error-text">${t("common.required")}</span>
            <div id="suggestBox" aria-live="polite"></div></div>
          <div class="field"><span class="label">${t("idea.customers")}</span><div class="chips">${cust.map(([v, k]) => `<label class="chip"><input type="checkbox" name="cust" value="${v}" ${(i.customers || []).includes(v) ? "checked" : ""}><span>${t(k)}</span></label>`).join("")}</div></div>
          <div class="field"><label for="problem">${t("idea.problem")}</label><textarea class="textarea" id="problem" name="problem" style="min-height:80px">${esc(i.problem || "")}</textarea></div>
          <div class="form-grid">
            <div class="field"><label for="features">${t("idea.features")}</label><textarea class="textarea" id="features" name="features" placeholder="${t("idea.featuresPh")}">${esc(i.features || "")}</textarea></div>
            <div class="field"><label for="notes">${t("idea.notes")}</label><textarea class="textarea" id="notes" name="notes">${esc(i.notes || "")}</textarea></div>
          </div>
        </div>
        <fieldset class="form-section" id="founder-resources"><legend>1. ${t("profile.s1")}</legend><div class="form-grid">
          <div class="field"><label for="capital">${t("profile.capital")}</label><input class="input ltr" id="capital" name="capital" inputmode="numeric" placeholder="500000" value="${esc(p.capital || "")}">${why("profile.capitalWhy")}<span class="error-text">${t("profile.err.capital")}</span></div>
          <div class="field"><label for="hours">${t("profile.hours")}</label><input class="input ltr" id="hours" name="hours" inputmode="numeric" placeholder="20" value="${esc(p.hours || "")}">${why("profile.hoursWhy")}<span class="error-text">${t("profile.err.capital")}</span></div>
          <div class="field"><label for="city">${t("profile.city")}</label><select class="select" id="city" name="city"><option value="">—</option>${city.map((c, i) => `<option value="${CITIES.en[i]}" ${p.city === CITIES.en[i] ? "selected" : ""}>${c}</option>`).join("")}</select>${why("profile.cityWhy")}</div>
        </div></fieldset>
        <fieldset class="form-section" id="founder-skills"><legend>2. ${t("profile.s2")}</legend>
          <div class="field"><span class="label">${t("profile.tech")}</span>${chips("tech", TECH, p.tech || [])}${why("profile.techWhy")}</div>
          <div class="field"><span class="label">${t("profile.biz")}</span>${chips("biz", BIZ, p.biz || [])}${why("profile.bizWhy")}</div>
        </fieldset>
        <fieldset class="form-section" id="founder-plan"><legend>3. ${t("profile.s3")}</legend>
          <div class="field"><span class="label">${t("profile.timeline")}</span>${radios("timeline", [["3", "profile.t3"], ["6", "profile.t6"], ["12", "profile.t12"], ["24", "profile.t24"]], p.timeline)}${why("profile.timelineWhy")}</div>
          <div class="field"><span class="label">${t("profile.stage")}</span>${radios("stage", [["idea", "profile.stage.idea"], ["proto", "profile.stage.proto"], ["customers", "profile.stage.customers"]], p.stage)}${why("profile.stageWhy")}</div>
          <div class="field"><span class="label">${t("profile.risk")}</span>${radios("risk", [["low", "profile.riskLow"], ["mid", "profile.riskMid"], ["high", "profile.riskHigh"]], p.risk)}${why("profile.riskWhy")}</div>
        </fieldset>
        <div class="row-between"><button class="btn btn-ghost" type="button" id="draftBtn">${t(i.status && i.status !== "draft" ? "common.save" : "idea.saveDraft")}</button>
          <button class="btn btn-primary" type="submit">${icon("chart", 18)} ${t("idea.analyze")}</button></div>
      </form>`;
    const f = document.getElementById("ideaForm");
    showSuggestion();
    document.getElementById("suggestBtn").addEventListener("click", async () => {
      const text = f.iname.value + " " + f.desc.value + " " + f.problem.value + " " + f.features.value;
      const remote = await API.classifyIdea(text);
      // the model's answer wins when the server is up, including "no category" (out of scope or unclear)
      suggestion = remote.connected && remote.data ? { code: remote.data.category || null, model: true } : { code: suggestCategory(text), model: false };
      if (suggestion.code) f.category.value = suggestion.code;
      showSuggestion();
    });
    document.getElementById("draftBtn").addEventListener("click", async () => {
      const d = read();
      f.iname.closest(".field").classList.toggle("invalid", !d.name);
      if (!validateResources(f, d.details) || !d.name) {
        f.querySelector(".invalid input").focus();
        return;
      }
      idea = await DB.saveIdea({ ...d, status: d.status || "draft", date: new Date().toISOString() });
      toast(t(idea.status === "draft" ? "idea.draftSaved" : "common.saved"));
    });
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const d = read();
      const valid = validate(d);
      if (!validateResources(f, d.details) || !valid) { f.querySelector(".invalid input, .invalid textarea, .invalid select").focus(); return; }
      const { details: projectDetails, ...analysisInput } = d;
      const remote = await API.analyzeIdea(analysisInput);
      const ev = evaluate(d.category);
      idea = await DB.saveIdea({ ...analysisInput, details: projectDetails, status: d.status === "launched" ? d.status : "done", date: new Date().toISOString(), score: remote.connected ? remote.data.priority : Math.round(ev.priority), scoreSource: "model" });
      location.href = "analysis.html?cat=" + d.category + "&idea=" + idea.id;
    });
  }
  function showSuggestion() {
    const box = document.getElementById("suggestBox");
    if (!suggestion) { box.innerHTML = ""; return; }
    if (!suggestion.code) { box.innerHTML = `<div class="notice notice-info small" style="margin-top:8px">${icon("info", 16)}<span>${t("idea.suggestNone")}</span></div>`; return; }
    const c = catByCode(suggestion.code);
    box.innerHTML = `<div class="notice notice-success small" style="margin-top:8px">${icon("check", 16)}<span><b>${t("idea.suggested")}:</b> ${c.code} — ${esc(catName(c))}</span></div>`;
  }
  W.onLang(() => { if (document.getElementById("ideaForm")) idea = read(); render(); });
  render();
});
