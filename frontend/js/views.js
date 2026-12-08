/* Views. Every number, name and piece of evidence shown comes from a backend response. */

/* ================= HOME ================= */
async function viewHome(el) {
  el.innerHTML = `
  <section class="hero">
    <div>
      <div class="eyebrow">${t('hero_eyebrow')}</div>
      <h1>${t('hero_title')}</h1>
      <p class="lead">${t('hero_lead')}</p>
    </div>
    <div class="hero-mark" aria-hidden="true"><span class="stripe"></span><div class="big">${esc(brand('logo_text'))}</div><div class="sub">${esc(BRAND ? BRAND.platform.logo_text_en : '')}</div></div>
  </section>
  <section class="grid grid-2">
    <a class="card path-card" href="#/idea" id="go-a"><span class="tag">${t('path_a')}</span><span class="muted">${t('path_a_desc')}</span><span class="go">${t('path_a_go')}</span></a>
    <a class="card path-card b" href="#/discover" id="go-b"><span class="tag">${t('path_b')}</span><span class="muted">${t('path_b_desc')}</span><span class="go">${t('path_b_go')}</span></a>
  </section>
  <section class="section"><a class="card path-card" href="#/assistant" id="go-assistant" style="border-top-color:var(--gold)"><span class="tag">${esc(agentName('assistant'))}</span>
    <span class="muted">${esc(agentDesc('assistant'))}</span><span class="go">${t('nav_assistant')} ←</span></a></section>
  <section class="section"><div class="section-head"><h2>${t('system_live')}</h2><a href="#/status" class="small">${t('nav_status')} ←</a></div><div id="home-status">${loadingBox()}</div></section>
  <section class="section"><h2>${t('read_title')}</h2>
    <div class="grid grid-3"><div class="card flat note-card">${t('read_gap')}</div><div class="card flat note-card">${t('read_interest')}</div><div class="card flat note-card">${t('read_doc')}</div></div>
    <p class="muted small" style="margin-top:12px">${t('weights_note')}</p></section>`;
  const box = el.querySelector('#home-status');
  try {
    const h = await api.health();
    const item = (k, label) => {
      const s = h[k];
      const cls = s === 'available' ? 'green' : s === 'pending' ? 'burgundy' : 'gold';
      return `<div class="card flat"><div class="small muted">${label}</div><span class="badge ${cls}">${esc(t(s) || s)}</span></div>`;
    };
    box.innerHTML = `<div class="grid grid-4">${item('m01', 'M01 · Localization & NLP')}${item('m02', 'M02 · Forecasting')}${item('m03', 'M03 · Recommendation')}${item('m04', 'M04 · Planning & RAG')}</div>`;
  } catch (e) { box.innerHTML = errorBox(e, 'retry-home'); el.querySelector('#retry-home').onclick = () => viewHome(el); }
}

/* ================= OPPORTUNITY DETAIL (shared by both paths) ================= */
function indicatorRow(name, ind, valueKey, cls, extraMeta = '') {
  const v = ind ? ind[valueKey] : null;
  const missing = v === null || v === undefined;
  return `<div class="ind">
    <div class="ind-top"><span class="ind-name">${name}</span><span class="ind-val">${missing ? `<span class="badge burgundy">${t('missing')}</span>` : Number(v).toFixed(3)}</span></div>
    ${bar(missing ? null : v, cls)}
    <div class="ind-meta">${ind && ind.scaled_0_100 !== null && ind.scaled_0_100 !== undefined ? `<span>${t('scaled')}: <b>${fmt(ind.scaled_0_100, 0)}</b></span>` : ''}
      ${ind && ind.low_data ? `<span class="badge burgundy">${t('low_data')}</span>` : ''}${ind && ind.confidence ? confBadge(ind.confidence) : ''}${extraMeta}</div></div>`;
}

