W.boot(async function () {
  const { t, icon, esc, catByCode, catName, monthName, currentCat, badge, toast, D } = W;
  const content = document.getElementById("content");
  const ideaId = W.qs("idea");
  const checks = await DB.getChecklist("road", ideaId);
  const code = currentCat();
  const ob = step => D.obligations.find(o => o.step === step);

  // each task: key, weeks, cost (from verified obligation fees when available), depends on, linked source
  const PHASES = [
    ["road.p1", [["cr", "1", ob(1), []], ["qiwa", "1", ob(3), ["cr"]], ["badir", "2–4", null, ["cr"]]]],
    ["road.p2", [["mvp", "8–12", null, []], ["data", "1–2", ob(6), ["mvp"]], ["pdpl", "1–2", ob(5), ["data"]]]],
    ["road.p3", [["pilot", "4–8", null, ["mvp"]], ["tm", "2–4", ob(7), ["cr"]]]],
    ["road.p4", [["launch", "1", null, ["pilot"]], ["vat", "1", ob(4), ["launch"]]]],
    ["road.p5", [["kafalah", "4–8", null, ["launch"]], ["vc", "8+", null, ["pilot"]]]]
  ];
  const all = PHASES.flatMap(p => p[1]);

  function render() {
    const c = catByCode(code);
    const done = all.filter(x => checks[x[0]]).length;
    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">${t("road.title")}</h1><p>${t("road.sub")}</p></div>
        ${c.demand ? `<span class="badge badge-model" style="font-size:.85rem">${t("road.launchMonth", { m: monthName(c.demand.best) })} · ${esc(catName(c))}</span>` : ""}</div>
      <div class="card" style="margin-bottom:22px"><div class="row-between"><b>${t("road.progress")}</b><b class="ltr">${done} / ${all.length}</b></div>
        <div class="progress" style="margin-top:10px"><span style="width:${done / all.length * 100}%"></span></div></div>
      <div class="road">
        ${PHASES.map(([pk, tasks]) => `<div class="road-phase"><h3>${t(pk)}</h3>
          ${tasks.map(([k, weeks, o, deps]) => {
            const cost = o ? (W.L(o).fees || t("road.costVerify")) : "—";
            const name = k === "launch" && c.demand ? `${t("road.t.launch")} (${monthName(c.demand.best)})` : t("road.t." + k);
            return `<div class="task ${checks[k] ? "done" : ""}">
              <input type="checkbox" id="t_${k}" data-task="${k}" ${checks[k] ? "checked" : ""} aria-label="${esc(name)}">
              <div><label for="t_${k}" class="t-name"><b>${esc(name)}</b></label><p class="small muted" style="margin:2px 0 0">${t("road.t." + k + "d")}</p>
                <div class="meta"><span>${t("road.duration")}: <b class="ltr">${weeks}</b> ${t("road.weeks")}</span><span>${t("road.cost")}: <b>${esc(cost)}</b></span>
                ${deps.length ? `<span>${t("road.depends")}: <b>${deps.map(d => esc(t("road.t." + d))).join("، ")}</b></span>` : ""}</div></div>
              <div>${o ? W.statusBadge(o) : badge("estimate")}</div></div>`;
          }).join("")}</div>`).join("")}
      </div>`;
    content.querySelectorAll("[data-task]").forEach(cb => cb.addEventListener("change", async () => {
      const step = cb.dataset.task;
      const checked = cb.checked;
      cb.disabled = true;
      try {
        await DB.setChecklist("road", step, checked, ideaId);
        checks[step] = checked;
        toast(t("road.saved"));
        render();
      } catch {
        cb.checked = Boolean(checks[step]);
        cb.disabled = false;
        toast(t("project.saveError"), "err");
      }
    }));
  }
  W.onLang(render);
  render();
});
