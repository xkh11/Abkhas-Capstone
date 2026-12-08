/* Agents (general assistant + personalized advisor) and the project workspace. Functional UI only: the final visual
   identity, agent names and avatars come later (config/branding.json). Every answer, source and plan item is an API result. */
Object.assign(I18N.ar, {
  start_project: 'ابدأ مشروعًا مع المستشار الشخصي', start_project_body: 'ننشئ مشروعًا خاصًا بجلستك يحفظ نتائج هذه الفرصة، ثم يساعدك المستشار في الاتجاه والعميل والـMVP والخطة.',
  start_project_btn: 'أنشئ المشروع وافتح مساحة العمل',
  as_title: 'اسأل عن ريادة الأعمال التقنية والأنظمة والتمويل في السعودية', as_ph: 'مثال: ما شروط نقل البيانات الشخصية خارج المملكة؟',
  send: 'أرسل', thinking: 'نبحث في المصادر ونولّد إجابة موثّقة…', you: 'أنت', sources: 'المصادر', page: 'صفحة', verified: 'تاريخ التحقق',
  origin: 'مصدر الإجابة', next_actions: 'اقتراحات', no_sources: 'لا توجد مصادر', privacy_note: 'المساعد العام لا يطّلع على مشاريعك أو بيانات المستثمرين. لا تُدخل معلومات حساسة.',
  st_answered: 'إجابة موثّقة', st_retrieval_only: 'مصادر فقط — النموذج اللغوي غير محمّل', st_insufficient: 'أدلة غير كافية', st_out_of_scope: 'خارج النطاق',
  st_clarification: 'يحتاج توضيحًا', st_greeting: 'ترحيب', st_forbidden: 'محمي بالخصوصية', st_unavailable: 'غير متاح', st_timeout: 'انتهت المهلة',
  st_rag_unavailable: 'خدمة المعرفة متوقفة', st_rag_loading: 'خدمة المعرفة قيد التحميل', st_model_unavailable: 'النموذج اللغوي غير محمّل',
  st_insufficient_evidence: 'أدلة غير كافية', st_error: 'خطأ',
  o_curated_faq: 'بطاقة رسمية موثّقة', o_llm_grounded_text: 'مولّدة من المصادر (Qwen)', o_reviewed_procedural_guide: 'ملخص دليل رسمي مؤرخ',
  o_retrieval_preview: 'معاينة مصادر', o_reviewed_topic: 'موضوع مراجَع من مصدر رسمي', o_policy_route: 'سياسة الاستجابة', o_policy_fallback: 'سياسة الاستجابة', o_platform_data: 'بيانات المنصة',
  o_ai_generated_grounded: 'اقتراح ذكاء اصطناعي مستند للأدلة', o_founder_confirmed: 'مؤكد منك', o_retrieved_evidence: 'أدلة مسترجعة',
  o_planning_template: 'قالب تخطيط', o_idea: 'من فكرتك',
  proj_title: 'مشاريعي', proj_none: 'لا توجد مشاريع في حسابك بعد. افتح فرصة واضغط «أنشئ المشروع».', session_note: 'عزل جلسات محلي للعرض (ملف تعريف في المتصفح) — ليس نظام تسجيل دخول.',
  tab_summary: 'الملخص', tab_advisor: 'المستشار', tab_plan: 'خطة المنتج', tab_roadmap: 'خارطة التنفيذ', tab_context: 'السياق المصرّح',
  adv_intro: 'يستخدم المستشار نتائج مشروعك الفعلية (حقائق P) ومصادر عامة مسترجعة، ويميز بينها وبين اقتراحاته.',
  ask_adv: 'اسأل المستشار عن مشروعك…', facts: 'حقائق المشروع', facts_used: 'حقائق المشروع المستخدمة', ai_label: 'اقتراح مولّد بالذكاء الاصطناعي',
  proposal: 'تعديل مقترح على المشروع', confirm: 'اعتمد', reject: 'ارفض', pending_confirm: 'بانتظار تأكيدك — لن يُطبّق تلقائيًا', confirmed: 'اعتُمد', rejected: 'رُفض',
  unverified: 'أرقام غير موجودة في الحقائق أو المصادر — تحقق منها',
  t_why_recommended: 'لماذا رُشّحت؟', t_product_direction: 'اتجاه المنتج', t_target_customer: 'العميل المستهدف', t_problem: 'المشكلة', t_solution: 'الحل',
  t_mvp_features: 'أولويات الـMVP', t_localization_requirements: 'متطلبات التوطين', t_technical_skills: 'المهارات المطلوبة', t_regulatory: 'الاعتبارات التنظيمية',
  t_funding: 'التمويل وتطوير الأعمال', t_risks: 'المخاطر والتحقق', t_roadmap_advice: 'اقتراح خطة مرحلية',
  build_plan: 'ابنِ خطة المنتج', build_roadmap: 'ابنِ خارطة التنفيذ', with_ai: 'أضف ملخص الذكاء الاصطناعي (يحتاج النموذج اللغوي)',
  plan_note: 'كل بند يوضّح مصدره: بيانات المنصة، أدلة مسترجعة، مؤكد منك، أو اقتراح ذكاء اصطناعي.', not_defined: 'لم يُحدد بعد — اطلبه من المستشار ثم اعتمده',
  candidates: 'ميزات مرشحة', phase: 'المرحلة', budget_signal: 'مؤشر الميزانية', allowlist: 'الحقول المسموح للمستشار باستخدامها',
  agents_title: 'الوكيلان', model: 'النموذج اللغوي', rag: 'خدمة المعرفة (RAG)', chunks: 'مقاطع المعرفة',
  back_projects: 'كل المشاريع', created: 'أُنشئ', evidence_type: 'نوع الدليل',
});
Object.assign(I18N.en, {
  start_project: 'Start a project with the personal advisor', start_project_body: 'Creates a project in your account that keeps this opportunity\'s results; the advisor then helps with direction, customer, MVP and the plan.',
  start_project_btn: 'Create project and open workspace',
  as_title: 'Ask about Saudi tech entrepreneurship, regulations and funding', as_ph: 'e.g. What are the requirements for transferring personal data outside Saudi Arabia?',
  send: 'Send', thinking: 'Searching sources and generating a cited answer…', you: 'You', sources: 'Sources', page: 'page', verified: 'verified',
  origin: 'Answer origin', next_actions: 'Suggestions', no_sources: 'No sources', privacy_note: 'The general assistant cannot see your projects or investor data. Do not enter sensitive information.',
  st_answered: 'Cited answer', st_retrieval_only: 'Sources only — language model not loaded', st_insufficient: 'Insufficient evidence', st_out_of_scope: 'Out of scope',
  st_clarification: 'Needs clarification', st_greeting: 'Greeting', st_forbidden: 'Privacy protected', st_unavailable: 'Unavailable', st_timeout: 'Timed out',
  st_rag_unavailable: 'Knowledge service down', st_rag_loading: 'Knowledge service loading', st_model_unavailable: 'Language model not loaded',
  st_insufficient_evidence: 'Insufficient evidence', st_error: 'Error',
  o_curated_faq: 'Curated official card', o_llm_grounded_text: 'Generated from sources (Qwen)', o_reviewed_procedural_guide: 'Dated official guide summary',
  o_retrieval_preview: 'Source preview', o_reviewed_topic: 'Reviewed official topic', o_policy_route: 'Response policy', o_policy_fallback: 'Response policy', o_platform_data: 'Platform data',
  o_ai_generated_grounded: 'AI suggestion grounded in evidence', o_founder_confirmed: 'Confirmed by you', o_retrieved_evidence: 'Retrieved evidence',
  o_planning_template: 'Planning template', o_idea: 'From your idea',
  proj_title: 'My projects', proj_none: 'No projects in your account yet. Open an opportunity and click "Create project".', session_note: 'Local demo session isolation (browser cookie) — not a login system.',
  tab_summary: 'Summary', tab_advisor: 'Advisor', tab_plan: 'Product plan', tab_roadmap: 'Roadmap', tab_context: 'Authorized context',
  adv_intro: 'The advisor uses your project\'s real results (P facts) and retrieved public sources, and separates them from its suggestions.',
  ask_adv: 'Ask the advisor about your project…', facts: 'Project facts', facts_used: 'Project facts used', ai_label: 'AI-generated suggestion',
  proposal: 'Proposed project update', confirm: 'Confirm', reject: 'Reject', pending_confirm: 'Waiting for your confirmation — never applied automatically', confirmed: 'Confirmed', rejected: 'Rejected',
  unverified: 'Numbers not found in the facts or sources — verify them',
  t_why_recommended: 'Why recommended?', t_product_direction: 'Product direction', t_target_customer: 'Target customer', t_problem: 'Problem', t_solution: 'Solution',
  t_mvp_features: 'MVP priorities', t_localization_requirements: 'Localization requirements', t_technical_skills: 'Required skills', t_regulatory: 'Regulatory considerations',
  t_funding: 'Funding & business development', t_risks: 'Risks & verification', t_roadmap_advice: 'Suggest a phased plan',
  build_plan: 'Build product plan', build_roadmap: 'Build roadmap', with_ai: 'Add AI summary (needs the language model)',
  plan_note: 'Each item states its origin: platform data, retrieved evidence, confirmed by you, or AI suggestion.', not_defined: 'Not defined yet — ask the advisor, then confirm',
  candidates: 'Candidate features', phase: 'Phase', budget_signal: 'Budget signal', allowlist: 'Fields the advisor is allowed to use',
  agents_title: 'The two agents', model: 'Language model', rag: 'Knowledge service (RAG)', chunks: 'knowledge chunks',
  back_projects: 'All projects', created: 'Created', evidence_type: 'Evidence type',
});

