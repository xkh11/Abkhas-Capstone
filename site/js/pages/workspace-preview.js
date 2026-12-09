W.boot(async function () {
  const { t, esc, qs, catByCode, catName, L } = W;
  const content = document.getElementById("content");
  const page = document.body.dataset.preview;
  const say = (ar, en) => L({ ar, en });
  const pending = () => say("هذا الإجراء بانتظار الربط بالباك إند.", "This action is awaiting backend integration.");
  const heading = (title, back = "index.html", label = say("الصفحة الرئيسية", "Home")) =>
    `<header class="page-head"><h1>${esc(title)}</h1><a class="btn btn-outline" href="${back}">${esc(label)}</a></header>`;
  const pill = (href, label, selected) =>
    `<a class="btn btn-outline" href="${href}"${selected ? ' aria-current="page"' : ""}>${esc(label)}</a>`;

  async function project() {
    const idea = qs("id") ? await DB.getIdea(qs("id")) : null;
    const projectList = t("dash.myIdeas");
    if (!idea) return heading(say("مساحة المشروع", "Project workspace"), "projects.html?v=projects-sidebar", projectList) +
      `<div class="card"><p>${t("common.noIdea")}</p></div>`;
    const id = encodeURIComponent(idea.id);
    const root = "project-workspace.html?id=" + id;
    const category = catByCode(idea.category);
    const params = "cat=" + encodeURIComponent(idea.category || "") + "&idea=" + id;
    const sections = [
      ["idea", say("الفكرة", "Idea"), idea.desc],
      ["problem", say("المشكلة", "Problem"), idea.problem],
      ["customer", say("العميل المستهدف", "Target customer"),
        Array.isArray(idea.customers) ? idea.customers.map(key => t("idea.cust." + key)).join(say("، ", ", ")) : idea.customers],
      ["mvp", say("المنتج الأولي (MVP)", "Minimum viable product (MVP)"), idea.features],
      ["roadmap", say("خارطة الطريق", "Roadmap")]
    ];
    const current = sections.find(([key]) => key === qs("section")) || sections[0];
    if (idea.lastSection !== current[0]) {
      try { await DB.setProjectSection(idea.id, current[0]); }
      catch { W.toast(t("project.saveError"), "err"); }
    }
    return heading(idea.name || say("مساحة المشروع", "Project workspace"), "projects.html?v=projects-sidebar", projectList) +
      `<nav class="workspace-tabs" aria-label="${esc(say("أقسام المشروع", "Project sections"))}">
        ${sections.map(([key, label]) => pill(root + "&section=" + key, label, key === current[0])).join("")}
      </nav>
      <div class="form-grid">
        <section class="card">
          <h2>${esc(current[1])}</h2>
          ${category ? `<p class="muted">${esc(catName(category))}</p>` : ""}
          ${current[0] === "roadmap" && category ? `<a class="btn btn-outline" href="roadmap.html?${params}">${esc(current[1])}</a>` :
            `<dl class="workspace-details"><dt>${esc(say("بيانات المشروع", "Project details"))}</dt><dd>${esc(current[2] || say("لم يُحدّد بعد.", "Not defined yet."))}</dd></dl>`}
          <div class="workspace-tabs">
            <a class="btn btn-outline" href="submit-idea.html?id=${id}">${t("common.edit")}</a>
            ${category ? `<a class="btn btn-outline" href="analysis.html?${params}">${esc(say("عرض التحليل", "View analysis"))}</a>
              <a class="btn btn-outline" href="requirements.html?${params}">${t("side.requirements")}</a>` : ""}
          </div>
        </section>
        <section class="card">
          <h2>${esc(say("مقترحات حُرّ", "Hurr’s suggestions"))}</h2>
          <p class="muted">${esc(pending())}</p>
          <div class="workspace-tabs">
            <button type="button" class="btn btn-outline" disabled>${esc(say("اطلب مقترحًا", "Request a suggestion"))}</button>
            <button type="button" class="btn btn-primary" disabled>${esc(say("أكّد الخطوة", "Confirm this step"))}</button>
          </div>
        </section>
      </div>`;
  }

  const views = { project };
  let renderId = 0;
  async function render() {
    const id = ++renderId;
    const html = await views[page]();
    if (id === renderId) content.innerHTML = html;
  }
  W.onLang(render);
  await render();
});
