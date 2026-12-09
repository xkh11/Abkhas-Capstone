/* My portfolio (portfolio.html): the investor's requests by stage, and the investments both sides confirmed. */
W.boot(async function () {
  const { esc, icon, fmt } = W;
  const content = document.getElementById("content");
  const user = AuthService.current() || {};
  const TABS = [["active", "طلبات نشطة"], ["invested", "استثماراتي"], ["ended", "منتهية"]];
  let tab = "active";
  let deals = [], profile = null, error = "";

  async function load() {
    try {
      [deals, profile] = await Promise.all([Invest.myDeals(), Invest.getProfile().catch(() => null)]);
      deals = deals.filter(deal => deal.investorId === user.id);
      error = "";
    } catch (err) {
      error = Deals.needsSetup(err) ? Deals.SETUP : "تعذّر تحميل محفظتك. حدّث الصفحة وحاول مرة ثانية.";
    }
  }
  await load();

  const groupOf = deal => (deal.status === "invested" ? "invested" : Deals.isActive(deal) ? "active" : "ended");

  function render() {
    const invested = deals.filter(deal => deal.status === "invested");
    const total = invested.reduce((sum, deal) => sum + (deal.amount || 0), 0);
    const waiting = deals.filter(deal => Deals.needsMe(deal, "investor")).length;
    const list = deals.filter(deal => groupOf(deal) === tab)
      // what waits for the investor first
      .sort((a, b) => Number(Deals.needsMe(b, "investor")) - Number(Deals.needsMe(a, "investor")));
    const tile = (label, value, sub, ic) => `<div class="stat"><div class="stat-label">${label}<span style="color:var(--emerald)">${icon(ic, 18)}</span></div>
      <div class="stat-value">${value}</div>${sub ? `<div class="stat-sub">${sub}</div>` : ""}</div>`;
    const empty = {
      active: "ما عندك طلبات نشطة. افتح فرصة من «فرص الاستثمار» وأبدِ اهتمامك.",
      invested: "ما عندك استثمارات مؤكدة للحين. الاستثمار يظهر هنا بعد ما تأكده أنت ورائد الأعمال.",
      ended: "ما فيه طلبات منتهية."
    }[tab];

    content.innerHTML = `
      <div class="page-head inv-head">
        <div><h1>محفظتي</h1><p>كل طلباتك مع روّاد الأعمال ومراحلها، واستثماراتك المؤكدة.</p></div>
        <a class="btn btn-primary" href="opportunities.html">${icon("target", 16)} فرص الاستثمار</a>
      </div>
      ${error ? `<p class="inv-note is-error" role="alert">${esc(error)}</p>` : ""}

      <div class="grid grid-4 inv-kpis">
        ${tile("إجمالي استثماراتي", invested.length ? Deals.money(total) : "—", "", "money")}
        ${tile("مشاريع استثمرت فيها", fmt(invested.length), "", "chart")}
        ${tile("طلبات نشطة", fmt(deals.filter(Deals.isActive).length), "", "chat")}
        ${tile("بانتظار ردك", fmt(waiting), "", "bell")}
      </div>

      <div class="inv-tabs" role="group" aria-label="عرض الطلبات">
        ${TABS.map(([key, label]) => `<button type="button" data-tab="${key}" aria-pressed="${tab === key}">${label} (${fmt(deals.filter(deal => groupOf(deal) === key).length)})</button>`).join("")}
      </div>

      ${list.length ? `<div class="deal-list">${list.map(deal => Deals.cardHtml(deal, "investor")).join("")}</div>`
        : `<div class="card inv-empty">${icon("money", 26)}<p>${empty}</p></div>`}`;

    content.querySelectorAll("[data-tab]").forEach(button => button.addEventListener("click", () => { tab = button.dataset.tab; render(); }));
    Deals.bind(content, { deals, role: "investor", contact: () => Deals.myContact({ bio: profile?.bio || "" }),
      onChange: async () => { await load(); render(); } });
  }
  render();
});
