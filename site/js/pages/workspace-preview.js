W.boot(function () {
  const { t, esc, qs, catByCode, catName, cats, L } = W;
  const content = document.getElementById("content");
  const page = document.body.dataset.preview;
  const say = (ar, en) => L({ ar, en });
  const pending = () => say("هذا الإجراء بانتظار الربط بالباك إند.", "This action is awaiting backend integration.");
  const heading = (title, back = "index.html", label = say("الصفحة الرئيسية", "Home")) =>
    `<header class="page-head"><h1>${esc(title)}</h1><a class="btn btn-outline" href="${back}">${esc(label)}</a></header>`;
  const pill = (href, label, selected) =>
    `<a class="btn btn-outline" href="${href}"${selected ? ' aria-current="page"' : ""}>${esc(label)}</a>`;

  async function project() {
    const idea = (await DB.listIdeas()).find(item => String(item.id) === qs("id"));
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
    Store.set("projectSection_" + idea.id, current[0]);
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
            ${category ? `<a class="btn btn-outline" href="analysis.html?${params}">${esc(say("عرض التحليل", "View analysis"))}</a>` : ""}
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

  function opportunities() {
    const options = cats.map(category => `<option value="${esc(category.code)}">${esc(catName(category))}</option>`).join("");
    const chips = [
      say("تطوير البرمجيات", "Software development"), say("تحليل البيانات", "Data analysis"),
      say("تصميم المنتجات", "Product design"), say("التسويق", "Marketing"), say("إدارة المشاريع", "Project management")
    ];
    return heading(say("اكتشاف الفرص", "Discover opportunities"), "dashboard.html", say("صفحتي", "My workspace")) +
      `<div class="form-grid">
        <section class="card">
          <h2>${esc(say("ملف المؤسس", "Founder profile"))}</h2>
          <fieldset class="form-section"><legend>${esc(say("مهاراتك", "Your skills"))}</legend>
            <div class="chips">${chips.map(skill => `<label class="check"><input type="checkbox"> ${esc(skill)}</label>`).join("")}</div>
          </fieldset>
          <div class="field"><label for="founder-experience">${esc(say("مجالات خبرتك", "Your experience"))}</label><select id="founder-experience" class="select" multiple>${options}</select></div>
          <div class="field"><label for="founder-interests">${esc(say("مجالات اهتمامك", "Your interests"))}</label><select id="founder-interests" class="select" multiple>${options}</select></div>
          <div class="form-grid">
            <div class="field"><label for="founder-budget">${t("profile.capital")}</label><input id="founder-budget" class="input" type="number" min="0"></div>
            <div class="field"><label for="founder-hours">${t("profile.hours")}</label><input id="founder-hours" class="input" type="number" min="1" max="80"></div>
          </div>
        </section>
        <section class="card">
          <h2>${esc(say("الفرص المقترحة لك", "Recommended opportunities"))}</h2>
          <p class="muted">${esc(say("سيظهر هنا ترتيب الفرص حسب خبرتك ومهاراتك واهتماماتك بعد الربط.", "Your ranked matches will appear here after the recommendation service is connected."))}</p>
          <div class="workspace-tabs">
            <button class="btn btn-primary" type="button" disabled>${esc(say("رتّب الفرص", "Rank opportunities"))}</button>
            <button class="btn btn-outline" type="button" disabled>${esc(say("احفظ القائمة", "Save list"))}</button>
          </div>
          <a href="market.html">${esc(say("تصفّح فرص السوق الحالية", "Browse existing market opportunities"))}</a>
        </section>
      </div>`;
  }

  async function account() {
    const settings = qs("tab") === "settings";
    const user = AuthService.current() || {};
    const saved = settings ? [] : (await DB.listSaved()).map(catByCode).filter(Boolean);
    return heading(say("خيارات الحساب", "Account options"), "founder-profile.html", t("accountProfile.title")) +
      `<nav class="workspace-tabs" aria-label="${esc(say("تبويبات الحساب", "Account tabs"))}">
        ${pill("founder-profile.html", t("accountProfile.title"), false)}
        ${pill("account-options.html", say("التوصيات المحفوظة", "Saved recommendations"), !settings)}
        ${pill("account-options.html?tab=settings", say("إدارة الحساب", "Manage account"), settings)}
      </nav>
      ${settings ? `<div class="form-grid">
        <section class="card">
          <h2>${t("settings.personal")}</h2>
          <div class="field"><label for="account-name">${t("auth.name")}</label><input class="input" id="account-name" value="${esc(user.name || "")}" readonly></div>
          <div class="field"><label for="account-address">${esc(say("طريقة المخاطبة", "Preferred form of address"))}</label>
            <select class="select" id="account-address" disabled>
              <option>${t("common.none")}</option><option>${esc(say("بصيغة المذكّر", "Masculine"))}</option><option>${esc(say("بصيغة المؤنّث", "Feminine"))}</option>
            </select>
          </div>
          <button class="btn btn-primary" type="button" disabled>${t("common.save")}</button>
          <p class="muted">${esc(pending())}</p>
        </section>
        <section class="card">
          <h2>${esc(say("حذف الحساب", "Delete account"))}</h2>
          <p class="muted">${esc(pending())}</p>
          <button class="btn btn-outline" type="button" disabled>${esc(say("حذف الحساب", "Delete account"))}</button>
        </section>
      </div>` : `<section class="card">
        <h2>${esc(say("التوصيات المحفوظة", "Saved recommendations"))}</h2>
        <p class="muted">${esc(say("حفظ قوائم التوصيات في الحساب بانتظار الربط. أدناه فرص السوق المحفوظة في هذا المتصفح.", "Account-synced recommendation lists are pending. Market opportunities saved in this browser are shown below."))}</p>
        ${saved.length ? `<ul>${saved.map(category => `<li>${esc(catName(category))}</li>`).join("")}</ul>` : `<p>${t("common.none")}</p>`}
        <a href="opportunities.html">${esc(say("اكتشف الفرص", "Discover opportunities"))}</a>
      </section>`}`;
  }

  const views = { project, opportunities, account };
  let renderId = 0;
  async function render() {
    const id = ++renderId;
    const html = await views[page]();
    if (id === renderId) content.innerHTML = html;
  }
  W.onLang(render);
  render();
});
