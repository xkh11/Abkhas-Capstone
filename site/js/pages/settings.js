W.boot(function () {
  const { t, toast } = W;
  const content = document.getElementById("content");

  function render() {
    const notif = Store.get("notif", { n1: true, n2: false });
    content.innerHTML = `
      <div class="page-head"><div><h1 style="font-size:1.6rem">${t("settings.title")}</h1></div></div>
      <div class="grid" dir="rtl" style="grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;max-inline-size:960px">
        <section class="card">
          <h3>سهولة الوصول</h3>
          <div class="row-between">
            <label for="font-size">حجم الخط</label>
            <output id="font-size-value" for="font-size" dir="ltr">${W.textPreferences.fontSize}%</output>
          </div>
          <input class="settings-font-size" type="range" id="font-size" min="85" max="130" step="5"
            value="${W.textPreferences.fontSize}" aria-valuetext="${W.textPreferences.fontSize}%">
          <label class="check" style="margin-block-start:14px"><input type="checkbox" id="wider-spacing" ${W.textPreferences.widerSpacing ? "checked" : ""}>
            مسافات أوسع بين السطور والكلمات
          </label>
        </section>
        <section class="card"><h3>${t("settings.notifications")}</h3>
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
