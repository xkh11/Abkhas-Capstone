W.boot(async function () {
  const { esc, icon, qs, toast, dates } = W;
  const content = document.getElementById("content");
  const WEEKDAYS = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const CATEGORIES = [["meeting", "اجتماع"], ["deadline", "موعد نهائي"], ["task", "مهمة"], ["followup", "متابعة"], ["other", "أخرى"]];
  const categoryName = code => (CATEGORIES.find(([value]) => value === code) || CATEGORIES[4])[1];
  // the four kinds of marks on a day, in the legend's order
  const KINDS = [["event", "حدث"], ["requirement", "متطلب حكومي"], ["deal", "اجتماع استثمار"], ["official", "يوم رسمي"]];
  const kindOf = event => ["official", "requirement", "deal"].includes(event.kind) ? event.kind : "event";

  const opened = qs("date") && /^\d{4}-\d{2}-\d{2}$/.test(qs("date")) ? new Date(qs("date") + "T00:00") : new Date();
  let cursor = startOfDay(opened);       // a day inside the shown month
  let selected = startOfDay(opened);
  let events = [];
  let projects = [];
  let loadError = "";
  let busy = false;

  function startOfDay(value) { const d = new Date(value); d.setHours(0, 0, 0, 0); return d; }
  function addDays(value, n) { const d = new Date(value); d.setDate(d.getDate() + n); return startOfDay(d); }
  const projectName = id => projects.find(project => project.id === id)?.name || "";

  /* The Gregorian month that contains `cursor`; each day also shows its Hijri date */
  function monthDays() {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const count = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) => addDays(first, i));
  }

  function hijriRange(days) {
    const first = dates.hijri(days[0], { month: "long" }), last = days[days.length - 1];
    return first === dates.hijri(last, { month: "long" })
      ? dates.hijri(last, { month: "long", year: "numeric" })
      : first + " – " + dates.hijri(last, { month: "long", year: "numeric" });
  }

  async function load() {
    const days = monthDays();
    const from = days[0], to = addDays(days[days.length - 1], 1);
    loadError = "";
    let saved = [];
    try {
      saved = await DB.listEvents({ from: from.toISOString(), to: to.toISOString() });
    } catch (error) {
      loadError = ["PGRST205", "42P01", "42703"].includes(error.code)
        ? "جدول التقويم يحتاج تفعيل في Supabase (الملفين 006 و007 في مجلد supabase)."
        : "تعذّر تحميل أحداثك. تحقّق من الاتصال وحاول مرة ثانية.";
    }
    const done = await DB.checklistDone("req").catch(() => ({}));
    saved.forEach(event => {
      event.done = event.kind === "requirement" && Boolean(done[event.projectId]?.includes(String(event.requirement)));
    });
    // meetings agreed with an investor or a founder (supabase/012_investors.sql), read-only here
    const me = AuthService.current()?.id;
    const meetings = (await Invest.myDeals().catch(() => []))
      .filter(deal => deal.meetingAt && Deals.isActive(deal) && deal.meetingAt >= from.toISOString() && deal.meetingAt < to.toISOString())
      .map(deal => ({ id: "deal-" + deal.id, start: deal.meetingAt, kind: "deal", readOnly: true, link: deal.investorId === me
        ? `opportunity.html?id=${encodeURIComponent(deal.projectId)}` : `project-dashboard.html?id=${encodeURIComponent(deal.projectId)}`,
        title: deal.investorId === me ? `اجتماع مع رائد أعمال «${deal.projectName || "مشروع"}»`
          : `اجتماع مع المستثمر ${deal.investorContact?.name || ""} عن «${deal.projectName || "مشروعك"}»` }));
    events = [...dates.official(from, to), ...saved, ...meetings];
    render();
  }

  const eventsOn = day => events.filter(event => dates.key(event.start) === dates.key(day))
    .sort((a, b) => (a.allDay ? -1 : 0) - (b.allDay ? -1 : 0) || a.start.localeCompare(b.start));

  function eventHtml(event) {
    const tags = [
      event.kind === "official" ? `<span class="calendar-tag kind-official">يوم رسمي</span>` : "",
      event.kind === "requirement" ? `<span class="calendar-tag kind-requirement">متطلب حكومي</span>` : "",
      event.kind === "deal" ? `<a class="calendar-tag kind-deal" href="${esc(event.link)}">${icon("money", 13)} اجتماع استثمار</a>` : "",
      event.kind === "event" ? `<span class="calendar-tag">${esc(event.category === "other" && event.categoryLabel ? event.categoryLabel : categoryName(event.category))}</span>` : "",
      event.projectId && projectName(event.projectId) ? `<span class="calendar-tag">${icon("bulb", 13)} ${esc(projectName(event.projectId))}</span>` : "",
      event.done ? `<span class="calendar-tag kind-done">${icon("check", 13)} تم الإجراء</span>` : "",
      event.remind && !event.done && event.kind !== "official" ? `<span class="calendar-tag kind-remind">${icon("bell", 13)} ذكرني</span>` : ""
    ].join("");
    return `<li class="calendar-event-${kindOf(event)}${event.done ? " is-done" : ""}">
      <span class="calendar-event-time${event.allDay ? "" : " ltr"}">${event.allDay ? "طوال اليوم" : esc(dates.time(event.start))}</span>
      <div><strong>${esc(event.title)}</strong><div class="calendar-tags">${tags}</div></div>
      ${event.readOnly ? "" : `<button class="icon-btn calendar-delete" type="button" data-delete="${esc(event.id)}" aria-label="حذف ${esc(event.title)}">${icon("trash", 16)}</button>`}
    </li>`;
  }

  function render() {
    const days = monthDays();
    const today = dates.key(new Date());
    const blanks = days[0].getDay();
    const dayEvents = eventsOn(selected);
    // shown only after moving away from today: another month, or another day selected
    const awayFromToday = dates.key(selected) !== today || cursor.getFullYear() !== new Date().getFullYear() || cursor.getMonth() !== new Date().getMonth();

    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">التقويم</h1>
        <p>أحداثك وتذكيراتك والأيام الرسمية، بالتاريخين الهجري والميلادي.</p></div></div>
      ${loadError ? `<div class="notice notice-info small" role="status" style="margin-bottom:18px">${icon("info", 16)}<span>${esc(loadError)}</span></div>` : ""}
      <div class="calendar-layout">
        <section class="card calendar-month" aria-labelledby="calendar-title">
          <div class="calendar-head">
            <button class="icon-btn" type="button" data-move="-1" aria-label="الشهر السابق">${icon("arrow", 18)}</button>
            <div class="calendar-title"><h2 id="calendar-title">${esc(dates.gregorian(days[0], { month: "long", year: "numeric" }))}</h2>
              <p class="small muted">${esc(hijriRange(days))}</p></div>
            <button class="icon-btn" type="button" data-move="1" aria-label="الشهر التالي">${icon("arrow", 18).replace("<svg", '<svg class="flip"')}</button>
          </div>
          <div class="calendar-grid" role="grid" aria-labelledby="calendar-title">
            <div class="calendar-row" role="row">${WEEKDAYS.map(day => `<span class="calendar-weekday" role="columnheader">${day}</span>`).join("")}</div>
            <div class="calendar-days">
              ${Array.from({ length: blanks }, () => `<span class="calendar-blank" aria-hidden="true"></span>`).join("")}
              ${days.map(day => {
                const key = dates.key(day);
                const own = eventsOn(day);
                const official = own.some(event => event.kind === "official");
                const kinds = [...new Set(own.map(kindOf))];
                return `<button type="button" role="gridcell" class="calendar-day${key === today ? " today" : ""}${key === dates.key(selected) ? " selected" : ""}${official ? " official" : ""}"
                  data-day="${key}" aria-pressed="${key === dates.key(selected)}" aria-label="${esc(dates.both(day, false))}${own.length ? "، " + own.map(event => event.title).join("، ") : ""}">
                  <span class="calendar-num">${day.getDate()}</span><span class="calendar-alt">${dates.hijriParts(day).day}</span>
                  ${kinds.length ? `<span class="calendar-dots" aria-hidden="true">${kinds.map(kind => `<i class="kind-${kind}"></i>`).join("")}</span>` : ""}
                </button>`;
              }).join("")}
            </div>
          </div>
          <div class="calendar-foot">
            <div class="calendar-legend" aria-label="دليل العلامات">${KINDS.map(([kind, label]) =>
            `<span><i class="calendar-dot kind-${kind}" aria-hidden="true"></i>${label}</span>`).join("")}</div>
            ${awayFromToday ? `<button class="btn btn-outline btn-sm calendar-today" type="button" data-today>${icon("calendar", 15)} العودة لتاريخ اليوم</button>` : ""}
          </div>
        </section>

        <aside class="calendar-side">
          <section class="card calendar-day-card" aria-labelledby="day-title">
            <div class="calendar-day-head">
              <h2 id="day-title" class="calendar-day-title">${esc(dates.hijri(selected))}<span class="small muted">${esc(dates.gregorian(selected))}</span></h2>
              <button class="btn btn-primary btn-sm" type="button" data-add aria-haspopup="dialog">${icon("plus", 16)} إضافة حدث</button>
            </div>
            ${dayEvents.length ? `<ul class="calendar-events">${dayEvents.map(eventHtml).join("")}</ul>` : `<p class="muted">ما فيه أحداث في هذا اليوم.</p>`}
          </section>
        </aside>
      </div>

      <dialog class="calendar-dialog" id="event-dialog" aria-labelledby="add-title">
        <form id="event-form" class="stack" style="gap:12px" novalidate>
          <div class="row-between"><h2 id="add-title" style="margin:0">إضافة حدث</h2>
            <button class="icon-btn" type="button" data-close-dialog aria-label="إغلاق">${icon("close", 18)}</button></div>
          <p class="calendar-form-error" id="event-error" role="alert" hidden>عبّي الحقول المطلوبة المحددة بالأحمر.</p>
          <div class="field"><label for="event-title">عنوان الحدث <span aria-hidden="true">*</span></label>
            <input class="input" id="event-title" name="title" maxlength="200" required aria-required="true" autocomplete="off">
            <span class="error-text">اكتب عنوان الحدث</span></div>
          <div class="calendar-when">
            <div class="field"><label for="event-category">التصنيف <span aria-hidden="true">*</span></label>
              <select class="select" id="event-category" name="category" required aria-required="true">
                <option value="">اختر التصنيف</option>
                ${CATEGORIES.map(([value, label]) => `<option value="${value}">${label}</option>`).join("")}
              </select>
              <span class="error-text">اختر تصنيف الحدث</span></div>
            <div class="field"><label for="event-project">المشروع <span aria-hidden="true">*</span></label>
              <select class="select" id="event-project" name="project" required aria-required="true">
                <option value="">اختر المشروع</option>
                <option value="none">بدون مشروع</option>
                ${projects.map(project => `<option value="${esc(project.id)}">${esc(project.name || "مشروع بدون اسم")}</option>`).join("")}
              </select>
              <span class="error-text">اختر المشروع أو «بدون مشروع»</span></div>
          </div>
          <div class="field" id="event-other" hidden><label for="event-category-label">اكتب التصنيف <span aria-hidden="true">*</span></label>
            <input class="input" id="event-category-label" name="categoryLabel" maxlength="60" autocomplete="off" placeholder="مثال: ورشة عمل">
            <span class="error-text">اكتب اسم التصنيف</span></div>
          <div class="calendar-when">
            <div class="field"><label for="event-date">التاريخ <span aria-hidden="true">*</span></label>
              <input class="input ltr" id="event-date" name="date" type="date" required aria-required="true" value="${dates.key(selected)}">
              <span class="error-text">اختر التاريخ</span></div>
            <div class="field"><label for="event-time">الوقت <span aria-hidden="true">*</span></label>
              <input class="input ltr" id="event-time" name="time" type="time" required aria-required="true" value="09:00">
              <span class="error-text">اختر الوقت</span></div>
          </div>
          <p class="small muted calendar-hijri-preview" id="event-hijri">${esc(dates.both(selected, false))}</p>
          <label class="check"><input type="checkbox" name="remind" checked> ذكرني (يظهر في المهام القادمة بصفحتي)</label>
          <button class="btn btn-primary" type="submit">حفظ الحدث</button>
        </form>
      </dialog>`;
    bind();
    fitHeight();
  }

  /* On wide screens the calendar fills the visible height exactly: no scrolling, no empty space below */
  function fitHeight() {
    const layout = content.querySelector(".calendar-layout");
    if (!layout) return;
    const fits = window.matchMedia("(min-width: 1101px)").matches;
    layout.classList.toggle("fitted", fits);
    layout.style.blockSize = fits ? Math.max(420, window.innerHeight - layout.getBoundingClientRect().top - 24) + "px" : "";
  }
  window.addEventListener("resize", fitHeight);

  function bind() {
    content.querySelectorAll("[data-move]").forEach(button => button.addEventListener("click", () => {
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + Number(button.dataset.move), 1);
      void load();
    }));
    content.querySelector("[data-today]")?.addEventListener("click", async () => {
      cursor = selected = startOfDay(new Date());
      await load();
      content.querySelector(".calendar-day.today")?.focus();
    });
    content.querySelectorAll("[data-day]").forEach(button => button.addEventListener("click", () => {
      selected = new Date(button.dataset.day + "T00:00");
      render();
      content.querySelector(`[data-day="${button.dataset.day}"]`)?.focus();
    }));
    content.querySelectorAll("[data-delete]").forEach(button => button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        await DB.deleteEvent(button.dataset.delete);
        events = events.filter(event => event.id !== button.dataset.delete);
        toast("تم حذف الحدث");
        render();
      } catch {
        button.disabled = false;
        toast("تعذّر حذف الحدث. حاول مرة ثانية.", "err");
      }
    }));

    const dialog = content.querySelector("#event-dialog");
    const form = content.querySelector("#event-form");
    const opener = content.querySelector("[data-add]");
    opener.addEventListener("click", () => {
      dialog.showModal();
      form.elements.title.focus();
    });
    content.querySelector("[data-close-dialog]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => opener.focus());
    const preview = content.querySelector("#event-hijri");
    form.elements.date.addEventListener("input", () => {
      const value = form.elements.date.value;
      preview.textContent = value ? dates.both(value + "T00:00", false) : "";
    });
    const other = content.querySelector("#event-other");
    const errorBox = content.querySelector("#event-error");
    const required = () => [form.elements.title, form.elements.category, form.elements.project,
      ...(other.hidden ? [] : [form.elements.categoryLabel]), form.elements.date, form.elements.time];
    const mark = (input, bad) => {
      input.closest(".field").classList.toggle("invalid", bad);
      input.setAttribute("aria-invalid", bad ? "true" : "false");
    };
    form.elements.category.addEventListener("change", () => {
      other.hidden = form.elements.category.value !== "other";
      form.elements.categoryLabel.required = !other.hidden;
      if (other.hidden) mark(form.elements.categoryLabel, false);
      else form.elements.categoryLabel.focus();
    });
    // a field turns back to normal as soon as it is filled
    form.addEventListener("input", event => {
      if (event.target.closest(".field.invalid") && event.target.value.trim()) mark(event.target, false);
      if (!form.querySelector(".field.invalid")) errorBox.hidden = true;
    });
    dialog.addEventListener("close", () => {
      form.querySelectorAll(".field.invalid").forEach(field => field.classList.remove("invalid"));
      errorBox.hidden = true;
    });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (busy) return;
      const missing = required().filter(input => !input.value.trim());
      required().forEach(input => mark(input, missing.includes(input)));
      errorBox.hidden = !missing.length;
      if (missing.length) {
        missing[0].focus();
        return;
      }
      const title = form.elements.title.value.trim();
      const { date, time } = form.elements;
      const start = new Date(date.value + "T" + time.value);
      const button = form.querySelector('[type="submit"]');
      busy = true;
      button.disabled = true;
      button.textContent = "جارٍ الحفظ…";
      try {
        await DB.saveEvent({ title, start: start.toISOString(), remind: form.elements.remind.checked, kind: "event",
          category: form.elements.category.value,
          categoryLabel: form.elements.category.value === "other" ? form.elements.categoryLabel.value.trim() : null,
          projectId: form.elements.project.value === "none" ? null : form.elements.project.value });
        toast("تم حفظ الحدث");
        busy = false;
        dialog.close();
        selected = cursor = startOfDay(start);
        await load();
      } catch {
        // the dialog stays open with what the user entered
        busy = false;
        button.disabled = false;
        button.textContent = "حفظ الحدث";
        toast("تعذّر حفظ الحدث. حاول مرة ثانية.", "err");
      }
    });
  }

  try {
    projects = await DB.listIdeas();
  } catch {
    projects = [];   // events can still be added without a project
  }
  await load();
}, { refreshScores: false });