function statusBadge(st) {
  const cls = st === 'answered' ? 'green' : ['retrieval_only', 'clarification', 'greeting', 'model_unavailable', 'rag_loading'].includes(st) ? 'gold' : 'burgundy';
  return `<span class="badge ${cls}">${esc(t('st_' + st) !== 'st_' + st ? t('st_' + st) : st)}</span>`;
}
function originBadge(o) { return o ? `<span class="badge outline">${esc(t('o_' + o) !== 'o_' + o ? t('o_' + o) : o)}</span>` : ''; }

function sourceList(sources) {
  if (!sources || !sources.length) return `<p class="small muted">${t('no_sources')}</p>`;
  return `<ol class="list small">${sources.map(s => `<li><b>${esc(s.title || s.id)}</b> <span class="muted ltr">[${esc(s.id)}]</span>
    ${s.page ? ` · ${t('page')} ${esc(s.page)}` : ''}${s.verified_at ? ` · ${t('verified')} ${esc(s.verified_at)}` : ''}${s.checked_on ? ` · ${t('verified')} ${esc(s.checked_on)}` : ''}
    ${s.legal_status ? ` · <span class="badge gray">${esc(s.legal_status)}</span>` : ''}${s.evidence_type ? ` · <span class="badge gray">${esc(s.evidence_type)}</span>` : ''}
    ${s.url ? `<br><a class="ltr" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.url)}</a>` : ''}
    ${s.excerpt ? `<details><summary class="small">…</summary><p class="small muted">${esc(s.excerpt)}</p></details>` : ''}</li>`).join('')}</ol>`;
}

