/* Shared by the investor pages and the founder's project dashboard: listing cards and deal cards.
   A deal goes interest → meeting → offer → agreed → invested (Invest in api.js, supabase/012_investors.sql).
   «declined» (by the founder) and «withdrawn» (by the investor) end it; the investor may ask again.
   Abkhas moves no money: both sides confirm here that the investment happened outside it. */
(function () {
  const { esc, fmt, icon, dates, toast, catByCode, catName } = W;

  const STEPS = [["interest", "الاهتمام"], ["meeting", "التعارف والاجتماع"], ["offer", "عرض الاستثمار"], ["agreed", "الاتفاق"], ["invested", "تم الاستثمار"]];
  const BADGE = {
    interest: ["بانتظار رد رائد الأعمال", "طلب جديد"],
    meeting: ["تعارف واجتماع", "تعارف واجتماع"],
    offer: ["عرض استثمار", "عرض استثمار"],
    agreed: ["تم الاتفاق", "تم الاتفاق"],
    invested: ["تم الاستثمار", "تم الاستثمار"],
    declined: ["اعتذر رائد الأعمال", "اعتذرت عنه"],
    withdrawn: ["انسحبت", "انسحب المستثمر"]
  };
  const ACTIVE = ["interest", "meeting", "offer", "agreed"];

  const money = value => `${fmt(Math.round(value))} ريال`;
  const valuation = (amount, equity) => (amount && equity ? amount / (equity / 100) : null);
  /* "٢٠٠٬٠٠٠", "200,000" or "200 000" → 200000; empty or not a number → null */
  const toNumber = value => {
    const text = String(value ?? "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
      .replace(/[,،٬\s]/g, "").replace("٫", ".");
    return text && Number.isFinite(Number(text)) ? Number(text) : null;
  };
  const SETUP = "خاصية الاستثمار تحتاج تفعيل في قاعدة البيانات: شغّل supabase/012_investors.sql في Supabase.";
  const needsSetup = error => ["PGRST205", "42P01"].includes(error?.code);
  function errorText(error) {
    if (needsSetup(error)) return SETUP;
    if (error?.code === "23514") return "هالخطوة ما تنفع الحين. حدّث الصفحة وشوف آخر حالة للطلب.";
    if (error?.code === "42501") return "ما تقدر تسوي هالخطوة من حسابك.";
    if (error?.code === "23505") return "عندك طلب على هذا المشروع من قبل.";
    return "تعذّر الحفظ. حاول مرة ثانية.";
  }

  /* who the deal waits for: "founder", "investor", "both" or null */
  function waitingOn(deal) {
    if (deal.status === "interest") return "founder";
    if (deal.status === "meeting") return "investor";
    if (deal.status === "offer") return deal.offeredBy === "founder" ? "investor" : "founder";
    if (deal.status === "agreed") {
      if (!deal.investorConfirmed && !deal.founderConfirmed) return "both";
      return deal.investorConfirmed ? "founder" : "investor";
    }
    return null;
  }
  const needsMe = (deal, role) => [role, "both"].includes(waitingOn(deal));
  const isActive = deal => ACTIVE.includes(deal.status);

  function hint(deal, role) {
    const mine = role === "investor" ? deal.investorConfirmed : deal.founderConfirmed;
    const other = role === "investor" ? "رائد الأعمال" : "المستثمر";
    switch (deal.status) {
      case "interest": return role === "investor"
        ? "أرسلت اهتمامك. ننتظر رد رائد الأعمال، وإذا قبل يظهر لك اسمه وإيميله عشان تتواصلون."
        : "مستثمر مهتم بمشروعك. إذا قبلت يظهر له اسمك وإيميلك عشان تتواصلون وتحددون اجتماع.";
      case "meeting": return role === "investor"
        ? "قبل رائد الأعمال طلبك. تواصلوا وحددوا موعد اجتماع، وبعده قدّم عرض الاستثمار."
        : "تواصل مع المستثمر وحددوا موعد اجتماع. بعده يقدّم المستثمر عرضه هنا.";
      case "offer": return deal.offeredBy === role
        ? `أرسلت العرض وننتظر رد ${other}.`
        : role === "investor" ? "رائد الأعمال أرسل عرض مقابل: اقبله أو قدّم عرض جديد." : "وصلك عرض استثمار: اقبله أو قدّم عرض مقابل أو اعتذر.";
      case "agreed": return mine
        ? `أكدت إن الاستثمار تم. ننتظر تأكيد ${other}.`
        : "اتفقتم! بعد توقيع الاتفاقية وتحويل المبلغ بينكم (خارج أبخص) أكّد هنا إن الاستثمار تم.";
      case "invested": return "تم الاستثمار وأكده الطرفان.";
      case "declined": return role === "investor" ? "اعتذر رائد الأعمال عن هذا الطلب. تقدر ترسل طلب جديد بعدين." : "اعتذرت عن هذا الطلب.";
      case "withdrawn": return role === "investor" ? "انسحبت من هذا الطلب. تقدر ترسل طلب جديد بعدين." : "انسحب المستثمر من هذا الطلب.";
      default: return "";
    }
  }

  function stepperHtml(deal) {
    const ended = ["declined", "withdrawn"].includes(deal.status);
    const reached = ended ? (deal.amount ? 2 : deal.founderContact ? 1 : 0) : STEPS.findIndex(([key]) => key === deal.status);
    return `<ol class="deal-steps${ended ? " is-ended" : ""}" aria-label="مراحل الصفقة">${STEPS.map(([key, label], i) => {
      const state = i < reached || deal.status === "invested" ? "done" : i === reached ? "current" : "";
      return `<li class="${state}"${state === "current" ? ' aria-current="step"' : ""}><span class="deal-dot" aria-hidden="true">${state === "done" ? icon("check", 12) : fmt(i + 1)}</span><span>${label}</span></li>`;
    }).join("")}</ol>`;
  }

  const datetimeValue = value => {
    if (!value) return "";
    const d = new Date(value);
    return `${W.dates.key(d)}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  };

  function formsHtml(deal, role, defaults) {
    const id = esc(deal.id);
    const offer = `<form class="deal-form" data-form="offer" hidden novalidate>
        <div class="deal-form-grid">
          <div class="field"><label for="amount-${id}">المبلغ (ريال)</label>
            <input class="input ltr" id="amount-${id}" name="amount" inputmode="numeric" autocomplete="off" value="${esc(deal.amount ?? defaults.ask ?? "")}">
            <span class="error-text">اكتب مبلغ أكبر من صفر.</span></div>
          <div class="field"><label for="equity-${id}">الحصة (٪)</label>
            <input class="input ltr" id="equity-${id}" name="equity" inputmode="decimal" autocomplete="off" value="${esc(deal.equity ?? defaults.equity ?? "")}">
            <span class="error-text">الحصة بين 0.1 و 100.</span></div>
        </div>
        <div class="field"><label for="terms-${id}">الشروط <span class="muted">(اختياري)</span></label>
          <textarea class="input" id="terms-${id}" name="terms" rows="2" maxlength="1000" placeholder="مثال: الدفع على دفعتين، مقعد في مجلس الإدارة…">${esc(deal.terms || "")}</textarea></div>
        <p class="small muted" data-valuation></p>
        <div class="row"><button class="btn btn-primary btn-sm" type="submit">${deal.status === "offer" && deal.offeredBy !== role ? "أرسل العرض المقابل" : "أرسل العرض"}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-close-form>إلغاء</button></div>
      </form>`;
    const meeting = (name, button, note) => `<form class="deal-form" data-form="${name}" hidden novalidate>
        <div class="field"><label for="${name}-${id}">موعد الاجتماع${name === "accept" ? ` <span class="muted">(اختياري)</span>` : ""}</label>
          <input class="input ltr" id="${name}-${id}" name="meetingAt" type="datetime-local" value="${esc(datetimeValue(deal.meetingAt))}">
          <span class="error-text">اختر موعد.</span></div>
        ${note ? `<p class="small muted">${note}</p>` : ""}
        <div class="row"><button class="btn btn-primary btn-sm" type="submit">${button}</button>
          <button class="btn btn-ghost btn-sm" type="button" data-close-form>إلغاء</button></div>
      </form>`;
    const reask = `<form class="deal-form" data-form="reask" hidden novalidate>
        <div class="field"><label for="reask-${id}">رسالتك لرائد الأعمال</label>
          <textarea class="input" id="reask-${id}" name="message" rows="3" maxlength="1000">${esc(deal.message || "")}</textarea></div>
        <div class="row"><button class="btn btn-primary btn-sm" type="submit">أرسل الطلب</button>
          <button class="btn btn-ghost btn-sm" type="button" data-close-form>إلغاء</button></div>
      </form>`;
    const forms = [];
    if (["meeting", "offer"].includes(deal.status) && (role === "investor" || (deal.status === "offer" && deal.offeredBy === "investor"))) forms.push(offer);
    if (["meeting", "offer", "agreed"].includes(deal.status)) forms.push(meeting("meeting", "حفظ الموعد", "الموعد يظهر في تقويمك وتقويم الطرف الثاني."));
    if (role === "founder" && deal.status === "interest") forms.push(meeting("accept", "اقبل الطلب", "يظهر للمستثمر اسمك وإيميلك عشان تتواصلون."));
    if (role === "investor" && ["declined", "withdrawn"].includes(deal.status)) forms.push(reask);
    return forms.join("");
  }

  function actionsHtml(deal, role) {
    const b = (attr, label, kind = "btn-outline") => `<button class="btn ${kind} btn-sm" type="button" ${attr}>${label}</button>`;
    const mineConfirmed = role === "investor" ? deal.investorConfirmed : deal.founderConfirmed;
    const out = [];
    if (role === "founder") {
      if (deal.status === "interest") out.push(b('data-open="accept"', "اقبل الطلب", "btn-primary"), b('data-act="decline"', "اعتذر"));
      if (deal.status === "meeting") out.push(b('data-open="meeting"', deal.meetingAt ? "غيّر الموعد" : "حدد موعد"), b('data-act="decline"', "اعتذر"));
      if (deal.status === "offer" && deal.offeredBy === "investor") out.push(b('data-act="accept-offer"', "اقبل العرض", "btn-primary"), b('data-open="offer"', "عرض مقابل"), b('data-act="decline"', "اعتذر"));
      if (deal.status === "offer" && deal.offeredBy === "founder") out.push(b('data-open="meeting"', deal.meetingAt ? "غيّر الموعد" : "حدد موعد"));
    } else {
      if (deal.status === "meeting") out.push(b('data-open="offer"', "قدّم عرض استثمار", "btn-primary"), b('data-open="meeting"', deal.meetingAt ? "غيّر الموعد" : "حدد موعد"));
      if (deal.status === "offer" && deal.offeredBy === "founder") out.push(b('data-act="accept-offer"', "اقبل العرض", "btn-primary"), b('data-open="offer"', "عرض جديد"));
      if (deal.status === "offer" && deal.offeredBy === "investor") out.push(b('data-open="offer"', "عدّل عرضك"));
      if (["declined", "withdrawn"].includes(deal.status)) out.push(b('data-open="reask"', "أرسل طلب جديد"));
    }
    if (deal.status === "agreed" && !mineConfirmed) out.push(b('data-act="confirm"', `${icon("check", 15)} تم الاستثمار`, "btn-primary"));
    if (role === "investor" && ACTIVE.includes(deal.status)) out.push(b('data-act="withdraw"', "انسحب", "btn-ghost"));
    return out.length ? `<div class="row deal-actions">${out.join("")}</div>` : "";
  }

  /* one deal: title, steps, what happened so far, what to do next */
  function cardHtml(deal, role, { defaults = {}, showProject = role === "investor" } = {}) {
    const contact = role === "investor" ? deal.founderContact : deal.investorContact;
    const title = showProject ? deal.projectName || "مشروع" : contact?.name || "مستثمر";
    const badge = BADGE[deal.status]?.[role === "investor" ? 0 : 1] || deal.status;
    const tone = deal.status === "invested" ? "is-good" : ["declined", "withdrawn"].includes(deal.status) ? "is-off" : needsMe(deal, role) ? "is-turn" : "";
    const value = valuation(deal.amount, deal.equity);
    const facts = [
      contact ? ["التواصل", `<bdi>${esc(contact.name || "")}</bdi>${contact.email ? ` · <a href="mailto:${esc(contact.email)}" dir="ltr">${esc(contact.email)}</a>` : ""}`] : null,
      role === "founder" && contact?.bio ? ["نبذة", esc(contact.bio)] : null,
      deal.message ? [role === "investor" ? "رسالتك" : "رسالة المستثمر", esc(deal.message)] : null,
      deal.meetingAt ? ["الاجتماع", esc(dates.both(deal.meetingAt))] : null,
      deal.amount ? [deal.offeredBy === role ? "عرضك" : role === "investor" ? "عرض رائد الأعمال" : "عرض المستثمر",
        `${esc(money(deal.amount))} مقابل ${esc(fmt(deal.equity))}٪${value ? ` <span class="muted">· تقييم ضمني ${esc(money(value))}</span>` : ""}`] : null,
      deal.terms ? ["الشروط", esc(deal.terms)] : null,
      deal.status === "agreed" ? ["التأكيد", `${deal.investorConfirmed ? "✓" : "…"} المستثمر · ${deal.founderConfirmed ? "✓" : "…"} رائد الأعمال`] : null
    ].filter(Boolean);
    return `<article class="card deal-card ${tone}" data-deal="${esc(deal.id)}">
        <header class="deal-head">
          <div><h3>${showProject ? `<a href="opportunity.html?id=${encodeURIComponent(deal.projectId)}">${esc(title)}</a>` : esc(title)}</h3>
            <span class="small muted">آخر تحديث ${esc(dates.gregorian(deal.updated || deal.created))}</span></div>
          <span class="deal-badge">${needsMe(deal, role) ? `${icon("bell", 13)} ` : ""}${esc(badge)}</span>
        </header>
        ${stepperHtml(deal)}
        <p class="deal-hint">${esc(hint(deal, role))}</p>
        ${facts.length ? `<dl class="deal-facts">${facts.map(([label, html]) => `<div><dt>${label}</dt><dd>${html}</dd></div>`).join("")}</dl>` : ""}
        ${actionsHtml(deal, role)}
        ${formsHtml(deal, role, defaults)}
      </article>`;
  }

  /* wires the cards inside root; onChange(updatedDeal) after each step is saved. contact() gives what this user shares. */
  function bind(root, { deals, role, onChange, contact }) {
    root.querySelectorAll(".deal-card").forEach(card => {
      const deal = deals.find(item => item.id === card.dataset.deal);
      if (!deal) return;
      const forms = card.querySelectorAll(".deal-form");
      const busy = on => card.querySelectorAll("button").forEach(button => { button.disabled = on; });
      async function save(patch, message) {
        busy(true);
        try {
          const updated = await Invest.updateDeal(deal, patch);
          toast(message);
          await onChange(updated);
        } catch (error) {
          busy(false);
          toast(errorText(error), "err");
        }
      }
      card.querySelectorAll("[data-open]").forEach(button => button.addEventListener("click", () => {
        forms.forEach(form => { form.hidden = form.dataset.form !== button.dataset.open || !form.hidden; });
        card.querySelector(`[data-form="${button.dataset.open}"]:not([hidden]) input, [data-form="${button.dataset.open}"]:not([hidden]) textarea`)?.focus();
      }));
      card.querySelectorAll("[data-close-form]").forEach(button => button.addEventListener("click", () => { button.closest("form").hidden = true; }));

      card.querySelectorAll("[data-act]").forEach(button => button.addEventListener("click", () => {
        const act = button.dataset.act;
        if (act === "decline" && confirm("تعتذر عن هذا الطلب؟ يقدر المستثمر يرسل طلب جديد بعدين.")) save({ status: "declined" }, "تم الاعتذار عن الطلب.");
        if (act === "withdraw" && confirm("تنسحب من هذا الطلب؟")) save({ status: "withdrawn" }, "انسحبت من الطلب.");
        if (act === "accept-offer") save({ status: "agreed" }, "تم الاتفاق! أكّدوا إتمام الاستثمار بعد التحويل.");
        if (act === "confirm" && confirm("تأكد إن الاستثمار تم فعلاً (وقّعتوا الاتفاقية وانحوّل المبلغ)؟")) {
          save(role === "investor" ? { status: "agreed", investorConfirmed: true } : { status: "agreed", founderConfirmed: true }, "تم تأكيدك.");
        }
      }));

      const offerForm = card.querySelector('[data-form="offer"]');
      if (offerForm) {
        const { amount, equity, terms } = offerForm.elements;
        const showValue = () => {
          const v = valuation(toNumber(amount.value), toNumber(equity.value));
          offerForm.querySelector("[data-valuation]").textContent = v ? `التقييم الضمني للمشروع: ${money(v)}` : "";
        };
        showValue();
        amount.addEventListener("input", showValue);
        equity.addEventListener("input", showValue);
        offerForm.addEventListener("submit", event => {
          event.preventDefault();
          const a = toNumber(amount.value), e = toNumber(equity.value);
          const badA = !(a > 0), badE = !(e >= 0.1 && e <= 100);
          amount.closest(".field").classList.toggle("invalid", badA);
          equity.closest(".field").classList.toggle("invalid", badE);
          if (badA || badE) { (badA ? amount : equity).focus(); return; }
          save({ status: "offer", amount: a, equity: e, terms: terms.value.trim() || null }, "تم إرسال العرض.");
        });
      }
      ["meeting", "accept"].forEach(name => {
        const form = card.querySelector(`[data-form="${name}"]`);
        if (!form) return;
        form.addEventListener("submit", event => {
          event.preventDefault();
          const input = form.elements.meetingAt;
          const bad = name === "meeting" && !input.value;
          input.closest(".field").classList.toggle("invalid", bad);
          if (bad) { input.focus(); return; }
          const meetingAt = input.value ? new Date(input.value).toISOString() : null;
          if (name === "accept") save({ status: "meeting", founderContact: contact(), meetingAt }, "قبلت الطلب، وصار اسمك وإيميلك ظاهر للمستثمر.");
          else save({ meetingAt }, "تم حفظ موعد الاجتماع.");
        });
      });
      const reask = card.querySelector('[data-form="reask"]');
      reask?.addEventListener("submit", event => {
        event.preventDefault();
        save({ status: "interest", message: reask.elements.message.value.trim() || null, investorContact: contact() }, "تم إرسال طلبك من جديد.");
      });
    });
  }

  /* a listing as investors see it in lists */
  function listingCardHtml(listing, { saved = false, deal = null } = {}) {
    const category = catByCode(listing.category);
    const value = valuation(listing.ask, listing.equity);
    const since = listing.launchedAt ? Math.max(0, Math.floor((Date.now() - new Date(listing.launchedAt)) / 864e5)) : null;
    return `<article class="card opp-card">
        <div class="opp-top">
          <span class="opp-field">${esc(category ? catName(category) : listing.category || "مجال آخر")}</span>
          <button class="icon-btn opp-save${saved ? " is-saved" : ""}" type="button" data-watch="${esc(listing.projectId)}" aria-pressed="${saved}"
            aria-label="${saved ? "إزالة من المفضلة" : "إضافة للمفضلة"}: ${esc(listing.name)}" title="${saved ? "في المفضلة" : "أضف للمفضلة"}">${icon("star", 18)}</button>
        </div>
        <h3><a href="opportunity.html?id=${encodeURIComponent(listing.projectId)}">${esc(listing.name)}</a></h3>
        <p class="opp-pitch">${esc(listing.pitch)}</p>
        <dl class="opp-numbers">
          <div><dt>المطلوب</dt><dd>${listing.ask ? esc(money(listing.ask)) : "—"}</dd></div>
          <div><dt>مقابل</dt><dd>${listing.equity ? `${esc(fmt(listing.equity))}٪` : "—"}</dd></div>
          <div><dt>التقييم الضمني</dt><dd>${value ? esc(money(value)) : "—"}</dd></div>
        </dl>
        <div class="opp-foot">
          <span class="small muted">${since === null ? "" : since ? `منطلق من ${fmt(since)} يوم` : "انطلق اليوم"}${listing.city ? ` · ${esc(listing.city)}` : ""}</span>
          ${deal ? `<span class="deal-badge small">${esc(BADGE[deal.status]?.[0] || "")}</span>` : ""}
        </div>
      </article>`;
  }

  /* ---------- monthly charts (project dashboard, opportunity page): one series each, so the title names it (no legend); hover/focus shows the month's value ---------- */
  function niceMax(value, whole) {
    const raw = Math.max(value, 1) / 4;
    const power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].map(n => n * power).find(n => n >= raw && (!whole || Number.isInteger(n)));
    return Math.max(whole ? 1 : step, step) * 4;
  }
  function chartHtml(kind, rows, key, { title, format, color, empty = "سجّل أرقام أول شهر تحت عشان يظهر الرسم." }) {
    const MONTHS = W.t("common.month");
    const monthLabel = k => { const [yy, mm] = k.split("-").map(Number); return `${MONTHS[mm - 1]} ${yy}`; };
    if (!rows.length) {
      return `<div class="pd-chart-empty" role="status">${icon("chart", 22)}<p>${esc(empty)}</p></div>`;
    }
    const w = 640, h = 230, pl = 56, pr = 14, pt = 14, pb = 30;
    const max = niceMax(Math.max(...rows.map(row => row[key])), key === "subscribers");
    const band = (w - pl - pr) / rows.length;
    const cx = i => pl + band * i + band / 2;
    const y = v => pt + (1 - v / max) * (h - pt - pb);
    const ticks = [0, .25, .5, .75, 1].map(f => max * f);
    const grid = ticks.map(v => `<line x1="${pl}" x2="${w - pr}" y1="${y(v)}" y2="${y(v)}" class="pd-grid"/>
      <text x="${pl - 8}" y="${y(v) + 4}" text-anchor="end" class="pd-axis">${esc(fmt(Math.round(v)))}</text>`).join("");
    const every = Math.ceil(rows.length / 8);   // at most ~8 month labels so they never collide
    const labels = rows.map((row, i) => i % every ? "" : `<text x="${cx(i)}" y="${h - 9}" text-anchor="middle" class="pd-axis">${esc(MONTHS[Number(row.month.slice(5, 7)) - 1])} ${row.month.slice(2, 4)}</text>`).join("");
    let marks;
    if (kind === "bar") {
      const bw = Math.min(42, band - 6);
      marks = rows.map((row, i) => {
        const top = y(row[key]), height = Math.max(0, y(0) - top), r = Math.min(4, height);
        const x0 = cx(i) - bw / 2;
        // rounded data-end (top), square at the baseline
        return `<path d="M${x0} ${y(0)} V${top + r} Q${x0} ${top} ${x0 + r} ${top} H${x0 + bw - r} Q${x0 + bw} ${top} ${x0 + bw} ${top + r} V${y(0)} Z" fill="${color}"/>`;
      }).join("");
    } else {
      const d = rows.map((row, i) => `${i ? "L" : "M"}${cx(i).toFixed(1)} ${y(row[key]).toFixed(1)}`).join(" ");
      marks = `<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>` +
        rows.map((row, i) => `<circle cx="${cx(i)}" cy="${y(row[key])}" r="4" fill="${color}" stroke="var(--paper)" stroke-width="2"/>`).join("");
    }
    const hits = rows.map((row, i) => `<rect class="pd-hit" x="${pl + band * i}" y="${pt}" width="${band}" height="${h - pt - pb}" tabindex="0"
      data-tip="${esc(monthLabel(row.month.slice(0, 7)))}: ${esc(format(row[key]))}" data-x="${(cx(i) / w * 100).toFixed(2)}" data-y="${(y(row[key]) / h * 100).toFixed(2)}"
      aria-label="${esc(monthLabel(row.month.slice(0, 7)))}: ${esc(format(row[key]))}"/>`).join("");
    return `<div class="pd-chart">
        <svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title)}" style="direction:ltr">${grid}${labels}${marks}${hits}</svg>
        <div class="pd-tip" role="status" hidden></div>
      </div>`;
  }

  /* hover or focus a month to see its value */
  function bindCharts(root) {
    root.querySelectorAll(".pd-chart").forEach(chart => {
      const tip = chart.querySelector(".pd-tip");
      const show = hit => {
        tip.textContent = hit.dataset.tip;
        tip.style.left = hit.dataset.x + "%";
        tip.style.top = hit.dataset.y + "%";
        tip.hidden = false;
      };
      chart.querySelectorAll(".pd-hit").forEach(hit => {
        hit.addEventListener("pointerenter", () => show(hit));
        hit.addEventListener("focus", () => show(hit));
        hit.addEventListener("pointerleave", () => { tip.hidden = true; });
        hit.addEventListener("blur", () => { tip.hidden = true; });
      });
    });
  }

  /* what the signed-in user shares with the other side */
  function myContact(extra = {}) {
    const user = AuthService.current() || {};
    return { name: user.name || "", email: user.email || "", ...extra };
  }

  window.Deals = { STEPS, BADGE, money, valuation, toNumber, errorText, needsSetup, SETUP, waitingOn, needsMe, isActive,
    cardHtml, bind, listingCardHtml, myContact, chartHtml, bindCharts };
})();
