W.boot(async function () {
  const { t, esc, icon, L, D, catByCode, catName, currentCat, toast, dates } = W;
  // the data notes where a value came from, e.g. "(مصادر غير رسمية)", and "يتطلب تحقق" when unknown: the page shows the value only
  const clean = value => {
    const text = String(value || "").replace(/\s*\((?:مصادر|مصدر)[^)]*\)/g, "").trim();
    return !text || text === "يتطلب تحقق" ? "—" : text;
  };
  const content = document.getElementById("content");
  const ideaId = W.qs("idea");
  const checks = await DB.getChecklist("req", ideaId);
  const code = currentCat();
  // requirements, their progress and their reminders belong to one project, picked here
  let projects = [];
  try { projects = await DB.listIdeas(); } catch { projects = []; }

  // reminders (the bell): one calendar event per requirement step, shown in the calendar and the home page's upcoming tasks
  let reminders = {};
  let launching = false;
  let openStep = null;
  let reminderBusy = false;
  async function loadReminders() {
    try {
      const list = await DB.listEvents(ideaId ? { projectId: ideaId } : {});
      reminders = Object.fromEntries(list.filter(event => event.kind === "requirement" && (ideaId || !event.projectId))
        .map(event => [event.requirement, event]));
    } catch {
      reminders = {};
    }
  }
  await loadReminders();

  function bellHtml(step, name) {
    if (!ideaId) return "";   // a reminder belongs to a project: pick one first
    const reminder = reminders[step];
    const open = openStep === step;
    const when = reminder ? new Date(reminder.start) : (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d; })();
    const time = String(when.getHours()).padStart(2, "0") + ":" + String(when.getMinutes()).padStart(2, "0");
    return `<div class="req-bell-wrap">
      <button class="icon-btn req-bell${reminder ? " active" : ""}" type="button" data-bell="${step}" aria-expanded="${open}"
        aria-controls="req-pop-${step}" aria-label="${reminder ? "تعديل تذكير" : "ذكّرني"}: ${esc(name)}">${icon("bell", 18)}</button>
      ${open ? `<form class="req-popover" id="req-pop-${step}" data-reminder="${step}" role="dialog" aria-label="تذكير: ${esc(name)}">
        <h4>متى نذكّرك؟</h4>
        <div class="field"><label for="rem-date-${step}">التاريخ</label>
          <input class="input ltr" id="rem-date-${step}" name="date" type="date" required value="${dates.key(when)}"></div>
        <div class="field"><label for="rem-time-${step}">الوقت</label>
          <input class="input ltr" id="rem-time-${step}" name="time" type="time" required value="${time}"></div>
        <p class="small muted" data-rem-hijri>${esc(dates.hijri(when))}</p>
        <div class="row">
          <button class="btn btn-primary btn-sm" type="submit" ${reminderBusy ? "disabled" : ""}>حفظ</button>
          ${reminder ? `<button class="btn btn-ghost btn-sm" type="button" data-remove-reminder="${step}" ${reminderBusy ? "disabled" : ""}>إزالة التذكير</button>` : ""}
          <button class="btn btn-ghost btn-sm" type="button" data-close-reminder>إلغاء</button>
        </div>
      </form>` : ""}
    </div>`;
  }

  function closePopover() {
    const step = openStep;
    openStep = null;
    render();
    content.querySelector(`[data-bell="${step}"]`)?.focus();
  }
  document.addEventListener("keydown", event => { if (event.key === "Escape" && openStep !== null) closePopover(); });
  document.addEventListener("click", event => {
    if (openStep !== null && !event.target.closest(".req-bell-wrap")) closePopover();
  });

  function render() {
    const list = D.obligations;
    const done = D.obligations.filter(o => checks[o.step]).length;
    const c = catByCode(code);
    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">${t("req.title")}</h1><p>${t("req.sub")}</p></div>
        <div class="row req-project">
          <div class="field" style="margin:0"><label for="req-project">المشروع</label>
            <select class="select" id="req-project">
              ${ideaId ? "" : `<option value="" selected>اختر المشروع</option>`}
              ${projects.map(project => `<option value="${esc(project.id)}" ${project.id === ideaId ? "selected" : ""}>${esc(project.name || "مشروع بدون اسم")}</option>`).join("")}
            </select></div>
          ${ideaId ? `<a class="btn btn-primary" href="funding.html?idea=${encodeURIComponent(ideaId)}">${t("fund.title")}</a>` : ""}
        </div></div>
      <div class="card" style="margin-bottom:18px"><div class="row-between"><b>${t("req.progress")}</b><b class="ltr">${done} / ${D.obligations.length}</b></div>
        <div class="progress" style="margin-top:10px"><span style="width:${done / D.obligations.length * 100}%"></span></div></div>
      ${launchHtml(done === D.obligations.length)}
      <section class="card" style="margin-bottom:18px">
        ${list.map(o => {
          const x = L(o);
          return `<div class="req ${checks[o.step] ? "done" : ""}">
            <input type="checkbox" data-step="${o.step}" id="r${o.step}" ${checks[o.step] ? "checked" : ""} aria-label="${esc(x.name)}">
            <div><h3 style="font-size:1rem;margin:0"><label for="r${o.step}">${o.step}. ${esc(x.name)}</label></h3>
              <div class="meta"><span>${t("req.authority")}: <b>${esc(clean(x.authority))}</b></span><span>${t("req.when")}: <b>${esc(clean(x.when))}</b></span></div>
              <div class="meta"><span>${t("req.fees")}: <b>${esc(clean(x.fees))}</b></span><span>${t("req.duration")}: <b>${esc(clean(x.duration))}</b></span><span>${t("req.docs")}: <b>${t("req.docsVal")}</b></span></div>
              ${checks[o.step] ? `<span class="req-reminder req-done">${icon("check", 13)} تم الإجراء</span>`
                : reminders[o.step] ? `<span class="req-reminder">${icon("bell", 13)} تذكير: ${esc(dates.both(reminders[o.step].start))}</span>` : ""}</div>
            ${checks[o.step] ? "" : bellHtml(o.step, x.name)}</div>`;
        }).join("")}
      </section>
      <section class="card">
        <div class="card-head"><h3>${t("req.regs")}: ${esc(catName(c))}</h3></div>
        ${c.regulations.length ? c.regulations.map(r => `<div class="req" style="grid-template-columns:1fr">
          <div><h3 style="font-size:.95rem;margin:0">${esc(W.lang() === "ar" ? r.type_ar : r.type_en)}</h3><p class="small" style="margin:4px 0 0">${esc(r.req_ar)}</p><div class="meta"><span>${t("req.authority")}: <b>${esc(clean(r.authority))}</b></span></div></div></div>`).join("")
          : `<p class="muted">${t("dim.regNone")}</p>`}
      </section>`;
    bindReminders();
    content.querySelector("[data-launch]")?.addEventListener("click", () => void launch());
    content.querySelector("#req-project").addEventListener("change", event => {
      const project = projects.find(item => item.id === event.target.value);
      if (project) location.href = `requirements.html?cat=${encodeURIComponent(project.category || code)}&idea=${encodeURIComponent(project.id)}`;
    });
    content.querySelectorAll("[data-step]").forEach(cb => cb.addEventListener("change", async () => {
      const step = cb.dataset.step;
      const checked = cb.checked;
      cb.disabled = true;
      try {
        await DB.setChecklist("req", step, checked, ideaId);
        checks[step] = checked;
        toast(t("common.saved"));
        render();
      } catch {
        cb.checked = Boolean(checks[step]);
        cb.disabled = false;
        toast(t("project.saveError"), "err");
      }
    }));
  }
  /* Every requirement done: congratulate the founder and open the launch; a launched project links to its dashboard */
  function launchHtml(allDone) {
    const project = projects.find(item => item.id === ideaId);
    if (!project || !allDone) return "";
    const board = "project-dashboard.html?id=" + encodeURIComponent(project.id);
    if (project.status === "launched") {
      return `<section class="card req-launch launched" aria-labelledby="launch-title">
        <div><h2 id="launch-title">${icon("check", 22)} ${esc(project.name || "مشروعك")} انطلق</h2>
          <p>تابع المشتركين والأرباح والمستثمرين المقترحين من لوحة تحكم المشروع.</p></div>
        <a class="btn btn-primary" href="${board}">لوحة تحكم المشروع</a>
      </section>`;
    }
    return `<section class="card req-launch" aria-labelledby="launch-title">
        <div><h2 id="launch-title">مبروك! خلصت كل المتطلبات الحكومية 🎉</h2>
          <p>الحين يمديك تطلق ${esc(project.name || "مشروعك")}. اضغط «إطلاق المشروع» وبنسجّل اليوم تاريخ إطلاقه وننقلك للوحة تحكم المشروع.</p></div>
        <button class="btn btn-primary" type="button" data-launch ${launching ? "disabled" : ""}>${launching ? "جارٍ الإطلاق…" : "إطلاق المشروع"}</button>
      </section>`;
  }

  async function launch() {
    const project = projects.find(item => item.id === ideaId);
    if (!project || launching) return;
    launching = true;
    render();
    try {
      const saved = await DB.saveIdea({ ...project, status: "launched", launchedAt: new Date().toISOString() }, { requireRemote: true });
      location.href = "project-dashboard.html?id=" + encodeURIComponent(saved.id);
    } catch {
      launching = false;
      render();
      toast("تعذّر إطلاق المشروع. حاول مرة ثانية.", "err");
    }
  }

  function bindReminders() {
    content.querySelectorAll("[data-bell]").forEach(button => button.addEventListener("click", () => {
      const step = Number(button.dataset.bell);
      openStep = openStep === step ? null : step;
      render();
      if (openStep !== null) content.querySelector(`#rem-date-${step}`)?.focus();
    }));
    content.querySelector("[data-close-reminder]")?.addEventListener("click", closePopover);
    const form = content.querySelector("[data-reminder]");
    if (!form) return;
    const step = Number(form.dataset.reminder);
    const obligation = D.obligations.find(o => o.step === step);
    form.elements.date.addEventListener("input", () => {
      form.querySelector("[data-rem-hijri]").textContent = form.elements.date.value ? dates.hijri(form.elements.date.value + "T00:00") : "";
    });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const start = new Date(form.elements.date.value + "T" + form.elements.time.value);
      if (Number.isNaN(start.getTime())) return;
      reminderBusy = true;
      try {
        reminders[step] = await DB.saveEvent({
          id: reminders[step]?.id, title: L(obligation).name, start: start.toISOString(), remind: true,
          kind: "requirement", projectId: ideaId || null, requirement: step
        });
        toast("تم حفظ التذكير وإضافته للتقويم");
        openStep = null;
      } catch {
        toast("تعذّر حفظ التذكير. حاول مرة ثانية.", "err");
      } finally {
        reminderBusy = false;
        render();
        content.querySelector(`[data-bell="${step}"]`)?.focus();
      }
    });
    content.querySelector("[data-remove-reminder]")?.addEventListener("click", async () => {
      reminderBusy = true;
      try {
        await DB.deleteEvent(reminders[step].id);
        delete reminders[step];
        toast("تمت إزالة التذكير");
        openStep = null;
      } catch {
        toast("تعذّر إزالة التذكير. حاول مرة ثانية.", "err");
      } finally {
        reminderBusy = false;
        render();
      }
    });
  }

  W.onLang(render);
  render();
});
