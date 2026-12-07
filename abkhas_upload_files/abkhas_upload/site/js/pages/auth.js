W.boot(function () {
  const { t, icon, toast, qs } = W;
  const $ = id => document.getElementById(id);
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  const mark = (el, bad) => { el.closest(".field").classList.toggle("invalid", bad); return !bad; };

  function chrome() {
    const brand = `<span class="brand-mark">${icon("logo", 20)}</span><span>${t("brand")}</span>`;
    $("sideBrand").innerHTML = brand;
    $("mobileBrand").innerHTML = `<span class="brand-mark" style="color:#fff">${icon("logo", 20)}</span><span>${t("brand")}</span>`;
    $("demoNote").innerHTML = icon("info", 18) + "<span>" + t("auth.demoNote") + "</span>";
    $("demoNote").style.display = AuthService.mode() === "live" ? "none" : "";   // the demo note only while Supabase is not connected
    document.querySelectorAll("[data-toggle-pw]").forEach(b => { if (!b.innerHTML.trim()) b.innerHTML = icon("eye", 18); });
  }
  document.querySelectorAll("[data-toggle-pw]").forEach(b => b.addEventListener("click", () => {
    const input = $(b.dataset.togglePw);
    input.type = input.type === "password" ? "text" : "password";
  }));
  const go = () => { location.href = qs("next") && /^[\w-]+\.html/.test(qs("next")) ? qs("next") : "dashboard.html"; };

  const login = $("loginForm");
  if (login) {
    login.addEventListener("submit", async e => {
      e.preventDefault();
      const ok = [mark($("email"), !emailOk($("email").value.trim())), mark($("password"), $("password").value.length < 8)].every(Boolean);
      if (!ok) return;
      try { await AuthService.login({ email: $("email").value.trim(), password: $("password").value }); go(); }
      catch (err) { toast(err.message || "Error", "err"); }
    });
    $("forgot").addEventListener("click", async e => {
      e.preventDefault();
      if (!emailOk($("email").value.trim())) { mark($("email"), true); $("email").focus(); return; }
      await AuthService.resetPassword($("email").value.trim());
      toast(t("auth.forgotSent"));
    });
  }

  const reg = $("registerForm");
  if (reg) {
    reg.addEventListener("submit", async e => {
      e.preventDefault();
      const checks = [
        mark($("name"), !$("name").value.trim()),
        mark($("email"), !emailOk($("email").value.trim())),
        mark($("password"), $("password").value.length < 8),
        mark($("confirm"), $("confirm").value !== $("password").value || !$("confirm").value)
      ];
      $("termsField").classList.toggle("invalid", !$("terms").checked);
      if (!checks.every(Boolean) || !$("terms").checked) return;
      try {
        await AuthService.register({ name: $("name").value.trim(), email: $("email").value.trim(), password: $("password").value, type: $("type").value });
        location.href = "projects.html";
      } catch (err) { toast(err.message || "Error", "err"); }
    });
  }
  W.onLang(chrome);
  chrome();
});
