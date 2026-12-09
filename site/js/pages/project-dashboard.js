/* Project dashboard (project-dashboard.html?id=…): a launched project's details, launch date,
   the subscribers and revenue the founder records each month, and investors suggested for its field. */
W.boot(async function () {
  const { t, esc, icon, fmt, D, catByCode, catName, suggestedPrice, toast, dates, qs } = W;
  const content = document.getElementById("content");
  const MONTHS = t("common.month");

  /* Investors whose recorded deals (data.js → investors[].why) are in a project's field. The others back tech startups in general. */
  const FIELD_DEALS = {
    "Merak Capital": { HR: "قاد جولة جسر للموارد البشرية والرواتب" },
    "RAED Ventures": { HR: "قاد جولة Palm.hr للموارد البشرية" },
    "Rua Growth Fund": { HR: "قاد جولة ZenHR للموارد البشرية" },
    "Sukna Ventures": { HR: "قاد جولة مرن للموارد البشرية" },
    "Riyadh Angel Investors": { HR: "شاركوا في أول جولة لمرن للموارد البشرية" }
  };
  const KIND = { vc: "رأس مال جريء", angel: "مستثمرون ملائكيون", accelerator: "مسرعة", incubator: "حاضنة", gov: "جهة حكومية", grant: "منح" };

  let project = null;
  let metrics = [];        // months from the launch month on: the charts and totals
  let early = [];          // months recorded before the launch (not possible): listed to be deleted, never counted
  let metricsError = "";
  let busy = false;

  try {
    const id = qs("id");
    if (id) project = await DB.getIdea(id);
    else project = (await DB.listIdeas()).find(item => item.status === "launched") || null;
  } catch {
    content.innerHTML = `<div class="card empty" role="status"><p>تعذّر تحميل المشروع. حدّث الصفحة وحاول مرة ثانية.</p></div>`;
    return;
  }
  if (!project) {
    content.innerHTML = `<div class="card empty" role="status"><p>ما لقينا مشروع منطلق. خلّص المتطلبات الحكومية لمشروعك واضغط «إطلاق المشروع».</p>
      <a class="btn btn-primary" href="projects.html">مشاريعي</a></div>`;
    return;
  }
  if (project.status !== "launched") {
    const steps = `requirements.html?cat=${encodeURIComponent(project.category || "")}&idea=${encodeURIComponent(project.id)}`;
    content.innerHTML = `<div class="card empty" role="status"><p>«${esc(project.name || "المشروع")}» ما انطلق للحين. لوحة التحكم تفتح بعد ما تخلص كل المتطلبات الحكومية وتضغط «إطلاق المشروع».</p>
      <a class="btn btn-primary" href="${steps}">المتطلبات الحكومية</a></div>`;
    return;
  }

  const launchedAt = project.launchedAt || project.updated || project.date;
  const monthKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  const launchMonth = monthKey(new Date(launchedAt));

  async function loadMetrics() {
    try {
      const all = await DB.listMetrics(project.id);
      metrics = all.filter(row => row.month.slice(0, 7) >= launchMonth);
      early = all.filter(row => row.month.slice(0, 7) < launchMonth);
      metricsError = "";
    } catch (error) {
      metrics = [];
      early = [];
      metricsError = ["PGRST205", "42P01"].includes(error.code)
        ? "جدول أرقام المشروع يحتاج تفعيل: شغّل supabase/009_project_launch.sql في Supabase."
        : "تعذّر تحميل أرقام المشروع.";
    }
  }
  await loadMetrics();

  /* ---------- the project shown to investors (supabase/012_investors.sql) ---------- */
  let listing = null;          // what investors see about this project, or null when it is not shown
  let deals = [];              // investors' requests on it
  let investError = "";
  let editingListing = false;
  async function loadInvest() {
    try {
      [listing, deals] = await Promise.all([Invest.getListing(project.id), Invest.projectDeals(project.id)]);
      investError = "";
    } catch (error) {
      listing = null;
      deals = [];
      investError = Deals.needsSetup(error) ? Deals.SETUP : "تعذّر تحميل عرض المشروع للمستثمرين.";
    }
  }
  await loadInvest();

  const category = catByCode(project.category);
  const answers = project.intake?.answers || {};
  const price = project.improvement?.price ?? (category ? suggestedPrice(category)?.value : null) ?? null;
  const monthLabel = key => { const [y, m] = key.split("-").map(Number); return `${MONTHS[m - 1]} ${y}`; };
  const money = value => `${fmt(Math.round(value))} ريال`;

  const chartHtml = (kind, rows, key, options) => Deals.chartHtml(kind, rows, key, options);

  function listingHtml() {
    const open = listing?.status === "open";
    const status = listing ? `<span class="pd-listing-status${open ? "" : " is-closed"}">${open ? `${icon("check", 13)} معروض للمستثمرين` : "العرض موقوف"}</span>` : "";
    const head = `<div class="card-head"><div><h2 id="pd-list-title">عرض المشروع للمستثمرين ${status}</h2>
        <p class="small muted" style="margin:0">المستثمرون الأفراد في أبخص يشوفون الملخص اللي تختاره هنا فقط، وتفاصيل مشروعك تبقى خاصة فيك.</p></div>
        ${listing && !editingListing ? `<button class="icon-btn profile-edit" type="button" data-edit-listing aria-label="تعديل عرض المشروع" title="تعديل">${icon("edit", 18)}</button>` : ""}</div>`;
    if (investError) return `<section class="card" aria-labelledby="pd-list-title">${head}<p class="pd-error" role="alert">${esc(investError)}</p></section>`;
    let body;
    if (!listing || editingListing) {
      const item = listing || { pitch: answers.desc || project.desc || "", ask: null, equity: null, useOfFunds: "", showMetrics: true };
      body = `<form class="pd-listing-form" data-listing novalidate>
          <div class="field"><label for="pd-pitch">ملخص المشروع للمستثمرين</label>
            <textarea class="input" id="pd-pitch" name="pitch" rows="3" maxlength="600" required>${esc(item.pitch || "")}</textarea>
            <span class="error-text">اكتب ملخص قصير عن المشروع.</span></div>
          <div class="pd-listing-grid">
            <div class="field"><label for="pd-ask">المبلغ المطلوب (ريال)</label>
              <input class="input ltr" id="pd-ask" name="ask" inputmode="numeric" autocomplete="off" placeholder="مثال: 250000" value="${esc(item.ask ?? "")}" required>
              <span class="error-text">اكتب مبلغ أكبر من صفر.</span></div>
            <div class="field"><label for="pd-equity">الحصة اللي تعرضها (٪)</label>
              <input class="input ltr" id="pd-equity" name="equity" inputmode="decimal" autocomplete="off" placeholder="مثال: 10" value="${esc(item.equity ?? "")}" required>
              <span class="error-text">الحصة بين 0.1 و 100.</span></div>
          </div>
          <p class="small muted" data-valuation></p>
          <div class="field"><label for="pd-funds">وش بتسوي بالتمويل؟ <span class="muted">(اختياري)</span></label>
            <textarea class="input" id="pd-funds" name="useOfFunds" rows="2" maxlength="600" placeholder="مثال: توظيف مطوّرَين وتسويق في الرياض وجدة">${esc(item.useOfFunds || "")}</textarea></div>
          <label class="check-row"><input type="checkbox" name="showMetrics" ${item.showMetrics ? "checked" : ""}> اعرض أرقام المشتركين والإيراد الشهرية للمستثمرين</label>
          <div class="row">
            <button class="btn btn-primary" type="submit">${listing ? "حفظ التعديل" : "اعرض مشروعي للمستثمرين"}</button>
            ${listing ? `<button class="btn btn-ghost" type="button" data-cancel-listing>إلغاء</button>` : ""}
          </div>
        </form>`;
    } else {
      const value = Deals.valuation(listing.ask, listing.equity);
      body = `<dl class="pd-listing-summary">
          <div><dt>المطلوب</dt><dd>${esc(Deals.money(listing.ask))}</dd></div>
          <div><dt>مقابل</dt><dd>${esc(fmt(listing.equity))}٪</dd></div>
          <div><dt>التقييم الضمني</dt><dd>${value ? esc(Deals.money(value)) : "—"}</dd></div>
        </dl>
        <p style="margin:0 0 14px">${esc(listing.pitch)}</p>
        <div class="row"><button class="btn btn-outline btn-sm" type="button" data-listing-status="${open ? "closed" : "open"}">${open ? "أوقف العرض" : "أعد فتح العرض"}</button></div>`;
    }
    const waiting = deals.filter(deal => Deals.needsMe(deal, "founder")).length;
    const requests = listing ? `<div class="inv-section">
        <h3 style="margin:0 0 10px">طلبات المستثمرين${deals.length ? ` (${fmt(deals.length)})` : ""}${waiting ? ` · <span class="deal-badge">${icon("bell", 13)} ${fmt(waiting)} بانتظار ردك</span>` : ""}</h3>
        ${deals.length ? `<div class="deal-list">${deals.map(deal => Deals.cardHtml(deal, "founder")).join("")}</div>`
          : `<p class="muted" style="margin:0">${open ? "ما وصلك طلبات للحين. أول ما يهتم مستثمر بمشروعك يظهر طلبه هنا." : "العرض موقوف، فما يشوفه المستثمرون الجدد."}</p>`}
      </div>` : "";
    return `<section class="card" aria-labelledby="pd-list-title">${head}${body}${requests}</section>`;
  }

  function bindListing() {
    content.querySelector("[data-edit-listing]")?.addEventListener("click", () => { editingListing = true; render(); content.querySelector("#pd-pitch")?.focus(); });
    content.querySelector("[data-cancel-listing]")?.addEventListener("click", () => { editingListing = false; render(); });
    content.querySelector("[data-listing-status]")?.addEventListener("click", async event => {
      event.currentTarget.disabled = true;
      try {
        listing = await Invest.saveListing({ ...listing, status: event.currentTarget.dataset.listingStatus });
        toast(listing.status === "open" ? "رجع مشروعك يظهر للمستثمرين." : "أوقفت عرض المشروع. الطلبات الحالية تبقى.");
      } catch (error) {
        toast(Deals.errorText(error), "err");
      }
      render();
    });
    const form = content.querySelector("[data-listing]");
    if (form) {
      const { pitch, ask, equity, useOfFunds, showMetrics } = form.elements;
      const showValue = () => {
        const v = Deals.valuation(Deals.toNumber(ask.value), Deals.toNumber(equity.value));
        form.querySelector("[data-valuation]").textContent = v ? `التقييم الضمني لمشروعك: ${Deals.money(v)}` : "";
      };
      showValue();
      ask.addEventListener("input", showValue);
      equity.addEventListener("input", showValue);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const a = Deals.toNumber(ask.value), e = Deals.toNumber(equity.value);
        const bad = [[pitch, !pitch.value.trim()], [ask, !(a > 0)], [equity, !(e >= 0.1 && e <= 100)]];
        bad.forEach(([input, wrong]) => input.closest(".field").classList.toggle("invalid", wrong));
        const first = bad.find(([, wrong]) => wrong);
        if (first) { first[0].focus(); return; }
        form.querySelector('[type="submit"]').disabled = true;
        try {
          listing = await Invest.saveListing({
            projectId: project.id, name: project.name || "مشروع", pitch: pitch.value.trim(), category: project.category || null,
            city: answers.city || project.details?.city || null, price, ask: a, equity: e, useOfFunds: useOfFunds.value.trim(),
            showMetrics: showMetrics.checked, launchedAt, status: listing?.status || "open"
          });
          editingListing = false;
          toast(deals.length ? "تم حفظ التعديل." : "مشروعك صار معروض للمستثمرين.");
        } catch (error) {
          form.querySelector('[type="submit"]').disabled = false;
          toast(Deals.errorText(error), "err");
          return;
        }
        render();
      });
    }
    Deals.bind(content, { deals, role: "founder", contact: () => Deals.myContact(), onChange: async () => { await loadInvest(); render(); } });
  }

  /* ---------- investors suggested for the project's field ---------- */
  function investorsHtml() {
    const code = project.category;
    const inField = D.investors.filter(item => FIELD_DEALS[item.en.name]?.[code]);
    const general = D.investors.filter(item => !FIELD_DEALS[item.en.name] && ["vc", "accelerator", "incubator", "grant"].includes(item.kind));
    const card = (item, reason, same) => `<li class="pd-investor">
        <div class="pd-investor-mark" aria-hidden="true">${esc(item.ar.name.trim().charAt(0))}</div>
        <div><b>${esc(item.ar.name)}</b>
          <span class="small muted">${esc(KIND[item.kind] || item.ar.type)}</span>
          <p class="small">${esc(reason)}</p>
          ${same ? `<span class="pd-tag">${icon("check", 13)} في مجالك</span>` : ""}</div>
      </li>`;
    return `<section class="card pd-investors" aria-labelledby="pd-inv-title">
        <div class="card-head"><div><h2 id="pd-inv-title">المستثمرون المقترحون</h2>
          <p class="small muted" style="margin:0">${inField.length ? `مستثمرون سبق لهم الاستثمار في ${esc(catName(category))}، ثم جهات تدعم الشركات التقنية الناشئة.` : `ما عندنا صفقات مسجلة في ${esc(category ? catName(category) : "مجالك")} للحين، فهذي جهات تدعم الشركات التقنية الناشئة.`}</p></div>
          <a class="btn btn-outline btn-sm" href="funding.html?idea=${encodeURIComponent(project.id)}">${t("fund.title")}</a></div>
        <ul class="pd-investor-list">
          ${inField.map(item => card(item, FIELD_DEALS[item.en.name][code], true)).join("")}
          ${general.slice(0, inField.length ? 3 : 6).map(item => card(item, item.ar.why, false)).join("")}
        </ul>
      </section>`;
  }

  function render() {
    const latest = metrics[metrics.length - 1];
    const previous = metrics[metrics.length - 2];
    const total = metrics.reduce((sum, row) => sum + row.revenue, 0);
    const days = Math.max(0, Math.floor((Date.now() - new Date(launchedAt)) / 864e5));
    const growth = latest && previous && previous.subscribers ? (latest.subscribers - previous.subscribers) / previous.subscribers * 100 : null;
    const facts = [
      ["الفكرة", answers.desc || project.desc],
      ["المشكلة", answers.problem || project.problem],
      ["المجال", category ? catName(category) : answers.category],
      ["العملاء", answers.customers],
      ["المزايا الأساسية", project.features || answers.features],
      ["السعر", price ? t("comp.priceVal", { v: fmt(price) }) : null],
      ["رأس المال", answers.capital || (project.details?.capital ? money(Number(project.details.capital)) : null)],
      ["الوقت الأسبوعي", answers.hours],
      ["المدينة", answers.city],
      ["المهارات التقنية", answers.tech],
      ["مهارات الأعمال", answers.biz]
    ].filter(([, value]) => value);
    const tile = (label, value, sub, ic) => `<div class="stat"><div class="stat-label">${label}<span style="color:var(--emerald)">${icon(ic, 18)}</span></div>
      <div class="stat-value ltr">${value}</div>${sub ? `<div class="stat-sub">${sub}</div>` : ""}</div>`;
    const thisMonth = monthKey(new Date());

    content.innerHTML = `
      <div class="page-head pd-head">
        <div><span class="pd-launched">${icon("check", 15)} منطلق</span>
          <h1>${esc(project.name || "مشروعي")}</h1>
          <p>انطلق ${esc(dates.both(launchedAt, false))} · ${days ? `قبل ${fmt(days)} يوم` : "اليوم"}</p></div>
        <div class="row">
          <a class="btn btn-primary" href="submit-idea.html?id=${encodeURIComponent(project.id)}">${icon("chart", 16)} تفاصيل التحليل</a>
          <a class="btn btn-outline" href="requirements.html?cat=${encodeURIComponent(project.category || "")}&idea=${encodeURIComponent(project.id)}">${t("side.requirements")}</a>
        </div>
      </div>

      <div class="grid grid-4 pd-kpis">
        ${tile("المشتركون", latest ? fmt(latest.subscribers) : "—", latest ? `${monthLabel(latest.month.slice(0, 7))}${growth === null ? "" : ` · ${growth >= 0 ? "+" : ""}${fmt(Math.round(growth))}٪ عن الشهر اللي قبله`}` : "سجّل أول شهر", "user")}
        ${tile("الإيراد الشهري", latest ? money(latest.revenue) : "—", latest ? monthLabel(latest.month.slice(0, 7)) : "", "money")}
        ${tile("إجمالي الأرباح", metrics.length ? money(total) : "—", metrics.length ? `من ${fmt(metrics.length)} شهر` : "", "chart")}
        ${tile("السعر", price ? fmt(price) : "—", price ? "ريال لكل مستخدم شهرياً" : "", "doc")}
      </div>

      ${metricsError ? `<p class="pd-error" role="alert">${esc(metricsError)}</p>` : ""}

      <div class="pd-layout">
        <section class="card pd-facts" aria-labelledby="pd-facts-title">
          <h2 id="pd-facts-title">تفاصيل المشروع</h2>
          <dl>${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`).join("")}
            <div><dt>تاريخ الإطلاق</dt><dd>${esc(dates.both(launchedAt, false))}</dd></div></dl>
        </section>

        <div class="stack">
          <div class="grid grid-2 pd-charts">
            <section class="card" aria-labelledby="pd-subs-title"><h2 id="pd-subs-title">المشتركون</h2><p class="small muted">عدد المشتركين في نهاية كل شهر</p>
              ${chartHtml("line", metrics, "subscribers", { title: "المشتركون شهرياً", format: value => `${fmt(value)} مشترك`, color: "#14533F" })}</section>
            <section class="card" aria-labelledby="pd-rev-title"><h2 id="pd-rev-title">الأرباح</h2><p class="small muted">الإيراد في كل شهر بالريال</p>
              ${chartHtml("bar", metrics, "revenue", { title: "الإيراد شهرياً بالريال", format: money, color: "#B8893F" })}</section>
          </div>

          <section class="card" aria-labelledby="pd-log-title">
            <div class="card-head"><div><h2 id="pd-log-title">أرقام المشروع</h2>
              <p class="small muted" style="margin:0">سجّل المشتركين والإيراد كل شهر، والرسوم تتحدث مباشرة.</p></div></div>
            <form class="pd-form" data-metric novalidate>
              <div class="field"><label for="pd-month">الشهر</label>
                <input class="input ltr" id="pd-month" name="month" type="month" required min="${launchMonth}" max="${thisMonth}" value="${thisMonth}" aria-describedby="pd-month-hint">
                <span class="small muted" id="pd-month-hint">من ${esc(monthLabel(launchMonth))} (شهر الإطلاق) إلى ${esc(monthLabel(thisMonth))}</span>
                <span class="error-text">اختر شهر من شهر الإطلاق إلى الشهر الحالي.</span></div>
              <div class="field"><label for="pd-subs">المشتركون</label>
                <input class="input ltr" id="pd-subs" name="subscribers" type="number" min="0" step="1" inputmode="numeric" required></div>
              <div class="field"><label for="pd-rev">الإيراد (ريال)</label>
                <input class="input ltr" id="pd-rev" name="revenue" type="number" min="0" step="0.01" inputmode="decimal" required>
                ${price ? `<span class="small muted">يتعبّى تلقائياً: المشتركون × ${fmt(price)} ريال، وتقدر تعدّله.</span>` : ""}</div>
              <button class="btn btn-primary" type="submit" ${busy ? "disabled" : ""}>${busy ? "جارٍ الحفظ…" : "حفظ"}</button>
            </form>
            ${early.length ? `<p class="pd-error" role="alert">فيه ${fmt(early.length)} شهر مسجّل قبل إطلاق المشروع في ${esc(monthLabel(launchMonth))}. ما تنحسب في الرسوم والإجماليات، احذفها من الجدول.</p>` : ""}
            ${metrics.length || early.length ? `<div class="table-wrap pd-table"><table>
              <caption class="sr-only">أرقام المشروع لكل شهر</caption>
              <thead><tr><th scope="col">الشهر</th><th scope="col">المشتركون</th><th scope="col">الإيراد</th><th scope="col"><span class="sr-only">حذف</span></th></tr></thead>
              <tbody>${[...metrics, ...early].sort((a, b) => b.month.localeCompare(a.month)).map(row => `<tr class="${early.includes(row) ? "pd-early" : ""}"><td>${esc(monthLabel(row.month.slice(0, 7)))}${early.includes(row) ? ` <span class="pd-early-tag">قبل الإطلاق</span>` : ""}</td><td class="ltr">${fmt(row.subscribers)}</td><td>${esc(money(row.revenue))}</td>
                <td><button class="icon-btn" type="button" data-delete-month="${esc(row.month)}" aria-label="حذف ${esc(monthLabel(row.month.slice(0, 7)))}">${icon("trash", 16)}</button></td></tr>`).join("")}</tbody>
            </table></div>` : ""}
          </section>
          ${listingHtml()}
          ${investorsHtml()}
        </div>
      </div>`;
    bind();
  }

  function bind() {
    Deals.bindCharts(content);
    bindListing();

    const form = content.querySelector("[data-metric]");
    const { month, subscribers, revenue } = form.elements;
    const fill = () => {
      const existing = metrics.find(row => row.month.slice(0, 7) === month.value);
      subscribers.value = existing ? existing.subscribers : "";
      revenue.value = existing ? existing.revenue : "";
      revenue.dataset.auto = existing ? "" : "1";
    };
    fill();
    month.addEventListener("change", fill);
    revenue.addEventListener("input", () => { revenue.dataset.auto = ""; });
    subscribers.addEventListener("input", () => {
      if (price && revenue.dataset.auto) revenue.value = subscribers.value === "" ? "" : Math.round(Number(subscribers.value) * price * 100) / 100;
    });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      // a month before the launch (or in the future) cannot have subscribers
      const outside = month.value && (month.value < launchMonth || month.value > monthKey(new Date()));
      const bad = [month, subscribers, revenue].filter(input => input.value === "" || (input === month ? outside : Number(input.value) < 0));
      [month, subscribers, revenue].forEach(input => input.closest(".field").classList.toggle("invalid", bad.includes(input)));
      if (bad.length) {
        bad[0].focus();
        toast(outside ? `المشروع انطلق في ${monthLabel(launchMonth)}، فما يصير تسجّل أرقام قبله أو لشهر ما جا.` : "عبّي الشهر والمشتركين والإيراد.", "err");
        return;
      }
      busy = true;
      const values = { month: month.value + "-01", subscribers: Math.round(Number(subscribers.value)), revenue: Number(revenue.value) };
      form.querySelector('[type="submit"]').disabled = true;
      try {
        await DB.saveMetric(project.id, values);
        await loadMetrics();
        toast("تم حفظ أرقام " + monthLabel(month.value));
      } catch (error) {
        toast(["PGRST205", "42P01"].includes(error.code) ? "شغّل supabase/009_project_launch.sql في Supabase أولاً."
          : error.code === "23514" ? `المشروع انطلق في ${monthLabel(launchMonth)}، فما يصير تسجّل أرقام قبله أو لشهر ما جا.`
          : "تعذّر الحفظ. حاول مرة ثانية.", "err");
        busy = false;
        form.querySelector('[type="submit"]').disabled = false;
        return;
      }
      busy = false;
      render();
    });

    content.querySelectorAll("[data-delete-month]").forEach(button => button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await DB.deleteMetric(project.id, button.dataset.deleteMonth);
        await loadMetrics();
        render();
      } catch {
        button.disabled = false;
        toast("تعذّر الحذف. حاول مرة ثانية.", "err");
      }
    }));
  }

  render();
});
