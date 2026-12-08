W.boot(async function () {
  const { t, esc, icon, qs, cats, catName, catByCode, evaluate, recommendations, gauge, badge } = W;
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
    { key: "tech", label: "المهارات التقنية", prompt: "وش المهارات التقنية المتوفرة عندك أو عند فريقك؟", options: translated("skill.", ["web", "mobile", "backend", "data", "ai", "security", "design"]), optional: true },
    { key: "biz", label: "مهارات الأعمال", prompt: "وش مهارات الأعمال المتوفرة عندكم؟", options: translated("skill.", ["sales", "marketing", "finance", "hr", "pm", "legal"]), optional: true },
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

  function detailsHtml(answers) {
    return `<article class="card idea-details">
      <h2>تفاصيل المشروع</h2>
      ${Object.values(answers).some(Boolean) ? `<dl class="idea-answers">${questions.filter(q => answers[q.key]).map(q =>
        `<div><dt>${q.label}</dt><dd>${esc(answers[q.key])}</dd></div>`).join("")}</dl>`
        : "<p class='muted'>تظهر التفاصيل هنا بعد كل إجابة.</p>"}
    </article>`;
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
          <div><h3>${t("reco.next")}</h3><ol class="small">${reco.next.map(step => `<li>${esc(step)}</li>`).join("")}</ol></div>
        </div>
        <div class="row">
          <a class="btn btn-primary" href="funding.html?idea=${encodeURIComponent(project.id)}">${icon("link", 16)} ${t("fund.title")}</a>
          <a class="btn btn-outline" href="${link}">عرض الأدلة والمصادر</a>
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
      // Interview: Hur asks one question at a time; each answer appears in the project details beside it
      content.innerHTML = `${head}
      <div class="idea-interview">
        <section class="stack">${detailsHtml(answers)}</section>
        <aside class="hur idea-interview-chat" aria-label="محادثة حُرّ">
          ${hurHead}
          <div class="chat-log" data-interview-log role="log">
            ${questions.slice(0, index).filter(q => answers[q.key]).map(q =>
              `<p class="idea-bubble">${q.prompt}</p><p class="idea-bubble idea-bubble-user">${esc(answers[q.key])}</p>`).join("")}
            <p class="idea-bubble">${question.prompt}</p>
          </div>
          ${question.options?.length ? `<div class="chips hur-prompts">${question.options.map(([value, label]) =>
            `<button type="button" data-choice="${esc(value)}" ${busy ? "disabled" : ""}>${esc(label)}</button>`).join("")}</div>` : ""}
          <form class="chat-input" data-answer><label class="sr-only" for="idea-answer">إجابتك</label>
            <textarea class="input" rows="1" id="idea-answer" name="answer" maxlength="1000" required autocomplete="off"
              placeholder="${question.options?.length ? "اختر من الخيارات أو اكتب إجابتك…" : "اكتب إجابتك…"}" ${busy ? "disabled" : ""}></textarea>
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
      content.querySelector("[data-answer]").onsubmit = event => {
        event.preventDefault();
        const value = event.currentTarget.elements.answer.value.trim();
        if (value) void answer(question, index, answers, value);
      };
      const skip = content.querySelector("[data-skip]");
      if (skip) skip.onclick = () => answer(question, index, answers, "");
      return;
    }

    // Completed: details on the right, the analysis in the middle, Hur beside it to discuss the results
    content.innerHTML = `${head}
      <div class="idea-interview idea-complete">
        <section class="stack">${detailsHtml(answers)}</section>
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
      </div>`;

    const analyze = content.querySelector("[data-analyze]");
    if (analyze) analyze.onclick = () => void runAnalysis();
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

  async function answer(question, index, answers, input, selected) {
    if (busy) return;
    const label = selected ? question.options.find(([value]) => value === input)[1] : input;
    let value = input;
    let saved = false;
    busy = true;
    message = "جارٍ حفظ التقدّم…";
    render();
    try {
      if (question.key === "category" && !selected) {
        const match = categories.find(([code, name]) => code.toLowerCase() === input.toLowerCase() || name === input);
        const classification = match ? null : await API.classifyIdea(input);
        value = match?.[0] || classification?.data?.category;
        if (!catByCode(value)) throw new Error("category");
      }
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
