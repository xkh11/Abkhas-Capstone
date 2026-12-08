W.boot(function () {
  const { t, esc, fmt, cats, catName, evaluate, badge } = W;
  const content = document.getElementById("content");
  const rows = cats.map(c => ({ c, e: evaluate(c.code) }));
  const dimensions = ["gap", "pain", "demand", "reg"];
  let sortBy = "priority";
  // a category missing a score has a partial priority, so it comes after the complete ones (as in recommender.priority_table)
  const partial = e => dimensions.some(dim => !Number.isFinite(e[dim]));
  const order = (a, b) => (sortBy === "priority" ? partial(a.e) - partial(b.e) : 0) || (b.e[sortBy] ?? -1) - (a.e[sortBy] ?? -1);
  let selected = [...rows].sort(order)[0];

  function renderDetails() {
    const { c, e } = selected;
    const details = document.getElementById("market-details");
    details.innerHTML = `
      <h2 id="market-details-title">${esc(catName(c))}</h2>
      <div class="market-details-meta">
        ${badge(e.level, t("analysis.level." + e.level))}
      </div>
      <p class="muted small">${t("market.chartNote")}</p>
      <ul class="market-pie-grid">
        ${dimensions.map(dim => {
          const score = e[dim];
          const available = Number.isFinite(score);
          const value = available ? Math.round(Math.max(0, Math.min(1, score)) * 100) : null;
          return `<li class="market-pie-item">
            <span class="market-pie market-pie-${dim}${available ? "" : " no-data"}"
              ${available ? `style="--fill:${value}%"` : ""} aria-hidden="true"></span>
            <strong>${t("dim." + dim)}</strong>
            ${available ? `<span class="small muted"><bdi>${fmt(value)} / 100</bdi></span>` : ""}
          </li>`;
        }).join("")}
      </ul>
      <a class="btn btn-primary btn-sm" href="submit-idea.html?cat=${encodeURIComponent(c.code)}">${t("market.open")}</a>`;
  }

  function render() {
    const sorted = [...rows].sort(order);
    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">${t("market.title")}</h1></div>
        <div class="field market-sort"><label for="sort">${t("market.sort")}</label>
          <select class="select" id="sort"><option value="priority">${t("market.sortPriority")}</option><option value="gap">${t("market.sortGap")}</option><option value="pain">${t("dim.pain")}</option><option value="demand">${t("market.sortDemand")}</option><option value="reg">${t("dim.reg")}</option></select></div></div>
      <div class="market-charts">
        <section class="card market-priorities" aria-labelledby="market-priorities-title">
          <h2 id="market-priorities-title">${t("analysis.score")}</h2>
          <p class="muted small">${t("market.selectChart")}</p>
          <ol class="market-bar-list">
            ${sorted.map(({ c, e }) => {
              const value = Math.round(e.priority);
              return `<li><button type="button" class="market-bar-row" data-category="${esc(c.code)}"
                aria-pressed="${c.code === selected.c.code}" aria-controls="market-details">
                <span class="market-bar-name">${esc(catName(c))} <bdi class="cat-code">${esc(c.code)}</bdi></span>
                <span class="market-bar-track" aria-hidden="true"><span style="--fill:${Math.max(0, Math.min(100, value))}%"></span></span>
                <bdi class="market-bar-value">${fmt(value)}</bdi>
              </button></li>`;
            }).join("")}
          </ol>
        </section>
        <section class="card market-details" id="market-details" aria-labelledby="market-details-title" aria-live="polite"></section>
      </div>`;
    renderDetails();
    const sort = document.getElementById("sort");
    sort.value = sortBy;
    sort.addEventListener("change", () => {
      sortBy = sort.value;
      render();
      document.getElementById("sort").focus();
    });
    const bars = content.querySelectorAll("[data-category]");
    bars.forEach(button => button.addEventListener("click", () => {
      selected = rows.find(({ c }) => c.code === button.dataset.category);
      bars.forEach(bar => bar.setAttribute("aria-pressed", String(bar === button)));
      renderDetails();
    }));
  }
  W.onLang(render);
  render();
});