function renderOpportunity(el, data, fc, ctx = {}) {
  const o = data.opportunity, ff = o.founder_fit, I = o.indicators, pairs = o.foreign_vs_saudi_products || {};
  const name = LANG === 'ar' ? o.category_name : o.category_name_en;
  const Q = (n, title, body) => `<section class="qa card section"><h2><span class="qn">${num(n)}</span>${title}</h2>${body}</section>`;
  const cases = (o.localization_cases || []).filter(c => c.foreign_product && c.feature_gap);
  const P = (I.pain || {});
  const chapters = [['q1', t('q1')], ['q2', t('q2')], ['q3', t('q3')], ['q4', t('q4')], ['q5', t('q5')], ['q6', t('q6')], ['q7', t('q7')], ['q8', t('q8')]];
  const C = (n, body, intro) => chapter(n, chapters[n - 1][1], body, { id: 'ch-' + n, intro });
  el.innerHTML = `
  ${pageHead({ eyebrow: L('تحليل فرصة توطين', 'Localization opportunity report'), title: esc(name),
    lead: esc(evText(o.evidence_level)),
    actions: `${evLabel(o.evidence_level)} ${o.chosen_by_founder ? `<span class="badge outline">${t('chosen_by_you')}</span>` : ''}${ctx.manual ? `<span class="badge gold">${t('manual_note')}</span>` : ''}
      <a class="btn burgundy" href="#hurr-cta" id="cta-top">${t('o_discuss')}</a>` })}
  <div class="report-glance">${scorePair(o)}${glance([gapFact(o) && { ...gapFact(o), cls: 'green' }, painFact(o) && { ...painFact(o), cls: 'burgundy' }, growthFact(o) && { ...growthFact(o), cls: 'gold' }])}</div>
  <div class="report">
    <nav class="toc" aria-label="${esc(L('محتوى التقرير', 'Report contents'))}"><div class="eyebrow">${L('محتوى التقرير', 'In this report')}</div>
      <ol>${chapters.map(([id, title], i) => `<li><a href="#ch-${i + 1}" data-ch="${i + 1}"><span>${num(i + 1)}</span>${title}</a></li>`).join('')}</ol>
      <a class="toc-hurr" href="#hurr-cta">${t('o_discuss')} ←</a></nav>
    <div class="chapters">
  ${C(1, `<div class="evidence-panel"><b>${t('ev_limits')}</b>${issuesBlock(o)}</div>`, L('قوة الأدلة خلف هذه الفرصة، وما الناقص منها. الدرجتان أعلاه ترتيب نسبي وليستا احتمال نجاح.', 'How strong the evidence behind this opportunity is, and what is missing. The two scores above are a relative ranking, not a probability of success.'))}
  ${C(2, `<ul class="reasons big">${arReasons(o).map(x => `<li>${esc(x)}</li>`).join('') || `<li class="muted">${t('none')}</li>`}</ul>`)}
  ${C(3, `${gapChart(o.observed_feature_gaps) || `<p>${t('no_doc_gaps')}</p>`}<p class="note">${t('gap_caveat')}</p>
    ${cases.length ? `<h3>${t('examples')}</h3><div class="quotes">${cases.slice(0, 3).map(c => `<figure class="quote"><p>${L(`<b>${esc(c.foreign_product)}</b> يوثّق «${esc(c.feature_gap)}»، بينما أقرب منتج سعودي <b>${esc(c.closest_saudi)}</b> لا يوثّقها في العينة.`, `<b>${esc(c.foreign_product)}</b> documents "${esc(c.feature_gap)}", while the closest Saudi product <b>${esc(c.closest_saudi)}</b> does not document it in the sample.`)}</p>
      ${c.related_review && c.related_review !== 'No Direct Review Evidence' ? `<blockquote>“${esc(c.related_review)}”<cite>${t('review_quote')}</cite></blockquote>` : `<figcaption class="muted small">${t('no_review')}</figcaption>`}</figure>`).join('')}</div>` : ''}
    <h3>${t('competitors')}</h3><p class="note">${t('comp_note')}</p>
    ${pairList(pairs.foreign_products_weakest_saudi_match || [])}
    <p class="small muted">${t('saudi_n')}: <b>${num(o.saudi_competitors_in_sample)}</b></p>
    ${o.observed_feature_gaps.length ? `<details class="tech small"><summary><b>${L('الجدول التفصيلي', 'Detailed table')}</b></summary><div class="table-wrap"><table><thead><tr><th>${t('feature')}</th><th>${t('foreign_doc')}</th><th>${t('saudi_doc')}</th></tr></thead><tbody>
      ${o.observed_feature_gaps.map(g => `<tr><td><b>${esc(g.feature)}</b></td><td class="num">${num(g.foreign_with)} / ${num(g.foreign_total)}</td><td class="num">${num(g.saudi_with)} / ${num(g.saudi_total)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}`,
    L('ميزات توثّقها المنتجات الأجنبية ولا توثّقها المنتجات السعودية في العينة — هذا مؤشر مقارنة وليس نسبة توطين رسمية.', 'Features documented by foreign products but not by the sampled Saudi products — a comparison signal, not an official localization rate.'))}
  ${C(4, `${glance([painFact(o) && { ...painFact(o), cls: 'burgundy' }, present(P.n_arabic_negative) && { value: num(P.n_arabic_negative), text: t('arabic_neg') }, present(P.n_saudi_specific_negative) && { value: num(P.n_saudi_specific_negative), text: t('saudi_neg') }])}
    ${(o.customer_complaints || []).length ? `<h3>${t('top_complaints')}</h3>${barChart(o.customer_complaints.map(c => ({ label: LANG === 'ar' ? c.aspect_ar : c.aspect_en, v: c.negative_reviews })), 'burgundy')}<p class="note">${t('complaints_plain')}</p>` : `<p>${t('no_complaints')}</p>`}`,
    L('ماذا تقول تقييمات المستخدمين العرب عن المنتجات الحالية في هذا المجال.', 'What Arabic user reviews say about current products in this field.'))}
  ${C(5, `<div id="fc-card"></div>`, L('اهتمام البحث في Google داخل السعودية — مؤشر نسبي على الاهتمام، وليس طلبًا أو مبيعات مؤكدة.', 'Google search interest in Saudi Arabia — a relative signal of interest, not confirmed demand or sales.'))}
  ${C(6, `<div class="fitbars">${[['fit_skills', 'skills'], ['fit_time', 'time'], ['fit_money', 'money'], ['fit_exp', 'experience']].map(([k, p]) =>
      `<div class="fitb"><div class="ind-top"><span>${t(k)}</span><b class="ltr">${num(ff.fit_parts[p])} / 25</b></div>${bar(ff.fit_parts[p] / 25, 'burgundy')}</div>`).join('')}</div>
    <div class="skillcols"><div><h3>${t('skills_have')}</h3><div class="tags">${ff.skills_available.map(s => `<span class="badge green">${esc(skillName(s))}</span>`).join(' ') || `<span class="muted">${t('none')}</span>`}</div></div>
      <div><h3>${t('skills_missing')}</h3><div class="tags">${ff.skills_missing.map(s => `<span class="badge burgundy">${esc(skillName(s))}</span>`).join(' ') || `<span class="muted">${t('none')}</span>`}</div></div></div>
    ${ff.missing_roles.length ? `<h3>${t('roles_needed')}</h3><ul class="roles">${ff.missing_roles.map(r => `<li><div><b>${esc(r.role)}</b><span class="muted small">${esc(r.why)}</span></div><span class="badge outline">${esc(r.when)}</span>
      <span class="ltr num">${num(r.monthly_salary_sar)} ${t('sar')} <small class="muted">(${basisTxt(r.salary_basis)})</small></span></li>`).join('')}</ul>` : ''}
    ${glance([{ value: `${num(ff.monthly_cost_starting_roles_sar)} <small>${t('sar')}</small>`, text: t('monthly_cost') }, { value: num(ff.capital_covers_months, 1), text: t('months_cover') }])}
    <p class="note">${t('indicative')}</p>`, L('محسوبة من مهاراتك ووقتك ورأس مالك وخبرتك — كل جزء من ٢٥.', 'Computed from your skills, time, capital and experience — each part out of 25.'))}
  ${C(7, `<ul class="reasons risk">${risksList(o).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
    <h3>${t('reg_sources')}</h3><div id="reg-src">${loadingBox()}</div>`)}
  ${C(8, `<ol class="steps big">${startSteps(o).map(x => `<li>${esc(x)}</li>`).join('')}</ol>`)}
    </div></div>
  <section class="next-band hurr" id="hurr-cta"><figure aria-hidden="true">${falconSVG('hurr', { crop: 'portrait' })}</figure>
    <div><div class="eyebrow">${L('الخطوة التالية', 'Next step')}</div><h2>${t('o_discuss')}</h2><p>${t('o_discuss_body')}</p>
    <div class="actions"><button class="btn big" id="proj-btn">${t('o_discuss')}</button></div><div id="proj-out"></div></div></section>
  <details class="tech report-tech" id="tech"><summary><h2 style="display:inline">${t('how_calc')}</h2> <span class="small muted">${t('how_calc_sub')}</span></summary>
    <div class="section">${rawNormBlock(o)}</div>
    <div class="card flat section"><dl class="kv small"><dt>${t('final')}</dt><dd class="ltr">${fmt(o.final_ranking_score, 1)} — ${t('tip_final')}</dd>
      <dt>${t('ranking_mode')}</dt><dd class="ltr">${esc(data.ranking_mode)}</dd><dt>evidence_level</dt><dd class="ltr">${esc(o.evidence_level)} · ${esc(o.opportunity_status || '')}</dd>
      <dt>gap method</dt><dd class="ltr">${esc((I.gap || {}).method || '')}</dd><dt>pain method</dt><dd class="ltr">${esc(P.method || '')}</dd></dl></div>
    <div class="grid grid-2 section"><div class="card flat"><h3>${t('reasons')} (backend)</h3><ul class="list ltr small">${o.recommendation_reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>
      <div class="card flat"><h3>${t('limitations')} (backend)</h3><ul class="list ltr small">${o.data_limitations.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div></div>
    ${(pairs.foreign_products_weakest_saudi_match || []).length ? `<div class="table-wrap section"><table><thead><tr><th>${t('foreign')}</th><th>${t('closest_saudi')}</th><th>${t('similarity')}</th></tr></thead><tbody>${pairs.foreign_products_weakest_saudi_match.map(p => `<tr><td>${esc(p.foreign_product)}</td><td>${esc(p.closest_saudi_product || '—')}</td><td class="num">${fmt(p.semantic_similarity, 3)}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${(data.localization_improvements || []).length ? `<div class="card flat section"><h3>${t('improvements')} (backend)</h3><ul class="list ltr small">${data.localization_improvements.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
    <div class="card flat section m04-box" id="m04-box"><h3>${t('m04_title')}</h3><p class="muted small">${t('m04_body')}</p>
      <div class="actions"><button class="btn small burgundy" id="m04-btn">${t('m04_send')}</button></div><div id="m04-out"></div></div>
    ${rawJson(data)}</details>`;

  // chapter index: highlight the chapter in view, smooth-scroll on click
  const tocLinks = el.querySelectorAll('.toc a[data-ch]');
  tocLinks.forEach(a => a.onclick = e => { e.preventDefault(); const tg = el.querySelector(a.getAttribute('href')); if (tg) tg.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  el.querySelectorAll('a[href="#hurr-cta"]').forEach(a => a.onclick = e => { e.preventDefault(); el.querySelector('#hurr-cta').scrollIntoView({ behavior: 'smooth', block: 'center' }); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(ents => ents.forEach(en => { if (en.isIntersecting) tocLinks.forEach(a => a.classList.toggle('on', a.dataset.ch === en.target.id.slice(3))); }), { rootMargin: '-30% 0px -60% 0px' });
    el.querySelectorAll('.chapter[id^="ch-"]').forEach(c => io.observe(c));
  }
  // 5 — forecast
  const fcCard = el.querySelector('#fc-card');
  if (!fc) fcCard.innerHTML = loadingBox();
  else if (fc.error) fcCard.innerHTML = errorBox(fc.error);
  else if (!fc.forecast_available) fcCard.innerHTML = infoBox(t('no_forecast'), esc(t('no_forecast_body')), 'warn');
  else {
    const pk = fc.peak_search_interest;
    fcCard.innerHTML = `${glance([growthFact(o) && { ...growthFact(o), cls: 'gold' }, pk && { value: esc(monthName(pk.peak_search_interest_month)), text: t('peak_plain') }])}
      ${forecastChart(fc)}<p class="muted small">${t('forecast_plain')}</p>`;
  }
  // 7 — real regulatory sources from the public knowledge base
  (async () => {
    const box = el.querySelector('#reg-src');
    try {
      const tp = await request('GET', `/regulatory-topics/${encodeURIComponent(o.category_code)}`);
      const res = await Promise.all(tp.topics.slice(0, 3).map(q => api.sources(q, 2).catch(e => ({ query: q, status: 'error', sources: [], detail: e.message }))));
      const any = res.some(r => (r.sources || []).length);
      box.innerHTML = `<p class="muted small">${t('reg_note')}</p>` + (any ? res.map(r => `<div style="margin:6px 0"><b class="small">${esc(r.query)}</b>${citations((r.sources || []).slice(0, 2))}</div>`).join('')
        : infoBox(t('reg_unavailable'), esc(res.map(r => r.detail || r.status).filter(Boolean)[0] || ''), 'warn'));
    } catch (e) { box.innerHTML = infoBox(t('reg_unavailable'), esc(e.message), 'warn'); }
  })();

  // discuss with Hurr: reuse this session's project for the category, or create one, then open the workspace and ask Hurr
  el.querySelector('#proj-btn').onclick = async () => {
    const out = el.querySelector('#proj-out');
    if (!requireAuth({ type: 'create_project', code: o.category_code, profile: ctx.profile, idea: ctx.idea || null, journey: ctx.idea ? 'A' : 'B' })) return;
    out.innerHTML = loadingBox();
    try {
      const list = await api.projects();
      let p = list.projects.find(x => x.code === o.category_code);
      if (!p) p = await api.createProject(o.category_code, ctx.profile, ctx.idea, ctx.idea ? 'A' : 'B');
      location.hash = `#/project/${p.id}/idea/ask`;
    } catch (e) { out.innerHTML = errorBox(e); }
  };
  el.querySelector('#m04-btn').onclick = async () => {
    const out = el.querySelector('#m04-out');
    out.innerHTML = loadingBox();
    try {
      const r = await api.handoff(o.category_code, ctx.profile, ctx.idea);
      out.innerHTML = `${infoBox(t('m04_ready'), `${t('status')}: <b>${esc(r.m04.status)}</b> — ${esc(r.m04.message)}`, 'info')}<div class="actions"><button class="btn ghost small" id="m04-dl">${t('m04_download')}</button></div>`;
      out.querySelector('#m04-dl').onclick = () => downloadJson(r.handoff, `handoff_${o.category_code}.json`);
    } catch (e) { out.innerHTML = errorBox(e); }
  };
}

async function loadOpportunity(el, code, profile, idea, ctx = {}) {
  el.innerHTML = loadingBox(t('computing'));
  try {
    const [data, fc] = await Promise.all([api.opportunity(code, profile, idea), api.forecast(code).catch(e => ({ error: e }))]);
    renderOpportunity(el, data, fc, { profile, idea, ...ctx });
  } catch (e) {
    el.innerHTML = errorBox(e, 'retry-opp');
    el.querySelector('#retry-opp').onclick = () => loadOpportunity(el, code, profile, idea, ctx);
  }
}

async function viewOpportunity(el, code) {
  await loadRef();
  const saved = getProfile();
  const profile = saved || DEFAULT_PROFILE;
  let idea = null, manual = false;
  try { const s = JSON.parse(sessionStorage.getItem('platform_idea') || 'null'); if (s && s.code === code) { idea = s.text; manual = s.manual; } } catch (e) { /* ignore */ }
  el.innerHTML = `<div class="actions" style="margin-top:0"><a class="btn ghost small" href="javascript:history.back()">${t('back')}</a></div>
    ${saved ? '' : `<div class="section">${infoBox(t('no_profile_banner'), `<a href="#/profile">${t('open_profile')}</a>`, 'warn')}</div>`}<div id="opp" class="section"></div>`;
  await loadOpportunity(el.querySelector('#opp'), code, profile, idea, { manual });
}

/* ================= PATH B ================= */
async function viewDiscover(el, opts = {}) {
  el.innerHTML = loadingBox();
  try { await loadRef(); } catch (e) { el.innerHTML = errorBox(e, 'retry-b'); el.querySelector('#retry-b').onclick = () => viewDiscover(el); return; }
  const p = getProfile();
  if (!p || opts.edit) {
    el.innerHTML = `<div class="eyebrow">${t('path_b')}</div><div class="stepper"><span class="step active">${t('step_profile')}</span><span class="step">${t('step_opps')}</span><span class="step">${t('step_result')}</span></div>
      ${profileForm(p || DEFAULT_PROFILE)}<div class="actions"><button class="btn" id="pf-go">${t('show_recs')}</button></div>`;
    bindChips(el);
    el.querySelector('#pf-go').onclick = () => {
      const { profile, errors } = readProfile(el);
      if (errors.length) { el.querySelector('#pf-error').innerHTML = infoBox(errors.join(' · '), '', 'error'); return; }
      saveProfile(profile); viewDiscover(el);
    };
    return;
  }
  el.innerHTML = `<div class="eyebrow">${t('path_b')}</div><div class="stepper"><span class="step done">${t('step_profile')}</span><span class="step active">${t('step_opps')}</span><span class="step">${t('step_result')}</span></div>
    <div class="grid grid-2"><div class="card"><div class="section-head" style="margin:0"><h3>${t('profile_summary')}</h3><button class="btn ghost small" id="pf-edit">${t('change')}</button></div>${profileSummary(p)}</div>
      <div class="card"><h3>${t('recs_title')}</h3><p class="muted small">${t('recs_sub')}</p>
        <label class="field small" for="rec-n">${t('more_count')}</label><select id="rec-n">${[3, 5, 8].map(n => `<option ${n === (opts.n || 3) ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <p class="small" style="margin-top:12px"><a href="#/categories">${t('explore_all')} ←</a></p></div></div>
    <div id="recs" class="section"></div>`;
  el.querySelector('#pf-edit').onclick = () => viewDiscover(el, { edit: true });
  el.querySelector('#rec-n').onchange = e => viewDiscover(el, { n: parseInt(e.target.value, 10) });
  const box = el.querySelector('#recs');
  box.innerHTML = loadingBox(t('computing'));
  try {
    const r = await api.recommendations(p, opts.n || 3);
    if (!r.recommendations.length) { box.innerHTML = emptyBox(t('empty_recs')); return; }
    box.innerHTML = (r.note ? infoBox(r.note, '', 'warn') : '') + r.recommendations.map((o, i) => {
      const cls = o.evidence_level === 'supported' ? '' : o.evidence_level === 'exploratory' ? 'explore' : 'weak';
      return `<div class="card rec-card ${cls}" style="margin-bottom:14px" data-code="${esc(o.category_code)}">
        <div class="rank">${i + 1}</div>
        <div><h2 style="margin-bottom:4px">${esc(LANG === 'ar' ? o.category_name : o.category_name_en)} <span class="muted small">${esc(o.category_code)}</span></h2>
          <div class="tags">${evidenceBadge(o.evidence_level)} ${levelBadge(o.opportunity_level)} ${o.chosen_by_founder ? `<span class="badge outline">${t('chosen_by_you')}</span>` : ''}
            ${o.indicators.future_search_interest.forecast_available ? '' : `<span class="badge gray">${t('no_forecast')}</span>`}</div>
          <ul class="list ltr small" style="margin-top:10px">${o.recommendation_reasons.slice(0, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          <a class="btn small" href="#/opportunity/${esc(o.category_code)}">${t('details')}</a></div>
        <div class="rec-scores"><div><b style="color:var(--green)">${fmt(o.localization_opportunity_score, 0)}</b><span>${t('opportunity')}</span></div>
          <div><b style="color:var(--burgundy)">${fmt(o.founder_fit_score, 0)}</b><span>${t('fit')}</span></div>
          <div><b style="color:#A06A1B">${fmt(o.final_ranking_score, 1)}</b><span>${t('final')}</span></div></div></div>`;
    }).join('') + rawJson(r);
  } catch (e) { box.innerHTML = errorBox(e, 'retry-r'); box.querySelector('#retry-r').onclick = () => viewDiscover(el, opts); }
}

/* ================= PATH A ================= */
const IDEA = { text: '', result: null, code: null, manual: false, error: null };

async function viewIdea(el, step) {
  el.innerHTML = loadingBox();
  try { await loadRef(); } catch (e) { el.innerHTML = errorBox(e, 'retry-a'); el.querySelector('#retry-a').onclick = () => viewIdea(el, step); return; }
  step = step || (IDEA.code ? 3 : IDEA.result || IDEA.error ? 2 : 1);
  const steps = ['step_idea', 'step_category', 'step_profile', 'step_result'];
  if (typeof setCtx === 'function') setCtx('A', step);
  const stepper = `<div class="stepper">${steps.map((s, i) => `<span class="step ${i + 1 === step ? 'active' : i + 1 < step ? 'done' : ''}">${t(s)}</span>`).join('')}</div>`;

  if (step === 1) {
    el.innerHTML = `${stepper}${pageHead({ eyebrow: t('path_a'), title: t('idea_title'), lead: t('idea_hint'), art: 'assets/characters/hurr-art.jpg' })}<div class="idea-box">
      <textarea id="idea-text" maxlength="1000" placeholder="${esc(t('idea_ph'))}">${esc(IDEA.text)}</textarea>
      <div id="idea-err"></div><div class="actions"><button class="btn big" id="idea-go">${t('analyze')}</button></div></div>`;
    el.querySelector('#idea-go').onclick = async () => {
      const text = el.querySelector('#idea-text').value.trim();
      if (text.length < 3) { el.querySelector('#idea-err').innerHTML = infoBox(t('idea_hint'), '', 'error'); return; }
      IDEA.text = text; IDEA.result = null; IDEA.error = null; IDEA.code = null; IDEA.manual = false;
      el.querySelector('#idea-go').disabled = true;
      el.querySelector('#idea-err').innerHTML = loadingBox(t('analyzing'));
      try { IDEA.result = await api.analyzeIdea(text); } catch (e) { IDEA.error = e; }
      viewIdea(el, 2);
    };
    return;
  }

  if (step === 2) {
    let body = '';
    if (IDEA.error) {
      if (IDEA.error.status === 503) {
        body = infoBox(t('encoder_off_title'), esc(t('encoder_off_body')) + `<br><span class="small ltr">${esc(IDEA.error.message)}</span>`, 'warn') +
          `<div class="card section"><h3>${t('manual_pick')}</h3><div class="chips" id="manual">${REF.categories.map(c => `<button class="chip" data-code="${esc(c.code)}">${esc(catName(c.code))}</button>`).join('')}</div></div>`;
      } else body = errorBox(IDEA.error, 'retry-idea');
    } else {
      const r = IDEA.result;
      const head = r.status === 'classified' ? infoBox(t('classified'), '', 'info') : r.status === 'needs_clarification'
        ? infoBox(t('needs_clarification'), esc(r.message || ''), 'warn') : infoBox(t('out_of_scope'), esc(r.message || ''), 'error');
      body = `${head}<div class="grid grid-2 section">
        <div class="card"><h3>${t('top3')}</h3>${r.top3_categories.map((c, i) => `<div class="ind"><div class="ind-top"><span class="ind-name">${esc(LANG === 'ar' ? c.category_name : c.category_name_en)}</span>
            <span class="ind-val">${(c.probability * 100).toFixed(0)}%</span></div>${bar(c.probability, i ? 'gold' : '')}
            ${r.status !== 'out_of_scope' ? `<div><button class="btn small ${i ? 'ghost' : ''}" data-pick="${esc(c.code)}">${t('choose_category')}</button></div>` : ''}</div>`).join('')}
          <p class="small muted">${L('النسبة = مدى تطابق وصف فكرتك مع كل مجال حسب المصنّف، وليست احتمال نجاح.', 'The percentage is how closely your idea matches each field according to the classifier — not a probability of success.')}</p>
          <details class="tech small"><summary><b>${t('how_calc')}</b></summary><p class="small">${t('classifier_note')}</p></details></div>
        <div class="card"><h3>${t('similar_plain')}</h3><ul class="reasons small">
          ${r.similar_products.map(x => `<li><b>${esc(x.name)}</b> <span class="badge ${x.origin === 'Saudi' ? 'green' : 'outline'}">${x.origin === 'Saudi' ? t('saudi') : t('non_saudi')}</span> <span class="muted">${esc(x.category)}</span></li>`).join('')}</ul>
          <details class="tech small"><summary><b>${t('how_calc')}</b></summary><ul class="list ltr">${r.similar_products.map(x => `<li>${esc(x.name)}: ${fmt(x.similarity, 3)}</li>`).join('')}</ul></details></div></div>`;
    }
    el.innerHTML = `${stepper}${pageHead({ eyebrow: t('path_a'), title: t('step_category'), lead: L('نقرأ وصف فكرتك ونقترح أقرب المجالات لها. اختر المجال اللي يمثّل فكرتك، وتقدر ترجع وتعدّل الفكرة متى ما تبي.', 'We read your idea and suggest the closest fields. Pick the one that represents it — you can go back and edit your idea any time.') })}
      <div class="idea-echo"><span class="eyebrow">${t('step_idea')}</span><p>${esc(IDEA.text)}</p><a href="#" id="edit-idea">${t('edit_idea')}</a></div>${body}`;
    el.querySelector('#edit-idea').onclick = ev => { ev.preventDefault(); viewIdea(el, 1); };
    const retry = el.querySelector('#retry-idea');
    if (retry) retry.onclick = () => viewIdea(el, 1);
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { IDEA.code = b.dataset.pick; IDEA.manual = false; viewIdea(el, 3); });
    el.querySelectorAll('#manual .chip').forEach(b => b.onclick = () => { IDEA.code = b.dataset.code; IDEA.manual = true; viewIdea(el, 3); });
    return;
  }

  if (step === 3) {
    const header = `${stepper}<div class="idea-echo"><span class="eyebrow">${t('chosen')}</span><p> ${esc(catName(IDEA.code))} <span class="muted ltr">${esc(IDEA.code)}</span>
      ${IDEA.manual ? `<span class="badge gold">${t('manual_note')}</span>` : ''}</p><a href="#" id="back-2">${t('back')}</a></div>`;
    await profileWizard(el, { header, saveLabel: t('pw_save_a'), onDone: () => viewIdea(el, 4),
      onRender: () => { const b2 = el.querySelector('#back-2'); if (b2) b2.onclick = ev => { ev.preventDefault(); IDEA.code = null; viewIdea(el, 2); }; } });
    return;
  }

  // step 4: explained recommendation for the idea's category
  try { sessionStorage.setItem('platform_idea', JSON.stringify({ code: IDEA.code, text: IDEA.text, manual: IDEA.manual })); } catch (e) { /* ignore */ }
  const top = IDEA.result && IDEA.result.top3_categories ? IDEA.result.top3_categories.find(c => c.code === IDEA.code) : null;
  el.innerHTML = `${stepper}<div class="actions" style="margin-top:0"><button class="btn ghost small" id="back-3">${t('back')}</button></div>
    <div class="idea-echo big"><span class="eyebrow">${t('step_idea')}</span><p>${esc(IDEA.text)}</p>
      <div class="tags"><b>${t('chosen')}:</b> ${esc(catName(IDEA.code))} ${IDEA.manual ? `<span class="badge gold">${t('manual_note')}</span>` : ''}
      ${top ? `<span class="badge outline">${t('idea_match')}: <span class="ltr">${(top.probability * 100).toFixed(0)}%</span></span>` : ''}</div>
      ${IDEA.result && IDEA.result.similar_products ? `<details class="small" style="margin-top:8px"><summary>${t('similar_plain')} (${IDEA.result.similar_products.length})</summary><ul class="list">
        ${IDEA.result.similar_products.map(x => `<li>${esc(x.name)} — <span class="badge ${x.origin === 'Saudi' ? 'green' : 'outline'}">${x.origin === 'Saudi' ? t('saudi') : t('non_saudi')}</span></li>`).join('')}</ul></details>` : ''}</div>
    <div id="opp" class="section"></div>`;
  el.querySelector('#back-3').onclick = () => viewIdea(el, 3);
  await loadOpportunity(el.querySelector('#opp'), IDEA.code, getProfile(), IDEA.text, { manual: IDEA.manual });
}

/* ================= CATEGORIES ================= */
async function viewCategories(el, filter = 'all') {
  el.innerHTML = loadingBox();
  let data;
  try { data = await api.categories(); REF.categories = data.categories; } catch (e) { el.innerHTML = errorBox(e, 'retry-c'); el.querySelector('#retry-c').onclick = () => viewCategories(el, filter); return; }
  const rows = data.categories.filter(c => filter === 'all' || c.evidence === filter);
  el.innerHTML = `<div class="section-head"><div><h1>${t('cat_title')}</h1><p class="muted">${t('cat_sub')}</p></div>
      <span class="badge ${data.ranking_mode === 'full' ? 'green' : 'burgundy'}">${data.ranking_mode === 'full' ? t('ranking_full') : t('ranking_incomplete')}</span></div>
    <div class="pill-tabs">${['all', 'supported', 'exploratory', 'insufficient'].map(f => `<button data-f="${f}" class="${f === filter ? 'active' : ''}">${f === 'all' ? t('all') : t('ev_' + f)}</button>`).join('')}</div>
    ${rows.length ? `<div class="table-wrap"><table><thead><tr><th>${t('code')}</th><th>${t('category')}</th><th>${t('priority')}</th><th>${t('range')}</th><th>${t('evidence')}</th>
      <th>${t('gap')}</th><th>${t('pain')}</th><th>${t('interest')}</th><th>${t('regulatory')}</th><th>${t('saudi_n')}</th></tr></thead><tbody>
      ${rows.map(c => `<tr class="clickable" data-code="${esc(c.code)}"><td><b>${esc(c.code)}</b></td><td>${esc(LANG === 'ar' ? c.category : c.category_name_en)}</td>
        <td class="num"><b>${fmt(c.priority, 0)}</b></td><td class="num">${c.missing ? `${fmt(c.priority_min, 0)}–${fmt(c.priority_max, 0)}` : '—'}</td>
        <td>${evidenceBadge(c.evidence)} ${c.missing ? `<span class="badge gray">${t('missing_score')}</span>` : ''}</td>
        <td class="num">${fmt(c.gap, 3)}</td><td class="num">${fmt(c.pain, 3)}</td><td class="num">${fmt(c.demand, 3)}</td><td class="num">${fmt(c.regulatory, 3)}</td><td class="num">${fmt(c.saudi_products, 0)}</td></tr>`).join('')}
      </tbody></table></div>` : emptyBox(t('none'))}
    <p class="muted small" style="margin-top:12px">${esc(data.note)} · ${t('weights_note')}</p>`;
  el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => viewCategories(el, b.dataset.f));
  el.querySelectorAll('tr.clickable').forEach(r => r.onclick = () => { location.hash = `#/opportunity/${r.dataset.code}`; });
}

/* ================= STATUS ================= */
async function viewStatus(el) {
  el.innerHTML = loadingBox();
  try {
    const s = await api.modulesStatus();
    const fileTable = files => `<div class="table-wrap"><table><thead><tr><th>${t('file')}</th><th>${t('present')}</th><th>${t('valid')}</th><th></th></tr></thead><tbody>
      ${files.map(f => `<tr><td class="ltr">${esc(f.file)}</td><td>${f.present ? '✓' : '✗'}</td><td>${f.valid === true ? '<span class="badge green">✓</span>' : f.valid === false ? '<span class="badge burgundy">✗</span>' : '—'}</td>
        <td class="small muted ltr">${esc(f.error || f.note || '')}</td></tr>`).join('')}</tbody></table></div>`;
    const st = x => `<span class="badge ${x === 'available' ? 'green' : x === 'pending' ? 'burgundy' : 'gold'}">${esc(t(x) || x)}</span>`;
    el.innerHTML = `${pageHead({ eyebrow: L('الشفافية', 'Transparency'), title: t('status_title'), lead: L('حالة كل وحدة وملفاتها كما يقرأها الخادم الآن — للمراجعين والفريق التقني.', 'Each module and its files as the server reads them now — for reviewers and the technical team.') })}
      <div class="grid grid-2 section">
        <div class="card"><h3>${esc(s.m01.module)} ${st(s.m01.status)}</h3>${fileTable(s.m01.files)}
          <p class="small muted ltr">${esc(s.m01.label_status || '')}</p>
          <dl class="kv small ltr">${Object.entries(s.m01.models || {}).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(JSON.stringify(v))}</dd>`).join('')}</dl></div>
        <div class="card"><h3>${esc(s.m02.module)} ${st(s.m02.status)}</h3>${fileTable(s.m02.files)}
          <p class="small ltr">model: <b>${esc(s.m02.selected_model)}</b> · ${esc(s.m02.forecast_months)}</p></div>
        <div class="card"><h3>${esc(s.m03.module)} ${st(s.m03.status)}</h3>
          <dl class="kv small ltr"><dt>ranking</dt><dd>${esc(s.m03.ranking_mode)}</dd><dt>weights</dt><dd>${esc(JSON.stringify(s.m03.weights))}</dd>
          <dt>scaling</dt><dd>${esc(s.m03.score_scaling)}</dd><dt>idea model</dt><dd>${esc(s.m03.idea_model)}</dd><dt>encoder</dt><dd>${esc(s.m03.idea_encoder)}</dd>
          <dt>inputs</dt><dd>${Object.entries(s.m03.inputs.files).map(([k, v]) => `${esc(k)}: ${esc(v.status)}`).join(' · ')}</dd></dl></div>
        <div class="card m04-box"><h3>${esc(s.m04.module)} ${st(s.m04.status)}</h3><p class="small">${esc(s.m04.message || '')}</p>
          <dl class="kv small ltr"><dt>hand-off schema</dt><dd>${esc(s.m04.handoff_schema)}</dd><dt>regulatory snapshot</dt><dd>${esc(s.m04.regulatory_snapshot.snapshot_id)} — ${esc(s.m04.regulatory_snapshot.status)}</dd>
          <dt>not included</dt><dd>${esc((s.m04.regulatory_snapshot.not_included || []).join(', '))}</dd></dl></div>
      </div>${rawJson(s)}`;
    el.insertAdjacentHTML('beforeend', await agentsStatusCard());
  } catch (e) { el.innerHTML = errorBox(e, 'retry-s'); el.querySelector('#retry-s').onclick = () => viewStatus(el); }
}