function agentMessage(r, who) {
  const ans = r.answer ? `<div style="white-space:pre-wrap">${esc(r.answer)}</div>` : (r.message ? `<p class="muted">${esc(r.message)}</p>` : (r.detail ? `<p class="muted ltr small">${esc(r.detail)}</p>` : ''));
  const facts = (r.project_facts_used || []).length ? `<details><summary class="small">${t('facts_used')} (${r.project_facts_used.length})</summary>
      <ul class="list small ltr">${r.project_facts_used.map(f => `<li><b>${esc(f.id)}</b> ${esc(f.text)}</li>`).join('')}</ul></details>` : '';
  const unv = (r.unverified_numbers || []).length ? infoBox(t('unverified'), esc(r.unverified_numbers.join(', ')), 'warn') : '';
  const limits = (r.evidence_limitations || []).length ? `<details><summary class="small">${t('limitations')}</summary><ul class="list small ltr">${r.evidence_limitations.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '';
  return `<div class="card flat" style="margin-bottom:12px"><div class="tags" style="margin-bottom:6px"><b>${esc(who)}</b> ${statusBadge(r.status)} ${originBadge(r.answer_origin)}
      ${r.answer_origin === 'ai_generated_grounded' ? `<span class="badge gold">${t('ai_label')}</span>` : ''}</div>${ans}${unv}${facts}
    <div style="margin-top:8px"><b class="small">${t('sources')}</b>${sourceList(r.sources)}</div>${limits}</div>`;
}

/* ================= GENERAL ASSISTANT (Agent A) ================= */
const CHAT = { items: [] };
async function viewAssistant(el) {
  el.innerHTML = `<div class="section-head"><div><div class="eyebrow">assistant</div><h1>${esc(agentName('assistant'))}</h1><p class="muted">${esc(agentDesc('assistant'))}</p></div>
    <span id="as-status">${loadingBox()}</span></div>
    ${infoBox(t('privacy_note'), '', 'info')}
    <div class="card section"><h3>${t('as_title')}</h3><textarea id="as-q" maxlength="4000" placeholder="${esc(t('as_ph'))}"></textarea>
      <div class="actions"><button class="btn" id="as-send">${t('send')}</button></div></div>
    <div id="as-log" class="section"></div>`;
  const log = el.querySelector('#as-log');
  const draw = () => { log.innerHTML = CHAT.items.slice().reverse().map(m => m.q ? `<div class="card flat" style="margin-bottom:6px"><b>${t('you')}:</b> ${esc(m.q)}</div>${m.r ? agentMessage(m.r, agentName('assistant')) : m.err ? errorBox(m.err) : loadingBox(t('thinking'))}` : '').join(''); };
  draw();
  api.agents().then(a => { el.querySelector('#as-status').innerHTML = statusBadge(a.assistant.status === 'ready' ? 'answered' : a.assistant.status === 'retrieval_only' ? 'retrieval_only' : a.assistant.status === 'loading' ? 'rag_loading' : 'rag_unavailable'); })
    .catch(e => { el.querySelector('#as-status').innerHTML = errorBox(e); });
  el.querySelector('#as-send').onclick = async () => {
    const q = el.querySelector('#as-q').value.trim();
    if (!q) return;
    const item = { q };
    CHAT.items.push(item); draw();
    el.querySelector('#as-send').disabled = true;
    try { item.r = await api.assistantChat(q, 'auto'); } catch (e) { item.err = e; }
    el.querySelector('#as-send').disabled = false; el.querySelector('#as-q').value = '';
    draw();
  };
}

/* ================= PROJECTS ================= */
async function viewProjects(el) {
  el.innerHTML = loadingBox();
  try {
    const r = await api.projects();
    el.innerHTML = `<h1>${t('proj_title')}</h1><p class="muted small">${t('session_note')}</p>
      ${r.projects.length ? `<div class="table-wrap"><table><thead><tr><th>${t('code')}</th><th>${t('category')}</th><th>${t('evidence')}</th><th>${t('created')}</th><th></th></tr></thead><tbody>
      ${r.projects.map(p => `<tr class="clickable" data-id="${esc(p.id)}"><td><b>${esc(p.code)}</b></td><td>${esc(LANG === 'ar' ? p.category_name : p.category_name_en)}</td>
        <td>${evidenceBadge(p.evidence_level)}</td><td class="small ltr">${esc(p.created_at)}</td><td class="small ltr muted">${esc(p.id)}</td></tr>`).join('')}</tbody></table></div>`
        : emptyBox(t('proj_none'))}`;
    el.querySelectorAll('tr.clickable').forEach(r2 => r2.onclick = () => { location.hash = `#/project/${r2.dataset.id}`; });
  } catch (e) { el.innerHTML = errorBox(e, 'retry-p'); el.querySelector('#retry-p').onclick = () => viewProjects(el); }
}

