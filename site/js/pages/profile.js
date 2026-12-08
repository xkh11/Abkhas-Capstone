W.boot(function () {
  const { t, esc } = W;
  const content = document.getElementById("content");

  function render() {
    const user = AuthService.current() || {};
    const canChangePassword = AuthService.mode() === "live";
    const gender = ["male", "female"].includes(user.gender)
      ? t("auth.gender." + user.gender)
      : t("common.none");
    content.innerHTML = `
      <div class="page-head"><h1>${t("accountProfile.title")}</h1>
        <a class="btn btn-outline" href="account-options.html">${t("workspace.account")}</a>
      </div>
      <section class="card" style="max-inline-size:760px">
        <h2>${t("settings.personal")}</h2>
        <div class="profile-grid">
          <div>
            <div class="field"><label for="profile-name">${t("auth.name")}</label>
              <input class="input" id="profile-name" value="${esc(user.name || "")}" readonly></div>
            <div class="field"><label for="profile-email">${t("auth.email")}</label>
              <input class="input ltr" id="profile-email" type="email" value="${esc(user.email || "")}" readonly></div>
            <div class="field"><label for="profile-gender">${t("auth.gender")}</label>
              <input class="input" id="profile-gender" value="${esc(gender)}" readonly></div>
          </div>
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
        </div>
      </section>`;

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
      const current = form.querySelector("#current-password");
      const next = form.querySelector("#new-password");
      button.disabled = true;
      status.textContent = "";
      try {
        const changed = await AuthService.changePassword(current.value, next.value);
        if (changed) form.reset();
        status.textContent = t(changed ? "accountProfile.changed" : "accountProfile.error");
      } catch {
        status.textContent = t("accountProfile.error");
      } finally {
        button.disabled = false;
      }
    });
  }

  W.onLang(render);
  render();
});
