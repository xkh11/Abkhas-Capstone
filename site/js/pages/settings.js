W.boot(function () {
  const { t, toast } = W;
  const content = document.getElementById("content");

  function render() {
    const notif = Store.get("notif", { n1: true, n2: false });
    content.innerHTML = `
      <header class="page-head frontend-workspace-head"><div>
        <p class="frontend-eyebrow">${t("settings.account")}</p><h1>${t("settings.title")}</h1>
        <p class="muted">تحكّم في بيانات حسابك، وتفضيلات العرض والتنبيهات.</p>
      </div></header>
      <div class="settings-sections">
        <section><h2>${t("settings.account")}</h2>
          <div class="workspace-tabs">
            <a class="btn btn-outline" href="founder-profile.html">${t("accountProfile.title")}</a>
            <a class="btn btn-outline" href="account-options.html?tab=settings">${t("workspace.account")}</a>
          </div>
        </section>
        <section>
          <h2>${W.L({ ar: "سهولة الوصول", en: "Accessibility" })}</h2>
          <div class="row-between">
            <label for="font-size">${W.L({ ar: "حجم الخط", en: "Font size" })}</label>
            <output id="font-size-value" for="font-size" dir="ltr">${W.textPreferences.fontSize}%</output>
          </div>
          <input class="settings-font-size" type="range" id="font-size" min="85" max="130" step="5"
            value="${W.textPreferences.fontSize}" aria-valuetext="${W.textPreferences.fontSize}%">
          <label class="check" style="margin-block-start:14px"><input type="checkbox" id="wider-spacing" ${W.textPreferences.widerSpacing ? "checked" : ""}>
            ${W.L({ ar: "مسافات أوسع بين السطور والكلمات", en: "Wider line and word spacing" })}
          </label>
        </section>
        <section><h2>${t("settings.notifications")}</h2>
            <div class="stack" style="gap:8px;margin-top:10px">${["n1", "n2"].map(k => `<label class="check"><input type="checkbox" data-notif="${k}" ${notif[k] ? "checked" : ""}> ${t("settings." + k)}</label>`).join("")}</div></section>
      </div>`;

    const fontSize = content.querySelector("#font-size");
    const fontSizeValue = content.querySelector("#font-size-value");
    fontSize.addEventListener("input", () => {
      W.setTextPreference("fontSize", fontSize.valueAsNumber);
      fontSizeValue.value = fontSize.value + "%";
      fontSize.setAttribute("aria-valuetext", fontSizeValue.value);
    });

    const spacing = content.querySelector("#wider-spacing");
    spacing.addEventListener("change", () => W.setTextPreference("widerSpacing", spacing.checked));
    content.querySelectorAll("[data-notif]").forEach(cb => cb.addEventListener("change", () => { notif[cb.dataset.notif] = cb.checked; Store.set("notif", notif); toast(t("common.saved")); }));
  }
  W.onLang(render);
  render();
});
