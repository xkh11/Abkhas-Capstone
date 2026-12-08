W.boot(function () {
  function render() {
    const user = AuthService.current();
    const name = (user?.firstName || user?.name || "").trim().split(/\s+/)[0];
    if (!name) return;
    const form = ["male", "female"].includes(user.gender) ? user.gender : "named";
    document.getElementById("welcome-title").textContent = W.t("welcome.title." + form, { n: name });
  }
  W.onLang(render);
  render();
});
