/* One investment opportunity (opportunity.html?id=…): what the founder shows, the project's monthly numbers
   when they share them, its market, and the investor's request (show interest → meeting → offer → agreed → invested). */
W.boot(async function () {
  const { esc, icon, fmt, dates, catByCode, catName, qs, toast, suggestedPrice } = W;
  const content = document.getElementById("content");
  const user = AuthService.current() || {};
  const id = qs("id");

  let listing = null, deal = null, saved = [], profile = null, metrics = [];
  async function load() {
    listing = await Invest.listing(id);
    if (!listing) return;
    const [deals, watch, mine] = await Promise.all([Invest.myDeals(), Invest.watchlist(), Invest.getProfile().catch(() => null)]);
    deal = deals.find(item => item.projectId === listing.projectId && item.investorId === user.id) || null;
    saved = watch;
    profile = mine;
    metrics = listing.showMetrics || deal?.status === "invested"
      ? (await Invest.listingMetrics(listing).catch(() => [])).filter(row => !listing.launchedAt || row.month.slice(0, 7) >= listing.launchedAt.slice(0, 7))
      : [];
  }
  try {
    await load();
  } catch (error) {
    content.innerHTML = `<div class="card inv-empty" role="alert"><p>${esc(Deals.needsSetup(error) ? Deals.SETUP : "تعذّر تحميل الفرصة. حدّث الصفحة وحاول مرة ثانية.")}</p></div>`;
    return;
  }
  if (!listing) {
    content.innerHTML = `<div class="card inv-empty" role="status">${icon("target", 26)}<p>هذي الفرصة ما عادت معروضة.</p>
      <a class="btn btn-primary" href="opportunities.html">فرص الاستثمار</a></div>`;
    return;
  }

  const category = catByCode(listing.category);
  const money = Deals.money;

  function marketHtml() {
    if (!category) return "";
    const share = Math.round(category.saudi_share * 100);
    const demand = category.demand;
    const price = suggestedPrice(category);
    const rows = [
      ["حصة المنتجات السعودية", `${fmt(share)}٪ (${fmt(category.saudi)} من ${fmt(category.saudi + category.foreign)} منتج)`],
      demand ? ["الطلب المتوقع في السعودية", `${demand.growth >= 0 ? "يزيد" : "ينقص"} ${fmt(Math.abs(demand.growth))}٪`] : null,
      ["أبرز المنافسين", category.competitors.slice(0, 3).map(item => item.name).join("، ")],
      price ? ["متوسط سعر السوق", `${fmt(price.value)} ريال للمستخدم شهرياً`] : null
    ].filter(row => row && row[1]);
    return `<section class="card opp-facts" aria-labelledby="opp-market">
        <div class="card-head"><h2 id="opp-market">سوق ${esc(catName(category))}</h2>
          <a class="btn btn-ghost btn-sm" href="market.html?v=workspace-design">فرص السوق</a></div>
        <dl>${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl>
      </section>`;
  }

  function dealHtml() {
    if (deal) {
      return `<section aria-labelledby="opp-deal"><h2 id="opp-deal" class="sr-only">طلبك</h2>
          <div class="deal-list">${Deals.cardHtml(deal, "investor", { defaults: { ask: listing.ask, equity: listing.equity } })}</div></section>`;
    }
    if (listing.status !== "open") return "";
    return `<section class="card opp-interest" aria-labelledby="opp-deal">
        <h2 id="opp-deal">مهتم بالمشروع؟</h2>
        <p class="small muted">يوصل طلبك لرائد الأعمال مع اسمك وإيميلك${profile?.bio ? " ونبذتك" : ""}. إذا قبل يظهر لك تواصله وتحددون اجتماع، وبعده تقدّم عرضك.
          أبخص ما يحوّل أي مبالغ: الاتفاق والتحويل يكون بينكم.</p>
        <form data-interest novalidate class="stack">
          <div class="field"><label for="opp-message">رسالتك لرائد الأعمال</label>
            <textarea class="input" id="opp-message" name="message" rows="3" maxlength="1000" placeholder="عرّف بنفسك ووش يهمك في المشروع"></textarea></div>
          <div class="row"><button class="btn btn-primary" type="submit">${icon("send", 16)} أبدِ اهتمامي</button></div>
        </form>
      </section>`;
  }

  function render() {
    const value = Deals.valuation(listing.ask, listing.equity);
    const isSaved = saved.includes(listing.projectId);
    const days = listing.launchedAt ? Math.max(0, Math.floor((Date.now() - new Date(listing.launchedAt)) / 864e5)) : null;
    const latest = metrics[metrics.length - 1];
    const total = metrics.reduce((sum, row) => sum + row.revenue, 0);
    const tile = (label, val, sub, ic) => `<div class="stat"><div class="stat-label">${label}<span style="color:var(--emerald)">${icon(ic, 18)}</span></div>
      <div class="stat-value">${val}</div>${sub ? `<div class="stat-sub">${sub}</div>` : ""}</div>`;
    const facts = [
      ["عن المشروع", listing.pitch],
      ["المجال", category ? catName(category) : listing.category],
      ["المدينة", listing.city],
      ["السعر", listing.price ? `${fmt(listing.price)} ريال للمستخدم شهرياً` : null],
      ["تاريخ الإطلاق", listing.launchedAt ? dates.both(listing.launchedAt, false) : null],
      ["استخدام التمويل", listing.useOfFunds]
    ].filter(([, v]) => v);

    content.innerHTML = `
      <div class="page-head inv-head">
        <div><span class="opp-field">${esc(category ? catName(category) : listing.category || "مجال آخر")}</span>
          <h1 style="margin-top:8px">${esc(listing.name)}</h1>
          <p>${days === null ? "" : days ? `منطلق من ${fmt(days)} يوم` : "انطلق اليوم"}${listing.status !== "open" ? " · العرض موقوف حالياً" : ""}</p></div>
        <div class="row">
          <button class="btn btn-outline" type="button" data-watch aria-pressed="${isSaved}">${icon("star", 16)} ${isSaved ? "في المفضلة" : "أضف للمفضلة"}</button>
          <a class="btn btn-ghost" href="opportunities.html">كل الفرص</a>
        </div>
      </div>

      <div class="grid grid-4 inv-kpis">
        ${tile("المبلغ المطلوب", listing.ask ? money(listing.ask) : "—", "", "money")}
        ${tile("مقابل حصة", listing.equity ? `${fmt(listing.equity)}٪` : "—", "", "target")}
        ${tile("التقييم الضمني", value ? money(value) : "—", "المبلغ ÷ الحصة", "chart")}
        ${tile("المشتركون", latest ? fmt(latest.subscribers) : "—", latest ? `إجمالي الإيراد ${money(total)}` : listing.showMetrics ? "ما سجّل أرقام للحين" : "رائد الأعمال ما عرض أرقامه", "user")}
      </div>

      <div class="opp-layout">
        <div class="stack">
          <section class="card opp-facts" aria-labelledby="opp-facts-title">
            <h2 id="opp-facts-title">تفاصيل الفرصة</h2>
            <dl>${facts.map(([label, v]) => `<div><dt>${label}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
          </section>
          ${marketHtml()}
        </div>
        <div class="stack">
          ${dealHtml()}
          ${metrics.length ? `<div class="grid grid-2 pd-charts">
            <section class="card" aria-labelledby="opp-subs"><h2 id="opp-subs">المشتركون</h2><p class="small muted">عدد المشتركين في نهاية كل شهر</p>
              ${Deals.chartHtml("line", metrics, "subscribers", { title: "المشتركون شهرياً", format: v => `${fmt(v)} مشترك`, color: "#14533F" })}</section>
            <section class="card" aria-labelledby="opp-rev"><h2 id="opp-rev">الإيراد</h2><p class="small muted">الإيراد في كل شهر بالريال</p>
              ${Deals.chartHtml("bar", metrics, "revenue", { title: "الإيراد شهرياً بالريال", format: money, color: "#B8893F" })}</section>
          </div>` : listing.showMetrics ? "" : `<p class="inv-note">${icon("info", 16)} رائد الأعمال ما عرض أرقام المشتركين والإيراد. تقدر تطلبها منه بعد ما يقبل طلبك.</p>`}
        </div>
      </div>`;
    bind();
  }

  function bind() {
    Deals.bindCharts(content);
    content.querySelector("[data-watch]").addEventListener("click", async () => {
      try {
        saved = await Invest.toggleWatch(listing.projectId);
        render();
      } catch (error) {
        toast(Deals.errorText(error), "err");
      }
    });
    const form = content.querySelector("[data-interest]");
    form?.addEventListener("submit", async event => {
      event.preventDefault();
      form.querySelector('[type="submit"]').disabled = true;
      try {
        deal = await Invest.requestDeal(listing, { message: form.elements.message.value.trim() || null, contact: Deals.myContact({ bio: profile?.bio || "" }) });
        toast("وصل طلبك لرائد الأعمال.");
        render();
      } catch (error) {
        form.querySelector('[type="submit"]').disabled = false;
        toast(Deals.errorText(error), "err");
      }
    });
    if (deal) {
      Deals.bind(content, { deals: [deal], role: "investor", contact: () => Deals.myContact({ bio: profile?.bio || "" }),
        onChange: async updated => { deal = updated; if (updated.status === "invested") await load(); render(); } });
    }
  }
  render();
});
