/* =========================================================
   Abkhas — core: language, layout, helpers, charts, scoring
   ========================================================= */
(function () {
  const D = window.ABKHAS_DATA;

  /* ---------------- language ---------------- */
  const lang = "ar";
  const hooks = [];

  function t(key, vars) {
    let s = I18N.ar[key] ?? key;
    if (vars && typeof s === "string") Object.keys(vars).forEach(k => { s = s.split("{" + k + "}").join(vars[k]); });
    return s;
  }
  function applyLang() {
    const html = document.documentElement;
    html.lang = lang;
    html.dir = "rtl";
    document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
    document.querySelectorAll("[data-i18n-ph]").forEach(el => { el.placeholder = t(el.dataset.i18nPh); });
    document.querySelectorAll("[data-i18n-aria]").forEach(el => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
    const titleKey = document.body.dataset.title;
    if (titleKey) document.title = t(titleKey) + (titleKey === "landing.title" ? "" : " | " + t("brand"));
    renderChrome();
    hooks.forEach(fn => fn(lang));
  }
  function onLang(fn) { hooks.push(fn); }

  const textPreferences = {
    fontSize: Store.get("fontSize", 100),
    widerSpacing: Store.get("widerSpacing", false) === true
  };
  if (!Number.isInteger(textPreferences.fontSize) || textPreferences.fontSize < 85 || textPreferences.fontSize > 130) {
    textPreferences.fontSize = 100;
  }

  function applyTextPreferences() {
    const root = document.documentElement;
    root.style.fontSize = textPreferences.fontSize + "%";
    root.classList.toggle("wider-text-spacing", textPreferences.widerSpacing);
  }

  function setTextPreference(key, value) {
    textPreferences[key] = value;
    Store.set(key, value);
    applyTextPreferences();
  }

  applyTextPreferences();

  /* ---------------- icons ---------------- */
  const P = {
    logo: '<path d="M4 18V8l8-4 8 4v10"/><path d="M9 18v-5h6v5"/>',
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    compare: '<path d="M8 3v18M16 3v18M3 8h5M16 16h5"/>',
    doc: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    money: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',
    road: '<path d="M4 20L9 4M20 20L15 4M12 6v2M12 11v2M12 16v2"/>',
    chat: '<path d="M4 5h16v11H8l-4 4z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18M10.6 5.1A12 12 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3.2 3.9M6.1 6.1A19 19 0 0 0 2 12s4 7 10 7a10 10 0 0 0 5.1-1.9M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    send: '<path d="M4 12l16-8-6 16-3-7z"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.5 3.5-5.5 7-5.5s6.2 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .7 3.4 2.4 4 5.2"/>',
    star: '<path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z"/>',
    flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16M9 10l2 2-2 2"/>'
  };
  function icon(name, size = 20) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || ""}</svg>`;
  }
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------------- helpers ---------------- */
  const cats = D.categories;
  const catByCode = code => cats.find(c => c.code === code);
  const catName = c => (lang === "ar" ? c.ar : c.en);
  const monthName = m => t("common.month")[m - 1];
  const fmt = n => (n === null || n === undefined || isNaN(n)) ? "—" : Number(n).toLocaleString(lang === "ar" ? "ar-SA-u-nu-latn" : "en-US", { maximumFractionDigits: 1 });
  const L = obj => (obj ? obj[lang] || obj.ar : null);
  const qs = name => new URLSearchParams(location.search).get(name);
  function currentCat() {
    const q = qs("cat");
    if (q && catByCode(q)) { Store.set("cat", q); return q; }
    const s = Store.get("cat", null);
    return s && catByCode(s) ? s : "HR";
  }
  function badge(kind, text) { return `<span class="badge badge-${kind}">${esc(text || t("badge." + kind))}</span>`; }
  function statusBadge(item) {
    if (!item.url) return badge("unverified", t("badge.nosource"));
    const src = item.official ? badge("verified", t("badge.official")) : badge("estimate", t("badge.unofficial"));
    const st = item.status === "partial" ? " " + badge("unverified", t("badge.partial")) : item.status === "corrected" ? " " + badge("unverified", t("badge.corrected")) : "";
    return src + st;
  }
  function toast(msg, kind = "ok") {
    let wrap = document.querySelector(".toast-wrap");
    if (!wrap) { wrap = document.createElement("div"); wrap.className = "toast-wrap"; wrap.setAttribute("role", "status"); document.body.appendChild(wrap); }
    const el = document.createElement("div");
    el.className = "toast " + kind;
    el.innerHTML = icon(kind === "err" ? "info" : "check", 18) + "<span>" + esc(msg) + "</span>";
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
  function priceLabel(p) {
    if (p.price_sar === null) return p.price_status && p.price_status.startsWith("بطلب") ? t("common.quote") : t("common.na");
    const m = (p.model || "").toLowerCase();
    if (m === "free") return t("common.free");
    const perUser = /user|seat|employee|agent|worker|organizer|person|license/.test(m);
    const yearly = /year/.test(m) && !/month/.test(m);
    const unit = perUser ? t(yearly ? "common.perUserYear" : "common.perUser") : /month/.test(m) ? t("common.perMonth") : yearly ? t("common.perYear") : "";
    return `${fmt(p.price_sar)} ${t("common.sar")} ${unit}`;
  }
  const pct = v => `<span class="ltr">${v > 0 ? "+" : ""}${v}%</span>`;
  function arabicLabel(v) { return v === "نعم" ? t("common.yes") : v === "لا" ? t("common.no") : t("common.unknown"); }

  /* ---------------- final scoring: the team's model results (D.team) ----------------
     gap + pain: Member 01 · demand: Member 02 · regulatory: Member 04 · priority formula: Member 03.
     Each score is min-max scaled over the 16 categories (rel), and a missing score's weight goes to the others. */
  const T = D.team;
  const W = T.weights;
  const scores = {};
  cats.forEach(c => { scores[c.code] = T.scores[c.code].rel; });
  const avgOf = dim => { const v = cats.map(c => scores[c.code][dim]).filter(x => x !== null); return v.reduce((a, b) => a + b, 0) / v.length; };
  const AVG = { gap: avgOf("gap"), pain: avgOf("pain"), demand: avgOf("demand"), reg: avgOf("reg") };
  function evaluate(code) {
    const s = scores[code], ts = T.scores[code];
    const dims = Object.keys(W).filter(d => s[d] !== null);
    const wsum = dims.reduce((a, d) => a + W[d], 0);
    const priority = ts.priority;
    const base = dims.reduce((a, d) => a + W[d] * AVG[d], 0) / wsum * 100;
    const contrib = dims.map(d => ({ dim: d, value: W[d] / wsum * (s[d] - AVG[d]) * 100 }));
    return { ...s, raw: { gap: ts.gap, pain: ts.pain, demand: ts.demand, reg: ts.reg }, low: ts.low, priority, base, contrib,
      level: ts.level, lowData: ts.low_data, weak: ts.weak, weightsUsed: dims, team: ts };
  }
  /* When the backend runs, its live scores (members/member03/recommender.py on the members' latest outputs)
     replace the snapshot in data.js, so every page shows the same numbers as the API. */
  async function syncScores() {
    const remote = await API.categoryScores();
    if (!remote.connected || !remote.data || typeof remote.data !== "object") return;
    cats.forEach(c => {
      const live = remote.data[c.code], ts = T.scores[c.code];
      if (!live || !ts) return;
      Object.assign(ts, { priority: live.priority, level: live.level, low_data: live.low_data, weak: live.weak,
        gap: live.gap, pain: live.pain, demand: live.demand, reg: live.regulatory,
        rel: { gap: live.rel.gap, pain: live.rel.pain, demand: live.rel.demand, reg: live.rel.regulatory },
        low: { gap: live.low.gap, pain: live.low.pain, demand: live.low.demand, reg: live.low.regulatory } });
      scores[c.code] = ts.rel;
    });
    Object.assign(AVG, { gap: avgOf("gap"), pain: avgOf("pain"), demand: avgOf("demand"), reg: avgOf("reg") });
    T.live = true;
  }
  function suggestedPrice(c) {
    const per = c.competitors.filter(p => p.price_sar !== null && /^(per_user|per_seat|per_employee)/.test(p.model || "")).map(p => p.price_sar).sort((a, b) => a - b);
    if (!per.length) return null;
    const m = per.length % 2 ? per[(per.length - 1) / 2] : (per[per.length / 2 - 1] + per[per.length / 2]) / 2;
    return { median: m, n: per.length, value: Math.round(m * 0.8 * 10) / 10 };
  }

  /* ---------------- category suggestion (keyword rules) ---------------- */
  const KW = {
    HR: ["رواتب", "موظف", "موارد بشرية", "حضور", "انصراف", "إجاز", "اجاز", "توظيف", "payroll", "hr", "employee", "attendance", "leave"],
    PM: ["مشروع", "مشاريع", "مهام", "جانت", "project", "task", "kanban", "sprint"],
    ACC: ["محاسب", "فاتور", "فوتر", "ضريب", "قيود", "accounting", "invoice", "vat", "bookkeeping", "zatca"],
    ERP: ["موارد المؤسس", "erp", "تخطيط موارد", "مخزون ومبيعات", "تصنيع", "manufacturing"],
    CRM: ["عملاء", "مبيعات", "صفقات", "crm", "leads", "pipeline", "sales"],
    DOC: ["وثائق", "أرشف", "ارشف", "مستند", "document", "archive", "records"],
    COLLAB: ["تواصل داخلي", "محادث", "اجتماع", "تعاون", "chat", "collaboration", "messaging", "intranet"],
    BI: ["تحليل البيانات", "لوحات", "تقارير", "ذكاء الأعمال", "dashboard", "analytics", "bi", "reporting"],
    SUPPORT: ["دعم فني", "تذاكر", "خدمة العملاء", "helpdesk", "ticket", "support", "call center"],
    SEC: ["أمن", "امن", "سيبراني", "اختراق", "حماية", "security", "cyber", "firewall", "endpoint"],
    LMS: ["تدريب", "تعلم", "دورات", "learning", "lms", "training", "course"],
    PROC: ["مشتريات", "موردين", "إنفاق", "انفاق", "procurement", "purchase", "spend", "vendor"]
  };
  function suggestCategory(text) {
    const s = (text || "").toLowerCase();
    let best = null, bestN = 0;
    Object.entries(KW).forEach(([code, words]) => {
      const n = words.reduce((a, w) => a + (s.includes(w.toLowerCase()) ? 1 : 0), 0);
      if (n > bestN) { bestN = n; best = code; }
    });
    return best;
  }

  /* ---------------- charts (vanilla SVG) ---------------- */
  function gauge(score) {
    const r = 92, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, score));
    return `<svg viewBox="0 0 220 220" width="220" height="220" role="img" aria-label="${Math.round(v)} / 100">
      <circle cx="110" cy="110" r="${r}" fill="none" stroke="#E6ECF2" stroke-width="16"/>
      <circle cx="110" cy="110" r="${r}" fill="none" stroke="#167D69" stroke-width="16" stroke-linecap="round"
        stroke-dasharray="${c * v / 100} ${c}" transform="rotate(-90 110 110)"/></svg>`;
  }
  function lineChart(series, labels, opts = {}) {
    const w = 720, h = opts.height || 240, pl = 36, pr = 12, pt = 14, pb = 28;
    const vals = series.flatMap(s => s.values).filter(v => v !== null);
    const max = Math.max(100, ...vals), min = 0;
    const x = i => pl + i * (w - pl - pr) / Math.max(1, labels.length - 1);
    const y = v => pt + (1 - (v - min) / (max - min)) * (h - pt - pb);
    let grid = "";
    [0, 25, 50, 75, 100].forEach(g => { grid += `<line x1="${pl}" x2="${w - pr}" y1="${y(g)}" y2="${y(g)}" stroke="#EEF2F5"/><text x="${pl - 6}" y="${y(g) + 4}" text-anchor="end">${g}</text>`; });
    let ticks = "";
    labels.forEach((l, i) => { if (l.endsWith("-01")) ticks += `<text x="${x(i)}" y="${h - 8}" text-anchor="middle">${l.slice(0, 4)}</text>`; });
    const paths = series.map(s => {
      let d = "", pen = false;
      s.values.forEach((v, i) => { if (v === null) { pen = false; return; } d += (pen ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1) + " "; pen = true; });
      return `<path d="${d}" fill="none" stroke="${s.color || "#35A995"}" stroke-width="2" stroke-linejoin="round"/>`;
    }).join("");
    return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(opts.label || "")}" style="direction:ltr">${grid}${ticks}${paths}</svg>`;
  }
  function hbars(rows, opts = {}) {
    const max = opts.max || Math.max(...rows.map(r => Math.abs(r.value)), 1);
    return rows.map(r => `<div class="hbar"><span>${esc(r.label)}</span><div class="track"><span style="width:${Math.max(2, Math.abs(r.value) / max * 100)}%;background:${r.color || (r.value < 0 ? "#1B3B5A" : "#35A995")}"></span></div><b class="small ltr">${esc(r.text ?? fmt(r.value))}</b></div>`).join("");
  }

  /* ---------------- layout: public ---------------- */
  const landingLinks = [
    ["about", "landing.nav.about"],
    ["vision", "landing.nav.vision"],
    ["mission", "landing.nav.mission"],
    ["values", "landing.nav.values"]
  ];

  function renderPublicNav() {
    const el = document.getElementById("topnav");
    if (!el) return;
    const signedIn = Boolean(AuthService.current());
    const accountHref = signedIn ? homePage() : "register.html?v=shared-auth";
    const accountLabel = t(signedIn ? "landing.workspace" : "nav.start");
    const loginLink = signedIn ? "" : `<a class="btn btn-ghost btn-sm hide-sm" href="login.html">${t("nav.login")}</a>`;
    el.innerHTML = `<div class="container">
      <a class="brand" href="index.html"><img src="assets/landing/logo-abkhas-light.svg" alt="${t("brand")}"></a>
      <nav aria-label="${t("nav.menu")}">${landingLinks.map(([id, key]) => `<a href="#${id}">${t(key)}</a>`).join("")}
        ${signedIn ? "" : `<a class="mobile-account-link" href="login.html">${t("nav.login")}</a>`}
        <a class="mobile-account-link" href="${accountHref}">${accountLabel}</a>
      </nav>
      <div class="actions">
        ${loginLink}
        <a class="btn btn-primary btn-sm hide-sm" href="${accountHref}">${accountLabel}</a>
        <button class="icon-btn menu-btn" type="button" data-menu aria-label="${t("nav.menu")}" aria-expanded="false">${icon("menu")}</button>
      </div>
      <button class="icon-btn header-theme" type="button" data-landing-theme aria-label="${t("landing.theme")}" aria-pressed="false">
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg>
      </button>
    </div>`;
    const themeButton = el.querySelector("[data-landing-theme]");
    const root = document.documentElement;
    function applyTheme(theme) {
      root.dataset.theme = theme;
      themeButton.setAttribute("aria-pressed", String(theme === "dark"));
    }
    const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    applyTheme(Store.get("landingTheme", preferred) === "dark" ? "dark" : "light");
    themeButton.addEventListener("click", () => {
      const next = root.dataset.theme === "dark" ? "light" : "dark";
      Store.set("landingTheme", next);
      applyTheme(next);
    });
    const menu = el.querySelector("[data-menu]");
    menu.addEventListener("click", () => {
      menu.setAttribute("aria-expanded", String(el.classList.toggle("open")));
    });
    el.querySelectorAll("nav a").forEach(a => a.addEventListener("click", () => {
      el.classList.remove("open");
      menu.setAttribute("aria-expanded", "false");
    }));
  }
  function renderFooter() {
    const el = document.getElementById("footer");
    if (!el) return;
    el.innerHTML = `<div class="container">
      <div class="row-between">
        <div><a class="brand" href="index.html"><img src="assets/landing/logo-abkhas-light.svg" alt="${t("brand")}"></a>
          <p class="motto">${t("landing.hero.title")} ${t("landing.hero.subtitle")}</p></div>
        <nav class="landing-footer-links" aria-label="${t("footer.platform")}">
          ${landingLinks.map(([id, key]) => `<a href="#${id}">${t(key)}</a>`).join("")}
          <a href="#privacy">${t("footer.privacy")}</a>
          <a href="#terms">${t("footer.terms")}</a>
        </nav>
      </div>
      <div class="footer-bottom"><span>${t("footer.rights")}</span></div>
      </div>`;
  }

  /* ---------------- layout: app ---------------- */
  const WORKSPACE_LINKS = [
    ["dashboard.html", "side.overview", "home", "dashboard"],
    ["projects.html?v=projects-sidebar", "side.ideas", "bulb", "ideas"],
    ["calendar.html", "side.calendar", "calendar", "calendar"],
    ["market.html?v=workspace-design", "side.market", "layers", "market"]
  ];
  /* an investor (an individual, user_metadata.type = "investor") has their own workspace */
  const INVESTOR_LINKS = [
    ["investor.html", "side.overview", "home", "investor"],
    ["opportunities.html", "side.opportunities", "target", "opportunities"],
    ["portfolio.html", "side.portfolio", "money", "portfolio"],
    ["opportunities.html?saved=1", "side.saved", "star", "saved"],
    ["calendar.html", "side.calendar", "calendar", "calendar"],
    ["market.html?v=workspace-design", "side.market", "layers", "market"]
  ];
  const isInvestor = () => AuthService.current()?.type === "investor";
  const homePage = () => (isInvestor() ? "investor.html" : "dashboard.html");
  const FOUNDER_PAGES = ["dashboard.html", "projects.html", "submit-idea.html", "analysis.html", "requirements.html",
    "project-dashboard.html", "project-workspace.html", "roadmap.html"];
  const INVESTOR_PAGES = ["investor.html", "opportunities.html", "opportunity.html", "portfolio.html"];
  const ACCOUNT_LINKS = [
    ["settings.html?v=workspace-design", "side.settings", "gear", "settings"]
  ];
  function renderShell() {
    const side = document.getElementById("sidebar");
    if (!side) return;
    let active = document.body.dataset.nav;
    if (active === "opportunities" && new URLSearchParams(location.search).get("saved") === "1") active = "saved";
    const user = AuthService.current() || {};
    const brandedWorkspace = document.body.classList.contains("workspace-branded");
    const brand = brandedWorkspace
      ? `<img class="workspace-brand-image" src="assets/landing/logo-abkhas-light.svg" alt="${t("brand")}">`
      : `<span class="brand-mark">${icon("logo", 20)}</span><span>${t("brand")}</span>`;
    const sideLinks = items => items.map(([href, key, symbol, id]) =>
      `<a href="${href}" data-side-page="${id}" class="${active === id ? "active" : ""}"${active === id ? ' aria-current="page"' : ""}>${icon(symbol, 19)}<span>${t(key)}</span></a>`
    ).join("");
    side.innerHTML = `<div class="sadu-edge sadu" aria-hidden="true"></div>
      <div class="side-head"><a class="brand" href="${homePage()}">${brand}</a>
        <button class="side-close" type="button" data-side-close aria-label="${t("side.close")}">${icon("panel", 16)}</button></div>
      <nav class="side-nav" aria-label="${t("nav.menu")}">
        ${sideLinks(isInvestor() ? INVESTOR_LINKS : WORKSPACE_LINKS)}
        <div class="side-account">
          ${sideLinks(ACCOUNT_LINKS)}
          <a href="#" data-logout>${icon("logout", 19)}<span>${t("side.logout")}</span></a>
        </div>
      </nav>`;
    const top = document.getElementById("topbar");
    top.classList.add("workspace-header");
    const initials = (user.name || "?").trim().slice(0, 1).toUpperCase();
    top.innerHTML = `<button class="icon-btn side-toggle" type="button" data-side aria-label="${t("side.open")}">${icon("menu")}</button>
      <div class="title">${esc(t(document.body.dataset.title))}</div>
      <div class="workspace-header-tools">
        <a href="founder-profile.html" class="avatar" aria-label="${t("accountProfile.title")}" title="${esc(user.name || "")}">${user.avatar
          ? `<img src="${esc(user.avatar)}" alt="">` : esc(initials)}</a>
      </div>`;
    const app = document.querySelector(".app");
    const mobile = () => window.matchMedia("(max-width: 900px)").matches;
    if (Store.get("side_collapsed", false)) app.classList.add("side-collapsed");
    top.querySelector("[data-side]").addEventListener("click", () => {
      if (mobile()) app.classList.toggle("nav-open");
      else { app.classList.remove("side-collapsed"); Store.set("side_collapsed", false); }
    });
    side.querySelector("[data-side-close]").addEventListener("click", () => {
      if (mobile()) app.classList.remove("nav-open");
      else { app.classList.add("side-collapsed"); Store.set("side_collapsed", true); top.querySelector("[data-side]").focus(); }
    });
    side.querySelectorAll("a[data-side-page]").forEach(link => {
      link.addEventListener("click", () => app.classList.remove("nav-open"));
    });
    const scrim = document.querySelector(".scrim");
    if (scrim) scrim.onclick = () => app.classList.remove("nav-open");
    side.querySelector("[data-logout]").addEventListener("click", async e => { e.preventDefault(); await AuthService.logout(); location.href = "index.html"; });
  }
  /* ---------------- assistant chat (Shaheen + Hur share it) ----------------
     Talks to the RAG backend through API.ask. When the backend is not connected the
     reply says so and shows the closest items from the project's own data (no LLM). */
  const STATUS = { answered: "ok", greeting: "ok", insufficient: "warn", clarification: "warn", out_of_scope: "off", forbidden: "off", unavailable: "off", offline: "off", error: "off" };
  async function askAssistant(q, role, context, signal, conversationId) {
    const remote = await API.ask(q, lang, context, role, signal, conversationId);
    if (remote.aborted) return null;
    if (remote.connected && remote.data && (remote.data.answer || remote.data.status)) {
      const d = remote.data;
      if (!d.answer) return { role: "bot", status: d.status || "unavailable", text: t("chat.status." + (d.status || "unavailable")), sources: [], cid: d.conversation_id };
      return { role: "bot", text: d.answer, status: d.status || "answered", sources: (d.sources || []).map(x => ({ id: x.id, title: x.title || x.id, url: x.url, authority: x.authority })), cid: d.conversation_id };
    }
    const hits = retrieve(q);
    if (remote.error) return { role: "bot", status: "error", text: t("chat.error"), sources: [] };
    return hits.length
      ? { role: "bot", status: "offline", html: `<p style="margin:0 0 8px">${t("chat.notConnected")}</p><ul class="evidence" style="margin:0">${hits.map((h, i) => `<li>${esc(h.answer)}${h.url ? ` [${i + 1}]` : ""}</li>`).join("")}</ul>`, sources: hits.map(h => ({ title: h.title, url: h.url })) }
      : { role: "bot", status: "offline", text: t("chat.noMatch"), sources: [] };
  }
  function msgHtml(m) {
    if (m.role === "user") return `<div class="msg msg-user">${esc(m.text)}</div>`;
    const kind = STATUS[m.status] || "ok";
    // "Backed by an official source" only when one is official: no sources is general guidance, and MODEL_/SITE_ cards are Abkhas's own data
    const ours = s => /^(MODEL_|SITE_|ABKHAS_)/.test(s.id || "");
    const label = m.status !== "answered" ? m.status : !(m.sources || []).length ? "general" : m.sources.every(ours) ? "abkhas" : "answered";
    // answers from Abkhas's own data carry no chip: their sources are listed under the answer
    const chip = m.status && m.status !== "greeting" && label !== "abkhas" ? `<span class="status-chip ${kind}">${t("chat.status." + label)}</span>` : "";
    const src = (m.sources || []).filter(s => s.url || s.title);
    return `<div class="msg msg-bot ${kind === "warn" ? "insufficient" : ""}">${chip}<div style="white-space:pre-line">${m.html || esc(m.text)}</div>
      ${src.length ? `<div class="sources"><b>${t("chat.sources")}</b>${src.map((s, i) => s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">[${i + 1}] ${esc(s.title)}</a>` : `<span>[${i + 1}] ${esc(s.title)}</span>`).join("")}</div>` : ""}</div>`;
  }
  function thinkingHtml(role) {
    const img = role === "hur" ? "assets/characters/hurr-avatar.png" : "assets/characters/shaheen-avatar.png";
    return `<div class="thinking" role="status"><img src="${img}" alt=""><span>${t(role === "hur" ? "hur.thinking" : "shaheen.thinking")}</span>
      <button class="btn btn-ghost btn-sm" type="button" data-cancel>${t("common.cancel")}</button></div>`;
  }
  /* mount a chat into an element: { log, form, input } ids inside root; history kept per key */
  function mountChat(root, { key, role, hello, context }) {
    const accountId = AuthService.current()?.id;
    if (accountId) key = JSON.stringify([accountId, key]);
    // the server keeps the conversation (its last messages help the assistant understand follow-ups)
    let history = Store.get(key, []), busy = false, ctrl = null, cid = Store.get(key + "_cid", null);
    const log = root.querySelector("[data-log]");
    function draw() {
      const items = history.length ? history : [{ role: "bot", text: hello }];
      log.innerHTML = items.map(msgHtml).join("") + (busy ? thinkingHtml(role) : "");
      const c = log.querySelector("[data-cancel]"); if (c) c.onclick = () => ctrl && ctrl.abort();
      log.scrollTop = log.scrollHeight;
    }
    async function ask(q) {
      q = (q || "").trim(); if (!q || busy) return;
      history.push({ role: "user", text: q }); busy = true; ctrl = new AbortController(); draw();
      const reply = await askAssistant(q, role, context ? context() : {}, ctrl.signal, cid);
      busy = false; ctrl = null;
      if (reply && reply.cid) { cid = reply.cid; Store.set(key + "_cid", cid); }
      if (reply) history.push(reply); else history.pop();
      Store.set(key, history.slice(-40)); draw();
    }
    root.querySelector("[data-form]").addEventListener("submit", e => { e.preventDefault(); const i = root.querySelector("[data-input]"); const v = i.value; i.value = ""; ask(v); });
    draw();
    return { ask, clear() { history = []; cid = null; Store.set(key, []); Store.remove(key + "_cid"); draw(); }, draw };
  }

  /* ---------------- Shaheen: floating avatar + drawer ---------------- */
  function mountShaheen() {
    if (document.body.hasAttribute("data-no-assistant") ||
        document.body.dataset.nav === "assistant" || document.getElementById("shaheen")) return;
    const wrap = document.createElement("div");
    wrap.id = "shaheen";
    wrap.innerHTML = `<div class="shaheen-fab"><button type="button" data-open aria-label="${t("shaheen.name")} — ${t("shaheen.role")}" aria-haspopup="dialog">
        <img src="assets/characters/shaheen-avatar.png" alt=""></button><span class="tip" aria-hidden="true">${t("shaheen.name")}</span></div>
      <section class="drawer" role="dialog" aria-label="${t("shaheen.name")}" aria-modal="false">
        <div class="drawer-head"><img src="assets/characters/shaheen-avatar.png" alt=""><div style="flex:1"><b>${t("shaheen.name")}</b><p>${t("shaheen.role")}</p></div>
          <button class="icon-btn" type="button" data-close aria-label="${t("common.close")}" style="background:transparent;border:0">${icon("close", 20)}</button></div>
        <div class="chat-log" data-log aria-live="polite"></div>
        <form class="chat-input" data-form><label class="sr-only" for="shq">${t("chat.placeholder")}</label>
          <textarea class="input" rows="1" id="shq" data-input autocomplete="off" placeholder="${t("shaheen.ask")}" maxlength="1000"></textarea>
          <button class="btn btn-primary" type="submit" aria-label="${t("chat.send")}">${icon("send", 18).replace("<svg", '<svg class="flip"')}</button></form>
      </section>`;
    document.body.appendChild(wrap);
    const drawer = wrap.querySelector(".drawer"), fab = wrap.querySelector(".shaheen-fab");
    mountChat(drawer, { key: "chat", role: "shaheen", hello: t("chat.hello") });
    const open = () => { drawer.classList.add("open"); fab.style.display = "none"; drawer.querySelector("[data-input]").focus(); };
    const close = () => { drawer.classList.remove("open"); fab.style.display = ""; wrap.querySelector("[data-open]").focus(); };
    wrap.querySelector("[data-open]").addEventListener("click", open);
    wrap.querySelector("[data-close]").addEventListener("click", close);
    drawer.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
  }

  function renderChrome() {
    renderPublicNav(); renderFooter(); renderShell();
    const old = document.getElementById("shaheen"); if (old) old.remove();
    mountShaheen();
  }
  function requireAuth() {
    if (document.body.dataset.auth === "required" && !AuthService.current()) {
      location.replace("login.html?next=" + encodeURIComponent(location.pathname.split("/").pop() + location.search));
      return false;
    }
    // each account type stays in its own workspace
    const page = location.pathname.split("/").pop() || "index.html";
    if (AuthService.current() && document.body.dataset.auth === "required") {
      if (isInvestor() && FOUNDER_PAGES.includes(page)) { location.replace("investor.html"); return false; }
      if (!isInvestor() && INVESTOR_PAGES.includes(page)) { location.replace("dashboard.html"); return false; }
    }
    return true;
  }

  /* ---------------- rule-based recommendations ---------------- */
  function recommendations(code) {
    const c = catByCode(code), e = evaluate(code), f = c.feature_gap[0], comp = c.competitors[0];
    const share = Math.round(c.saudi_share * 100), d = c.demand;
    const comps = c.competitors.flatMap(p => p.complaints);
    const topComplaint = comps.length ? (lang === "ar" ? comps[0].ar : comps[0].en) : null;
    if (lang === "ar") return {
      why: `حصة المنتجات السعودية في ${c.ar} ${share}% بس (${c.saudi} من ${c.saudi + c.foreign} منتج)${d ? `، والبحث عنه في السعودية متوقع ${d.growth >= 0 ? "يزيد" : "ينقص"} ${Math.abs(d.growth)}%` : ""}.`,
      gap: f ? `خاصية «${f.ar}» يذكرها ${f.foreign}% من المنتجات الأجنبية مقابل ${f.saudi}% من السعودية.` : "ما فيه بيانات خصائص كافية.",
      adv: `دعم عربي كامل، وربط مع الأنظمة السعودية${c.regulations.length ? ` (${[...new Set(c.regulations.map(r => r.type_ar))].slice(0, 2).join("، ")})` : ""}، واستضافة داخل المملكة.`,
      dir: `ابدأ بمنافسة ${comp ? comp.name : "المنتجات الأجنبية"} في الخصائص الناقصة محلياً${topComplaint ? `، وعالج أبرز شكوى من عملائه: «${topComplaint}»` : ""}.`,
      risk: (e.lowData ? "بيانات الطلب السعودية قليلة لهذا المجال، فالنتيجة أقل ثقة. " : "") + (d && d.growth < 0 ? "الطلب المتوقع نازل شوي، فركّز على شريحة واضحة. " : "") + "المنافسون الأجانب لهم قاعدة عملاء كبيرة.",
      next: ["أكمل ملف المؤسس عشان نطابقك مع برامج الدعم.", "راجع المنافسين وحدد 3 خصائص تبدأ فيها.", d ? `خطط للإطلاق في ${monthName(d.best)}.` : "اختبر الطلب بمقابلات مع 10 شركات قبل البناء."]
    };
    return {
      why: `Saudi products are only ${share}% of ${c.en} (${c.saudi} of ${c.saudi + c.foreign})${d ? `, and Saudi search interest is expected to ${d.growth >= 0 ? "grow" : "drop"} ${Math.abs(d.growth)}%` : ""}.`,
      gap: f ? `“${f.en}” is mentioned by ${f.foreign}% of foreign products vs ${f.saudi}% of Saudi products.` : "Not enough feature data.",
      adv: `Full Arabic support, integration with Saudi systems${c.regulations.length ? ` (${[...new Set(c.regulations.map(r => r.type_en))].slice(0, 2).join(", ")})` : ""}, and in-Kingdom hosting.`,
      dir: `Compete with ${comp ? comp.name : "foreign products"} on locally missing features${topComplaint ? `, and solve its customers’ top complaint: “${topComplaint}”` : ""}.`,
      risk: (e.lowData ? "Saudi demand data is limited for this category, so confidence is lower. " : "") + (d && d.growth < 0 ? "Expected demand is slightly declining; focus on a clear segment. " : "") + "Foreign competitors have large customer bases.",
      next: ["Complete your founder profile to match support programs.", "Review competitors and pick 3 features to start with.", d ? `Plan to launch in ${monthName(d.best)}.` : "Test demand with 10 company interviews before building."]
    };
  }

  /* ---------------- assistant retrieval (no LLM) ---------------- */
  const norm = s => (s || "").toLowerCase().replace(/[ً-ْ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  const STOP = new Set(["في", "من", "على", "عن", "هل", "وش", "ما", "كم", "او", "the", "a", "an", "of", "to", "is", "for", "in", "do", "i", "my", "how", "what", "which", "and", "لازم", "اول", "يوم"]);
  function tokens(s) { return norm(s).split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 1 && !STOP.has(w)).map(w => w.replace(/^ال/, "")); }
  function docs() {
    const out = [];
    D.obligations.forEach(o => out.push({ title: L(o).name, body: `${o.ar.name} ${o.en.name} ${o.ar.authority} ${o.en.authority} ${o.ar.fees || ""} ${o.en.fees} ${o.ar.when || ""} ${o.en.when}`,
      answer: `${L(o).name} — ${t("req.authority")}: ${L(o).authority}. ${t("req.fees")}: ${L(o).fees || t("common.na")}. ${t("req.when")}: ${L(o).when || "—"}.`, url: o.url, official: o.official }));
    D.programs.forEach(p => out.push({ title: L(p).name, body: `${p.ar.name} ${p.en.name} ${p.ar.offers} ${p.en.offers} ${p.ar.eligibility} ${p.en.eligibility} دعم برنامج تمويل support program funding startup ناشئه`,
      answer: `${L(p).name} (${L(p).authority}): ${L(p).offers}. ${t("fund.elig")}: ${L(p).eligibility}.`, url: p.url, official: p.official }));
    D.investors.forEach(v => out.push({ title: L(v).name, body: `${v.ar.name} ${v.en.name} ${v.ar.type} ${v.en.type} ${v.ar.why} ${v.en.why} مستثمر investor`,
      answer: `${L(v).name} — ${L(v).type}: ${L(v).why}.`, url: v.url, official: v.official }));
    cats.forEach(c => c.regulations.forEach(r => out.push({ title: `${catName(c)}: ${lang === "ar" ? r.type_ar : r.type_en}`, body: `${c.ar} ${c.en} ${c.code} ${r.type_ar} ${r.type_en} ${r.req_ar} ${r.authority} نظام انظمه regulation`,
      answer: `${catName(c)} — ${lang === "ar" ? r.type_ar : r.type_en}: ${r.req_ar} (${r.authority})`, url: r.url, official: r.official })));
    return out;
  }
  function retrieve(q, k = 3) {
    const qt = tokens(q);
    if (!qt.length) return [];
    return docs().map(d => { const dt = new Set(tokens(d.title + " " + d.body)); return { d, s: qt.reduce((a, w) => a + (dt.has(w) ? 1 : 0), 0) }; })
      .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, k).map(x => x.d);
  }

  /* ---------------- boot ---------------- */
  function boot(init, { refreshScores = true } = {}) {
    if (!requireAuth()) return;
    if (document.body.dataset.nav) Store.set("visited_" + document.body.dataset.nav, true);
    document.addEventListener("DOMContentLoaded", async () => {
      applyLang();
      try {
        if (refreshScores) await syncScores();
        if (init) await init();
      } catch (error) {
        const content = document.getElementById("content");
        if (!content || document.body.dataset.auth !== "required") throw error;
        content.textContent = t("project.loadError");
      }
    });
  }

  // chat boxes: grow with the text, Enter sends, Shift+Enter adds a new line
  const growChat = e => {
    const box = e.target.closest?.(".chat-input textarea");
    if (box) { box.style.height = "auto"; box.style.height = box.scrollHeight + 2 + "px"; }
  };
  document.addEventListener("input", growChat);
  document.addEventListener("focusin", growChat);
  document.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.target.matches?.(".chat-input textarea")) {
      e.preventDefault();
      e.target.form.requestSubmit();
    }
  });
  document.addEventListener("submit", e => {
    const box = e.target.querySelector?.("textarea");
    if (box) box.style.height = "";
  });

  /* ---------------- dates: Hijri (Umm al-Qura) and Gregorian ---------------- */
  const HIJRI_LOCALE = "ar-SA-u-ca-islamic-umalqura-nu-latn";
  const GREGORIAN_LOCALE = "ar-u-ca-gregory-nu-latn";
  const HIJRI_NUMERIC = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" });
  /* Saudi official days: fixed Gregorian dates, and Hijri ones by the Umm al-Qura calendar */
  const OFFICIAL_GREGORIAN = [[2, 22, "يوم التأسيس"], [3, 11, "يوم العلم"], [9, 23, "اليوم الوطني"]];
  const OFFICIAL_HIJRI = [[1, 1, "رأس السنة الهجرية"], [9, 1, "بداية شهر رمضان"], [10, 1, "عيد الفطر"], [12, 9, "يوم عرفة"], [12, 10, "عيد الأضحى"]];
  const dates = {
    hijri: (value, options = { day: "numeric", month: "long", year: "numeric" }) => new Intl.DateTimeFormat(HIJRI_LOCALE, options).format(new Date(value)),
    gregorian: (value, options = { day: "numeric", month: "long", year: "numeric" }) => new Intl.DateTimeFormat(GREGORIAN_LOCALE, options).format(new Date(value)),
    time: value => new Intl.DateTimeFormat(GREGORIAN_LOCALE, { hour: "numeric", minute: "2-digit" }).format(new Date(value)),
    /* { day, month, year } of the Umm al-Qura calendar */
    hijriParts(value) {
      const parts = HIJRI_NUMERIC.formatToParts(new Date(value));
      const get = type => parseInt(parts.find(part => part.type === type)?.value, 10);
      return { day: get("day"), month: get("month"), year: get("year") };
    },
    /* "YYYY-MM-DD" in local time, for <input type="date"> and day keys */
    key: value => { const d = new Date(value); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); },
    /* official days between two dates (end excluded), as read-only calendar events */
    official(from, to) {
      const days = [];
      const d = new Date(from); d.setHours(0, 0, 0, 0);
      for (; d < new Date(to); d.setDate(d.getDate() + 1)) {
        const h = dates.hijriParts(d);
        const names = [
          ...OFFICIAL_GREGORIAN.filter(([m, day]) => d.getMonth() + 1 === m && d.getDate() === day),
          ...OFFICIAL_HIJRI.filter(([m, day]) => h.month === m && h.day === day)
        ].map(([, , name]) => name);
        names.forEach(name => days.push({ id: "official-" + dates.key(d) + "-" + name, title: name, start: new Date(d).toISOString(),
          kind: "official", allDay: true, readOnly: true }));
      }
      return days;
    },
    /* both calendars in one line, e.g. "12 جمادى الآخرة 1448 هـ · 3 ديسمبر 2026 · 9:00 ص" */
    both(value, withTime = true) {
      return dates.hijri(value) + " · " + dates.gregorian(value) + (withTime ? " · " + dates.time(value) : "");
    }
  };

  window.W = { t, lang: () => lang, onLang, textPreferences, setTextPreference, icon, esc, fmt, L, qs, cats, catByCode, catName, monthName, currentCat, badge, statusBadge, toast,
    priceLabel, arabicLabel, pct, evaluate, scores, suggestedPrice, suggestCategory, gauge, lineChart, hbars, recommendations, retrieve, boot, applyLang, D, mountChat, msgHtml, askAssistant, dates, isInvestor, homePage };
})();
