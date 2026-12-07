W.boot(function () {
  const { t, icon, esc, fmt, cats, catByCode, catName, evaluate, badge, hbars, D } = W;
  const content = document.getElementById("content");
  const T = D.team, M = T.members;
  const n2 = v => v === null || v === undefined ? "—" : Number(v).toFixed(2);

  function tbl(head, rows) {
    return `<div class="table-wrap"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  const best = (txt, on) => on ? `<b>${txt}</b> ${badge("verified", t("res.chosen"))}` : txt;

  function render() {
    const ranked = cats.map(c => ({ c, e: evaluate(c.code) })).sort((a, b) => b.e.priority - a.e.priority);
    const top = ranked.filter(r => !r.e.weak).slice(0, 3);
    const provRank = Object.entries(T.provisional_priority).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    const cell = (r, d) => r.e.raw[d] === null ? `<span class="small muted">—</span>` : `<span class="ltr">${n2(r.e.raw[d])}</span>`;

    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">${t("res.title")}</h1><p>${t("res.sub")}</p></div></div>

      <section class="card" style="margin-bottom:18px">
        <h3>${t("res.flow")}</h3>
        <div class="grid grid-4" style="margin-top:12px">
          ${[["m01", "gap + pain"], ["m02", "demand"], ["m04", "regulatory"], ["m03", "priority"]].map(([m, out], i) => `
            <div class="stat"><div class="stat-label">${t("res." + m + ".who")}</div>
              <div style="font-weight:600;margin:4px 0">${t("res." + m + ".name")}</div>
              <div class="small muted">${t("res." + m + ".does")}</div>
              <div class="small ltr" style="margin-top:6px;color:var(--emerald-dark)">→ ${out}</div></div>`).join("")}
        </div>
        <p class="small muted" style="margin:12px 0 0">${t("res.formula")}</p>
      </section>

      <section class="card" style="margin-bottom:18px">
        <div class="card-head"><div><h3>${t("res.final")}</h3><p class="small muted" style="margin:0">${t("res.finalNote")}</p></div>${badge("model", t("badge.team"))}</div>
        <div class="notice notice-success small" style="margin-bottom:14px">${icon("star", 16)}<span>${t("res.top", { a: top.map(r => esc(catName(r.c))).join("، ") })}</span></div>
        ${tbl(["#", t("common.category"), t("analysis.score"), t("dim.gap"), t("dim.pain"), t("dim.demand"), t("dim.reg"), t("res.prov")],
          ranked.map((r, i) => [i + 1, `<span class="cat-code">${r.c.code}</span> <a href="analysis.html?cat=${r.c.code}">${esc(catName(r.c))}</a>`,
            `<b class="ltr">${r.e.priority}</b> ${badge(r.e.level, t("analysis.level." + r.e.level))}`,
            cell(r, "gap"), cell(r, "pain"), cell(r, "demand"), cell(r, "reg"),
            `<span class="ltr small muted">${T.provisional_priority[r.c.code]} (#${provRank.indexOf(r.c.code) + 1})</span>`]))}
        <p class="small muted" style="margin:10px 0 0">${t("res.finalFoot")}</p>
      </section>

      <div class="grid grid-2" style="margin-bottom:18px">
        <section class="card">
          <div class="card-head"><div><h3>${t("res.m01.name")}</h3><p class="small muted" style="margin:0">${t("res.m01.who")}</p></div>${badge("model")}</div>
          ${tbl([t("res.task"), t("res.method"), t("res.metric")], [
            [t("res.m01.t1"), "MiniLM embeddings", `Macro-F1 <span class="ltr">${n2(M.m01.matching_f1)}</span>`],
            [t("res.m01.t2"), best(t("res.m01.kw"), M.m01.chosen === "keywords"), `F1 <span class="ltr">${n2(M.m01.keywords_f1)}</span>`],
            [t("res.m01.t2"), "TF-IDF + Logistic Regression", `F1 <span class="ltr">${n2(M.m01.tfidf_lr_f1)}</span>`],
            [t("res.m01.t3"), t("res.m01.stars"), `Accuracy <span class="ltr">${n2(M.m01.sentiment_acc)}</span>`]])}
          <ul class="evidence" style="margin-top:10px"><li>${t("res.m01.n1", { p: M.m01.pairs_used, th: M.m01.matching_threshold })}</li><li>${t("res.m01.n2", { n: M.m01.train })}</li><li>${t("res.m01.n3")}</li></ul>
        </section>
        <section class="card">
          <div class="card-head"><div><h3>${t("res.m02.name")}</h3><p class="small muted" style="margin:0">${t("res.m02.who")}</p></div>${badge("model")}</div>
          ${tbl([t("res.model"), "Val MAE", "Val R²", "Test MAE", "Test R²"], M.m02.models.map(m => [best(m.name, m.name === M.m02.chosen),
            `<span class="ltr">${n2(m.val_mae)}</span>`, `<span class="ltr">${n2(m.val_r2)}</span>`, `<span class="ltr">${n2(m.test_mae)}</span>`, `<span class="ltr">${n2(m.test_r2)}</span>`]))}
          <ul class="evidence" style="margin-top:10px"><li>${t("res.m02.n1")}</li><li>${t("res.m02.n2", { n: M.m02.series })}</li></ul>
        </section>
      </div>

      <div class="grid grid-2" style="margin-bottom:18px">
        <section class="card">
          <div class="card-head"><div><h3>${t("res.m03.name")}</h3><p class="small muted" style="margin:0">${t("res.m03.who")}</p></div>${badge("model")}</div>
          ${hbars(M.m03.models.map(m => ({ label: m.name, value: m.cv_acc, text: n2(m.cv_acc), color: m.name.includes("TF-IDF") ? "#167D69" : "#9FB4C8" })), { max: 1 })}
          <div class="grid grid-3" style="margin-top:14px">
            <div class="stat"><div class="stat-label">Test accuracy</div><div class="stat-value ltr" style="font-size:1.3rem">${n2(M.m03.test_acc)}</div></div>
            <div class="stat"><div class="stat-label">Top-3 accuracy</div><div class="stat-value ltr" style="font-size:1.3rem">${n2(M.m03.top3_acc)}</div></div>
            <div class="stat"><div class="stat-label">F1</div><div class="stat-value ltr" style="font-size:1.3rem">${n2(M.m03.f1)}</div></div></div>
          <ul class="evidence" style="margin-top:10px"><li>${t("res.m03.n1", { n: M.m03.products })}</li><li>${t("res.m03.n2")}</li></ul>
        </section>
        <section class="card">
          <div class="card-head"><div><h3>${t("res.m04.name")}</h3><p class="small muted" style="margin:0">${t("res.m04.who")}</p></div>${badge("model")}</div>
          ${hbars([...cats].sort((a, b) => T.scores[b.code].reg - T.scores[a.code].reg).map(c => ({ label: c.code, value: T.scores[c.code].reg, text: n2(T.scores[c.code].reg) })), { max: 1 })}
          <ul class="evidence" style="margin-top:10px"><li>${t("res.m04.n1", { u: M.m04.evidence_used, a: M.m04.evidence_total })}</li>
            <li>${t("res.m04.n2", { r: n2(Math.min(...M.m04.sensitivity.map(s => s.spearman))) })}</li></ul>
        </section>
      </div>

      <section class="card" style="margin-bottom:18px">
        <div class="card-head"><div><h3>${t("res.rag")}</h3><p class="small muted" style="margin:0">${t("res.ragNote")}</p></div>${badge("model")}</div>
        ${tbl([t("res.chunks"), t("res.method"), "Hit@3", "MRR"], M.m04.rag.map(r => [`<span class="ltr">${r.chunks}</span>`, best(r.method, r.chunks === "120" && r.method === "Embeddings"), `<span class="ltr">${n2(r.hit3)}</span>`, `<span class="ltr">${n2(r.mrr)}</span>`]))}
      </section>

      <section class="card">
        <h3>${t("res.limits")}</h3>
        <ul class="evidence" style="margin-top:8px">${[1, 2, 3, 4, 5].map(i => `<li>${t("res.lim" + i)}</li>`).join("")}</ul>
      </section>`;
  }
  W.onLang(render);
  render();
});
