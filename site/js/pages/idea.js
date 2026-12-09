W.boot(async function () {
  const { t, esc, icon, fmt, qs, cats, catName, catByCode, evaluate, recommendations, gauge, badge, monthName, suggestedPrice } = W;
  const content = document.getElementById("content");
  const categories = cats.map(category => [category.code, catName(category)]);
  const translated = (prefix, values) => values.map(value => [value, t(prefix + value)]);
  const questions = [
    { key: "name", label: "اسم المشروع", prompt: "وش اسم فكرتك؟" },
    { key: "desc", label: "وصف الفكرة", prompt: "كيف توصف فكرتك والمنتج اللي تبي تبنيه؟" },
    { key: "problem", label: "المشكلة", prompt: "وش المشكلة اللي يحلها مشروعك؟" },
    { key: "category", label: "المجال", prompt: "أي مجال أقرب لفكرتك؟", options: categories },
    { key: "customers", label: "العملاء", prompt: "مين العميل اللي تستهدفه؟", options: translated("idea.cust.", ["small", "mid", "large", "gov"]), optional: true },
    { key: "features", label: "المزايا الأساسية", prompt: "وش أهم المزايا اللي تبي تبدأ فيها؟", optional: true },
    { key: "capital", label: "رأس المال", prompt: "كم رأس المال المتاح بالريال؟", options: [["10000", "١٠ آلاف"], ["50000", "٥٠ ألف"], ["100000", "١٠٠ ألف"]], optional: true },
    { key: "hours", label: "الوقت الأسبوعي", prompt: "كم ساعة تقدر تخصص أسبوعيًا؟", options: [["10", "١٠ ساعات"], ["20", "٢٠ ساعة"], ["40", "٤٠ ساعة"]], optional: true },
    { key: "city", label: "المدينة", prompt: "في أي مدينة بتبدأ؟", options: [["Riyadh", "الرياض"], ["Jeddah", "جدة"], ["Dammam", "الدمام"]], optional: true },
    { key: "tech", multi: true, label: "المهارات التقنية", prompt: "وش المهارات التقنية المتوفرة عندك أو عند فريقك؟", options: translated("skill.", ["web", "mobile", "backend", "data", "ai", "security", "design"]), optional: true },
    { key: "biz", multi: true, label: "مهارات الأعمال", prompt: "وش مهارات الأعمال المتوفرة عندكم؟", options: translated("skill.", ["sales", "marketing", "finance", "hr", "pm", "legal"]), optional: true },
    { key: "timeline", label: "المدة", prompt: "متى تبي تطلق أول نسخة؟", options: translated("profile.t", ["3", "6", "12", "24"]), optional: true },
    { key: "stage", label: "مرحلة المشروع", prompt: "وين وصلت في مشروعك؟", options: translated("profile.stage.", ["idea", "proto", "customers"]), optional: true },
    { key: "risk", label: "المخاطرة", prompt: "وش مستوى المخاطرة اللي يناسبك؟", options: translated("profile.risk", ["Low", "Mid", "High"]).map(([value, label]) => [value.toLowerCase(), label]), optional: true }
  ];
  const detailKeys = ["capital", "hours", "city", "tech", "biz", "timeline", "stage", "risk"];
  const id = qs("id");
  let project = { id: crypto.randomUUID(), date: new Date().toISOString(), status: "in_progress" };
  // opened from a market opportunity ("ساهم في المجال"): the category is already chosen, so Hur skips that question
  if (!id && catByCode(qs("cat"))) project.category = qs("cat");
  let busy = false;
  let message = "";
  let improving = false;   // the improvement card is open, waiting for approval
  let draft = null;        // the improvement as the founder edited it, approved instead of the suggested one
  let editing = false;     // the improvement card shows its edit form
  const picked = { key: null, values: new Set() };   // choices ticked on a multi-choice question (skills), sent together
  let suggestion = null;   // category the model proposed from a typed answer, waiting for the founder's approval: { typed, code, ranked }

  if (id) {
    try {
      project = await DB.getIdea(id);
    } catch {
      content.textContent = t("project.loadError");
      return;
    }
    if (!project) {
      content.textContent = t("project.notFound");
      return;
    }
  }

  function answersFromProject() {
    const answers = {};
    for (const { key, options } of questions) {
      const value = project.details?.[key] ?? project[key];
      if (!value?.length) continue;
      const values = Array.isArray(value) ? value : [value];
      answers[key] = values.map(item => options?.find(([code]) => code === item)?.[1] || item).join("، ");
    }
    return answers;
  }

  function progress() {
    const answers = project.intake?.answers ?? answersFromProject();
    const index = project.intake?.index ?? questions.findIndex(({ key, optional }) => !answers[key] && !optional);
    return { answers, index, question: questions[index] };
  }

  function detailsHtml(answers, complete) {
    const canImprove = complete && project.analysis && !project.improvement && !improving;
    return `<article class="card idea-details">
      <h2>تفاصيل المشروع</h2>
      ${Object.values(answers).some(Boolean) ? `<dl class="idea-answers">${questions.filter(q => answers[q.key]).map(q =>
        `<div><dt>${q.label}</dt><dd>${esc(answers[q.key])}</dd></div>`).join("")}</dl>`
        : "<p class='muted'>تظهر التفاصيل هنا بعد كل إجابة.</p>"}
      ${canImprove ? `<button class="btn btn-primary idea-improve-button" type="button" data-improve>تحسين الفكرة</button>` : ""}
    </article>`;
  }

  /* Idea improvement from the category's market data (the same rules as competitors.html → تحسين الفكرة) */
  function improvementFor() {
    const category = catByCode(project.category);
    if (!category) return null;
    const have = String(project.features || "");
    const themes = {};
    category.competitors.forEach(product => product.complaints.forEach(item => { themes[item.ar] = (themes[item.ar] || 0) + 1; }));
    const price = suggestedPrice(category);
    return {
      features: category.feature_gap.map(feature => feature.ar).filter(feature => !have.includes(feature)).slice(0, 3),
      problems: Object.entries(themes).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([theme]) => theme),
      advantage: "دعم عربي كامل واستضافة داخل المملكة",
      price: price ? price.value : null,
      priceMedian: price ? price.median : null,
      priceProducts: price ? price.n : null,
      launch: category.demand ? category.demand.best : null,
      launchNext: category.demand ? category.demand.second : null,
      segment: t("comp.segText")
    };
  }

  /* The same «تحسين الفكرة» box the competitors page had, shown under the analysis */
  function improvementHtml() {
    const approved = project.improvement;
    const plan = approved || draft || improvementFor();
    if (!plan) return "";
    if (editing && !approved) return improvementFormHtml(plan);
    const heading = text => `<h4 style="font-size:.95rem;color:var(--emerald-dark)">${text}</h4>`;
    const steps = `requirements.html?cat=${encodeURIComponent(project.category)}&idea=${encodeURIComponent(project.id)}`;
    return `<section class="card idea-improve" aria-labelledby="idea-improve-title">
        <div class="card-head"><div><h3 id="idea-improve-title">${approved ? "التحسين المعتمد" : t("comp.opt")}</h3>
          <p class="small muted" style="margin:0">مبني على بيانات المنافسين والطلب في مجال مشروعك.</p></div></div>
        <div class="idea-improve-stats">
          <div class="stat"><div class="stat-label">${t("comp.price")}</div>
            ${plan.price ? `<div class="stat-value" style="font-size:1.15rem">${t("comp.priceVal", { v: fmt(plan.price) })}</div>
              ${plan.priceMedian ? `<div class="stat-sub">${t("comp.priceHow", { m: fmt(plan.priceMedian), n: plan.priceProducts })}</div>` : ""}`
              : `<p class="small muted" style="margin:6px 0 0">${t("comp.priceNone")}</p>`}</div>
          <div class="stat"><div class="stat-label">${t("comp.timing")}</div>
            ${plan.launch ? `<div class="stat-value" style="font-size:1.15rem">${monthName(plan.launch)}</div>
              ${plan.launchNext ? `<div class="stat-sub">بعده: ${monthName(plan.launchNext)}</div>` : ""}` : ""}</div>
          <div class="stat"><div class="stat-label">${t("comp.segments")}</div><p class="small" style="margin:6px 0 0">${esc(plan.segment)}</p></div>
        </div>
        <div class="idea-improve-lists">
          <div>${heading(t("comp.improve"))}<ul class="evidence">${plan.features.map(item => `<li>${esc(item)}</li>`).join("")}</ul></div>
          <div>${heading(t("comp.diff"))}<ul class="evidence">${plan.problems.map(item => `<li>${esc(item)}</li>`).join("")}
            ${plan.advantage ? `<li>${t("reco.adv")}: ${esc(plan.advantage)}</li>` : ""}</ul></div>
        </div>
        <div class="row${approved ? " idea-improve-foot" : ""}" style="margin-top:16px">
          ${approved
            ? `<a class="btn btn-primary" href="${steps}">${t("side.requirements")} ${icon("arrow", 16).replace("<svg", '<svg class="flip"')}</a>`
            : `<button class="btn btn-primary" type="button" data-approve ${busy ? "disabled" : ""}>${busy ? "جارٍ الاعتماد…" : "اعتماد"}</button>
               <button class="btn btn-outline" type="button" data-edit-improve ${busy ? "disabled" : ""}>${icon("edit", 16)} تعديل</button>`}
        </div>
        ${!approved && message ? `<p class="small muted" role="status">${esc(message)}</p>` : ""}
      </section>`;
  }

  /* Edit form: every part of the improvement can be changed before it is approved */
  function improvementFormHtml(plan) {
    const lines = list => esc(list.join("\n"));
    const diff = [...plan.problems, ...(plan.advantage ? [plan.advantage] : [])];
    return `<section class="card idea-improve" aria-labelledby="idea-improve-title">
        <div class="card-head"><div><h3 id="idea-improve-title">تعديل التحسين</h3>
          <p class="small muted" style="margin:0">عدّل اللي تبيه، وكل سطر في القوائم يصير نقطة.</p></div></div>
        <form class="stack" data-improve-form style="gap:14px">
          <div class="idea-improve-stats">
            <div class="field"><label for="imp-price">${t("comp.price")} (ريال لكل مستخدم شهرياً)</label>
              <input class="input ltr" id="imp-price" name="price" type="number" min="0" step="0.1" inputmode="decimal" value="${plan.price ?? ""}"></div>
            <div class="field"><label for="imp-launch">${t("comp.timing")}</label>
              <select class="select" id="imp-launch" name="launch"><option value="">—</option>
                ${t("common.month").map((name, i) => `<option value="${i + 1}" ${plan.launch === i + 1 ? "selected" : ""}>${esc(name)}</option>`).join("")}</select></div>
            <div class="field"><label for="imp-segment">${t("comp.segments")}</label>
              <textarea class="textarea" id="imp-segment" name="segment" rows="2" maxlength="300">${esc(plan.segment || "")}</textarea></div>
          </div>
          <div class="idea-improve-lists">
            <div class="field"><label for="imp-features">${t("comp.improve")}</label>
              <textarea class="textarea" id="imp-features" name="features" rows="4" maxlength="1000">${lines(plan.features)}</textarea></div>
            <div class="field"><label for="imp-diff">${t("comp.diff")}</label>
              <textarea class="textarea" id="imp-diff" name="diff" rows="4" maxlength="1000">${lines(diff)}</textarea></div>
          </div>
          <div class="row idea-improve-foot">
            <button class="btn btn-primary" type="submit">حفظ التعديل</button>
            <button class="btn btn-ghost" type="button" data-cancel-edit>تراجع</button>
          </div>
        </form>
      </section>`;
  }

  function saveDraft(form, plan) {
    const list = value => value.split(/\n/).map(item => item.trim()).filter(Boolean);
    const price = form.elements.price.value === "" ? null : Number(form.elements.price.value);
    const launch = form.elements.launch.value ? Number(form.elements.launch.value) : null;
    draft = {
      ...plan,
      features: list(form.elements.features.value),
      problems: list(form.elements.diff.value),
      advantage: null,                                  // now one of the lines above, as the founder wrote it
      price: Number.isFinite(price) && price > 0 ? price : null,
      launch,
      segment: form.elements.segment.value.trim(),
      edited: true
    };
    // the explanation under the price and the second month only hold for the suggested values
    if (draft.price !== plan.price) Object.assign(draft, { priceMedian: null, priceProducts: null });
    if (draft.launch !== plan.launch) draft.launchNext = null;
  }

  async function approveImprovement() {
    const plan = draft || improvementFor();
    if (busy || !plan) return;
    busy = true;
    message = "";
    render();
    // the founder's own features stay first; the approved ones are added after them
    const features = [project.features, ...plan.features].filter(Boolean).join("، ");
    const next = { ...project, features, improvement: { ...plan, approvedAt: new Date().toISOString() } };
    if (project.intake) next.intake = { ...project.intake, answers: { ...project.intake.answers, features } };
    try {
      project = await DB.saveIdea(next, { requireRemote: true });
      location.href = `requirements.html?cat=${encodeURIComponent(project.category)}&idea=${encodeURIComponent(project.id)}`;
    } catch (error) {
      message = saveError(error, "تعذّر اعتماد التحسين. حاول مرة ثانية.");
      busy = false;
      render();
    }
  }

  /* Analysis of the project's category: the same team scores and recommendations as analysis.html */
  function analysisHtml() {
    const category = catByCode(project.category);
    if (!project.analysis || !category) {
      return `<article class="card idea-analysis" role="status"><h2>تحليل المشروع</h2>
        ${busy || !message ? `<p class="muted">جارٍ تحليل المشروع…</p><div class="skeleton"></div><div class="skeleton" style="width:70%"></div>`
          : `<p class="muted">${esc(message || "ما اكتمل التحليل.")}</p>
             <button class="btn btn-primary" type="button" data-analyze>أعد التحليل</button>`}
      </article>`;
    }
    const e = evaluate(project.category);
    const reco = recommendations(project.category);
    const score = Number.isFinite(project.analysis.priority) ? project.analysis.priority : e.priority;
    const level = project.analysis.level || e.level;
    const dims = [["gap", e.gap], ["pain", e.pain], ["demand", e.demand], ["reg", e.reg]];
    const link = `analysis.html?cat=${encodeURIComponent(project.category)}&idea=${encodeURIComponent(project.id)}`;
    return `<article class="card idea-analysis">
        <div class="score-hero">
          <div class="gauge">${gauge(score)}<div class="num"><div><b class="ltr">${Math.round(score)}</b><small>${t("analysis.of")}</small></div></div></div>
          <div>
            <span class="eyebrow">${t("analysis.score")}</span>
            <h2>${esc(catName(category))} · ${badge(level, t("analysis.level." + level))}</h2>
            <p class="muted">${t("analysis.meaning")}</p>
          </div>
        </div>
      </article>
      <article class="card idea-analysis">
        <h2>${t("analysis.dims")}</h2>
        <div class="idea-dims">${dims.map(([key, value]) => {
          const pct = value === null || value === undefined ? null : Math.round(value * 100);
          return `<div><div class="row-between"><span>${t("dim." + key)}</span><b class="ltr">${pct === null ? "—" : pct + " / 100"}</b></div>
            <div class="progress bar"><span style="width:${pct ?? 0}%;background:var(--teal)"></span></div>
            <p class="small muted">${t("dim." + key + "Text")}</p></div>`;
        }).join("")}</div>
      </article>
      <article class="card idea-analysis">
        <h2>${t("analysis.reco")}</h2>
        <div class="reco">${[["why", reco.why], ["gap", reco.gap], ["adv", reco.adv], ["dir", reco.dir], ["risk", reco.risk]].map(([key, text]) =>
          `<div><h3>${t("reco." + key)}</h3><p class="small">${esc(text)}</p></div>`).join("")}
        </div>
        <div class="row">
          <a class="btn btn-primary" href="competitors.html?cat=${encodeURIComponent(project.category)}&idea=${encodeURIComponent(project.id)}">${t("side.competitors")}</a>
          <a class="btn btn-outline" href="${link}">تحليل فرصة التوطين</a>
        </div>
      </article>`;
  }

  function render() {
    const { answers, index, question } = progress();
    const category = catByCode(project.category);
    const hurHead = `<div class="hur-head"><img src="assets/characters/hurr-avatar.png" alt=""><div class="who"><b>حُرّ</b><span>${question ? "مساعد المشروع" : "يدعمك في التحليل"}</span></div></div>`;
    const status = `<p class="idea-save-status muted" role="status">${esc(question || !project.analysis ? (message || (project.intake ? "تم حفظ تقدّمك" : "")) : message)}</p>`;
    const head = `<header class="page-head"><div><h1>${esc(project.name || "فكرة جديدة")}</h1></div></header>`;

    if (question) {
      // a proposed category: the model's other likely categories come first in the list, the proposal itself is the approve button
      const proposal = question.key === "category" ? suggestion : null;
      const options = !question.options ? [] : !proposal ? question.options : [
        ...proposal.ranked.filter(code => code !== proposal.code).map(code => question.options.find(([value]) => value === code)).filter(Boolean),
        ...question.options.filter(([value]) => value !== proposal.code && !proposal.ranked.includes(value))
      ];
      if (picked.key !== question.key) picked.key = question.key, picked.values.clear();
      // Interview: Hur asks one question at a time; each answer appears in the project details beside it
      content.innerHTML = `${head}
      <div class="idea-interview">
        <section class="stack">${detailsHtml(answers, false)}</section>
        <aside class="hur idea-interview-chat" aria-label="محادثة حُرّ">
          ${hurHead}
          <div class="chat-log" data-interview-log role="log">
            ${questions.slice(0, index).filter(q => answers[q.key]).map(q =>
              `<p class="idea-bubble">${q.prompt}</p><p class="idea-bubble idea-bubble-user">${esc(answers[q.key])}</p>`).join("")}
            <p class="idea-bubble">${question.prompt}</p>
            ${proposal ? `<p class="idea-bubble idea-bubble-user">${esc(proposal.typed)}</p>
              <p class="idea-bubble">أقرب مجال لفكرتك: <strong>${esc(catName(catByCode(proposal.code)))}</strong>. توافق عليه، أو تختار مجال غيره من القائمة؟</p>` : ""}
          </div>
          ${proposal ? `<div class="idea-proposal">
              <button class="btn btn-primary" type="button" data-choice="${esc(proposal.code)}" ${busy ? "disabled" : ""}>${icon("check", 16)} موافق، ${esc(catName(catByCode(proposal.code)))}</button>
              <span class="small muted">أو اختر مجال غيره:</span></div>` : ""}
          ${question.multi ? `<p class="small muted idea-multi-hint">تقدر تختار أكثر من وحدة، وإذا خلصت اضغط «التالي» أو «إرسال».</p>` : ""}
          ${options.length ? `<div class="chips hur-prompts${question.multi ? " idea-multi" : ""}">${options.map(([value, label]) => question.multi
            ? `<button type="button" data-pick="${esc(value)}" aria-pressed="${picked.values.has(value)}" ${busy ? "disabled" : ""}>${esc(label)}</button>`
            : `<button type="button" data-choice="${esc(value)}" ${busy ? "disabled" : ""}>${esc(label)}</button>`).join("")}</div>` : ""}
          ${question.multi ? `<div class="idea-multi-next"><button class="btn btn-primary btn-sm" type="button" data-next ${busy || !picked.values.size ? "disabled" : ""}>التالي</button></div>` : ""}
          <form class="chat-input" data-answer><label class="sr-only" for="idea-answer">إجابتك</label>
            <textarea class="input" rows="1" id="idea-answer" name="answer" maxlength="1000" ${question.multi ? "" : "required"} autocomplete="off"
              placeholder="${question.multi ? "أو اكتب مهارات غيرها…" : question.options?.length ? "اختر من الخيارات أو اكتب إجابتك…" : "اكتب إجابتك…"}" ${busy ? "disabled" : ""}></textarea>
            <button class="btn btn-primary" ${busy ? "disabled" : ""}>إرسال</button></form>
          ${question.optional ? `<button class="btn btn-ghost" type="button" data-skip ${busy ? "disabled" : ""}>تخطّي السؤال</button>` : ""}
          ${status}
        </aside>
      </div>`;

      const log = content.querySelector("[data-interview-log]");
      log.scrollTop = log.scrollHeight;
      content.querySelectorAll("[data-choice]").forEach(button => {
        button.onclick = () => answer(question, index, answers, button.dataset.choice, true);
      });
      const field = content.querySelector("#idea-answer");
      // multi-choice: the ticked choices and anything typed are sent together, by «التالي» or «إرسال»
      const sendPicked = () => {
        const typed = field.value.split(/[،,]/).map(item => item.trim()).filter(Boolean);
        const chosen = question.options.filter(([value]) => picked.values.has(value));
        if (!chosen.length && !typed.length) return;
        void answer(question, index, answers, [...chosen.map(([value]) => value), ...typed].join("، "), false,
          [...chosen.map(([, label]) => label), ...typed].join("، "));
      };
      const next = content.querySelector("[data-next]");
      content.querySelectorAll("[data-pick]").forEach(button => {
        button.onclick = () => {
          const on = !picked.values.has(button.dataset.pick);
          picked.values[on ? "add" : "delete"](button.dataset.pick);
          button.setAttribute("aria-pressed", String(on));
          next.disabled = !picked.values.size;
        };
      });
      if (next) next.onclick = sendPicked;
      content.querySelector("[data-answer]").onsubmit = event => {
        event.preventDefault();
        if (question.multi) return sendPicked();
        const value = field.value.trim();
        if (value) void answer(question, index, answers, value);
      };
      const skip = content.querySelector("[data-skip]");
      if (skip) skip.onclick = () => answer(question, index, answers, "");
      return;
    }

    // Completed: details on the right, the analysis in the middle, Hur beside it to discuss the results
    content.innerHTML = `${head}
      <div class="idea-interview idea-complete">
        <section class="stack">${detailsHtml(answers, true)}</section>
        <section class="stack" aria-label="نتائج التحليل">${analysisHtml()}</section>
        <aside class="hur idea-interview-chat" aria-label="محادثة حُرّ">
          ${hurHead}
          <div class="chat-log" data-log aria-live="polite"></div>
          ${project.analysis ? `<div class="chips hur-prompts">${[1, 2, 3].map(n =>
            `<button type="button" data-hq="${n}">${esc(t("hur.p" + n))}</button>`).join("")}</div>` : ""}
          <form class="chat-input" data-form><label class="sr-only" for="idea-chat">اسأل حُرّ</label>
            <textarea class="input" rows="1" id="idea-chat" data-input maxlength="1000" autocomplete="off" placeholder="اسأل حُرّ عن نتائج التحليل…"></textarea>
            <button class="btn btn-primary" aria-label="إرسال">${icon("send", 18)}</button></form>
          ${project.analysis ? status : ""}
        </aside>
      </div>
      ${project.analysis && (improving || project.improvement) ? improvementHtml() : ""}`;

    const analyze = content.querySelector("[data-analyze]");
    if (analyze) analyze.onclick = () => void runAnalysis();
    const improve = content.querySelector("[data-improve]");
    if (improve) improve.onclick = () => {
      improving = true;
      message = "";
      render();
      content.querySelector(".idea-improve")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const approve = content.querySelector("[data-approve]");
    if (approve) approve.onclick = () => void approveImprovement();
    const edit = content.querySelector("[data-edit-improve]");
    if (edit) edit.onclick = () => {
      editing = true;
      message = "";
      render();
      content.querySelector("#imp-price")?.focus();
    };
    const editForm = content.querySelector("[data-improve-form]");
    if (editForm) {
      editForm.onsubmit = event => {
        event.preventDefault();
        saveDraft(editForm, draft || improvementFor());
        editing = false;
        render();
        content.querySelector("[data-approve]")?.focus();
      };
      content.querySelector("[data-cancel-edit]").onclick = () => {
        editing = false;
        render();
        content.querySelector("[data-edit-improve]")?.focus();
      };
    }
    const hur = W.mountChat(content.querySelector(".hur"), {
      key: "chat_hur_" + project.id,
      role: "hur",
      hello: project.analysis
        ? `اكتمل تحليل مشروعك في مجال ${category ? catName(category) : ""}. اسألني عن أي رقم في التحليل، أو عن الأنظمة والدعم والخطوة الجاية.`
        : "اكتملت تفاصيل مشروعك. أول ما يجهز التحليل نناقشه سوا.",
      context: () => ({
        category: project.category,
        category_name: category && catName(category),
        desc: project.desc,
        problem: project.problem,
        ...project.details,
        priority: project.analysis?.priority,
        customers: [answers.customers].filter(Boolean)
      })
    });
    content.querySelectorAll("[data-hq]").forEach(button => {
      button.onclick = () => hur.ask(t("hur.p" + button.dataset.hq));
    });
  }

  function saveError(error, fallback) {
    if (error.code === "PROJECT_SESSION") return t("project.sessionError");
    if (error.code === "42501") return t("project.accessError");
    // No Supabase settings: the backend has no SUPABASE_URL/ANON_KEY, or the page was opened without the backend (it serves /config.js)
    if (error.code === "PROJECT_CONFIG") return t("project.noServer");
    if (["PGRST205", "42P01"].includes(error.code)) return t("project.dbSetup");
    return fallback;
  }

  /* The category model reads the idea itself (description + problem) together with what was typed,
     so «اقترح لي» or a few words still get a category; the idea alone is tried if that is not enough. */
  async function guessCategory(input, answers) {
    const idea = [answers.desc, answers.problem].filter(Boolean).join(". ");
    for (const text of [[input, idea].filter(Boolean).join(". "), idea]) {
      if (!text) continue;
      const result = await API.classifyIdea(text);
      if (result?.data?.category) return { code: result.data.category, ranked: (result.data.categories || []).map(item => item.code) };
    }
    return null;
  }

  async function answer(question, index, answers, input, selected, shown) {
    if (busy) return;
    if (question.key === "category" && !selected) {
      const match = categories.find(([code, name]) => code.toLowerCase() === input.toLowerCase() || name === input);
      if (match) return answer(question, index, answers, match[0], true);
      busy = true;
      message = "حُرّ يحدد أقرب مجال لفكرتك…";
      render();
      const guess = await guessCategory(input, answers);
      busy = false;
      if (guess && catByCode(guess.code)) {
        suggestion = { typed: input, ...guess };
        message = "";
      } else {
        suggestion = null;
        message = "ما قدرت أحدّد المجال من الإجابة. اختر أقرب مجال من القائمة.";
      }
      render();
      return;
    }
    let label = shown ?? (selected ? question.options.find(([value]) => value === input)[1] : input);
    let value = input;
    let saved = false;
    busy = true;
    message = "جارٍ حفظ التقدّم…";
    render();
    try {
      // capital and weekly hours are saved as numbers: accept Arabic digits, separators and units
      if (["capital", "hours"].includes(question.key) && !selected && input) {
        const digits = input.replace(/[٠-٩]/g, digit => "٠١٢٣٤٥٦٧٨٩".indexOf(digit)).replace(/[,،٬\s]|ريال|ر\.س|ساعات|ساعة|بالأسبوع/g, "");
        const amount = Number(digits);
        if (!digits || !Number.isFinite(amount) || amount < 0 || (question.key === "hours" && amount > 168)) throw new Error(question.key);
        value = String(amount);
      }
      const next = {
        ...project,
        intake: { index: index + 1, answers: { ...answers, [question.key]: label } }
      };
      // skip questions already answered, such as a category chosen on the market page
      while (questions[next.intake.index] && next.intake.answers[questions[next.intake.index].key]) next.intake.index++;
      if (detailKeys.includes(question.key)) {
        const detail = ["tech", "biz"].includes(question.key) ? value.split(/[،,]/).map(item => item.trim()).filter(Boolean) : value;
        next.details = { ...project.details, [question.key]: detail };
      } else {
        next[question.key] = question.key === "customers" ? (value ? [value] : []) : value;
      }
      project = await DB.saveIdea(next, { requireRemote: true });
      history.replaceState(null, "", "submit-idea.html?id=" + encodeURIComponent(project.id));
      message = "";
      suggestion = null;
      saved = true;
    } catch (error) {
      message = {
        category: "ما قدرت أحدّد المجال من الإجابة. اختر أقرب مجال من القائمة.",
        capital: "اكتب المبلغ بالأرقام، مثل 50000.",
        hours: "اكتب عدد الساعات بالأرقام، من 0 إلى 168."
      }[error.message] || saveError(error, t("project.saveError"));
    } finally {
      busy = false;
      render();
      const field = content.querySelector("#idea-answer");
      if (field) {
        if (!saved && !selected) field.value = input;
        field.focus();
      }
    }
    if (saved && !progress().question) void runAnalysis();
  }

  async function runAnalysis() {
    if (busy) return;
    if (!catByCode(project.category)) {
      message = "ما قدرت أحدّد مجال المشروع، فما يمكن تحليله.";
      render();
      return;
    }
    busy = true;
    message = "";
    render();
    try {
      // Live model scores from the backend; when it is not running, the team's published scores in data.js
      const response = await API.analyzeIdea({ category: project.category });
      const live = Number.isFinite(response.data?.priority);
      const local = evaluate(project.category);
      const analysis = live ? response.data : { category: project.category, priority: local.priority, level: local.level };
      project = await DB.saveIdea({
        ...project,
        analysis,
        score: analysis.priority,
        scoreSource: live ? "model" : "snapshot",
        status: project.status === "launched" ? "launched" : "done"
      }, { requireRemote: true });
      message = "تم حفظ نتيجة التحليل في مشروعك.";
    } catch (error) {
      message = saveError(error, "تعذّر حفظ نتيجة التحليل. تفاصيل مشروعك محفوظة.");
    } finally {
      busy = false;
      render();
    }
  }

  render();
  if (!progress().question && !project.analysis) void runAnalysis();
});