const TASK_LIST = ['why_recommended', 'product_direction', 'target_customer', 'problem', 'solution', 'mvp_features', 'localization_requirements',
  'technical_skills', 'regulatory', 'funding', 'risks', 'roadmap_advice'];
const ADV = {};   // per-project chat log (in memory only)

async function viewProject(el, id, tab) {
  el.innerHTML = loadingBox();
  let p;
  try { await loadRef(); p = await api.project(id); }
  catch (e) {
    el.innerHTML = e.status === 404 ? infoBox('404', esc(t('proj_none')), 'error') : errorBox(e);
    return;
  }
  const s = p.snapshot;
  const tabs = ['summary', 'advisor', 'plan', 'roadmap', 'context'];
  el.innerHTML = `<div class="actions" style="margin-top:0"><a class="btn ghost small" href="#/projects">${t('back_projects')}</a></div>
    <div class="section-head"><div><div class="eyebrow ltr">${esc(p.id)} · ${esc(s.category_code)}</div><h1>${esc(LANG === 'ar' ? s.category_name : s.category_name_en)}</h1>
      <div class="tags">${evidenceBadge(s.evidence_level)} <span class="badge outline">journey ${esc(s.journey)}</span></div></div></div>
    <div class="pill-tabs">${tabs.map(x => `<button data-tab="${x}" class="${x === tab ? 'active' : ''}">${t('tab_' + x)}</button>`).join('')}</div>
    <div id="tab"></div>`;
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { location.hash = `#/project/${id}/${b.dataset.tab}`; });
  const box = el.querySelector('#tab');
  if (tab === 'summary') return projectSummary(box, p);
  if (tab === 'advisor') return projectAdvisor(box, p);
  if (tab === 'plan') return projectPlan(box, p);
  if (tab === 'roadmap') return projectRoadmap(box, p);
  if (tab === 'context') return projectContext(box, p);
}

