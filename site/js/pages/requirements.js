W.boot(async function () {
  const { t, icon, esc, L, D, catByCode, catName, currentCat, badge, statusBadge, toast } = W;
  const content = document.getElementById("content");
  const ideaId = W.qs("idea");
  const checks = await DB.getChecklist("req", ideaId);
  let officialOnly = false;
  const code = currentCat();

  function render() {
    const list = D.obligations.filter(o => !officialOnly || o.official);
    const done = D.obligations.filter(o => checks[o.step]).length;
    const c = catByCode(code);
    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">${t("req.title")}</h1><p>${t("req.sub")}</p></div>
        <label class="check"><input type="checkbox" id="officialOnly" ${officialOnly ? "checked" : ""}> ${t("req.filterOfficial")}</label></div>
      <div class="card" style="margin-bottom:18px"><div class="row-between"><b>${t("req.progress")}</b><b class="ltr">${done} / ${D.obligations.length}</b></div>
        <div class="progress" style="margin-top:10px"><span style="width:${done / D.obligations.length * 100}%"></span></div></div>
      <div class="notice notice-info small" style="margin-bottom:18px">${icon("info", 16)}<span>${t("req.note")}</span></div>
      <section class="card" style="margin-bottom:18px">
        ${list.map(o => {
          const x = L(o);
          return `<div class="req ${checks[o.step] ? "done" : ""}">
            <input type="checkbox" data-step="${o.step}" id="r${o.step}" ${checks[o.step] ? "checked" : ""} aria-label="${esc(x.name)}">
            <div><h3 style="font-size:1rem;margin:0"><label for="r${o.step}">${o.step}. ${esc(x.name)}</label></h3>
              <div class="meta"><span>${t("req.authority")}: <b>${esc(x.authority)}</b></span><span>${t("req.when")}: <b>${esc(x.when || "—")}</b></span></div>
              <div class="meta"><span>${t("req.fees")}: <b>${esc(x.fees || t("common.na"))}</b></span><span>${t("req.duration")}: <b>${esc(x.duration || "—")}</b></span><span>${t("req.docs")}: <b>${t("req.docsVal")}</b></span></div></div>
            <div class="stack" style="gap:6px;align-items:flex-end">${statusBadge(o)}${o.url ? `<a class="small" href="${esc(o.url)}" target="_blank" rel="noopener">${icon("link", 14)} ${t("common.source")}</a>` : ""}</div></div>`;
        }).join("")}
      </section>
      <section class="card">
        <div class="card-head"><h3>${t("req.regs")}: ${esc(catName(c))}</h3></div>
        ${c.regulations.length ? c.regulations.map(r => `<div class="req" style="grid-template-columns:1fr auto">
          <div><h3 style="font-size:.95rem;margin:0">${esc(W.lang() === "ar" ? r.type_ar : r.type_en)}</h3><p class="small" style="margin:4px 0 0">${esc(r.req_ar)}</p><div class="meta"><span>${t("req.authority")}: <b>${esc(r.authority)}</b></span></div></div>
          <div class="stack" style="gap:6px;align-items:flex-end">${r.url ? (r.official ? badge("verified", t("badge.official")) : badge("estimate", t("badge.unofficial"))) : badge("unverified", t("badge.nosource"))}${r.url ? `<a class="small" href="${esc(r.url)}" target="_blank" rel="noopener">${icon("link", 14)} ${t("common.source")}</a>` : ""}</div></div>`).join("")
          : `<p class="muted">${t("dim.regNone")}</p>`}
      </section>`;
    content.querySelectorAll("[data-step]").forEach(cb => cb.addEventListener("change", async () => {
      const step = cb.dataset.step;
      const checked = cb.checked;
      cb.disabled = true;
      try {
        await DB.setChecklist("req", step, checked, ideaId);
        checks[step] = checked;
        toast(t("common.saved"));
        render();
      } catch {
        cb.checked = Boolean(checks[step]);
        cb.disabled = false;
        toast(t("project.saveError"), "err");
      }
    }));
    document.getElementById("officialOnly").addEventListener("change", e => { officialOnly = e.target.checked; render(); });
  }
  W.onLang(render);
  render();
});
