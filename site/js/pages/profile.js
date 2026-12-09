W.boot(async function () {
  const { t, esc, fmt, cats, catName, catByCode, toast } = W;
  const content = document.getElementById("content");
  // the recommender's skill names (GET /api/skills); /api/recommend rejects any other value
  const SKILLS = ["تطوير ويب", "تطوير جوال", "هندسة بيانات", "تحليل بيانات", "ذكاء اصطناعي", "أمن سيبراني", "تصميم",
    "مبيعات", "محاسبة", "موارد بشرية", "مشتريات", "قانون", "تعليم", "دعم فني"];
  const empty = { skills: [], experience: [], interests: [], capital: null, hours: null };

  let profile = empty;
  let profileError = "";
  try {
    profile = { ...empty, ...(await DB.getProfile()) };
  } catch {
    profileError = "تعذّر تحميل ملف المؤسس. تقدر تعبّيه وتحفظه من جديد.";
  }
  let suggestions = null;

  const chips = (name, items, selected) => `<div class="chips">${items.map(([value, label]) =>
    `<label class="chip"><input type="checkbox" name="${name}" value="${esc(value)}" ${selected.includes(value) ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}</div>`;

  function suggestionsHtml() {
    if (!suggestions) return "";
    if (suggestions.error) return `<p class="muted" role="status">${esc(suggestions.error)}</p>`;
    return `<ol class="profile-suggestions">${suggestions.list.map(row => {
      const category = catByCode(row.code);
      return `<li><div><strong>${esc(category ? catName(category) : row.category)}</strong>
          <span class="small muted">مدى مناسبته لك <bdi>${fmt(Math.round(row.fit))} / 100</bdi> · أولوية التوطين <bdi>${fmt(Math.round(row.priority))} / 100</bdi></span></div>
        <a class="btn btn-outline btn-sm" href="submit-idea.html?cat=${encodeURIComponent(row.code)}">${t("market.open")}</a></li>`;
    }).join("")}</ol>`;
  }

  function render() {
    const user = AuthService.current() || {};
    const canChangePassword = AuthService.mode() === "live";
    const categories = cats.map(category => [category.code, catName(category)]);
    content.innerHTML = `
      <div class="page-head"><h1>${t("accountProfile.title")}</h1></div>

      <section class="card profile-card">
        <h2>${t("settings.personal")}</h2>
        <div class="profile-fields">
          <div class="field"><label for="profile-name">${t("auth.name")}</label>
            <input class="input" id="profile-name" value="${esc(user.name || "")}" readonly></div>
          <div class="field"><label for="profile-email">${t("auth.email")}</label>
            <input class="input ltr" id="profile-email" type="email" value="${esc(user.email || "")}" readonly></div>
          <div>
            <div class="field">
              <span class="label">${t("settings.password")}</span>
              <div class="input" aria-hidden="true">••••••••</div>
            </div>
            <button class="btn btn-outline" type="button" id="change-password" aria-controls="password-panel" aria-expanded="false">${t("accountProfile.change")}</button>
            <div id="password-panel" hidden style="margin-block-start:14px">
            ${canChangePassword ? `
              <form id="password-form">
                <div class="field"><label for="current-password">${t("settings.current")}</label>
                  <input class="input" id="current-password" type="password" autocomplete="current-password" required></div>
                <div class="field"><label for="new-password">${t("settings.new")}</label>
                  <input class="input" id="new-password" type="password" autocomplete="new-password" minlength="8" required></div>
                <button class="btn btn-primary" type="submit">${t("common.save")}</button>
                <p role="status"></p>
              </form>` : `<p class="muted">${t("settings.pwNote")}</p>`}
            </div>
          </div>
          <fieldset class="field profile-gender">
            <legend class="label">${t("auth.gender")}</legend>
            <div class="profile-radios">${["male", "female"].map(value =>
              `<label class="check"><input type="radio" name="gender" value="${value}" ${user.gender === value ? "checked" : ""}> ${t("auth.gender." + value)}</label>`).join("")}</div>
          </fieldset>
        </div>
      </section>

      <section class="card profile-card">
        <h2>ملف المؤسس</h2>
        <p class="muted">جاوب عن مهاراتك ومجالاتك، ونرتّب لك الفرص اللي تناسبك.</p>
        ${profileError ? `<p class="muted" role="status">${esc(profileError)}</p>` : ""}
        <form id="founder-form" class="stack">
          <fieldset class="profile-group"><legend>مهاراتك</legend>${chips("skills", SKILLS.map(skill => [skill, skill]), profile.skills)}</fieldset>
          <fieldset class="profile-group"><legend>مجالات خبرتك</legend>
            <p class="small muted">المجالات اللي اشتغلت فيها قبل.</p>${chips("experience", categories, profile.experience)}</fieldset>
          <fieldset class="profile-group"><legend>مجالات اهتمامك</legend>
            <p class="small muted">المجالات اللي تبي تبني فيها مشروعك.</p>${chips("interests", categories, profile.interests)}</fieldset>
          <div class="profile-fields">
            <div class="field"><label for="founder-capital">رأس المال المتوفر (ريال)</label>
              <input class="input ltr" id="founder-capital" name="capital" type="number" min="0" step="1000" inputmode="numeric" value="${profile.capital ?? ""}"></div>
            <div class="field"><label for="founder-hours">ساعات العمل الأسبوعية</label>
              <input class="input ltr" id="founder-hours" name="hours" type="number" min="1" max="80" inputmode="numeric" value="${profile.hours ?? ""}"></div>
          </div>
          <div class="row"><button class="btn btn-primary" type="submit">احفظ ورتّب الفرص</button>
            <p class="muted" role="status" id="founder-status"></p></div>
        </form>
        <div id="founder-suggestions">${suggestionsHtml()}</div>
      </section>

      <section class="card profile-card profile-danger">
        <h2>حذف الحساب</h2>
        <p class="muted">يحذف حسابك وكل مشاريعك وتقدّمك فيها نهائيًا.</p>
        <button class="btn btn-delete" type="button" id="delete-account">حذف الحساب</button>
      </section>

      <dialog class="profile-dialog" id="delete-dialog" aria-labelledby="delete-title">
        <form method="dialog">
          <h2 id="delete-title">هل أنت متأكد؟</h2>
          <p>حذف حسابك راح يحذف كل مشاريعك وتقدّمك فيها، وما تقدر ترجعها.</p>
          <p class="small" role="status" id="delete-status"></p>
          <div class="row">
            <button class="btn btn-delete" type="button" id="confirm-delete">متأكد، احذف حسابي</button>
            <button class="btn btn-outline" value="cancel" autofocus>إلغاء</button>
          </div>
        </form>
      </dialog>`;

    bindPassword();
    bindGender();
    bindFounder();
    bindDelete();
  }

  function bindPassword() {
    const panel = content.querySelector("#password-panel");
    const toggle = content.querySelector("#change-password");
    const form = content.querySelector("#password-form");
    toggle.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      toggle.setAttribute("aria-expanded", String(!panel.hidden));
      if (panel.hidden) form?.reset();
      else form?.querySelector("#current-password").focus();
    });
    form?.addEventListener("submit", async event => {
      event.preventDefault();
      const button = form.querySelector('[type="submit"]');
      const status = form.querySelector('[role="status"]');
      button.disabled = true;
      status.textContent = "";
      try {
        const changed = await AuthService.changePassword(form.querySelector("#current-password").value, form.querySelector("#new-password").value);
        if (changed) form.reset();
        status.textContent = t(changed ? "accountProfile.changed" : "accountProfile.error");
      } catch {
        status.textContent = t("accountProfile.error");
      } finally {
        button.disabled = false;
      }
    });
  }

  function bindGender() {
    content.querySelectorAll('[name="gender"]').forEach(radio => radio.addEventListener("change", async () => {
      try {
        await AuthService.updateGender(radio.value);
        toast(t("common.saved"));
      } catch {
        toast("تعذّر حفظ الجنس. حاول مرة ثانية.", "err");
      }
    }));
  }

  function bindFounder() {
    const form = content.querySelector("#founder-form");
    const status = content.querySelector("#founder-status");
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const values = name => [...form.querySelectorAll(`[name="${name}"]:checked`)].map(input => input.value);
      const number = input => (input.value === "" ? null : input.valueAsNumber);
      const capital = number(form.elements.capital);
      const hours = number(form.elements.hours);
      if ((capital !== null && capital < 0) || (hours !== null && (hours < 1 || hours > 80))) {
        status.textContent = "رأس المال لازم يكون رقم موجب، والساعات من 1 إلى 80.";
        return;
      }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      status.textContent = "جارٍ الحفظ…";
      try {
        profile = await DB.saveProfile({ skills: values("skills"), experience: values("experience"), interests: values("interests"), capital, hours });
        status.textContent = "تم حفظ ملفك.";
      } catch {
        status.textContent = "تعذّر حفظ ملفك. حاول مرة ثانية.";
        button.disabled = false;
        return;
      }
      // rank the categories for this founder (members/member03/recommender.py through the backend)
      const response = await API.recommend({
        skills: profile.skills, experience: profile.experience, interests: profile.interests,
        capital_sar: Math.round(profile.capital ?? 100000), hours_per_week: Math.round(profile.hours ?? 20)
      });
      suggestions = Array.isArray(response.data)
        ? { list: [...response.data].sort((a, b) => b.total - a.total).slice(0, 5) }
        : { error: "ترتيب الفرص يحتاج السيرفر. ملفك محفوظ، وتقدر تتصفح فرص السوق من القائمة." };
      content.querySelector("#founder-suggestions").innerHTML =
        `<h3>الفرص المقترحة لك</h3>${suggestionsHtml()}`;
      button.disabled = false;
    });
  }

  function bindDelete() {
    const dialog = content.querySelector("#delete-dialog");
    const status = content.querySelector("#delete-status");
    content.querySelector("#delete-account").addEventListener("click", () => {
      status.textContent = "";
      dialog.showModal();
    });
    content.querySelector("#confirm-delete").addEventListener("click", async event => {
      const button = event.currentTarget;
      button.disabled = true;
      status.textContent = "جارٍ حذف الحساب…";
      try {
        await AuthService.deleteAccount();
        location.replace("index.html");
      } catch {
        status.textContent = "تعذّر حذف الحساب. حاول مرة ثانية.";
        button.disabled = false;
      }
    });
  }

  W.onLang(render);
  render();
});
