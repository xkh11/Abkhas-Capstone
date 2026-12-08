W.boot(async function () {
  const { t, icon, esc, fmt, pct, cats, catByCode, catName, monthName, currentCat, evaluate, badge, gauge, lineChart, recommendations, toast, D } = W;
  const content = document.getElementById("content");
  const project = (await DB.listIdeas()).find(idea => idea.id === W.qs("idea"));
  let code = currentCat();
  let saved = await DB.listSaved();
  const remote = await API.categoryScores();   // final model scores, once the Flask backend is connected

  function dimCard(key, value, textKey, evidence, kind) {
    const pct = value === null ? null : Math.round(value * 100);
    return `<article class="card dim-card">
      <div class="card-head" style="margin-bottom:6px"><h3>${t("dim." + key)}</h3>${kind}</div>
      <div class="row-between"><span class="stat-value ltr" style="font-size:1.6rem">${pct === null ? "—" : pct}<small class="muted" style="font-size:.9rem"> / 100</small></span></div>
      <div class="progress bar"><span style="width:${pct ?? 0}%;background:${pct === null ? "transparent" : "var(--teal)"}"></span></div>
      <p class="small muted" style="margin:6px 0 0">${t(textKey)}</p>
      <ul class="evidence">${evidence.map(e => `<li>${e}</li>`).join("")}</ul></article>`;
  }

  function render() {
    const c = catByCode(code);
    const e = evaluate(code);
    const live = remote.connected && remote.data && remote.data[code];
    const score = live ? remote.data[code].priority : e.priority;
    const f = c.feature_gap[0];
    const regsOfficial = c.regulations.filter(r => r.official).length;
    const ts = e.team, ar = W.lang() === "ar";
    const painEv = [t("dim.painEvM01", { n: fmt(ts.m01.n_local_negative), r: fmt(ts.m01.n_reviews) }),
      ...ts.top_complaints.map(x => t("dim.painTop", { a: esc(ar ? x.ar : x.en), n: fmt(x.n) }))];
    const reco = recommendations(code);
    const isSaved = saved.includes(code);
    const maxAbs = Math.max(...e.contrib.map(x => Math.abs(x.value)), 1);
    const sum = e.contrib.reduce((a, x) => a + x.value, 0);

    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">${t("analysis.title")}</h1><p>${t("analysis.sub")}</p></div>
        <div class="row">
          <div class="field" style="margin:0;min-width:240px"><label for="cat" class="sr-only">${t("analysis.choose")}</label>
            <select class="select" id="cat">${cats.map(x => `<option value="${x.code}" ${x.code === code ? "selected" : ""}>${x.code} — ${esc(catName(x))}</option>`).join("")}</select></div>
          ${project ? `<a class="btn btn-outline" href="funding.html?idea=${encodeURIComponent(project.id)}">${t("fund.title")}</a>` : ""}
          <button class="btn btn-outline" type="button" id="saveBtn">${icon("star", 18)} ${isSaved ? t("common.saved") : t("analysis.save")}</button>
        </div></div>

      <section class="card" style="margin-bottom:18px">
        <div class="score-hero">
          <div class="gauge">${gauge(score)}<div class="num"><div><b class="ltr">${Math.round(score)}</b><small>${t("analysis.of")}</small></div></div></div>
          <div>
            <div class="row" style="margin-bottom:8px"><span class="eyebrow" style="margin:0">${t("analysis.score")}</span>
              ${badge("model", t("badge.team"))}</div>
            <h2>${esc(catName(c))} · ${badge(e.level, t("analysis.level." + e.level))}</h2>
            <p class="muted">${t("analysis.meaning")}</p>
            <div class="notice notice-info small">${icon("info", 16)}<span>${t("analysis.teamNote")}</span></div>
          </div>
        </div>
      </section>

      <h2 style="font-size:1.2rem;margin:26px 0 12px">${t("analysis.dims")}</h2>
      <div class="grid grid-2" style="margin-bottom:18px">
        ${dimCard("gap", e.gap, "dim.gapText", [
          t("dim.gapEv1", { s: c.saudi, f: c.foreign }), t("dim.gapEv2", { p: `<span class="ltr">${Math.round(c.saudi_share * 100)}%</span>` }),
          f ? t("dim.gapEv3", { feat: esc(W.lang() === "ar" ? f.ar : f.en), fo: `<span class="ltr">${f.foreign}%</span>`, sa: `<span class="ltr">${f.saudi}%</span>` }) : "",
          t("dim.gapEvM01", { u: `<span class="ltr">${Math.round(ts.m01.uncovered * 100)}%</span>`, n: ts.m01.n_foreign }),
          ts.uncovered_products.length ? t("dim.gapUncovered", { p: esc(ts.uncovered_products.slice(0, 3).join("، ")) }) : ""
        ].filter(Boolean), badge("model"))}
        ${dimCard("pain", e.pain, "dim.painText", painEv, badge("model"))}
        ${dimCard("demand", e.demand, "dim.demandText", c.demand ? [t("dim.demandEv1", { g: pct(c.demand.growth) }), t("dim.demandEv2", { m: monthName(c.demand.best) })] : [], badge("model"))}
        ${dimCard("reg", e.reg, "dim.regText", [
          t("dim.regDims", { c: fmt(ts.reg_dims.C * 100), l: fmt(ts.reg_dims.L * 100), s: fmt(ts.reg_dims.S * 100) }),
          c.mandatory ? t("dim.regMandatory") : "",
          ...c.regulations.filter(r => !r.all).slice(0, 2).map(r => `${esc(W.lang() === "ar" ? r.type_ar : r.type_en)}${r.url ? ` — <a href="${esc(r.url)}" target="_blank" rel="noopener">${t("common.source")}</a>` : ""}`)
        ].filter(Boolean), badge("model"))}
      </div>

      <div class="grid grid-2" style="margin-bottom:18px">
        ${c.trend ? `<section class="card">
          <div class="card-head"><div><h3>${t("analysis.trend")}</h3><p class="small muted" style="margin:0">${t("analysis.trendNote")}</p></div>${badge("verified")}</div>
          ${lineChart([{ values: c.trend, color: "#35A995" }], D.months, { label: t("analysis.trend") })}
        </section>` : ""}
        <section class="card">
          <div class="card-head"><div><h3>${t("analysis.xai")}</h3><p class="small muted" style="margin:0">${t("analysis.xaiNote")}</p></div>${badge("model", t("badge.team"))}</div>
          <div class="legend" style="margin-bottom:12px"><span><i style="background:var(--emerald)"></i>${t("analysis.pos")}</span><span><i style="background:var(--ocean)"></i>${t("analysis.neg")}</span></div>
          <div class="contrib">${[...e.contrib].sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).map(x => `
            <div class="contrib-row"><span>${t("dim." + x.dim)}</span>
              <div class="contrib-track"><div class="zero"></div><span class="${x.value >= 0 ? "pos" : "neg"}" style="width:${Math.abs(x.value) / maxAbs * 50}%"></span></div>
              <b class="ltr small">${x.value >= 0 ? "+" : ""}${fmt(x.value)}</b></div>`).join("")}
          </div>
          <p class="small muted" style="margin:14px 0 0">${t("analysis.final", { avg: fmt(e.base), sum: (sum >= 0 ? "+" : "") + fmt(sum), score: fmt(e.priority) })}</p>
        </section>
      </div>

      <section class="card" style="margin-bottom:18px">
        <div class="card-head"><div><h3>${t("analysis.reco")}</h3><p class="small muted" style="margin:0">${t("analysis.recoNote")}</p></div>${badge("estimate", t("badge.ai"))}</div>
        <div class="grid grid-2 reco">
          ${[["why", reco.why], ["gap", reco.gap], ["adv", reco.adv], ["dir", reco.dir], ["risk", reco.risk]].map(([k, v]) => `<div><h4 style="font-size:.95rem;color:var(--emerald-dark)">${t("reco." + k)}</h4><p class="small" style="margin:0">${esc(v)}</p></div>`).join("")}
          <div><h4 style="font-size:.95rem;color:var(--emerald-dark)">${t("reco.next")}</h4><ol class="small" style="margin:0;padding-inline-start:18px">${reco.next.map(x => `<li>${esc(x)}</li>`).join("")}</ol></div>
        </div>
        <div class="row" style="margin-top:18px"><a class="btn btn-primary" href="competitors.html?cat=${code}">${t("analysis.toComp")} ${icon("arrow", 16).replace("<svg", '<svg class="flip"')}</a></div>
      </section>

      <section class="card">
        <h3>${t("analysis.sources")}</h3>
        <div class="grid grid-2" style="margin-top:10px">
          <ul class="evidence">${["src.products", "src.trends", "src.regs", "src.reviews"].map(k => `<li>${t(k)}</li>`).join("")}</ul>
          <ul class="evidence">${["lim.1", "lim.2", "lim.3"].map(k => `<li>${t(k)}</li>`).join("")}</ul>
        </div>
        <div class="legend" style="margin-top:14px">${badge("verified")} ${badge("model")} ${badge("model", t("badge.team"))} ${badge("estimate", t("badge.ai"))}</div>
        <p class="small" style="margin:12px 0 0"><a href="results.html">${t("analysis.toResults")}</a></p>
      </section>`;

    const hq = project ? "hur.p" : "hur.q"; // opened from an idea: the chips ask about that idea
    // Hur: project advisor beside the analysis (answers through the RAG with role "hur")
    const inner = content.innerHTML, cn = catName(c);
    content.innerHTML = `<div class="with-hur"><div>${inner}</div>
      <aside class="hur" aria-label="${t("hur.name")} — ${t("hur.role")}">
        <div class="hur-head"><img src="assets/hur.gif" alt=""><div class="who"><b>${t("hur.name")}</b><span>${t("hur.role")}</span>
          <div><span class="badge badge-estimate" style="margin-top:6px">${esc(t("hur.reads", { cat: cn }))}</span></div></div></div>
        <div class="chat-log" data-log aria-live="polite"></div>
        <div class="chips" style="padding:0 14px 10px">${[1, 2, 3].map(n => `<button type="button" data-hq="${n}">${esc(t(hq + n, { cat: cn }))}</button>`).join("")}</div>
        <form class="chat-input" data-form><label for="hq" class="sr-only">${t("hur.ask")}</label>
          <input class="input" id="hq" data-input autocomplete="off" maxlength="1000" placeholder="${t("hur.ask")}">
          <button class="btn btn-primary" type="submit" style="background:#5A3A1E" aria-label="${t("chat.send")}">${icon("send", 18).replace("<svg", '<svg class="flip"')}</button></form>
      </aside></div>`;
    const hur = W.mountChat(content.querySelector(".hur"), { key: "chat_hur_" + code, role: "hur", hello: t("hur.hello", { cat: cn }),
      context: () => {
        // Hur also reads the user's idea when the page opened from one; the server keeps only these fields
        const d = (project && project.details) || {};
        return { category: code, category_name: cn, ...(project ? { desc: project.desc, problem: project.problem, capital: d.capital, city: d.city, biz: d.biz,
          stage: d.stage && t("profile.stage." + d.stage), timeline: d.timeline && t("profile.t" + d.timeline),
          customers: (project.customers || []).map(c => t("idea.cust." + c)) } : {}) };
      } });
    content.querySelectorAll("[data-hq]").forEach(b => b.addEventListener("click", () => hur.ask(t(hq + b.dataset.hq, { cat: cn }))));

    document.getElementById("cat").addEventListener("change", ev => {
      code = ev.target.value; Store.set("cat", code);
      history.replaceState(null, "", "analysis.html?cat=" + code);
      render();
    });
    document.getElementById("saveBtn").addEventListener("click", async () => {
      saved = await DB.toggleSaved(code);
      if (saved.includes(code)) toast(t("analysis.saved"));
      render();
    });
  }
  W.onLang(render);
  render();
});
