W.boot(async function () {
  const { t, icon, esc, fmt, catByCode, catName, badge, dates } = W;
  const content = document.getElementById("content");
  const projectsPage = document.body.dataset.nav === "ideas";
  if (!projectsPage && location.hash === "#ideas") {
    location.replace("projects.html?v=projects-sidebar");
    return;
  }

  let ideas = [];
  let reqDone = {};     // ticked government requirements per project
  // projects page filters: stage, field and name
  const filter = { stage: "all", category: "", name: "" };
  const STAGES = [["all", "الكل"], ["launched", "منطلقة"], ["requirements", "أكملت المتطلبات الحكومية"], ["analyzed", "مكتملة التحليل"], ["draft", "قيد الإعداد"]];
  const STAGE_BADGE = { launched: ["verified", "منطلق"], requirements: ["verified", "أكمل المتطلبات الحكومية"], analyzed: ["estimate", "مكتمل التحليل"], draft: ["unverified", "قيد الإعداد"] };
  // one stage per project, the furthest it reached: launched › every requirement done › analysed › still being set up
  const stageOf = idea => idea.status === "launched" ? "launched"
    : (reqDone[idea.id] || 0) >= W.D.obligations.length ? "requirements"
    : idea.analysis ? "analyzed" : "draft";
  const matches = idea => (filter.stage === "all" || stageOf(idea) === filter.stage)
    && (!filter.category || idea.category === filter.category)
    && (!filter.name || String(idea.name || "").toLowerCase().includes(filter.name.toLowerCase()));
  let dealAlerts = [];  // investors' requests waiting for this founder (supabase/012_investors.sql)
  let reminders = [];   // calendar events with «ذكرني» (calendar.html) and requirement bells (requirements.html)
  let loading = true;
  let failure = "";

  function render() {
    const emptyProjects = loading ? t("common.loading") : failure || t("common.noIdea");
    const retry = failure ? `<button type="button" class="btn btn-outline" data-retry-projects>${t("project.retry")}</button>` : "";
    const workspace = idea => "project-workspace.html?id=" + encodeURIComponent(idea.id);
    const board = idea => "project-dashboard.html?id=" + encodeURIComponent(idea.id);
    const resume = idea => idea.status === "launched" ? board(idea) : idea.intake || idea.status === "in_progress"
      ? "submit-idea.html?id=" + encodeURIComponent(idea.id)
      : workspace(idea) + "&section=" + encodeURIComponent(idea.lastSection || "idea");
    const statTile = (label, value, ic) => `<div class="stat"><div class="stat-label">${label}<span style="color:var(--emerald)">${icon(ic, 18)}</span></div><div class="stat-value ltr">${fmt(value)}</div></div>`;
    const ideaRow = idea => {
      const category = catByCode(idea.category);
      return `<li><article class="card">
        <div><h2><a href="${idea.intake || idea.status === "launched" ? resume(idea) : workspace(idea)}">${esc(idea.name)}</a></h2>
          <p class="muted">${category ? esc(catName(category)) : "—"} · <span dir="ltr">${esc((idea.date || "").slice(0, 10))}</span></p>
          ${Number.isFinite(idea.score) ? `<p>${t("dash.th.score")} · ${fmt(idea.score)}</p>` : ""}
          ${badge(...STAGE_BADGE[stageOf(idea)])}
        </div>
        <a class="btn btn-outline" href="${resume(idea)}">${idea.status === "launched" ? "لوحة التحكم" : "التفاصيل"}</a>
      </article></li>`;
    };
    function listHtml() {
      const shown = ideas.filter(matches);
      return `<p class="small muted project-count" role="status">${shown.length === ideas.length ? `${fmt(ideas.length)} مشروع` : `${fmt(shown.length)} من ${fmt(ideas.length)} مشروع`}</p>
        ${shown.length ? `<ul class="workspace-list">${shown.map(ideaRow).join("")}</ul>`
          : `<div class="card empty"><p>ما فيه مشاريع تطابق الفلتر.</p><button type="button" class="btn btn-outline" data-clear-filters>إظهار كل المشاريع</button></div>`}`;
    }
    function filtersHtml() {
      const count = stage => stage === "all" ? ideas.length : ideas.filter(idea => stageOf(idea) === stage).length;
      const fields = W.cats;   // all 16 fields, even those without a project yet
      return `<div class="project-filters" role="search" aria-label="فلترة المشاريع">
          <div class="field"><label for="pf-name" class="sr-only">ابحث باسم المشروع</label>
            <input class="input" id="pf-name" type="search" placeholder="ابحث باسم المشروع…" value="${esc(filter.name)}" autocomplete="off"></div>
          <div class="field"><label for="pf-cat" class="sr-only">المجال</label>
            <select class="select" id="pf-cat"><option value="">كل المجالات</option>
              ${fields.map(category => {
                const n = ideas.filter(idea => idea.category === category.code).length;
                return `<option value="${category.code}" ${filter.category === category.code ? "selected" : ""}>${esc(catName(category))} (${fmt(n)})</option>`;
              }).join("")}</select></div>
          <div class="project-stage-chips" role="group" aria-label="حالة المشروع">
            ${STAGES.map(([stage, label]) => `<button type="button" data-stage="${stage}" aria-pressed="${filter.stage === stage}">${label} <span class="ltr">${fmt(count(stage))}</span></button>`).join("")}
          </div>
        </div>`;
    }
    function bindFilters() {
      const list = content.querySelector("#ideas");
      const refresh = () => { list.innerHTML = listHtml(); };
      content.querySelector("#pf-name")?.addEventListener("input", event => { filter.name = event.target.value.trim(); refresh(); });
      content.querySelector("#pf-cat")?.addEventListener("change", event => { filter.category = event.target.value; refresh(); });
      content.querySelectorAll("[data-stage]").forEach(button => button.addEventListener("click", () => {
        filter.stage = button.dataset.stage;
        content.querySelectorAll("[data-stage]").forEach(other => other.setAttribute("aria-pressed", String(other === button)));
        refresh();
      }));
      list.addEventListener("click", event => {
        if (!event.target.closest("[data-clear-filters]")) return;
        Object.assign(filter, { stage: "all", category: "", name: "" });
        render();
      });
    }

    if (projectsPage) {
      const launched = ideas.filter(idea => idea.status === "launched").length;
      content.innerHTML = `
        <div class="page-head">
          <h1 style="font-size:1.6rem">${t("dash.myIdeas")}</h1>
          <a class="btn btn-primary" href="submit-idea.html">${icon("plus", 18)} فكرة جديدة</a>
        </div>
        <div class="project-stats">
          ${loading || failure ? "" : statTile(t("dash.ideas"), ideas.length - launched, "bulb")}
          ${loading || failure ? "" : statTile(t("dash.launched"), launched, "chart")}
        </div>
        ${ideas.length ? filtersHtml() : ""}
        <section id="ideas">
          ${ideas.length ? listHtml() : `<div class="card empty" role="status"><p>${esc(emptyProjects)}</p>${retry}</div>`}
        </section>`;
      bindFilters();
      return;
    }

    const investorAlerts = dealAlerts.map(deal => `<li><a class="dashboard-alert" href="project-dashboard.html?id=${encodeURIComponent(deal.projectId)}">
        <span class="dashboard-alert-icon" aria-hidden="true">${icon("money", 17)}</span>
        <span><strong>${esc(deal.status === "interest" ? "مستثمر مهتم بمشروعك" : deal.status === "offer" ? "وصلك عرض استثمار" : "أكّد إتمام الاستثمار")}</strong>
          <span class="muted">${esc(deal.investorContact?.name || "")}${deal.investorContact?.name ? " · " : ""}${esc(deal.projectName || "")}</span></span>
      </a></li>`);
    const notifications = [...investorAlerts, ...ideas.slice(0, 4).map(idea => {
      const completed = idea.status === "done";
      const href = resume(idea);
      const state = completed ? "dash.alertDone" : "dash.alertDraft";
      return `<li><a class="dashboard-alert" href="${href}">
        <span class="dashboard-alert-icon" aria-hidden="true">${icon(completed ? "check" : "doc", 17)}</span>
        <span><strong>${esc(t(state))}</strong><span class="muted">${esc(idea.name)}</span></span>
      </a></li>`;
    })];
    /* Home page tracker: five stages every project goes through, the furthest one reached, and what to do next */
    const projectRows = ideas.slice(0, 4).map(idea => {
      const category = catByCode(idea.category);
      const title = esc(idea.name || "مشروع بدون اسم");
      const total = W.D.obligations.length;
      const req = Math.min(reqDone[idea.id] || 0, total);
      const id = encodeURIComponent(idea.id);
      const reqHref = `requirements.html?cat=${encodeURIComponent(idea.category || "")}&idea=${id}`;
      const steps = [
        { label: "الفكرة", done: Boolean(idea.analysis) || idea.status !== "in_progress", action: "كمّل تسجيل الفكرة", href: `submit-idea.html?id=${id}` },
        { label: "التحليل", done: Boolean(idea.analysis), action: "شغّل التحليل", href: `submit-idea.html?id=${id}` },
        { label: "تحسين الفكرة", done: Boolean(idea.improvement), action: "حسّن الفكرة واعتمدها", href: `submit-idea.html?id=${id}` },
        { label: "المتطلبات الحكومية", done: req >= total, action: `أكمل المتطلبات (${fmt(req)}/${fmt(total)})`, href: reqHref },
        { label: "الإطلاق", done: idea.status === "launched", action: "أطلق المشروع", href: reqHref }
      ];
      const current = steps.findIndex(step => !step.done);
      const launched = current === -1;
      const doneCount = launched ? steps.length : current;
      const next = launched ? { action: "لوحة التحكم", href: `project-dashboard.html?id=${id}` } : steps[current];
      return `<li class="dashboard-project">
        <div class="dashboard-project-head">
          <div><strong><a href="${resume(idea)}">${title}</a></strong>${category ? `<p class="muted">${esc(catName(category))}</p>` : ""}</div>
          <div class="dashboard-project-next">
            <span class="${launched ? "is-launched" : ""}">${launched ? `${icon("check", 14)} منطلق` : `الخطوة ${fmt(current + 1)} من ${fmt(steps.length)}: ${esc(steps[current].label)}`}</span>
            <a class="btn btn-sm ${launched ? "btn-outline" : "btn-primary"}" href="${next.href}">${esc(next.action)}</a>
          </div>
        </div>
        <ol class="project-track" aria-label="مراحل ${title}: أنجز ${fmt(doneCount)} من ${fmt(steps.length)}">
          ${steps.map((step, i) => {
            const state = step.done ? "done" : i === current ? "current" : "todo";
            const detail = i === 3 && !step.done && req ? ` <span class="ltr">${fmt(req)}/${fmt(total)}</span>` : "";
            return `<li class="${state}" ${state === "current" ? 'aria-current="step"' : ""}>
              <span class="project-track-dot" aria-hidden="true">${step.done ? icon("check", 12) : fmt(i + 1)}</span>
              <span class="project-track-label">${step.label}${detail}<span class="sr-only">${step.done ? " (تم)" : state === "current" ? " (الحالية)" : ""}</span></span>
            </li>`;
          }).join("")}
        </ol>
      </li>`;
    });
    const reminderTasks = reminders.map(event =>
      `<li><a class="dashboard-alert" href="calendar.html?date=${dates.key(event.start)}">
        <span class="dashboard-alert-icon" aria-hidden="true">${icon(event.kind === "official" ? "flag" : event.kind === "requirement" ? "doc" : "bell", 17)}</span>
        <span><strong>${esc(event.title)}</strong><span class="muted">${esc(dates.both(event.start, !event.allDay))}${event.kind === "official" ? " · يوم رسمي"
          : event.projectId && ideas.find(idea => idea.id === event.projectId) ? " · " + esc(ideas.find(idea => idea.id === event.projectId).name || "") : ""}</span></span>
      </a></li>`
    );
    const tasks = reminderTasks.concat(ideas.filter(idea => idea.status === "in_progress").slice(0, 4).map(idea =>
      `<li><a class="dashboard-alert" href="submit-idea.html?id=${encodeURIComponent(idea.id)}">
        <span class="dashboard-alert-icon" aria-hidden="true">${icon("doc", 17)}</span>
        <span><strong>${t("dash.finishAnalysis")}</strong><span class="muted">${esc(idea.name)}</span></span>
      </a></li>`
    ));
    const hour = Number(new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Riyadh", hour: "numeric", hourCycle: "h23"
    }).format(new Date()));
    const greeting = t(hour < 12 ? "dash.goodMorning" : "dash.goodEvening");
    const name = (AuthService.current()?.name || "").trim();
    const heading = name ? t("dash.greetingWithName", { greeting, name }) : greeting;
    content.innerHTML = `
      <header class="workspace-banner"><h1>${esc(heading)}</h1></header>

      <section class="dashboard-journeys" aria-label="${esc(t("dash.journeys"))}">
        <a class="card dashboard-journey" href="submit-idea.html">
          <span class="dashboard-alert-icon" aria-hidden="true">${icon("bulb", 22)}</span>
          <div><h2>${t("welcome.idea.title")}</h2><p>${t("welcome.idea.text")}</p></div>
        </a>
        <a class="card dashboard-journey" href="market.html?v=charts">
          <span class="dashboard-alert-icon" aria-hidden="true">${icon("layers", 22)}</span>
          <div><h2>${t("welcome.opportunity.title")}</h2><p>${t("welcome.opportunity.text")}</p></div>
        </a>
      </section>

      <div class="dashboard-overview">
        <div class="stack">
          <section class="card" aria-labelledby="dashboard-projects-title">
            <div class="card-head dashboard-section-head">
              <h2 id="dashboard-projects-title">${t("dash.projectsProgress")}</h2>
              <a href="projects.html?v=projects-sidebar">${t("dash.viewProjects")}</a>
            </div>
            ${projectRows.length
              ? `<ul class="dashboard-alert-list dashboard-project-list">${projectRows.join("")}</ul>`
              : `<p class="muted dashboard-alert-empty" role="status">${esc(emptyProjects)}</p>${retry}`}
          </section>
        </div>
        <div class="stack">
          <section class="card" aria-labelledby="dashboard-tasks-title">
            <h2 class="dashboard-section-title" id="dashboard-tasks-title">${t("dash.upcomingTasks")}</h2>
            ${tasks.length
              ? `<ul class="dashboard-alert-list">${tasks.join("")}</ul>`
              : `<p class="muted dashboard-alert-empty">${esc(loading || failure ? emptyProjects : t("dash.noUpcomingTasks"))}</p>`}
          </section>
          <aside class="card dashboard-notifications" aria-labelledby="dashboard-notifications-title">
            <h2 id="dashboard-notifications-title">${t("dash.alerts")}</h2>
            ${notifications.length
              ? `<ul class="dashboard-alert-list">${notifications.join("")}</ul>`
              : `<p class="muted dashboard-alert-empty">${esc(loading || failure ? emptyProjects : t("dash.alertEmpty"))}</p>`}
          </aside>
        </div>
      </div>`;
  }
  /* Upcoming reminders: events marked «ذكرني» from now on, and requirement reminders once they are a week away or less */
  async function loadReminders() {
    const now = Date.now();
    try {
      const list = await DB.listEvents({ from: new Date(now - 60 * 60 * 1000).toISOString() });
      const done = await DB.checklistDone("req").catch(() => ({}));
      reminders = list.filter(event => event.remind &&
        !(event.kind === "requirement" && done[event.projectId]?.includes(String(event.requirement))) &&
        (event.kind !== "requirement" || new Date(event.start).getTime() - now <= 7 * 24 * 60 * 60 * 1000)).slice(0, 5);
    } catch {
      reminders = [];   // the calendar table may not exist yet; the projects still show
    }
    // official days are always there: the next one, and any other in the coming 30 days
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const official = dates.official(today, new Date(today.getTime() + 366 * 24 * 60 * 60 * 1000));
    const soon = official.filter((day, i) => i === 0 || new Date(day.start) - today <= 30 * 24 * 60 * 60 * 1000).slice(0, 3);
    reminders = [...soon, ...reminders].sort((a, b) => a.start.localeCompare(b.start));
    if (!loading) render();
  }

  /* requests from investors that wait for the founder: a new interest, an offer, or confirming the investment */
  async function loadDealAlerts() {
    const me = AuthService.current()?.id;
    const waits = deal => deal.status === "interest" || (deal.status === "offer" && deal.offeredBy === "investor") || (deal.status === "agreed" && !deal.founderConfirmed);
    dealAlerts = (await Invest.myDeals().catch(() => [])).filter(deal => deal.founderId === me && waits(deal)).slice(0, 4);
    if (dealAlerts.length && !loading) render();
  }

  async function loadProjects() {
    loading = true;
    failure = "";
    render();
    if (!projectsPage) void loadReminders();
    if (!projectsPage) void loadDealAlerts();
    try {
      ideas = await DB.listIdeas();
      reqDone = await DB.checklistCounts("req").catch(() => ({}));
    } catch (error) {
      const needsSetup = ["PGRST200", "PGRST205", "42P01", "42703"].includes(error.code);
      failure = t(needsSetup ? "project.setupPending" : "project.loadError");
    } finally {
      loading = false;
      render();
    }
  }
  content.addEventListener("click", event => {
    if (event.target.closest("[data-retry-projects]") && !loading) void loadProjects();
  });
  void loadProjects();
}, { refreshScores: false });
