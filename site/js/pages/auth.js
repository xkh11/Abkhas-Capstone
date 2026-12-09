W.boot(function () {
  const { t, icon, toast, qs } = W;
  const $ = id => document.getElementById(id);
  const mark = (el, bad) => { el.closest(".field").classList.toggle("invalid", bad); return !bad; };
  const passwordToggles = document.querySelectorAll("[data-toggle-pw]");

  function renderPasswordToggle(button) {
    const visible = $(button.dataset.togglePw).type === "text";
    button.innerHTML = icon(visible ? "eyeOff" : "eye", 18);
    button.setAttribute("aria-label", t(visible ? "auth.hide" : "auth.show"));
  }

  function chrome() {
    const brand = `<span class="brand-mark">${icon("logo", 20)}</span><span>${t("brand")}</span>`;
    const sideBrand = $("sideBrand");
    if (sideBrand) sideBrand.innerHTML = brand;
    passwordToggles.forEach(renderPasswordToggle);
  }
  passwordToggles.forEach(button => button.addEventListener("click", () => {
    const input = $(button.dataset.togglePw);
    input.type = input.type === "password" ? "text" : "password";
    renderPasswordToggle(button);
  }));
  const go = () => {
    const next = qs("next");
    // an investor starts at their own page; a founder at the welcome page
    const home = AuthService.current()?.type === "investor" ? "investor.html" : "welcome.html";
    location.href = next && /^[\w-]+\.html(?:[?#]|$)/.test(next) ? next : home;
  };

  const required = "common.required";
  function passwordChecks(value) {
    return {
      uppercase: /[A-Z]/.test(value),
      symbol: /[!-\/:-@[-`{-~]/.test(value),
      digit: /[0-9]/.test(value),
      length: value.length >= 8,
      characters: /^[!-~]+$/.test(value)
    };
  }

  const password = $("password");
  const emailError = () => {
    const email = $("email");
    if (!email.value.trim()) return required;
    if (email.validity.typeMismatch ||
        !/^[^@.]+(?:\.[^@.]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(email.value)) {
      return "auth.err.email";
    }
  };
  const newPasswordChecks = {
    password: () => {
      if (!password.value) return required;
      if (!Object.values(passwordChecks(password.value)).every(Boolean)) return "auth.err.passwordRules";
    },
    confirm: () => {
      if (!$("confirm").value) return required;
      if ($("confirm").value !== password.value) return "auth.err.match";
    },
  };

  function bindForm(form, checks, action) {
    const submit = form.querySelector('[type="submit"]');
    const rules = form.querySelector("#passwordRules");
    const touched = new Set();

    function renderRules(focused) {
      if (!rules) return;
      const results = passwordChecks(password.value);
      rules.hidden = false;
      rules.querySelectorAll("[data-rule]").forEach(item => {
        item.dataset.state = results[item.dataset.rule] ? "met" : focused ? "pending" : "missing";
      });
    }

    function validate(id) {
      const element = $(id);
      const key = checks[id]();
      const valid = mark(element, Boolean(key));
      const controls = id === "gender" ? element.querySelectorAll("input") : [element];
      controls.forEach(control => control.setAttribute("aria-invalid", String(!valid)));
      $(id + "Error").textContent = key ? t(key) : "";
      return valid;
    }

    Object.keys(checks).forEach(id => {
      const element = $(id);
      const group = element.closest(".input-group") || element;
      group.addEventListener("focusout", event => {
        if (group.contains(event.relatedTarget)) return;
        touched.add(id);
        validate(id);
        if (id === "password") renderRules(false);
      });
      element.addEventListener("input", () => {
        if (touched.has(id)) validate(id);
        if (id === "password") {
          renderRules(document.activeElement === password);
          if (touched.has("confirm")) validate("confirm");
        }
      });
    });
    if (rules) password.addEventListener("focus", () => renderRules(true));
    W.onLang(() => touched.forEach(validate));

    form.addEventListener("submit", async e => {
      e.preventDefault();
      if (submit.disabled) return;
      const invalid = Object.keys(checks).filter(id => {
        touched.add(id);
        return !validate(id);
      });
      if (rules && (!rules.hidden || invalid.includes("password"))) {
        renderRules(document.activeElement === password);
      }
      if (invalid.length) {
        const first = $(invalid[0]);
        (first.querySelector("input") || first).focus();
        return;
      }

      submit.disabled = true;
      try {
        await action();
      } catch (err) {
        toast(err.message || "Error", "err");
      } finally {
        submit.disabled = false;
      }
    });
    return validate;
  }

  const login = $("loginForm");
  if (login) {
    bindForm(login, {
      email: emailError,
      password: () => !password.value && required
    }, async () => {
      await AuthService.login({ email: $("email").value.trim(), password: password.value });
      go();
    });
  }

  const reg = $("registerForm");
  if (reg) {
    const email = $("email");
    const emailStatus = $("emailCheckStatus");
    const emailValue = () => email.value.trim().toLowerCase();
    let emailCheck;
    let emailStatusKey;
    let formVersion = 0;

    function showEmailStatus(key) {
      emailStatusKey = key;
      emailStatus.hidden = !key;
      emailStatus.textContent = key ? t(key) : "";
    }

    function checkEmail() {
      const value = emailValue();
      if (emailCheck?.value === value && emailCheck.available !== null) return emailCheck.promise;

      const check = { value };
      emailCheck = check;
      showEmailStatus("auth.emailChecking");
      check.promise = AuthService.registrationEmailAvailable(value).then(available => {
        check.available = available;
        if (emailCheck !== check || emailValue() !== value) return null;
        showEmailStatus(available === null ? "auth.emailCheckUnavailable" : "");
        validate("email");
        return available;
      });
      return check.promise;
    }

    const gender = () => reg.querySelector('[name="gender"]:checked')?.value;
    const nameError = input => {
      const value = input.value.trim();
      if (!value) return required;
      if (!/^(?:\p{L}\p{M}*)+$/u.test(value)) return "auth.err.nameLetters";
      if (value.match(/\p{L}/gu).length < 2) return "auth.err.nameLength";
    };

    const validate = bindForm(reg, {
      firstName: () => nameError($("firstName")),
      lastName: () => nameError($("lastName")),
      email: () => emailError() ||
        (emailCheck?.value === emailValue() && emailCheck.available === false && "auth.err.emailInUse"),
      gender: () => !["male", "female"].includes(gender()) && required,
      type: () => !["founder", "investor"].includes($("type").value) && required,
      ...newPasswordChecks,
      terms: () => !$("terms").checked && "auth.err.terms"
    }, async () => {
      const version = formVersion;
      if (await checkEmail() !== true || version !== formVersion) return;
      const submittedCheck = emailCheck;
      const { requiresEmailConfirmation, emailInUse } = await AuthService.register({
        firstName: $("firstName").value.trim(),
        lastName: $("lastName").value.trim(),
        email: emailValue(),
        gender: gender(),
        type: $("type").value,
        password: password.value
      });
      if (emailInUse) {
        if (emailCheck === submittedCheck && emailValue() === submittedCheck.value) {
          submittedCheck.available = false;
          validate("email");
          email.focus();
        }
        return;
      }
      if (requiresEmailConfirmation) {
        $("registrationStatus").hidden = false;
        $("registrationStatus").focus();
        return;
      }
      go();
    });

    reg.addEventListener("input", () => { formVersion++; });
    email.addEventListener("input", () => {
      if (emailCheck?.value !== emailValue()) {
        emailCheck = undefined;
        showEmailStatus();
      }
    });
    email.addEventListener("blur", () => {
      if (!emailError()) void checkEmail();
    });
    W.onLang(() => showEmailStatus(emailStatusKey));
  }

  const resetRequest = $("resetRequestForm");
  if (resetRequest) {
    const resetUpdate = $("resetUpdateForm");
    let status = "auth.resetIntro";
    function showStatus(key) {
      status = key;
      $("resetStatus").textContent = t(key);
    }

    showStatus(status);
    W.onLang(() => showStatus(status));

    bindForm(resetRequest, { email: emailError }, async () => {
      const redirect = new URL("reset-password.html", location.href);
      const sent = await AuthService.resetPassword($("email").value.trim(), redirect.href);
      showStatus(sent ? "auth.forgotSent" : "auth.resetUnavailable");
    });

    AuthService.onPasswordRecovery(() => {
      resetRequest.hidden = true;
      resetUpdate.hidden = false;
      showStatus("auth.resetChoose");
      password.focus();
    });

    bindForm(resetUpdate, newPasswordChecks, async () => {
      const updated = await AuthService.updateRecoveredPassword(password.value);
      resetUpdate.reset();
      resetUpdate.hidden = true;
      resetRequest.hidden = updated;
      showStatus(updated ? "auth.resetDone" : "auth.resetExpired");
    });
  }
  W.onLang(chrome);
  chrome();
});