function projectSummary(box, p) {
  const s = p.snapshot, sc = s.scores;
  box.innerHTML = `<div class="score-hero"><div class="kpi green"><div class="label">${t('opportunity')}</div><div class="value">${fmt(sc.localization_opportunity_score, 0)} <small>/100</small></div></div>
    <div class="kpi burgundy"><div class="label">${t('fit')}</div><div class="value">${fmt(sc.founder_fit_score, 0)} <small>/100</small></div></div>
    <div class="kpi gold"><div class="label">${t('final')}</div><div class="value">${fmt(sc.final_ranking_score, 1)}</div></div></div>
    <div class="grid grid-2 section"><div class="card"><h3>${t('evidence')}</h3><dl class="kv small">
      <dt>${t('gap')}</dt><dd>${fmt(sc.gap_score, 3)} ${confBadge(s.gap.confidence)}</dd><dt>${t('pain')}</dt><dd>${fmt(sc.pain_score, 3)} ${confBadge(s.pain.confidence)}</dd>
      <dt>${t('interest')}</dt><dd>${fmt(sc.future_interest_score, 3)} ${s.forecast.available ? relBadge(s.forecast.reliability) : `<span class="badge gray">${t('no_forecast')}</span>`}</dd>
      <dt>${t('regulatory')}</dt><dd>${fmt(sc.regulatory_score, 3)} <span class="small muted">${esc(s.regulatory.source)}</span></dd></dl>
      ${s.missing_indicators.length ? infoBox(t('missing'), esc(s.missing_indicators.join(', ')), 'warn') : ''}</div>
      <div class="card"><h3>${t('profile_summary')}</h3><dl class="kv small"><dt>${t('skills')}</dt><dd>${esc(s.founder.skills.map(skillName).join('، ') || '—')}</dd>
        <dt>${t('capital')}</dt><dd>${fmt(s.founder.capital_sar, 0)}</dd><dt>${t('hours')}</dt><dd>${fmt(s.founder.hours_per_week, 0)}</dd>
        ${s.idea ? `<dt>${t('step_idea')}</dt><dd>${esc(s.idea)}</dd>` : ''}</dl>
        ${Object.keys(p.fields).length ? `<div class="divider"></div><dl class="kv small">${Object.entries(p.fields).map(([k, v]) => `<dt>${esc(t('t_' + k))}</dt><dd style="white-space:pre-wrap">${esc(Array.isArray(v) ? v.join(', ') : v)}</dd>`).join('')}</dl>` : ''}</div></div>
    <div class="card section"><h3>${t('limitations')}</h3><ul class="list small ltr">${s.data_limitations.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
}

function proposalCard(pid, prop) {
  return `<div class="card flat m04-box" style="margin:8px 0" data-prop="${esc(prop.proposal_id)}"><b>${t('proposal')}: ${esc(t('t_' + prop.field))}</b>
    <span class="badge ${prop.status === 'confirmed' ? 'green' : prop.status === 'rejected' ? 'gray' : 'gold'}">${esc(prop.status === 'pending_confirmation' ? t('pending_confirm') : t(prop.status))}</span>
    ${prop.status === 'pending_confirmation' ? `<div class="actions"><button class="btn small" data-confirm="${esc(prop.proposal_id)}">${t('confirm')}</button><button class="btn small ghost" data-reject="${esc(prop.proposal_id)}">${t('reject')}</button></div>` : ''}</div>`;
}

function projectAdvisor(box, p) {
  const log = ADV[p.id] = ADV[p.id] || [];
  box.innerHTML = `<div class="card"><h3>${esc(agentName('advisor'))}</h3><p class="muted small">${esc(agentDesc('advisor'))} ${t('adv_intro')}</p>
      <div class="chips" style="margin:10px 0">${TASK_LIST.map(k => `<button class="chip" data-task="${k}">${t('t_' + k)}</button>`).join('')}</div>
      <textarea id="adv-q" maxlength="4000" placeholder="${esc(t('ask_adv'))}" style="min-height:80px"></textarea>
      <div class="actions"><button class="btn" id="adv-send">${t('send')}</button></div></div><div id="adv-log" class="section"></div>`;
  const out = box.querySelector('#adv-log');
  const draw = () => {
    out.innerHTML = log.slice().reverse().map(m => `<div class="card flat" style="margin-bottom:6px"><b>${t('you')}:</b> ${esc(m.label)}</div>
      ${m.r ? agentMessage(m.r, agentName('advisor')) + (m.r.proposed_project_update ? proposalCard(p.id, m.r.proposed_project_update) : '') : m.err ? errorBox(m.err) : loadingBox(t('thinking'))}`).join('');
    out.querySelectorAll('[data-confirm]').forEach(b => b.onclick = () => decide(b.dataset.confirm, true));
    out.querySelectorAll('[data-reject]').forEach(b => b.onclick = () => decide(b.dataset.reject, false));
  };
  const decide = async (pid, ok) => {
    try {
      const np = ok ? await api.confirmProposal(p.id, pid) : await api.rejectProposal(p.id, pid);
      log.forEach(m => { if (m.r && m.r.proposed_project_update && m.r.proposed_project_update.proposal_id === pid) m.r.proposed_project_update.status = ok ? 'confirmed' : 'rejected'; });
      p.fields = np.fields; draw();
    } catch (e) { out.insertAdjacentHTML('afterbegin', errorBox(e)); }
  };
  const send = async body => {
    const m = { label: body.message || t('t_' + body.task) };
    log.push(m); draw();
    try { m.r = await api.advisor(p.id, { ...body, language: LANG }); } catch (e) { m.err = e; }
    draw();
  };
  box.querySelectorAll('[data-task]').forEach(b => b.onclick = () => send({ task: b.dataset.task }));
  box.querySelector('#adv-send').onclick = () => { const q = box.querySelector('#adv-q').value.trim(); if (q) { box.querySelector('#adv-q').value = ''; send({ message: q }); } };
  draw();
}

function originTag(o) { return o ? originBadge(o.split(' + ')[0]) : `<span class="badge gray">${t('not_defined')}</span>`; }
function evidenceBlocks(blocks) {
  return (blocks || []).map(b => `<div style="margin:8px 0"><b class="small">${esc(b.query)}</b> ${b.status === 'retrieved' ? '' : statusBadge(b.status)}${sourceList(b.sources)}</div>`).join('');
}

async function projectPlan(box, p) {
  box.innerHTML = `<div class="card"><p class="muted small">${t('plan_note')}</p><label class="small"><input type="checkbox" id="plan-ai"> ${t('with_ai')}</label>
    <div class="actions"><button class="btn" id="plan-go">${t('build_plan')}</button></div></div><div id="plan-out" class="section"></div>`;
  box.querySelector('#plan-go').onclick = async () => {
    const out = box.querySelector('#plan-out');
    out.innerHTML = loadingBox(t('computing'));
    try {
      const r = await api.plan(p.id, { with_ai: box.querySelector('#plan-ai').checked, language: LANG });
      const S = r.sections;
      const field = (k) => `<div class="card section"><h3>${t('t_' + k)} ${originTag(S[k].origin)}</h3>${S[k].value ? `<p style="white-space:pre-wrap">${esc(S[k].value)}</p>` : `<p class="muted">${t('not_defined')}</p>`}
        ${S[k].note ? `<p class="small muted ltr">${esc(S[k].note)}</p>` : ''}</div>`;
      out.innerHTML = `
        ${field('product_direction')}${field('target_customer')}
        <div class="card section"><h3>${t('t_problem')} ${originTag(S.problem.origin)}</h3>${S.problem.value ? `<p>${esc(S.problem.value)}</p>` :
          `<p class="small muted ltr">${esc(S.problem.note)}</p><ul class="list small">${(S.problem.evidence.complaints || []).map(c => `<li>${esc(LANG === 'ar' ? c.aspect_ar : c.aspect_en)} — ${fmt(c.negative_reviews, 0)}</li>`).join('')}</ul>`}</div>
        ${field('solution')}
        <div class="card section"><h3>${t('t_mvp_features')} ${originTag(S.mvp_feature_candidates.origin)}</h3><p class="small muted ltr">${esc(S.mvp_feature_candidates.note)}</p>
          ${S.mvp_feature_candidates.confirmed ? `<p style="white-space:pre-wrap"><b>${t('confirmed')}:</b> ${esc(S.mvp_feature_candidates.confirmed)}</p>` : ''}
          <div class="table-wrap"><table><thead><tr><th>${t('feature')}</th><th>${t('foreign')}</th><th>${t('saudi')}</th><th>${t('status')}</th></tr></thead><tbody>
          ${S.mvp_feature_candidates.candidates.map(c => `<tr><td>${esc(c.feature)}</td><td class="num">${esc(c.foreign)}</td><td class="num">${esc(c.saudi)}</td><td>${esc(c.why)} ${confBadge(c.confidence)}</td></tr>`).join('') || `<tr><td colspan="4" class="muted">${t('none')}</td></tr>`}</tbody></table></div></div>
        <div class="card section"><h3>${t('t_localization_requirements')} ${originBadge('platform_data')} ${originBadge('retrieved_evidence')}</h3>
          <p class="small">${t('pain')}: Arabic ${fmt(S.localization_requirements.indicators.arabic_language_negative_reviews, 0)} · Saudi-specific ${fmt(S.localization_requirements.indicators.saudi_specific_negative_reviews, 0)}</p>
          ${evidenceBlocks(S.localization_requirements.evidence)}</div>
        <div class="card section"><h3>${t('t_regulatory')} ${originBadge('retrieved_evidence')}</h3><p class="small muted ltr">${esc(S.regulatory_considerations.note)}</p>${evidenceBlocks(S.regulatory_considerations.evidence)}</div>
        <div class="card section"><h3>${t('t_technical_skills')} ${originBadge('platform_data')}</h3><p><b>${t('skills_missing')}:</b> ${esc(S.team_and_skills.skills_missing.map(skillName).join('، ') || '—')}</p>
          <ul class="list small">${S.team_and_skills.missing_roles.map(r2 => `<li>${esc(r2.role)} · ${esc(r2.when)} · ${fmt(r2.monthly_salary_sar, 0)} ${t('sar')} <span class="badge ${r2.salary_basis.startsWith('sourced') ? 'green' : 'gold'}">${esc(r2.salary_basis)}</span></li>`).join('')}</ul>
          <p class="small muted">${esc(S.team_and_skills.cost_note)}</p></div>
        <div class="card section"><h3>${t('t_funding')} ${originBadge('retrieved_evidence')}</h3><p class="small muted ltr">${esc(S.funding_and_business_development.note)}</p>${evidenceBlocks(S.funding_and_business_development.evidence)}</div>
        <div class="card section"><h3>${t('t_risks')} ${originBadge('platform_data')}</h3><ul class="list small ltr">${S.risks_and_verification.data_limitations.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        ${r.ai_summary ? agentMessage(r.ai_summary, agentName('advisor')) : ''}${rawJson(r)}`;
    } catch (e) { out.innerHTML = errorBox(e); }
  };
}

async function projectRoadmap(box, p) {
  box.innerHTML = `<div class="card"><label class="small"><input type="checkbox" id="rm-ai"> ${t('with_ai')}</label>
    <div class="actions"><button class="btn" id="rm-go">${t('build_roadmap')}</button></div></div><div id="rm-out" class="section"></div>`;
  box.querySelector('#rm-go').onclick = async () => {
    const out = box.querySelector('#rm-out');
    out.innerHTML = loadingBox(t('computing'));
    try {
      const r = await api.roadmap(p.id, { with_ai: box.querySelector('#rm-ai').checked, language: LANG });
      out.innerHTML = `<div class="grid grid-4">${r.phases.map((ph, i) => `<div class="card"><div class="eyebrow">${t('phase')} ${i + 1}</div><h3 class="ltr">${esc(ph.title)}</h3>
          <ul class="list small">${ph.items.map(it => `<li>${esc(it.task)} ${originBadge(it.origin)}</li>`).join('')}</ul></div>`).join('')}</div>
        <div class="card section"><h3>${t('budget_signal')} ${originBadge('platform_data')}</h3><p>${t('monthly_cost')}: <b>${fmt(r.budget_signal.monthly_cost_starting_roles_sar, 0)}</b> ${t('sar')} · ${t('months_cover')}: <b>${fmt(r.budget_signal.capital_covers_months, 1)}</b></p>
          <p class="small muted ltr">${esc(r.note)} · ${esc(r.budget_signal.note)}</p></div>
        ${r.ai_suggestions ? agentMessage(r.ai_suggestions, agentName('advisor')) : ''}${rawJson(r)}`;
    } catch (e) { out.innerHTML = errorBox(e); }
  };
}

async function projectContext(box, p) {
  box.innerHTML = loadingBox();
  try {
    const r = await api.projectContext(p.id);
    box.innerHTML = `<div class="card"><h3>${t('allowlist')}</h3><div class="tags ltr">${r.allowlist.map(x => `<span class="badge outline">${esc(x)}</span>`).join(' ')}</div></div>
      <div class="card section"><h3>${t('facts')}</h3><ul class="list small ltr">${r.project_facts.map(f => `<li><b>${esc(f.id)}</b> ${esc(f.text)}</li>`).join('')}</ul></div>`;
  } catch (e) { box.innerHTML = errorBox(e); }
}

/* agents + RAG card on the status page */
async function agentsStatusCard() {
  try {
    const [a, r] = await Promise.all([api.agents(), api.ragStatus()]);
    return `<div class="card section"><h3>${t('agents_title')}</h3><div class="grid grid-2">
      ${['assistant', 'advisor'].map(k => `<div class="card flat"><b>${esc(agentName(k))}</b> <span class="muted small ltr">(${k})</span> <span class="badge ${a[k].status === 'ready' ? 'green' : a[k].status === 'unavailable' ? 'burgundy' : 'gold'}">${esc(a[k].status)}</span><p class="small muted">${esc(agentDesc(k))}</p></div>`).join('')}</div>
      <dl class="kv small ltr" style="margin-top:12px"><dt>${t('rag')}</dt><dd>${esc(r.rag_service)} ${r.detail ? '— ' + esc(r.detail) : ''}</dd>
      <dt>${t('chunks')}</dt><dd>${esc(r.chunks)} · ranker ${esc(r.ranker)}</dd><dt>${t('model')}</dt><dd>${esc((r.llm || {}).status)} ${esc((r.llm || {}).model || '')} ${esc((r.llm || {}).device || '')} ${esc((r.llm || {}).error || '')}</dd>
      <dt>packages</dt><dd>${esc(JSON.stringify(r.packages || {}))}</dd></dl></div>`;
  } catch (e) { return errorBox(e); }
}
