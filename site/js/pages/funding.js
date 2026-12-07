W.boot(async function () {
  const { t, icon, esc, L, D, statusBadge, badge } = W;
  const content = document.getElementById("content");
  const id = W.qs("idea");
  const project = (await DB.listIdeas()).find(idea => idea.id === id);
  const details = project?.details;
  const profile = details && Object.values(details).some(value => Array.isArray(value) ? value.length > 0 : Boolean(value)) ? details : null;
  let kind = "all";

  // first estimate of fit from the project details; never presented as eligibility
  function fit(p) {
    if (!profile) return { level: "none" };
    const cap = Number(profile.capital || 0);
    const rules = {
      start: profile.stage === "idea" || profile.stage === "proto",
      capital: cap > 0 && cap < 2000000,
      team: Number(profile.capital || 0) > 100000 || (profile.biz || []).includes("hr"),
      stage: (profile.tech || []).length > 0 && profile.stage !== "customers",
      risk: profile.risk === "high"
    };
    return rules[p.match] ? { level: "high", reason: t("fund.reason." + p.match) } : { level: "check" };
  }

  function render() {
    const kinds = ["all", ...new Set(D.investors.map(i => i.kind))];
    const inv = D.investors.filter(i => kind === "all" || i.kind === kind);
    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">${t("fund.title")}</h1><p>${t("fund.sub")}</p></div></div>
      <div class="notice notice-info small" style="margin-bottom:18px">${icon("info", 16)}<span>${t("fund.disclaimer")}${profile ? "" : ` <a href="${project ? "submit-idea.html?id=" + encodeURIComponent(project.id) : "projects.html"}">${t(project ? "common.edit" : "side.ideas")}</a>`}</span></div>
      <h2 style="font-size:1.2rem">${t("fund.programs")}</h2>
      <div class="grid grid-2" style="margin-bottom:28px">
        ${D.programs.map(p => {
          const x = L(p), f = fit(p);
          return `<article class="card">
            <div class="card-head"><div><h3>${esc(x.name)}</h3><span class="small muted">${esc(x.authority)}</span></div>${statusBadge(p)}</div>
            <p class="small"><b>${t("fund.offers")}:</b> ${esc(x.offers)}</p>
            <p class="small"><b>${t("fund.elig")}:</b> ${esc(x.eligibility)}</p>
            <p class="small"><b>${t("fund.deadline")}:</b> ${esc(x.deadline || "—")}</p>
            <hr class="divider" style="margin:12px 0">
            <div class="row-between"><span class="small"><b>${t("fund.relevance")}:</b> ${f.level === "high" ? badge("verified", t("fund.rel.high")) + ` <span class="muted">${esc(f.reason)}</span>` : f.level === "check" ? badge("unverified", t("fund.rel.check")) : `<span class="muted">${t("fund.rel.noprofile")}</span>`}</span>
              ${p.url ? `<a class="btn btn-outline btn-sm" href="${esc(p.url)}" target="_blank" rel="noopener">${icon("link", 14)} ${t("fund.website")}</a>` : ""}</div>
          </article>`;
        }).join("")}
      </div>
      <div class="row-between" style="margin-bottom:12px"><h2 style="font-size:1.2rem;margin:0">${t("fund.investors")}</h2>
        <div class="chips" role="group" aria-label="${t("fund.filter")}">${kinds.map(k => `<label class="chip"><input type="radio" name="kind" value="${k}" ${kind === k ? "checked" : ""}><span>${k === "all" ? t("common.all") : t("fund.kind." + k)}</span></label>`).join("")}</div></div>
      <div class="grid grid-3">
        ${inv.map(i => { const x = L(i); return `<article class="card card-flat">
          <div class="card-head" style="margin-bottom:8px"><h3 style="font-size:1rem">${esc(x.name)}</h3>${badge("mid", t("fund.kind." + i.kind))}</div>
          <p class="small"><b>${t("fund.why")}:</b> ${esc(x.why)}</p>
          <div class="row-between">${statusBadge(i)}${i.url ? `<a class="small" href="${esc(i.url)}" target="_blank" rel="noopener">${icon("link", 14)} ${t("common.source")}</a>` : ""}</div></article>`; }).join("")}
      </div>`;
    content.querySelectorAll('[name="kind"]').forEach(r => r.addEventListener("change", () => { kind = r.value; render(); }));
  }
  W.onLang(render);
  render();
});
