W.boot(function () {
  const { t } = W;
  const start = document.getElementById("landing-start");
  const artwork = document.querySelector("[data-i18n-alt]");
  const header = document.getElementById("topnav");

  function updateHeader() {
    header.classList.toggle("scrolled", window.scrollY > 24);
  }

  function showLegal() {
    const sec = document.getElementById("legal");
    const h = location.hash.replace("#", "");
    if (h === "privacy" || h === "terms") {
      sec.hidden = false;
      document.getElementById("legalTitle").textContent = t(h === "privacy" ? "footer.privacy" : "footer.terms");
      document.getElementById("legalText").textContent = W.lang() === "ar"
        ? "هذه صفحة مؤقتة. النص القانوني النهائي يُضاف قبل الإطلاق. في وضع العرض، بياناتك تُحفظ في متصفحك فقط ولا تُرسل لأي خادم."
        : "This is a placeholder page. The final legal text will be added before launch. In demo mode, your data is stored in your browser only and is not sent to any server.";
      sec.scrollIntoView();
    } else sec.hidden = true;
  }
  function render() {
    artwork.alt = t(artwork.dataset.i18nAlt);
    if (AuthService.current()) {
      start.href = "dashboard.html";
      start.textContent = t("landing.workspace");
    }
    showLegal();
  }

  window.addEventListener("hashchange", showLegal);
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();
  W.onLang(render);
  render();
});
