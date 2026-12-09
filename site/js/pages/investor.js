/* Investor home (investor.html): what waits for the investor, coming meetings, and open projects in their fields. */
W.boot(async function () {
  const { esc, icon, fmt, dates, toast } = W;
  const content = document.getElementById("content");
  const user = AuthService.current() || {};
  const firstName = (user.firstName || user.name || "").trim().split(/\s+/)[0];

  let profile = null, listings = [], deals = [], saved = [], error = "";
  async function load() {
    try {
      [profile, listings, deals, saved] = await Promise.all([
        Invest.getProfile().catch(() => null), Invest.openListings(), Invest.myDeals(), Invest.watchlist()
      ]);
      error = "";
    } catch (err) {
      error = Deals.needsSetup(err) ? Deals.SETUP : "تعذّر تحميل الفرص. حدّث الصفحة وحاول مرة ثانية.";
    }
  }
  await load();

  function render() {
    const mine = deals.filter(deal => deal.investorId === user.id);
    const waiting = mine.filter(deal => Deals.needsMe(deal, "investor"));
    const active = mine.filter(Deals.isActive);
    const invested = mine.filter(deal => deal.status === "invested");
    const total = invested.reduce((sum, deal) => sum + (deal.amount || 0), 0);
    const meetings = mine.filter(deal => deal.meetingAt && new Date(deal.meetingAt) >= new Date() && Deals.isActive(deal))
      .sort((a, b) => a.meetingAt.localeCompare(b.meetingAt));
    const interests = profile?.interests || [];
    const fit = listings.filter(item => interests.includes(item.category));
    const shown = (fit.length ? fit : listings).slice(0, 3);
    const dealOf = id => mine.find(deal => deal.projectId === id);
    const tile = (label, value, sub, ic) => `<div class="stat"><div class="stat-label">${label}<span style="color:var(--emerald)">${icon(ic, 18)}</span></div>
      <div class="stat-value">${value}</div>${sub ? `<div class="stat-sub">${sub}</div>` : ""}</div>`;

    content.innerHTML = `
      <div class="page-head inv-head">
        <div><h1>${firstName ? `أهلاً ${esc(firstName)}` : "صفحتي"}</h1>
          <p>تابع المشاريع السعودية المنطلقة اللي تدور استثمار، وطلباتك مع روّاد الأعمال.</p></div>
        <a class="btn btn-primary" href="opportunities.html">${icon("target", 16)} تصفّح الفرص</a>
      </div>

      ${error ? `<p class="inv-note is-error" role="alert">${esc(error)}</p>` : ""}
      ${!error && !profile ? `<p class="inv-note">${icon("info", 16)} أكمل <a href="founder-profile.html#investor-title">ملف المستثمر</a> (المجالات اللي تهمك وحجم استثمارك) عشان نقترح لك الفرص المناسبة.</p>` : ""}

      <div class="grid grid-4 inv-kpis">
        ${tile("فرص مفتوحة", fmt(listings.length), fit.length ? `${fmt(fit.length)} في مجالاتك` : "", "target")}
        ${tile("طلباتي النشطة", fmt(active.length), "", "chat")}
        ${tile("بانتظار ردك", fmt(waiting.length), waiting.length ? "شوفها تحت" : "ما فيه شي ينتظرك", "bell")}
        ${tile("استثماراتي", invested.length ? Deals.money(total) : "—", invested.length ? `في ${fmt(invested.length)} مشروع` : "", "money")}
      </div>

      ${waiting.length ? `<section class="inv-section" aria-labelledby="inv-wait">
        <div class="card-head"><h2 id="inv-wait">بانتظار ردك</h2><a class="btn btn-ghost btn-sm" href="portfolio.html">محفظتي</a></div>
        <div class="deal-list">${waiting.map(deal => Deals.cardHtml(deal, "investor")).join("")}</div>
      </section>` : ""}

      <section class="inv-section card" aria-labelledby="inv-meet">
        <div class="card-head"><h2 id="inv-meet">الاجتماعات القادمة</h2><a class="btn btn-ghost btn-sm" href="calendar.html">التقويم</a></div>
        ${meetings.length ? `<ul class="inv-meetings">${meetings.map(deal => `<li>
            <a href="opportunity.html?id=${encodeURIComponent(deal.projectId)}">${esc(deal.projectName || "مشروع")}</a>
            <span class="small muted">${esc(dates.both(deal.meetingAt))}</span></li>`).join("")}</ul>`
          : `<p class="muted" style="margin:0">ما عندك اجتماعات قادمة. لما يقبل رائد أعمال طلبك حددوا موعد ويظهر هنا وفي تقويمك.</p>`}
      </section>

      <section class="inv-section" aria-labelledby="inv-fit">
        <div class="card-head"><h2 id="inv-fit">${fit.length ? "فرص في مجالاتك" : "أحدث الفرص"}</h2>
          ${listings.length > shown.length ? `<a class="btn btn-ghost btn-sm" href="opportunities.html">كل الفرص (${fmt(listings.length)})</a>` : ""}</div>
        ${shown.length ? `<div class="opp-grid">${shown.map(item => Deals.listingCardHtml(item, { saved: saved.includes(item.projectId), deal: dealOf(item.projectId) })).join("")}</div>`
          : `<div class="card inv-empty">${icon("target", 26)}<p>ما فيه مشاريع معروضة للاستثمار للحين. أول ما يعرض رائد أعمال مشروعه المنطلق يظهر هنا.</p></div>`}
      </section>`;

    Deals.bind(content, { deals: mine, role: "investor", contact: () => Deals.myContact({ bio: profile?.bio || "" }),
      onChange: async () => { await load(); render(); } });
    content.querySelectorAll("[data-watch]").forEach(button => button.addEventListener("click", async () => {
      try { saved = await Invest.toggleWatch(button.dataset.watch); render(); }
      catch (err) { toast(Deals.errorText(err), "err"); }
    }));
  }
  render();
});
