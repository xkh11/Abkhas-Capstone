W.boot(function () {
  const { t, esc, fmt, cats, catName, D } = W;
  let hover = null, pinned = null;

  // ring geometry in container-width units (cqw). Wide screens: card outside the ring at the arrow's end.
  // Narrow screens: bigger ring, short arrow, card below the ring.
  const narrowMQ = window.matchMedia("(max-width: 640px)");
  const G = () => narrowMQ.matches ? { R: 31, NODE: 13, CY: 50, H: 100, gap: 6 } : { R: 22, NODE: 10, CY: 45, H: 90, gap: 8 };
  const ang = k => (k / cats.length) * 2 * Math.PI - Math.PI / 2;
  const fillFor = p => (p < 12 ? "#0E3B2E" : p < 20 ? "#3E6B4F" : "#B98F55");
  const shareOf = c => Math.round(c.saudi / (c.saudi + c.foreign) * 100);

  // nodes are built once per render; hover only updates classes and the overlay (arrow + card)
  function buildRing() {
    const ring = document.getElementById("ring"), { R, NODE, H } = G();
    ring.classList.toggle("narrow", narrowMQ.matches);
    ring.style.aspectRatio = `100 / ${H}`;
    const core = 2 * (R - NODE / 2 - 2.5);
    ring.innerHTML = `<div class="ring-core dots" aria-hidden="true" style="width:${core}cqw;height:${core}cqw;left:calc(50% - ${core / 2}cqw);top:calc(50% - ${core / 2}cqw)"><b>${fmt(cats.length)}</b><span>${t("l.secCore")}</span></div><div id="ringOverlay"></div>` +
      cats.map((c, i) => {
        const a = ang(i);
        return `<button type="button" class="ring-node${c.code.length > 4 ? " long" : ""}" data-i="${i}" aria-pressed="false"
          aria-label="${esc(catName(c))}، ${t("l.secCounts", { s: c.saudi, f: c.foreign })}"
          style="width:${NODE}cqw;height:${NODE}cqw;left:calc(50% + ${(R * Math.cos(a)).toFixed(2)}cqw);top:calc(50% + ${(R * Math.sin(a)).toFixed(2)}cqw);background:${fillFor(shareOf(c))}">${esc(c.code)}</button>`;
      }).join("");
    ring.querySelectorAll(".ring-node").forEach(b => {
      const i = +b.dataset.i;
      b.addEventListener("mouseenter", () => { hover = i; update(); });
      b.addEventListener("mouseleave", () => { hover = null; update(); });
      b.addEventListener("focus", () => { hover = i; update(); });
      b.addEventListener("blur", () => { hover = null; update(); });
      b.addEventListener("click", () => { pinned = pinned === i ? null : i; update(); });
    });
    update();
  }
  function update() {
    const active = hover ?? pinned;
    const ring = document.getElementById("ring");
    ring.querySelectorAll(".ring-node").forEach(b => {
      const on = +b.dataset.i === active;
      b.classList.toggle("on", on); b.setAttribute("aria-pressed", on);
    });
    const ov = document.getElementById("ringOverlay"), below = document.getElementById("ringBelow");
    if (active === null) { ov.innerHTML = ""; ov.dataset.i = ""; below.innerHTML = ""; return; }
    if (ov.dataset.i === String(active)) return;            // already showing this one
    ov.dataset.i = String(active);
    const { R, NODE, CY, H, gap } = G(), narrow = narrowMQ.matches;
    const c = cats[active], a = ang(active), co = Math.cos(a), sn = Math.sin(a), p = shareOf(c);
    const pt = r => [(50 + r * co).toFixed(2), (CY + r * sn).toFixed(2)];
    const [x1, y1] = pt(R + NODE / 2 + 1), [x2, y2] = pt(R + NODE / 2 + gap), L = R + NODE / 2 + gap + 1.5;
    const card = `<div><div class="code ltr">${esc(c.code)}</div><h3>${esc(catName(c))}</h3>
        <p>${t("l.secCounts", { s: fmt(c.saudi), f: fmt(c.foreign) })}</p>
        <div class="share-bar"><span style="width:${p}%"></span></div>
        <p style="color:var(--navy);font-weight:700">${t("l.secShare", { p })}</p></div>`;
    ov.innerHTML = `<svg class="arrow" viewBox="0 0 100 ${H}" aria-hidden="true">
        <defs><marker id="arrowHead" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="#8C3B2A"/></marker></defs>
        <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#8C3B2A" stroke-width="${narrow ? .7 : .45}" stroke-linecap="round" marker-end="url(#arrowHead)"/></svg>` +
      (narrow ? "" : `<div class="ring-card" role="status" style="left:calc(50% + ${(L * co).toFixed(2)}cqw);top:calc(50% + ${(L * sn).toFixed(2)}cqw);transform:translate(${(-50 + 50 * co).toFixed(1)}%,${(-50 + 50 * sn).toFixed(1)}%)">${card}</div>`);
    below.innerHTML = narrow ? `<div class="ring-card below" role="status">${card}</div>` : "";
  }

  function render() {
    document.getElementById("stations").innerHTML = [1, 2, 3, 4, 5].map(n =>
      `<li><b>${fmt(n)}</b><h3>${t("l.st" + n)}</h3><p class="muted small" style="margin:0">${t("l.st" + n + "t")}</p></li>`).join("");
    const gen = D.generated ? ` (${esc(String(D.generated).slice(0, 10))})` : "";
    document.getElementById("secNote").textContent = t("l.secNote") + gen;
    buildRing();
    showLegal();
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
  window.addEventListener("hashchange", showLegal);
  narrowMQ.addEventListener("change", () => { hover = null; buildRing(); });
  const scrollLines = [...document.querySelectorAll(".vision-mission article, .vision-divider")];
  let lineFrame = 0;

  function updateScrollLines() {
    lineFrame = 0;
    const start = window.innerHeight * 0.94;
    const end = window.innerHeight * 0.38;
    const insets = scrollLines.map(line => {
      const { top, width } = line.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (start - top) / (start - end)));
      return Math.max(0, (width - 3) * (1 - progress) / 2);
    });
    scrollLines.forEach((line, i) => line.style.setProperty("--line-inset", `${insets[i]}px`));
  }

  function scheduleScrollLines() {
    if (!lineFrame) lineFrame = requestAnimationFrame(updateScrollLines);
  }

  window.addEventListener("scroll", scheduleScrollLines, { passive: true });
  window.addEventListener("resize", scheduleScrollLines);
  window.addEventListener("load", scheduleScrollLines, { once: true });
  W.onLang(scheduleScrollLines);
  scheduleScrollLines();
  W.onLang(render);
  render();
});
