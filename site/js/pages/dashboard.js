W.boot(async function () {
  const { t, icon, esc, fmt, catByCode, catName, evaluate, badge } = W;
  const content = document.getElementById("content");
  const projectsPage = document.body.dataset.nav === "ideas";
  if (!projectsPage && location.hash === "#ideas") {
    location.replace("projects.html");
    return;
  }

  async function render() {
    const ideas = await DB.listIdeas();
    const statTile = (label, value, ic) => `<div class="stat"><div class="stat-label">${label}<span style="color:var(--emerald)">${icon(ic, 18)}</span></div><div class="stat-value ltr">${fmt(value)}</div></div>`;
    const ideaRow = i => {
      const c = catByCode(i.category), e = c ? evaluate(i.category) : null;
      return `<tr><td><b>${esc(i.name)}</b></td><td>${c ? esc(catName(c)) : "—"}</td>
        <td>${e && i.status === "done" ? `<b class="ltr">${Math.round(e.priority)}</b> ${badge(e.level === "high" ? "high" : e.level === "mid" ? "mid" : "low", t("analysis.level." + e.level))}` : "—"}</td>
        <td>${i.status === "done" ? badge("verified", t("dash.status.done")) : badge("unverified", t("dash.status.draft"))}</td>
        <td class="ltr">${esc((i.date || "").slice(0, 10))}</td>
        <td><a class="btn btn-outline btn-sm" href="${i.status === "done" ? `analysis.html?cat=${i.category}&idea=${encodeURIComponent(i.id)}` : `submit-idea.html?id=${i.id}`}">${t("common.view")}</a>${i.status === "done" ? ` <a class="btn btn-outline btn-sm" href="submit-idea.html?id=${encodeURIComponent(i.id)}">${t("common.edit")}</a>` : ""}</td></tr>`;
    };
    if (projectsPage) {
      const launched = ideas.filter(idea => idea.status === "launched").length;
      content.innerHTML = `
        <div class="page-head">
          <h1 style="font-size:1.6rem">${t("dash.myIdeas")}</h1>
          <a class="btn btn-primary" href="submit-idea.html">${icon("plus", 18)} ${t("dash.q1")}</a>
        </div>
        <div class="project-stats">
          ${statTile(t("dash.ideas"), ideas.length - launched, "bulb")}
          ${statTile(t("dash.launched"), launched, "chart")}
        </div>
        <section class="card" id="ideas" style="margin-bottom:18px">
          ${ideas.length ? `<div class="table-wrap"><table><thead><tr><th>${t("dash.th.idea")}</th><th>${t("common.category")}</th><th>${t("dash.th.score")}</th><th>${t("dash.th.status")}</th><th>${t("common.date")}</th><th>${t("dash.th.action")}</th></tr></thead><tbody>${ideas.map(ideaRow).join("")}</tbody></table></div>`
            : `<div class="empty"><p>${t("common.noIdea")}</p></div>`}
        </section>`;
      return;
    }

    const notifications = ideas.slice(0, 4).map(idea => {
      const completed = idea.status === "done";
      const href = completed ? "projects.html" : "submit-idea.html?id=" + encodeURIComponent(idea.id);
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
        <div><strong>${title}</strong>${category ? `<p class="muted">${esc(catName(category))}</p>` : ""}</div>
        <div>
          <div class="dashboard-project-status">
            <span>${t(completed ? "dash.alertDone" : "dash.status.draft")}</span>
            <span class="ltr">${fmt(completed ? 2 : 1)} / ${fmt(2)}</span>
          </div>
          <progress class="dashboard-project-meter" value="${completed ? 2 : 1}" max="2" aria-label="${esc(t("dash.ideaProgress"))}: ${title}"></progress>
        </div>
      </li>`;
    });
    const tasks = ideas.filter(idea => idea.status === "draft").slice(0, 4).map(idea =>
      `<li><a class="dashboard-alert" href="submit-idea.html?id=${encodeURIComponent(idea.id)}">
        <span class="dashboard-alert-icon" aria-hidden="true">${icon("doc", 17)}</span>
        <span><strong>${t("dash.finishAnalysis")}</strong><span class="muted">${esc(idea.name)}</span></span>
      </a></li>`
    );
    const hour = Number(new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Riyadh", hour: "numeric", hourCycle: "h23"
    }).format(new Date()));
    const greeting = t(hour < 12 ? "dash.goodMorning" : "dash.goodEvening");
    const name = (AuthService.current()?.name || "").trim();
    const heading = name ? t("dash.greetingWithName", { greeting, name }) : greeting;
    content.innerHTML = `
      <div class="page-head"><h1 style="font-size:1.6rem">${esc(heading)}</h1></div>

      <div class="dashboard-overview">
        <div class="stack">
          <section class="card" aria-labelledby="dashboard-projects-title">
            <div class="card-head dashboard-section-head">
              <h2 id="dashboard-projects-title">${t("dash.projectsProgress")}</h2>
              <a href="projects.html">${t("dash.viewProjects")}</a>
            </div>
            ${projectRows.length
              ? `<ul class="dashboard-alert-list dashboard-project-list">${projectRows.join("")}</ul>`
              : `<p class="muted dashboard-alert-empty">${t("common.noIdea")}</p>`}
          </section>
        </div>
        <div class="stack">
          <section class="card" aria-labelledby="dashboard-tasks-title">
            <h2 class="dashboard-section-title" id="dashboard-tasks-title">${t("dash.upcomingTasks")}</h2>
            ${tasks.length
              ? `<ul class="dashboard-alert-list">${tasks.join("")}</ul>`
              : `<p class="muted dashboard-alert-empty">${t("dash.noUpcomingTasks")}</p>`}
          </section>
          <aside class="card dashboard-notifications" aria-labelledby="dashboard-notifications-title">
            <h2 id="dashboard-notifications-title">${t("dash.alerts")}</h2>
            ${notifications.length
              ? `<ul class="dashboard-alert-list">${notifications.join("")}</ul>`
              : `<p class="muted dashboard-alert-empty">${t("dash.alertEmpty")}</p>`}
          </aside>
        </div>
      </div>`;
  }
  W.onLang(render);
  render();
});
