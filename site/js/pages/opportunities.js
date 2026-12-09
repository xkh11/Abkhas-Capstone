/* Investment opportunities (opportunities.html): every launched project a founder opened to investors.
   ?saved=1 shows only the investor's saved ones (المفضلة). */
const SAVED_ONLY = new URLSearchParams(location.search).get("saved") === "1";
if (SAVED_ONLY) document.body.dataset.title = "side.saved";

W.boot(async function () {
  const { esc, icon, fmt, cats, catName, toast } = W;
  const content = document.getElementById("content");
  const user = AuthService.current() || {};

  let listings = [], deals = [], saved = [], profile = null, error = "";
  try {
    [listings, deals, saved, profile] = await Promise.all([
      Invest.openListings(), Invest.myDeals(), Invest.watchlist(), Invest.getProfile().catch(() => null)
    ]);
  } catch (err) {
    error = Deals.needsSetup(err) ? Deals.SETUP : "تعذّر تحميل الفرص. حدّث الصفحة وحاول مرة ثانية.";
  }
  const interests = profile?.interests || [];
  const filter = { name: "", field: "all", sort: "new" };

  function visible() {
    const query = filter.name.trim().toLowerCase();
    const list = listings.filter(item =>
      (!SAVED_ONLY || saved.includes(item.projectId)) &&
      (filter.field === "all" || (filter.field === "mine" ? interests.includes(item.category) : item.category === filter.field)) &&
      (!query || `${item.name} ${item.pitch}`.toLowerCase().includes(query)));
    if (filter.sort === "low") list.sort((a, b) => (a.ask || 0) - (b.ask || 0));
    if (filter.sort === "high") list.sort((a, b) => (b.ask || 0) - (a.ask || 0));
    return list;
  }

  function listHtml() {
    const list = visible();
    if (!list.length) {
      const text = SAVED_ONLY && !saved.length ? "ما حفظت فرص للحين. اضغط النجمة على أي فرصة عشان ترجع لها هنا."
        : listings.length ? "ما فيه فرص تطابق البحث." : "ما فيه مشاريع معروضة للاستثمار للحين. أول ما يعرض رائد أعمال مشروعه المنطلق يظهر هنا.";
      return `<div class="card inv-empty">${icon(SAVED_ONLY ? "star" : "target", 26)}<p>${text}</p>
        ${SAVED_ONLY && listings.length ? `<a class="btn btn-outline btn-sm" href="opportunities.html">تصفّح الفرص</a>` : ""}</div>`;
    }
    const dealOf = id => deals.find(deal => deal.projectId === id && deal.investorId === user.id);
    return `<p class="small muted" role="status" style="margin:0 0 10px">${fmt(list.length)} فرصة</p>
      <div class="opp-grid">${list.map(item => Deals.listingCardHtml(item, { saved: saved.includes(item.projectId), deal: dealOf(item.projectId) })).join("")}</div>`;
  }

  function render() {
    content.innerHTML = `
      <div class="page-head inv-head">
        <div><h1>${SAVED_ONLY ? "المفضلة" : "فرص الاستثمار"}</h1>
          <p>${SAVED_ONLY ? "الفرص اللي حفظتها عشان ترجع لها." : "مشاريع سعودية منطلقة يدور أصحابها مستثمرين. افتح أي فرصة وأبدِ اهتمامك."}</p></div>
      </div>
      ${error ? `<p class="inv-note is-error" role="alert">${esc(error)}</p>` : ""}
      <div class="opp-filters" role="search">
        <label class="sr-only" for="opp-name">ابحث بالاسم</label>
        <input class="input" id="opp-name" type="search" placeholder="ابحث باسم المشروع أو وصفه" value="${esc(filter.name)}">
        <label class="sr-only" for="opp-field">المجال</label>
        <select class="input" id="opp-field">
          <option value="all">كل المجالات</option>
          ${interests.length ? `<option value="mine" ${filter.field === "mine" ? "selected" : ""}>مجالات اهتمامي</option>` : ""}
          ${cats.map(category => `<option value="${esc(category.code)}" ${filter.field === category.code ? "selected" : ""}>${esc(catName(category))}</option>`).join("")}
        </select>
        <label class="sr-only" for="opp-sort">الترتيب</label>
        <select class="input" id="opp-sort">
          <option value="new" ${filter.sort === "new" ? "selected" : ""}>الأحدث</option>
          <option value="low" ${filter.sort === "low" ? "selected" : ""}>الأقل مبلغاً</option>
          <option value="high" ${filter.sort === "high" ? "selected" : ""}>الأعلى مبلغاً</option>
        </select>
      </div>
      <div id="opp-list">${listHtml()}</div>`;

    const redraw = () => { content.querySelector("#opp-list").innerHTML = listHtml(); bindCards(); };
    content.querySelector("#opp-name").addEventListener("input", event => { filter.name = event.target.value; redraw(); });
    content.querySelector("#opp-field").addEventListener("change", event => { filter.field = event.target.value; redraw(); });
    content.querySelector("#opp-sort").addEventListener("change", event => { filter.sort = event.target.value; redraw(); });
    function bindCards() {
      content.querySelectorAll("[data-watch]").forEach(button => button.addEventListener("click", async () => {
        try {
          saved = await Invest.toggleWatch(button.dataset.watch);
          toast(saved.includes(button.dataset.watch) ? "أضفتها للمفضلة." : "شلتها من المفضلة.");
          redraw();
        } catch (err) {
          toast(Deals.errorText(err), "err");
        }
      }));
    }
    bindCards();
  }
  render();
});
