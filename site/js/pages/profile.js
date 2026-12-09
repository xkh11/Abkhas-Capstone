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
  try {
    const stored = await DB.getProfile();
    profile = { ...empty, ...stored };
    saved = Boolean(stored);
  } catch (error) {
    profileError = needsSetup(error) ? SETUP : "تعذّر تحميل ملف المؤسس. تقدر تعبّيه وتحفظه من جديد.";
  }
  let editingFounder = !saved;
  const isField = value => Boolean(catByCode(value));
  // a field the founder wrote under «أخرى» is kept as its text, next to the category codes
  const otherOf = list => list.filter(value => !isField(value));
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

      ${founderHtml(categories)}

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
    bindFounder();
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
              <input class="input ltr" id="profile-email" name="email" type="email" required autocomplete="email" value="${esc(user.email || "")}">
              <span class="small muted">لو غيّرته، نرسل رابط تأكيد للإيميل الجديد ويتغيّر بعد ما تفتحه.</span>
              <span class="error-text">اكتب إيميل صحيح.</span></div>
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
    const keep = () => ({ firstName: form.elements.firstName.value, lastName: form.elements.lastName.value, email: form.elements.email.value });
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
      const first = form.elements.firstName, email = form.elements.email;
      const bad = [first, email].filter(input => !input.value.trim() || (input === email && !input.checkValidity()));
      [first, email].forEach(input => input.closest(".field").classList.toggle("invalid", bad.includes(input)));
      if (bad.length) { bad[0].focus(); return; }
      const button = form.querySelector('[type="submit"]');
      button.disabled = true;
      button.textContent = "جارٍ الحفظ…";
      try {
        if (photo) await AuthService.setAvatar(photo);
        else if (photo === null) await AuthService.removeAvatar();
        const result = await AuthService.updateProfile({ firstName: first.value.trim(), lastName: form.elements.lastName.value.trim(), email: email.value.trim() });
        toast(result.emailPending ? "تم الحفظ. افتح رابط التأكيد اللي وصل لإيميلك الجديد عشان يتغيّر." : t("common.saved"));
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
    const fieldGroup = (name, legend, hint) => {
      const other = otherOf(profile[name]);
      return `<fieldset class="profile-group"><legend>${legend}</legend>
          <p class="small muted">${hint}</p>
          <div class="chips">${categories.map(([value, label]) =>
            `<label class="chip"><input type="checkbox" name="${name}" value="${esc(value)}" ${profile[name].includes(value) ? "checked" : ""}><span>${esc(label)}</span></label>`).join("")}
            <label class="chip"><input type="checkbox" data-other="${name}" ${other.length ? "checked" : ""}><span>أخرى</span></label></div>
          <div class="field profile-other" id="${name}-other" ${other.length ? "" : "hidden"}>
            <label for="${name}-other-input">اكتب المجال</label>
            <input class="input" id="${name}-other-input" name="${name}Other" maxlength="120" placeholder="مثال: التقنية الزراعية، السياحة" value="${esc(other.join("، "))}">
            <span class="small muted">لو أكثر من مجال افصل بينها بفاصلة.</span>
            <span class="error-text">اكتب المجال أو شيل اختيار «أخرى».</span>
          </div>
        </fieldset>`;
    };
    return `<section class="card profile-card" aria-labelledby="founder-title">${head}${error}
        <form id="founder-form" class="stack" novalidate>
          <fieldset class="profile-group"><legend>مهاراتك</legend>${chips("skills", SKILLS.map(skill => [skill, skill]), profile.skills)}</fieldset>
          ${fieldGroup("experience", "مجالات خبرتك", "المجالات اللي اشتغلت فيها قبل.")}
          ${fieldGroup("interests", "مجالات اهتمامك", "المجالات اللي تبي تبني فيها مشروعك.")}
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
    form.querySelectorAll("[data-other]").forEach(box => box.addEventListener("change", () => {
      const panel = form.querySelector(`#${box.dataset.other}-other`);
      panel.hidden = !box.checked;
      if (box.checked) panel.querySelector("input").focus();
      else panel.classList.remove("invalid");
    }));
    const status = content.querySelector("#founder-status");
    // Arabic digits, separators and «ريال» are accepted: «٢٢» or «50,000 ريال» become 22 and 50000
    const toNumber = value => {
      const text = String(value).replace(/[٠-٩]/g, digit => "٠١٢٣٤٥٦٧٨٩".indexOf(digit)).replace(/[,،٬\s]|ريال|ر\.س|ساعات|ساعة/g, "");
      return text === "" ? null : /^\d+(\.\d+)?$/.test(text) ? Number(text) : NaN;
    };
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const values = name => [...form.querySelectorAll(`[name="${name}"]:checked`)].map(input => input.value);
      const others = name => form.querySelector(`[data-other="${name}"]`).checked
        ? form.elements[name + "Other"].value.split(/[،,]/).map(item => item.trim()).filter(Boolean) : [];
      const capital = toNumber(form.elements.capital.value);
      const hours = toNumber(form.elements.hours.value);
      const checks = [
        [form.elements.capital, capital !== null && !(capital >= 0)],
        [form.elements.hours, hours !== null && !(Number.isInteger(hours) && hours >= 1 && hours <= 80)],
        ...["experience", "interests"].map(name => [form.elements[name + "Other"], form.querySelector(`[data-other="${name}"]`).checked && !others(name).length])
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
        profile = await DB.saveProfile({ skills: values("skills"), experience: [...values("experience"), ...others("experience")],
          interests: [...values("interests"), ...others("interests")], capital, hours });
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
