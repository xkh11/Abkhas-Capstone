W.boot(async function () {
  const { t, icon, esc, fmt, catByCode, catName, badge, dates } = W;
  const content = document.getElementById("content");
  const projectsPage = document.body.dataset.nav === "ideas";
  if (!projectsPage && location.hash === "#ideas") {
    location.replace("projects.html?v=projects-sidebar");
    return;
  }

  let ideas = [];
  let reminders = [];   // calendar events with «ذكرني» (calendar.html) and requirement bells (requirements.html)
  let loading = true;
  let failure = "";

  function render() {
    const emptyProjects = loading ? t("common.loading") : failure || t("common.noIdea");
    const retry = failure ? `<button type="button" class="btn btn-outline" data-retry-projects>${t("project.retry")}</button>` : "";
    const workspace = idea => "project-workspace.html?id=" + encodeURIComponent(idea.id);
    const resume = idea => idea.intake || idea.status === "in_progress"
      ? "submit-idea.html?id=" + encodeURIComponent(idea.id)
      : workspace(idea) + "&section=" + encodeURIComponent(idea.lastSection || "idea");
    const statTile = (label, value, ic) => `<div class="stat"><div class="stat-label">${label}<span style="color:var(--emerald)">${icon(ic, 18)}</span></div><div class="stat-value ltr">${fmt(value)}</div></div>`;
    const ideaRow = idea => {
      const category = catByCode(idea.category);
      return `<li><article class="card">
        <div><h2><a href="${idea.intake ? resume(idea) : workspace(idea)}">${esc(idea.name)}</a></h2>
          <p class="muted">${category ? esc(catName(category)) : "—"} · <span dir="ltr">${esc((idea.date || "").slice(0, 10))}</span></p>
          ${Number.isFinite(idea.score) ? `<p>${t("dash.th.score")} · ${fmt(idea.score)}</p>` : ""}
          ${idea.status === "in_progress" ? badge("unverified", t("dash.status.draft")) : badge("verified", t("dash.status.done"))}
        </div>
        <a class="btn btn-outline" href="${resume(idea)}">التفاصيل</a>
      </article></li>`;
    };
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
        <section id="ideas">
          ${ideas.length ? `<ul class="workspace-list">${ideas.map(ideaRow).join("")}</ul>`
            : `<div class="card empty" role="status"><p>${esc(emptyProjects)}</p>${retry}</div>`}
        </section>`;
      return;
    }

    const notifications = ideas.slice(0, 4).map(idea => {
      const completed = idea.status === "done";
      const href = resume(idea);
      const state = completed ? "dash.alertDone" : "dash.alertDraft";
      return `<li><a class="dashboard-alert" href="${href}">
        <span class="dashboard-alert-icon" aria-hidden="true">${icon(completed ? "check" : "doc", 17)}</span>
        <span><strong>${esc(t(state))}</strong><span class="muted">${esc(idea.name)}</span></span>
      </a></li>`;
    });
    const projectRows = ideas.slice(0, 4).map(idea => {
      const completed = idea.status === "done";
      const category = catByCode(idea.category);
      const title = esc(idea.name);
      return `<li class="dashboard-project">
        <div><strong><a href="${idea.intake ? resume(idea) : workspace(idea)}">${title}</a></strong>${category ? `<p class="muted">${esc(catName(category))}</p>` : ""}</div>
        <div>
          <div class="dashboard-project-status">
            <span>${t(completed ? "dash.alertDone" : "dash.status.draft")}</span>
            <span class="ltr">${fmt(completed ? 2 : 1)} / ${fmt(2)}</span>
          </div>
          <progress class="dashboard-project-meter" value="${completed ? 2 : 1}" max="2" aria-label="${esc(t("dash.ideaProgress"))}: ${title}"></progress>
        </div>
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
      reminders = list.filter(event => event.remind &&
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

  async function loadProjects() {
    loading = true;
    failure = "";
    render();
    if (!projectsPage) void loadReminders();
    try {
      ideas = await DB.listIdeas();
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
