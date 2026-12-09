W.boot(async function () {
  const { t, esc, fmt, cats, catName, catByCode, toast } = W;
  const content = document.getElementById("content");
  // the recommender's skill names (GET /api/skills); /api/recommend rejects any other value
  const SKILLS = ["تطوير ويب", "تطوير جوال", "هندسة بيانات", "تحليل بيانات", "ذكاء اصطناعي", "أمن سيبراني", "تصميم",
    "مبيعات", "محاسبة", "موارد بشرية", "مشتريات", "قانون", "تعليم", "دعم فني"];
  const empty = { skills: [], experience: [], interests: [], capital: null, hours: null };

  const SETUP = "ملف المؤسس يحتاج تفعيل في قاعدة البيانات: شغّل supabase/004_founder_profile_and_account.sql في Supabase.";
  const needsSetup = error => ["PGRST205", "42P01"].includes(error?.code);
  let profile = empty;
  let profileError = "";
  let saved = false;           // a founder profile exists: shown as a summary with a pencil, the form opens to change it
  // an investor (an individual) has an investor profile instead: fields of interest, ticket size, city and a short bio
  const investor = W.isInvestor();
  const emptyInvestor = { interests: [], ticketMin: null, ticketMax: null, city: "", bio: "" };
  let investorProfile = emptyInvestor;
  if (investor) {
    try {
      const stored = await Invest.getProfile();
      investorProfile = { ...emptyInvestor, ...stored };
      saved = Boolean(stored);
    } catch (error) {
      profileError = Deals.needsSetup(error) ? Deals.SETUP : "تعذّر تحميل ملف المستثمر. تقدر تعبّيه وتحفظه من جديد.";
    }
  } else {
    try {
      const stored = await DB.getProfile();
      profile = { ...empty, ...stored };
      saved = Boolean(stored);
    } catch (error) {
      profileError = needsSetup(error) ? SETUP : "تعذّر تحميل ملف المؤسس. تقدر تعبّيه وتحفظه من جديد.";
    }
  }
  let editingFounder = !saved;
  const isField = value => Boolean(catByCode(value));
  // a field the founder wrote under «أخرى» is kept as its text, next to the category codes
  const otherOf = list => list.filter(value => !isField(value));
  // a field added under «أخرى»: a ticked chip like the others; untick it to remove it
  const customChip = name => value => `<label class="chip chip-custom"><input type="checkbox" name="${name}" value="${esc(value)}" checked><span>${esc(value)}</span></label>`;
  let suggestions = null;
  let editing = false;        // the pencil opened the personal details form
  let photo = undefined;      // in the form: a new photo (Blob), null to remove it, undefined to keep it

  /* a square photo, at most 256×256 JPEG, cropped from the middle of the picked image */
  async function squarePhoto(file) {
    const url = URL.createObjectURL(file);
    try {
      const image = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = url;
      });
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const size = Math.min(256, side);
      const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size });
      canvas.getContext("2d").drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, size, size);
      return await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.86));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const initial = user => (user.firstName || user.name || user.email || "?").trim().charAt(0).toUpperCase();
  const avatarHtml = (user, src) => `<span class="profile-avatar" aria-hidden="true">${src ? `<img src="${esc(src)}" alt="">` : esc(initial(user))}</span>`;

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
    const categories = cats.map(category => [category.code, catName(category)]);
    content.innerHTML = `
      <div class="page-head"><h1>${t("accountProfile.title")}</h1></div>

      ${editing ? editHtml(user) : personalHtml(user)}

      ${investor ? investorHtml(categories) : founderHtml(categories)}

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

    bindPersonal();
    bindPassword();
    if (investor) bindInvestor(); else bindFounder();
    bindDelete();
  }

  /* Personal details: photo (or the name's first letter), name, email and gender, with a pencil to edit */
  function personalHtml(user) {
    const canChangePassword = AuthService.mode() === "live";
    const [first, ...rest] = String(user.name || "").split(" ");
    return `<section class="card profile-card" aria-labelledby="personal-title">
        <div class="profile-head">
          ${avatarHtml(user, user.avatar)}
          <div class="profile-who"><h2 id="personal-title">${esc(user.name || "—")}</h2>
            <p class="muted profile-email"><bdi dir="ltr">${esc(user.email || "")}</bdi></p></div>
          <button class="icon-btn profile-edit" type="button" data-edit aria-label="تعديل بياناتك وصورتك" title="تعديل">${W.icon("edit", 18)}</button>
        </div>
        <dl class="profile-facts">
          <div><dt>${t("auth.name")}</dt><dd>${esc(user.firstName || first || "—")} ${esc(user.lastName || rest.join(" "))}</dd></div>
          <div><dt>${t("auth.email")}</dt><dd><bdi dir="ltr">${esc(user.email || "—")}</bdi></dd></div>
          ${["male", "female"].includes(user.gender) ? `<div><dt>${t("auth.gender")}</dt><dd>${t("auth.gender." + user.gender)}</dd></div>` : ""}
        </dl>
        <div class="profile-password">
          <div class="row-between"><span class="label">${t("settings.password")}</span>
            <button class="btn btn-outline btn-sm" type="button" id="change-password" aria-controls="password-panel" aria-expanded="false">${t("accountProfile.change")}</button></div>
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
      </section>`;
  }

  function editHtml(user) {
    const [first, ...rest] = String(user.name || "").split(" ");
    const shown = photo === undefined ? user.avatar : photo ? URL.createObjectURL(photo) : null;
    return `<section class="card profile-card" aria-labelledby="personal-title">
        <h2 id="personal-title">تعديل بياناتك</h2>
        <form id="personal-form" class="stack" novalidate>
          <div class="profile-photo">
            ${avatarHtml(user, shown)}
            <div class="row">
              <label class="btn btn-outline btn-sm" for="profile-photo">${W.icon("plus", 16)} ${shown ? "تغيير الصورة" : "إضافة صورة"}</label>
              <input class="sr-only" id="profile-photo" type="file" accept="image/jpeg,image/png,image/webp">
              ${shown ? `<button class="btn btn-ghost btn-sm" type="button" data-remove-photo>إزالة الصورة</button>` : ""}
            </div>
          </div>
          <div class="profile-fields">
            <div class="field"><label for="profile-first">الاسم الأول</label>
              <input class="input" id="profile-first" name="firstName" maxlength="40" required autocomplete="given-name" value="${esc(user.firstName || first || "")}">
              <span class="error-text">اكتب اسمك الأول.</span></div>
            <div class="field"><label for="profile-last">اسم العائلة</label>
              <input class="input" id="profile-last" name="lastName" maxlength="40" autocomplete="family-name" value="${esc(user.lastName || rest.join(" "))}"></div>
            <div class="field" style="grid-column:1 / -1"><label for="profile-email">${t("auth.email")}</label>
              <input class="input ltr" id="profile-email" type="email" value="${esc(user.email || "")}" readonly aria-readonly="true" aria-describedby="profile-email-note">
              <span class="small muted" id="profile-email-note">الإيميل ما يتغيّر، لأنه هو اللي تدخل فيه حسابك.</span></div>
          </div>
          <div class="row">
            <button class="btn btn-primary" type="submit">${t("common.save")}</button>
            <button class="btn btn-ghost" type="button" data-cancel-edit>إلغاء</button>
          </div>
        </form>
      </section>`;
  }

  function bindPersonal() {
    content.querySelector("[data-edit]")?.addEventListener("click", () => {
      editing = true;
      photo = undefined;
      render();
      content.querySelector("#profile-first").focus();
    });
    const form = content.querySelector("#personal-form");
    if (!form) return;
    const close = () => {
      editing = false;
      photo = undefined;
      render();
      content.querySelector("[data-edit]")?.focus();
    };
    content.querySelector("[data-cancel-edit]").addEventListener("click", close);
    const keep = () => ({ firstName: form.elements.firstName.value, lastName: form.elements.lastName.value });
    const restore = values => Object.entries(values).forEach(([name, value]) => { content.querySelector(`#personal-form [name="${name}"]`).value = value; });
    content.querySelector("#profile-photo").addEventListener("change", async event => {
      const file = event.target.files[0];
      if (!file) return;
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { toast("اختر صورة JPG أو PNG أو WebP.", "err"); return; }
      const values = keep();
      try { photo = await squarePhoto(file); } catch { toast("تعذّر فتح الصورة. جرّب صورة ثانية.", "err"); return; }
      render();
      restore(values);
    });
    content.querySelector("[data-remove-photo]")?.addEventListener("click", () => {
      const values = keep();
      photo = null;
      render();
      restore(values);
    });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const first = form.elements.firstName;
      first.closest(".field").classList.toggle("invalid", !first.value.trim());
      if (!first.value.trim()) { first.focus(); return; }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      button.textContent = "جارٍ الحفظ…";
      try {
        if (photo) await AuthService.setAvatar(photo);
        else if (photo === null) await AuthService.removeAvatar();
        await AuthService.updateProfile({ firstName: first.value.trim(), lastName: form.elements.lastName.value.trim() });
        toast(t("common.saved"));
        location.reload();   // the header shows the new name and photo too
      } catch (error) {
        button.disabled = false;
        button.textContent = t("common.save");
        toast(/bucket|not found/i.test(error?.message || "") ? "رفع الصور يحتاج تفعيل: شغّل supabase/011_avatars.sql في Supabase."
          : "تعذّر حفظ بياناتك. حاول مرة ثانية.", "err");
      }
    });
  }

  function bindPassword() {
    const panel = content.querySelector("#password-panel");
    const toggle = content.querySelector("#change-password");
    const form = content.querySelector("#password-form");
    if (!toggle) return;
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

  /* a list of the 16 fields as chips, with «أخرى» to add a field by its name */
  const fieldGroup = (source, categories, name, legend, hint) => {
    const other = otherOf(source[name]);
    return `<fieldset class="profile-group"><legend>${legend}</legend>
        <p class="small muted">${hint}</p>
        <div class="chips" data-chips="${name}">${categories.map(([value, label]) =>
          `<label class="chip"><input type="checkbox" name="${name}" value="${esc(value)}" ${source[name].includes(value) ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}
          ${other.map(customChip(name)).join("")}
          <label class="chip"><input type="checkbox" data-other="${name}"><span>${W.icon("plus", 14)} أخرى</span></label></div>
        <div class="field profile-other" id="${name}-other" hidden>
          <label for="${name}-other-input">اكتب المجال واضغط «إضافة»</label>
          <div class="profile-other-row">
            <input class="input" id="${name}-other-input" maxlength="60" placeholder="مثال: التقنية الزراعية" autocomplete="off">
            <button class="btn btn-outline" type="button" data-add-other="${name}">${W.icon("plus", 16)} إضافة</button>
          </div>
          <span class="error-text">اكتب اسم المجال قبل «إضافة».</span>
        </div>
      </fieldset>`;
  };

  /* «أخرى»: shows the input; «إضافة» (or Enter) adds the typed field as a ticked chip. Returns addOther(name). */
  function bindOthers(form, names) {
    form.querySelectorAll("[data-other]").forEach(box => box.addEventListener("change", () => {
      const panel = form.querySelector(`#${box.dataset.other}-other`);
      panel.hidden = !box.checked;
      if (box.checked) panel.querySelector("input").focus();
      else panel.classList.remove("invalid");
    }));
    // «إضافة» (or Enter) puts the typed field in the list as a ticked chip, before «أخرى»
    const addOther = name => {
      const input = form.querySelector(`#${name}-other-input`);
      const panel = input.closest(".field");
      const value = input.value.trim();
      panel.classList.toggle("invalid", !value);
      if (!value) { input.focus(); return false; }
      const list = form.querySelector(`[data-chips="${name}"]`);
      const existing = [...list.querySelectorAll(`[name="${name}"]`)].find(box => box.value === value ||
        box.closest(".chip").textContent.trim() === value);
      if (existing) existing.checked = true;
      else list.querySelector("[data-other]").closest(".chip").insertAdjacentHTML("beforebegin", customChip(name)(value));
      input.value = "";
      input.focus();
      return true;
    };
    form.querySelectorAll("[data-add-other]").forEach(button => button.addEventListener("click", () => addOther(button.dataset.addOther)));
    names.forEach(name => form.querySelector(`#${name}-other-input`).addEventListener("keydown", event => {
      if (event.key === "Enter") { event.preventDefault(); addOther(name); }
    }));
    // unticking a field added under «أخرى» removes it from the list
    form.addEventListener("change", event => {
      if (event.target.closest(".chip-custom") && !event.target.checked) event.target.closest(".chip-custom").remove();
    });
    return addOther;
  }

  // Arabic digits, separators and «ريال» are accepted: «٢٢» or «50,000 ريال» become 22 and 50000
  const toNumber = value => {
    const text = String(value).replace(/[٠-٩]/g, digit => "٠١٢٣٤٥٦٧٨٩".indexOf(digit)).replace(/[,،٬\s]|ريال|ر\.س|ساعات|ساعة/g, "");
    return text === "" ? null : /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
  };

  /* Founder profile: a summary with a pencil once saved; the form to fill it or change it */
  function founderHtml(categories) {
    const head = `<div class="profile-section-head"><div><h2 id="founder-title">ملف المؤسس</h2>
        <p class="muted">جاوب عن مهاراتك ومجالاتك، ونرتّب لك الفرص اللي تناسبك.</p></div>
        ${saved && !editingFounder ? `<button class="icon-btn profile-edit" type="button" data-edit-founder aria-label="تعديل ملف المؤسس" title="تعديل">${W.icon("edit", 18)}</button>` : ""}</div>`;
    const error = profileError ? `<p class="profile-error" role="alert">${esc(profileError)}</p>` : "";
    if (saved && !editingFounder) {
      const names = list => list.map(value => isField(value) ? catName(catByCode(value)) : value);
      const tags = list => list.length ? `<div class="chips">${list.map(item => `<span class="chip chip-static">${esc(item)}</span>`).join("")}</div>` : `<p class="muted">—</p>`;
      return `<section class="card profile-card" aria-labelledby="founder-title">${head}${error}
          <dl class="profile-summary">
            <div><dt>مهاراتك</dt><dd>${tags(profile.skills)}</dd></div>
            <div><dt>مجالات خبرتك</dt><dd>${tags(names(profile.experience))}</dd></div>
            <div><dt>مجالات اهتمامك</dt><dd>${tags(names(profile.interests))}</dd></div>
            <div class="profile-summary-pair">
              <div><dt>رأس المال المتوفر</dt><dd>${profile.capital === null ? "—" : `${fmt(profile.capital)} ريال`}</dd></div>
              <div><dt>ساعات العمل الأسبوعية</dt><dd>${profile.hours === null ? "—" : fmt(profile.hours)}</dd></div>
            </div>
          </dl>
          <div id="founder-suggestions">${suggestionsHtml()}</div>
        </section>`;
    }
    return `<section class="card profile-card" aria-labelledby="founder-title">${head}${error}
        <form id="founder-form" class="stack" novalidate>
          <fieldset class="profile-group"><legend>مهاراتك</legend>${chips("skills", SKILLS.map(skill => [skill, skill]), profile.skills)}</fieldset>
          ${fieldGroup(profile, categories, "experience", "مجالات خبرتك", "المجالات اللي اشتغلت فيها قبل.")}
          ${fieldGroup(profile, categories, "interests", "مجالات اهتمامك", "المجالات اللي تبي تبني فيها مشروعك.")}
          <div class="profile-fields">
            <div class="field"><label for="founder-capital">رأس المال المتوفر (ريال)</label>
              <input class="input ltr" id="founder-capital" name="capital" type="text" inputmode="numeric" autocomplete="off" placeholder="مثال: 50000" value="${profile.capital ?? ""}">
              <span class="error-text">اكتب رقم صحيح، مثل 22 أو 50000.</span></div>
            <div class="field"><label for="founder-hours">ساعات العمل الأسبوعية</label>
              <input class="input ltr" id="founder-hours" name="hours" type="text" inputmode="numeric" autocomplete="off" placeholder="من 1 إلى 80" value="${profile.hours ?? ""}">
              <span class="error-text">اكتب عدد من 1 إلى 80.</span></div>
          </div>
          <div class="row"><button class="btn btn-primary" type="submit">احفظ ورتّب الفرص</button>
            ${saved ? `<button class="btn btn-ghost" type="button" data-cancel-founder>إلغاء</button>` : ""}
            <p class="muted" role="status" id="founder-status"></p></div>
        </form>
        <div id="founder-suggestions">${suggestionsHtml()}</div>
      </section>`;
  }

  function bindFounder() {
    content.querySelector("[data-edit-founder]")?.addEventListener("click", () => {
      editingFounder = true;
      render();
      content.querySelector("#founder-form input")?.focus();
    });
    const form = content.querySelector("#founder-form");
    if (!form) return;
    content.querySelector("[data-cancel-founder]")?.addEventListener("click", () => {
      editingFounder = false;
      render();
      content.querySelector("[data-edit-founder]")?.focus();
    });
    const addOther = bindOthers(form, ["experience", "interests"]);
    const status = content.querySelector("#founder-status");
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const values = name => [...form.querySelectorAll(`[name="${name}"]:checked`)].map(input => input.value);
      // a field typed but not added yet is added now, so it is not lost
      ["experience", "interests"].forEach(name => {
        if (form.querySelector(`#${name}-other-input`).value.trim()) addOther(name);
      });
      const capital = toNumber(form.elements.capital.value);
      const hours = toNumber(form.elements.hours.value);
      const checks = [
        [form.elements.capital, capital !== null && !(capital >= 0)],
        [form.elements.hours, hours !== null && !(Number.isInteger(hours) && hours >= 1 && hours <= 80)]
      ];
      checks.forEach(([input, bad]) => input.closest(".field").classList.toggle("invalid", bad));
      const firstBad = checks.find(([, bad]) => bad);
      if (firstBad) {
        firstBad[0].focus();
        status.textContent = "";
        return;
      }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      status.textContent = "جارٍ الحفظ…";
      try {
        profile = await DB.saveProfile({ skills: values("skills"), experience: values("experience"), interests: values("interests"), capital, hours });
        saved = true;
        profileError = "";
      } catch (error) {
        status.textContent = needsSetup(error) ? SETUP : "تعذّر حفظ ملفك. حاول مرة ثانية.";
        button.disabled = false;
        return;
      }
      editingFounder = false;
      suggestions = null;
      render();
      toast("تم حفظ ملفك.");
      // rank the categories for this founder (members/member03/recommender.py through the backend); it knows only the 16 field codes
      const response = await API.recommend({
        skills: profile.skills, experience: profile.experience.filter(isField), interests: profile.interests.filter(isField),
        capital_sar: Math.round(profile.capital ?? 100000), hours_per_week: Math.round(profile.hours ?? 20)
      });
      suggestions = Array.isArray(response.data)
        ? { list: [...response.data].sort((a, b) => b.total - a.total).slice(0, 5) }
        : { error: "ترتيب الفرص يحتاج السيرفر. ملفك محفوظ، وتقدر تتصفح فرص السوق من القائمة." };
      const box = content.querySelector("#founder-suggestions");
      if (box) box.innerHTML = `<h3>الفرص المقترحة لك</h3>${suggestionsHtml()}`;
    });
  }

  /* Investor profile: what the investor looks for; their bio goes with each request they send */
  function investorHtml(categories) {
    const head = `<div class="profile-section-head"><div><h2 id="investor-title">ملف المستثمر</h2>
        <p class="muted">المجالات اللي تهمك وحجم استثمارك، عشان نقترح لك الفرص المناسبة. نبذتك تظهر لرائد الأعمال مع طلبك.</p></div>
        ${saved && !editingFounder ? `<button class="icon-btn profile-edit" type="button" data-edit-investor aria-label="تعديل ملف المستثمر" title="تعديل">${W.icon("edit", 18)}</button>` : ""}</div>`;
    const error = profileError ? `<p class="profile-error" role="alert">${esc(profileError)}</p>` : "";
    const p = investorProfile;
    if (saved && !editingFounder) {
      const names = p.interests.map(value => isField(value) ? catName(catByCode(value)) : value);
      const range = p.ticketMin === null && p.ticketMax === null ? "—"
        : p.ticketMin !== null && p.ticketMax !== null ? `${fmt(p.ticketMin)} – ${fmt(p.ticketMax)} ريال`
        : p.ticketMin !== null ? `من ${fmt(p.ticketMin)} ريال` : `إلى ${fmt(p.ticketMax)} ريال`;
      return `<section class="card profile-card" aria-labelledby="investor-title">${head}${error}
          <dl class="profile-summary">
            <div><dt>المجالات اللي تهمك</dt><dd>${names.length ? `<div class="chips">${names.map(item => `<span class="chip chip-static">${esc(item)}</span>`).join("")}</div>` : `<p class="muted">—</p>`}</dd></div>
            <div class="profile-summary-pair">
              <div><dt>حجم الاستثمار</dt><dd>${range}</dd></div>
              <div><dt>المدينة</dt><dd>${esc(p.city || "—")}</dd></div>
            </div>
            <div><dt>نبذة عنك</dt><dd>${esc(p.bio || "—")}</dd></div>
          </dl>
          <a class="btn btn-outline btn-sm" href="opportunities.html">تصفّح الفرص</a>
        </section>`;
    }
    return `<section class="card profile-card" aria-labelledby="investor-title">${head}${error}
        <form id="investor-form" class="stack" novalidate>
          ${fieldGroup(p, categories, "interests", "المجالات اللي تهمك", "نعرض لك الفرص في هذي المجالات أول.")}
          <div class="profile-fields">
            <div class="field"><label for="investor-min">أقل مبلغ تستثمره (ريال)</label>
              <input class="input ltr" id="investor-min" name="ticketMin" type="text" inputmode="numeric" autocomplete="off" placeholder="مثال: 50000" value="${p.ticketMin ?? ""}">
              <span class="error-text">اكتب رقم صحيح.</span></div>
            <div class="field"><label for="investor-max">أعلى مبلغ تستثمره (ريال)</label>
              <input class="input ltr" id="investor-max" name="ticketMax" type="text" inputmode="numeric" autocomplete="off" placeholder="مثال: 500000" value="${p.ticketMax ?? ""}">
              <span class="error-text">اكتب رقم صحيح أكبر من أو يساوي أقل مبلغ.</span></div>
          </div>
          <div class="field"><label for="investor-city">المدينة <span class="muted">(اختياري)</span></label>
            <input class="input" id="investor-city" name="city" maxlength="60" autocomplete="address-level2" value="${esc(p.city || "")}"></div>
          <div class="field"><label for="investor-bio">نبذة عنك <span class="muted">(اختياري)</span></label>
            <textarea class="input" id="investor-bio" name="bio" rows="3" maxlength="500" placeholder="خبرتك واستثماراتك السابقة ووش تقدر تضيف للمشروع غير المال">${esc(p.bio || "")}</textarea></div>
          <div class="row"><button class="btn btn-primary" type="submit">احفظ الملف</button>
            ${saved ? `<button class="btn btn-ghost" type="button" data-cancel-investor>إلغاء</button>` : ""}
            <p class="muted" role="status" id="investor-status"></p></div>
        </form>
      </section>`;
  }

  function bindInvestor() {
    content.querySelector("[data-edit-investor]")?.addEventListener("click", () => {
      editingFounder = true;
      render();
      content.querySelector("#investor-form input")?.focus();
    });
    const form = content.querySelector("#investor-form");
    if (!form) return;
    content.querySelector("[data-cancel-investor]")?.addEventListener("click", () => {
      editingFounder = false;
      render();
      content.querySelector("[data-edit-investor]")?.focus();
    });
    const addOther = bindOthers(form, ["interests"]);
    const status = content.querySelector("#investor-status");
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (form.querySelector("#interests-other-input").value.trim()) addOther("interests");
      const min = toNumber(form.elements.ticketMin.value);
      const max = toNumber(form.elements.ticketMax.value);
      const checks = [
        [form.elements.ticketMin, min !== null && !(min >= 0)],
        [form.elements.ticketMax, max !== null && (!(max >= 0) || (min !== null && min >= 0 && max < min))]
      ];
      checks.forEach(([input, bad]) => input.closest(".field").classList.toggle("invalid", bad));
      const firstBad = checks.find(([, bad]) => bad);
      if (firstBad) { firstBad[0].focus(); status.textContent = ""; return; }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      status.textContent = "جارٍ الحفظ…";
      try {
        investorProfile = await Invest.saveProfile({
          interests: [...form.querySelectorAll('[name="interests"]:checked')].map(input => input.value),
          ticketMin: min, ticketMax: max, city: form.elements.city.value.trim(), bio: form.elements.bio.value.trim()
        });
        saved = true;
        profileError = "";
      } catch (error) {
        status.textContent = Deals.errorText(error);
        button.disabled = false;
        return;
      }
      editingFounder = false;
      render();
      toast("تم حفظ ملفك.");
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
