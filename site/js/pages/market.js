W.boot(function () {
  const { t, esc, fmt, cats, catName, evaluate, badge } = W;
  const content = document.getElementById("content");
  const rows = cats.map(c => ({ c, e: evaluate(c.code) }));
  const dimensions = ["gap", "pain", "demand", "reg"];
  let sortBy = "priority";
  let search = "";
  let chartsOpen = false;
  let selected = rows.reduce((best, row) => row.e.priority > best.e.priority ? row : best, rows[0]);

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
      <a class="btn btn-outline btn-sm" href="analysis.html?cat=${encodeURIComponent(c.code)}&amp;v=shared-sidebar">${t("market.open")}</a>`;
  }

  function render() {
    const sorted = [...rows].sort((a, b) => (b.e[sortBy] ?? -1) - (a.e[sortBy] ?? -1));
    content.innerHTML = `
      <header class="page-head frontend-workspace-head"><div><p class="frontend-eyebrow">${t("welcome.opportunity.title")}</p><h1>${t("market.title")}</h1></div>
        <a class="btn btn-outline" href="opportunities.html">${t("workspace.opportunities")}</a>
      </header>
      <div class="frontend-market-controls">
        <div class="field"><label for="market-search">${W.L({ ar: "ابحث عن مجال", en: "Search categories" })}</label>
          <input class="input" id="market-search" type="search" value="${esc(search)}"></div>
        <div class="field market-sort"><label for="sort">${t("market.sort")}</label>
          <select class="select" id="sort"><option value="priority">${t("market.sortPriority")}</option><option value="gap">${t("market.sortGap")}</option><option value="pain">${t("dim.pain")}</option><option value="demand">${t("market.sortDemand")}</option><option value="reg">${t("dim.reg")}</option></select></div></div>
      <ul class="frontend-market-grid">
        ${sorted.map(({ c, e }) => `<li data-market-card="${esc(c.code)}">
          <a class="card" href="analysis.html?cat=${encodeURIComponent(c.code)}&amp;v=shared-sidebar">
            ${badge(e.level, t("analysis.level." + e.level))}
            <h2>${esc(catName(c))}</h2>
            <p><bdi class="frontend-market-score">${fmt(Math.round(e.priority))}</bdi> / 100</p>
            <span class="small muted">${W.L({ ar: "جاذبية فرصة التوطين", en: "Localisation opportunity appeal" })}</span>
            <span class="small muted">${t("market.open")}</span>
          </a>
        </li>`).join("")}
      </ul>
      <p id="market-no-results" class="muted" hidden>${W.L({ ar: "ما لقينا مجال مطابق.", en: "No matching categories." })}</p>
      <details class="card" id="market-chart-view" ${chartsOpen ? "open" : ""}>
        <summary>${W.L({ ar: "عرض مؤشرات السوق", en: "View market indicators" })}</summary>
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
        </div>
      </details>`;
    renderDetails();
    const searchField = document.getElementById("market-search");
    const cards = [...content.querySelectorAll("[data-market-card]")];
    function filterCards() {
      const query = search.trim().toLocaleLowerCase();
      cards.forEach((card, index) => {
        const { c } = sorted[index];
        card.hidden = ![c.code, c.ar, c.en].some(value => value?.toLocaleLowerCase().includes(query));
      });
      document.getElementById("market-no-results").hidden = cards.some(card => !card.hidden);
    }
    filterCards();
    searchField.addEventListener("input", () => {
      search = searchField.value;
      filterCards();
    });
    document.getElementById("market-chart-view").addEventListener("toggle", event => {
      chartsOpen = event.currentTarget.open;
    });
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
