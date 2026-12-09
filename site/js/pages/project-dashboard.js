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

  const category = catByCode(project.category);
  const answers = project.intake?.answers || {};
  const price = project.improvement?.price ?? (category ? suggestedPrice(category)?.value : null) ?? null;
  const monthLabel = key => { const [y, m] = key.split("-").map(Number); return `${MONTHS[m - 1]} ${y}`; };
  const money = value => `${fmt(Math.round(value))} ريال`;

  /* ---------- charts: one series each, so the title names it (no legend); hover/focus shows the month's value ---------- */
  function niceMax(value, whole) {
    const raw = Math.max(value, 1) / 4;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(n => n * power).find(n => n >= raw && (!whole || Number.isInteger(n)));
    return Math.max(whole ? 1 : step, step) * 4;
  }
  function chartHtml(kind, rows, key, { title, format, color }) {
    if (!rows.length) {
      return `<div class="pd-chart-empty" role="status">${icon("chart", 22)}<p>سجّل أرقام أول شهر تحت عشان يظهر الرسم.</p></div>`;
    }
    const w = 640, h = 230, pl = 56, pr = 14, pt = 14, pb = 30;
    const max = niceMax(Math.max(...rows.map(row => row[key])), key === "subscribers");
    const band = (w - pl - pr) / rows.length;
    const cx = i => pl + band * i + band / 2;
    const y = v => pt + (1 - v / max) * (h - pt - pb);
    const ticks = [0, .25, .5, .75, 1].map(f => max * f);
    const grid = ticks.map(v => `<line x1="${pl}" x2="${w - pr}" y1="${y(v)}" y2="${y(v)}" class="pd-grid"/>
      <text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end" class="pd-axis">${esc(fmt(Math.round(v)))}</text>`).join("");
    const every = Math.ceil(rows.length / 8);   // at most ~8 month labels so they never collide
    const labels = rows.map((row, i) => i % every ? "" : `<text x="${cx(i)}" y="${h - 9}" text-anchor="middle" class="pd-axis">${esc(MONTHS[Number(row.month.slice(5, 7)) - 1])} ${row.month.slice(2, 4)}</text>`).join("");
    let marks;
    if (kind === "bar") {
      const bw = Math.min(42, band - 6);
      marks = rows.map((row, i) => {
        const top = y(row[key]), height = Math.max(0, y(0) - top), r = Math.min(4, height);
        const x0 = cx(i) - bw / 2;
        // rounded data-end (top), square at the baseline
        return `<path d="M${x0} ${y(0)} V${top + r} Q${x0} ${top} ${x0 + r} ${top} H${x0 + bw - r} Q${x0 + bw} ${top} ${x0 + bw} ${top + r} V${y(0)} Z" fill="${color}"/>`;
      }).join("");
    } else {
      const d = rows.map((row, i) => `${i ? "L" : "M"}${cx(i).toFixed(1)} ${y(row[key]).toFixed(1)}`).join(" ");
      marks = `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` +
        rows.map((row, i) => `<circle cx="${cx(i)}" cy="${y(row[key])}" r="4" fill="${color}" stroke="var(--paper)" stroke-width="2"/>`).join("");
    }
    const hits = rows.map((row, i) => `<rect class="pd-hit" x="${pl + band * i}" y="${pt}" width="${band}" height="${h - pt - pb}" tabindex="0"
      data-tip="${esc(monthLabel(row.month.slice(0, 7)))}: ${esc(format(row[key]))}" data-x="${(cx(i) / w * 100).toFixed(2)}" data-y="${(y(row[key]) / h * 100).toFixed(2)}"
      aria-label="${esc(monthLabel(row.month.slice(0, 7)))}: ${esc(format(row[key]))}"/>`).join("");
    return `<div class="pd-chart">
        <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" style="direction:ltr">${grid}${labels}${marks}${hits}</svg>
        <div class="pd-tip" role="status" hidden></div>
      </div>`;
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
          ${investorsHtml()}
        </div>
      </div>`;
    bind();
  }

  function bind() {
    content.querySelectorAll(".pd-chart").forEach(chart => {
      const tip = chart.querySelector(".pd-tip");
      const show = hit => {
        tip.textContent = hit.dataset.tip;
        tip.style.left = hit.dataset.x + "%";
        tip.style.top = hit.dataset.y + "%";
        tip.hidden = false;
      };
      chart.querySelectorAll(".pd-hit").forEach(hit => {
        hit.addEventListener("pointerenter", () => show(hit));
        hit.addEventListener("focus", () => show(hit));
        hit.addEventListener("pointerleave", () => { tip.hidden = true; });
        hit.addEventListener("blur", () => { tip.hidden = true; });
      });
    });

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
