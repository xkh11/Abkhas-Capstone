W.boot(function () {
  const { t, icon, esc, fmt, cats, catByCode, catName, monthName, currentCat, badge, priceLabel, arabicLabel, suggestedPrice, hbars } = W;
  const content = document.getElementById("content");
  let code = currentCat();

  function table(list, origin) {
    return `<div class="table-wrap"><table><thead><tr><th>${t("comp.th.name")}</th><th>${t("comp.th.origin")}</th><th>${t("comp.th.price")}</th><th>${t("comp.th.arabic")}</th><th>${t("comp.th.reviews")}</th><th>${t("comp.th.rating")}</th><th>${t("comp.th.complaints")}</th></tr></thead>
      <tbody>${list.map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${origin}</td><td>${esc(priceLabel(p))}</td><td>${arabicLabel(p.arabic)}</td>
        <td class="ltr">${p.reviews ? fmt(p.reviews) : "—"}</td><td class="ltr" style="white-space:nowrap">${p.rating ? p.rating + " / 5" : "—"}</td>
        <td>${p.complaints.length ? `<ul class="evidence" style="margin:0">${[...new Set(p.complaints.map(x => W.lang() === "ar" ? x.ar : x.en))].map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "—"}</td></tr>`).join("")}</tbody></table></div>`;
  }

  function render() {
    const c = catByCode(code);
    const price = suggestedPrice(c);
    const ts = W.D.team.scores[code], ar = W.lang() === "ar";
    const themes = {};
    c.competitors.forEach(p => p.complaints.forEach(x => { const k = W.lang() === "ar" ? x.ar : x.en; themes[k] = (themes[k] || 0) + 1; }));
    const themeRows = Object.entries(themes).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => ({ label: k, value: v, text: String(v) }));
    const saudiN = c.feature_gap[0] ? c.feature_gap[0].saudi_n : 0;
    const featRows = c.feature_gap.map(f => `<div class="hbar pair"><span>${esc(W.lang() === "ar" ? f.ar : f.en)}</span>
      <div class="track"><span style="width:${f.foreign}%;background:#1B3B5A"></span><span style="width:${Math.max(1, f.saudi)}%;background:#35A995"></span></div>
      <b class="small ltr">${f.foreign}% / ${f.saudi}%</b></div>`).join("");
    const topFeats = c.feature_gap.slice(0, 3).map(f => W.lang() === "ar" ? f.ar : f.en);
    const topThemes = themeRows.slice(0, 2).map(r => r.label);

    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">${t("comp.title")}</h1><p>${t("comp.sub")}</p></div>
        <div class="field" style="margin:0;min-width:240px"><label for="cat" class="sr-only">${t("common.category")}</label>
          <select class="select" id="cat">${cats.map(x => `<option value="${x.code}" ${x.code === code ? "selected" : ""}>${x.code} — ${esc(catName(x))}</option>`).join("")}</select></div></div>

      <section class="card" style="margin-bottom:18px">
        <div class="card-head"><h3>${t("comp.foreign")}</h3>${badge("verified")}</div>
        ${table(c.competitors, t("comp.foreignLbl"))}
        <p class="small muted" style="margin:10px 0 0">${t("comp.note")} ${t("comp.noComplaints")}</p>
      </section>
      <section class="card" style="margin-bottom:18px">
        <div class="card-head"><h3>${t("comp.saudi")}</h3>${badge("verified")}</div>
        ${table(c.saudi_products, t("comp.saudiLbl"))}
      </section>

      <div class="grid grid-2" style="margin-bottom:18px">
        <section class="card">
          <div class="card-head"><div><h3>${t("comp.features")}</h3><p class="small muted" style="margin:0">${t("comp.featuresNote", { n: saudiN })}</p></div>${badge("verified")}</div>
          <div class="legend" style="margin-bottom:12px"><span><i style="background:#1B3B5A"></i>${t("foreign")}</span><span><i style="background:#35A995"></i>${t("saudiWord")}</span></div>
          ${featRows || `<p class="muted">${t("common.none")}</p>`}
        </section>
        <section class="card">
          <div class="card-head"><div><h3>${t("comp.pain")}</h3><p class="small muted" style="margin:0">${t("comp.painNote")}</p></div>${badge("verified")}</div>
          ${themeRows.length ? hbars(themeRows) : `<div class="empty"><p>${t("common.none")}</p></div>`}
        </section>
      </div>

      <div class="grid grid-2" style="margin-bottom:18px">
        <section class="card">
          <div class="card-head"><div><h3>${t("comp.m01Pain")}</h3><p class="small muted" style="margin:0">${t("comp.m01PainNote", { n: fmt(ts.m01.n_reviews) })}</p></div>${badge("model", t("badge.team"))}</div>
          ${ts.top_complaints.length ? hbars(ts.top_complaints.map(x => ({ label: ar ? x.ar : x.en, value: x.n, text: fmt(x.n) }))) : `<div class="empty"><p>${t("common.none")}</p></div>`}
        </section>
        <section class="card">
          <div class="card-head"><div><h3>${t("comp.m01Match")}</h3><p class="small muted" style="margin:0">${t("comp.m01MatchNote")}</p></div>${badge("model", t("badge.team"))}</div>
          <ul class="evidence">${ts.closest_pairs.map(x => `<li>${esc(x.foreign)} ← ${esc(x.saudi)} <span class="ltr small muted">(${x.sim.toFixed(2)})</span></li>`).join("")}</ul>
          <p class="small" style="margin:10px 0 4px"><b>${t("comp.m01Uncovered", { p: `<span class="ltr">${Math.round(ts.m01.uncovered * 100)}%</span>` })}</b></p>
          <p class="small muted" style="margin:0">${ts.uncovered_products.length ? esc(ts.uncovered_products.join("، ")) : t("common.none")}</p>
        </section>
      </div>

      <section class="card">
        <div class="card-head"><div><h3>${t("comp.opt")}</h3><p class="small muted" style="margin:0">${t("comp.optNote")}</p></div>${badge("estimate", t("badge.ai"))}</div>
        <div class="grid grid-3">
          <div class="stat"><div class="stat-label">${t("comp.price")} ${badge("estimate")}</div>
            ${price ? `<div class="stat-value" style="font-size:1.4rem">${t("comp.priceVal", { v: fmt(price.value) })}</div><div class="stat-sub">${t("comp.priceHow", { m: fmt(price.median), n: price.n })}</div>` : `<p class="small muted" style="margin:6px 0 0">${t("comp.priceNone")}</p>`}</div>
          <div class="stat"><div class="stat-label">${t("comp.timing")} ${c.demand ? badge("model") : ""}</div>
            ${c.demand ? `<div class="stat-value" style="font-size:1.4rem">${monthName(c.demand.best)}</div><div class="stat-sub">${monthName(c.demand.second)}</div>` : ""}</div>
          <div class="stat"><div class="stat-label">${t("comp.segments")}</div><p class="small" style="margin:6px 0 0">${t("comp.segText")}</p></div>
        </div>
        <div class="grid grid-2" style="margin-top:18px">
          <div><h4 style="font-size:.95rem;color:var(--emerald-dark)">${t("comp.improve")}</h4><ul class="evidence">${topFeats.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
          <div><h4 style="font-size:.95rem;color:var(--emerald-dark)">${t("comp.diff")}</h4><ul class="evidence">${topThemes.map(x => `<li>${esc(x)}</li>`).join("")}<li>${t("reco.adv")}: ${W.lang() === "ar" ? "دعم عربي كامل واستضافة داخل المملكة" : "full Arabic support and in-Kingdom hosting"}</li></ul></div>
        </div>
        <div class="row" style="margin-top:16px"><a class="btn btn-primary" href="requirements.html?cat=${code}">${t("side.requirements")} ${icon("arrow", 16).replace("<svg", '<svg class="flip"')}</a></div>
      </section>`;
    document.getElementById("cat").addEventListener("change", ev => {
      code = ev.target.value; Store.set("cat", code); history.replaceState(null, "", "competitors.html?cat=" + code); render();
    });
  }
  W.onLang(render);
  render();
});
