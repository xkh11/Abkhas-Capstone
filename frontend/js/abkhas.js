/* ABKHAS pages: landing, journey choice, profile wizard, discovery, methodology, Shaheen (page + drawer), projects, Hurr workspace.
   Every number, answer, citation and plan item shown here is a backend response. Nothing is mocked. */

const av = (kind, state, crop) => falconSVG(kind, { crop: crop || 'avatar', state: state || 'idle' });
const tip = text => `<span class="tip" tabindex="0" role="note" aria-label="${esc(text)}" data-tip="${esc(text)}">؟</span>`;
const agentTag = k => BRAND ? (BRAND.agents[k][`tagline_${LANG}`] || '') : '';
const agentRole = k => BRAND ? (BRAND.agents[k][`role_${LANG}`] || '') : '';
const agTxt = st => (t('ag_' + st) !== 'ag_' + st ? t('ag_' + st) : st);
const num = (v, d = 0) => (v === null || v === undefined) ? '—' : Number(v).toLocaleString(LANG === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US', { maximumFractionDigits: d });

/* ---------------- theme + menu ---------------- */
function applyTheme(th) {
  document.documentElement.dataset.theme = th;
  try { localStorage.setItem('abkhas_theme', th); } catch (e) { /* ignore */ }
  document.querySelectorAll('.footer .logo-light').forEach(i => { i.style.display = th === 'dark' ? 'none' : ''; });
  document.querySelectorAll('.footer .logo-dark').forEach(i => { i.style.display = th === 'dark' ? '' : 'none'; });
}
(function initTheme() {
  let th = null;
  try { th = localStorage.getItem('abkhas_theme'); } catch (e) { /* ignore */ }
  if (!th) th = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  applyTheme(th);
  document.getElementById('themeBtn').onclick = () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  const mb = document.getElementById('menuBtn'), nav = document.getElementById('nav');
  mb.onclick = () => { const o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', o); };
  nav.addEventListener('click', e => { if (e.target.tagName === 'A') { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); } });
})();

/* ================= SHARED AGENT MESSAGE ================= */
function citations(sources) {
  if (!sources || !sources.length) return '';
  return `<div class="small" style="margin-top:8px"><b>${t('sh_cites')}</b>${sources.map((s, i) => `<details class="cite"><summary><span class="n">${i + 1}</span>
      <span>${esc(s.title || s.id)}</span>${s.page ? `<span class="muted">· ${t('page')} ${esc(s.page)}</span>` : ''}</summary><div class="body">
      <div class="tags">${s.authority ? `<span class="badge gray">${esc(s.authority)}</span>` : ''}
      ${s.verified_at || s.checked_on ? `<span class="badge outline">${t('verified')} ${esc(s.verified_at || s.checked_on)}</span>` : ''}</div>
      ${s.excerpt ? `<p style="margin:6px 0">${esc(s.excerpt)}</p>` : ''}
      ${s.url ? `<a class="ltr" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${t('sh_open_src')} ↗</a>` : ''}</div></details>`).join('')}</div>`;
}
function agentBubble(r, kind) {
  const insufficient = ['insufficient', 'insufficient_evidence'].includes(r.status);
  const ans = r.answer ? `<div style="white-space:pre-wrap">${esc(r.answer)}</div>` : insufficient ? `<p>${t('sh_insufficient')}</p>`
    : (r.message ? `<p>${esc(r.message)}</p>` : (r.detail ? `<p class="muted small ltr">${esc(r.detail)}</p>` : ''));
  const facts = (r.project_facts_used || []).length ? `<details class="small"><summary>${t('facts_used')} (${r.project_facts_used.length})</summary>
      <ul class="list ltr">${r.project_facts_used.map(f => `<li><b>${esc(f.id)}</b> ${esc(f.text)}</li>`).join('')}</ul></details>` : '';
  const unv = (r.unverified_numbers || []).length ? infoBox(t('unverified'), esc(r.unverified_numbers.join(', ')), 'warn') : '';
  const lim = (r.evidence_limitations || []).length ? `<details class="small"><summary>${t('limitations')}</summary><ul class="list ltr">${r.evidence_limitations.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : '';
  return `<div class="msg"><span class="av">${av(kind)}</span><div class="bubble">
    <div class="tags" style="margin-bottom:6px"><b>${esc(agentName(kind === 'shaheen' ? 'assistant' : 'advisor'))}</b> ${statusBadge(r.status)} ${originBadge(r.answer_origin)}
      ${r.answer_origin === 'ai_generated_grounded' ? `<span class="ai-label">✦ ${t('ai_assisted')}</span>` : ''}</div>
    ${ans}${unv}${facts}${citations(r.sources)}${lim}${r.answer_origin === 'account_required' && !AUTH.user ? `<p style="margin:10px 0 0"><a class="btn small" href="#/register" data-close-drawer>${t('sh_pub_register')}</a></p>` : ''}</div></div>`;
}
function userBubble(text) { return `<div class="msg user"><span class="av">${LANG === 'ar' ? 'أنت' : 'You'}</span><div class="bubble">${esc(text)}</div></div>`; }
function thinkingBubble(kind, text) { return `<div class="msg"><span class="av">${av(kind, 'thinking')}</span><div class="bubble"><div class="thinking-row"><span class="spinner"></span><span>${esc(text || t('thinking'))}</span></div></div></div>`; }

/* ================= SHAHEEN (drawer + page share one conversation) ================= */
const SH = { items: [], lang: 'auto', busy: false, listeners: new Set() };
async function shaheenAsk(q) {
  if (!q || SH.busy) return;
  const item = { q }; SH.items.push(item); SH.busy = true; SH.listeners.forEach(f => f());
  try { item.r = await api.assistantChat(q, SH.lang); } catch (e) { item.err = e; }
  SH.busy = false; SH.listeners.forEach(f => f());
}
function shaheenPanel(root, opts = {}) {
  const logId = opts.logId || 'sh-log';
  root.innerHTML = `<div class="chat" id="${logId}"></div>`;
  const draw = () => {
    const log = root.querySelector('#' + logId);
    if (!log) { SH.listeners.delete(draw); return; }
    const pub = !AUTH.user;                          // signed out: introductory guide only (enforced by the server too)
    const intro = `<div class="msg"><span class="av">${av('shaheen', 'welcome')}</span><div class="bubble"><p>${t(pub ? 'sh_pub_welcome' : 'sh_welcome')}</p><p class="small muted" style="margin:0">${t(pub ? 'sh_pub_scope' : 'sh_scope')}</p></div></div>`;
    const sug = SH.items.length ? '' : `<div><b class="small">${t('sh_suggest')}</b><div class="suggest" style="margin-top:6px">${t(pub ? 'sh_pub_q' : 'sh_q').map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div></div>`;
    log.innerHTML = intro + sug + SH.items.map(m => userBubble(m.q) + (m.r ? agentBubble(m.r, 'shaheen') : m.err ? errorBox(m.err) : thinkingBubble('shaheen'))).join('');
    log.querySelectorAll('[data-q]').forEach(b => b.onclick = () => shaheenAsk(b.dataset.q));
    if (opts.scroll) opts.scroll();
  };
  SH.listeners.add(draw); draw();
  return draw;
}
function shaheenComposer(root, id) {
  root.innerHTML = `<form class="composer" id="${id}"><label class="sr-only" for="${id}-q">${t('sh_ph')}</label>
    <textarea id="${id}-q" maxlength="4000" placeholder="${esc(t('sh_ph'))}" rows="2"></textarea>
    <div style="display:flex;flex-direction:column;gap:6px"><select id="${id}-lang" aria-label="${t('sh_lang')}" style="padding:6px">
      ${['auto', 'ar', 'en'].map(l => `<option value="${l}" ${SH.lang === l ? 'selected' : ''}>${l === 'auto' ? t('sh_auto') : l === 'ar' ? 'العربية' : 'English'}</option>`).join('')}</select>
      <button class="btn" type="submit" id="${id}-send">${t('send')}</button></div></form>`;
  const f = root.querySelector('form'), ta = root.querySelector('textarea');
  root.querySelector('select').onchange = e => { SH.lang = e.target.value; };
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
  f.onsubmit = e => { e.preventDefault(); const q = ta.value.trim(); if (q) { ta.value = ''; shaheenAsk(q); } };
}
const drawer = {
  el: document.getElementById('shaheenDrawer'), fab: document.getElementById('shaheenFab'), scrim: document.getElementById('scrim'),
  open() {
    this.el.hidden = false; requestAnimationFrame(() => { this.el.classList.add('open'); this.scrim.classList.add('open'); });
    this.fab.setAttribute('aria-expanded', 'true');
    document.getElementById('drawerTitle').textContent = `${agentName('assistant')} · ${agentRole('assistant')}`;
    document.getElementById('drawerTag').textContent = agentTag('assistant');
    document.getElementById('drawerAvatar').innerHTML = av('shaheen', 'welcome');
    const body = document.getElementById('drawerBody');
    shaheenPanel(body, { logId: 'dr-log', scroll: () => { body.scrollTop = body.scrollHeight; } });
    const foot = document.getElementById('drawerFoot');
    shaheenComposer(foot, 'drc');
    if (AUTH.user) {                                 // the full Shaheen page is part of the signed-in workspace
      foot.insertAdjacentHTML('beforeend', `<p class="small" style="margin:8px 0 0"><a href="#/shaheen" id="dr-full">${t('sh_open_full')} ←</a></p>`);
      foot.querySelector('#dr-full').onclick = () => this.close();
    }
    setTimeout(() => foot.querySelector('textarea').focus(), 60);
  },
  close() {
    this.el.classList.remove('open'); this.scrim.classList.remove('open'); this.fab.setAttribute('aria-expanded', 'false');
    setTimeout(() => { if (!this.el.classList.contains('open')) this.el.hidden = true; }, 300); this.fab.focus();
  },
};
drawer.fab.onclick = () => drawer.open();
document.getElementById('shaheenDrawer').addEventListener('click', e => { if (e.target.closest('[data-close-drawer]')) drawer.close(); });
document.getElementById('drawerClose').onclick = () => drawer.close();
drawer.scrim.onclick = () => drawer.close();
document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer.el.classList.contains('open')) drawer.close(); });
document.getElementById('fabAvatar').innerHTML = av('shaheen', 'idle', 'icon');

async function viewShaheen(el) {
  el.innerHTML = `<div class="agent-page shaheen">
    <aside class="agent-card"><figure>${falconSVG('shaheen', { crop: 'portrait', state: 'welcome' })}</figure>
      <div class="ac-txt"><div class="eyebrow">${esc(agentRole('assistant'))}</div><h1>${esc(agentName('assistant'))}</h1><p class="tl">${esc(agentTag('assistant'))}</p>
        <span id="sh-status"></span><p class="small">${t('privacy_note')}</p></div></aside>
    <section class="agent-chat"><div id="sh-page"></div><div id="sh-comp" class="agent-composer"></div></section></div>`;
  shaheenPanel(el.querySelector('#sh-page'), { logId: 'pg-log' });
  shaheenComposer(el.querySelector('#sh-comp'), 'pgc');
  api.agents().then(a => {
    const st = a.assistant.status;
    el.querySelector('#sh-status').innerHTML = statusBadge(st === 'ready' ? 'answered' : st === 'retrieval_only' ? 'retrieval_only' : st === 'loading' ? 'rag_loading' : 'rag_unavailable');
  }).catch(e => { el.querySelector('#sh-status').innerHTML = `<span class="badge burgundy">${esc(e.message)}</span>`; });
}

/* ================= LANDING ================= */
function duneSVG() {
  return `<svg class="dune" viewBox="0 0 400 160" preserveAspectRatio="none" aria-hidden="true"><defs><pattern id="dd" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="#805033" opacity=".35"/></pattern></defs>
    <path d="M0,70 C80,30 150,40 220,62 C290,84 340,50 400,40 L400,160 L0,160Z" fill="#E4B34F"/><path d="M0,70 C80,30 150,40 220,62 C290,84 340,50 400,40 L400,160 L0,160Z" fill="url(#dd)"/>
    <path d="M0,110 C90,80 170,96 260,112 C330,124 370,104 400,96 L400,160 L0,160Z" fill="#D49A3E"/><path d="M0,110 C90,80 170,96 260,112 C330,124 370,104 400,96 L400,160 L0,160Z" fill="url(#dd)"/></svg>`;
}
async function viewLanding(el) {
  el.innerHTML = `
  <section class="hero-full" aria-label="${esc(t('l_art_alt2'))}">
    <div class="hero-bg" role="img" aria-label="${esc(t('l_art_alt2'))}"></div><div class="hero-shade"></div>
    <div class="hero-center">
      <div class="hero-over">A B K H A S</div>
      <h1>${t('l_h1')}</h1>
      <p class="hero-sub">${t('l_h2')}</p>
    </div>
    <a class="hero-scroll" href="#/about" id="hero-scroll"><span>${t('l_scroll')}</span><i></i></a>
  </section>
  ${landingStory()}`;
  el.querySelector('#hero-scroll').onclick = e => { e.preventDefault(); el.querySelector('#about').scrollIntoView({ behavior: 'smooth' }); };
  const sec = location.hash.split('?')[0].replace(/^#\/?/, '').split('/')[0];
  if (['about', 'vision', 'mission', 'values'].includes(sec)) requestAnimationFrame(() => { const x = el.querySelector('#' + sec); if (x) x.scrollIntoView(); });
}

/* ================= ABOUT ================= */
function viewAbout(el) {
  el.innerHTML = `${pageHead({ eyebrow: L('عن أبخص', 'About ABKHAS'), title: t('l_motto'), lead: t('l_lead'), art: 'assets/landing/hero_riders.jpg', tone: 'wide',
      actions: `<a class="btn" href="#/start">${t('l_cta')}</a><a class="btn ghost" href="#/methodology">${t('m_more')}</a>` })}
  ${[1, 2, 3].map(i => chapter(i, t('l_how' + i + '_t'), `<p class="lead-sm">${t('l_how' + i)}</p>`)).join('')}
  ${chapter(4, t('l_meet'), `<p class="ch-intro">${t('l_meet_sub')}</p><div class="duo">${['assistant', 'advisor'].map(k => { const kind = k === 'assistant' ? 'shaheen' : 'hurr'; return `
    <a class="duo-item ${kind}" href="${kind === 'shaheen' ? '#/shaheen' : '#/projects'}"><figure>${falconSVG(kind, { crop: 'portrait' })}</figure>
      <div><div class="eyebrow">${esc(agentRole(k))}</div><h3>${esc(agentName(k))}</h3><p class="tl">${esc(agentTag(k))}</p><p>${t(kind === 'shaheen' ? 'l_shaheen_body' : 'l_hurr_body')}</p></div></a>`; }).join('')}</div>`)}
  ${chapter(5, L('أربع وحدات تعمل معًا', 'Four modules working together'), `<ol class="modules">${['m01', 'm02', 'm03', 'm04'].map(k => `<li>${t('mod_' + k)}</li>`).join('')}</ol>
    <p class="note">${t('footer_note')}</p>`)}`;
}

/* ================= JOURNEY CHOICE ================= */
function viewStart(el) {
  el.innerHTML = `${pageHead({ eyebrow: L('ابدأ رحلتك', 'Start your journey'), title: t('j_title'), lead: t('j_sub') })}
  <div class="journeys">
    <a class="journey a" href="#/idea" id="go-a"><h2>${t('j_a_title')}</h2><p>${t('j_a_body')}</p><ol class="small">${t('j_a_steps').map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <span class="go">${t('j_a_go')}</span><span class="art">${falconSVG('hurr', { crop: 'portrait' })}</span></a>
    <a class="journey b" href="#/discover" id="go-b"><h2>${t('j_b_title')}</h2><p>${t('j_b_body')}</p><ol class="small">${t('j_b_steps').map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <span class="go">${t('j_b_go')}</span><span class="art">${falconSVG('shaheen', { crop: 'portrait' })}</span></a>
  </div>`;
}

/* ================= FOUNDER PROFILE (multi-step) ================= */
async function profileWizard(el, opts = {}) {
  await loadRef();
  const p = { ...(getProfile() || DEFAULT_PROFILE) };
  let step = 1;
  const codes = REF.categories.map(c => c.code);
  const steps = ['pw_s1', 'pw_s2', 'pw_s3', 'pw_s4', 'pw_s5'];
  const collect = () => {
    const q = id => el.querySelector('#' + id);
    if (q('pf-skills')) p.skills = readChips(el, 'pf-skills');
    if (q('pf-team')) p.team_skills = readChips(el, 'pf-team');
    if (q('pf-exp')) p.experience = readChips(el, 'pf-exp');
    if (q('pf-int')) p.interests = readChips(el, 'pf-int');
    if (q('pf-capital')) p.capital_sar = parseInt(q('pf-capital').value, 10);
    if (q('pf-hours')) p.hours_per_week = parseInt(q('pf-hours').value, 10);
  };
  const validate = () => {
    const errs = [];
    if (step === 4) {
      if (!Number.isFinite(p.capital_sar) || p.capital_sar < 0) errs.push(t('capital'));
      if (!Number.isFinite(p.hours_per_week) || p.hours_per_week < 1 || p.hours_per_week > 80) errs.push(`${t('hours')} (1–80)`);
    }
    return errs;
  };
  const draw = () => {
    let body = '';
    if (step === 1) body = `<p class="why">${t('pw_why_skills')}</p><label class="field">${t('skills')}</label><p class="small muted">${t('select_hint')}</p>${chipGroup('pf-skills', REF.skills, p.skills, skillName)}`;
    if (step === 2) body = `<p class="why">${t('pw_why_team')}</p><label class="field">${t('team_skills')}</label>${chipGroup('pf-team', REF.skills, p.team_skills, skillName)}`;
    if (step === 3) body = `<p class="why">${t('pw_why_exp')}</p><div class="form-row"><label class="field">${t('experience')}</label>${chipGroup('pf-exp', codes, p.experience, catName)}</div>
      <div class="form-row"><label class="field">${t('interests')}</label>${chipGroup('pf-int', codes, p.interests, catName, 'interest')}</div>`;
    if (step === 4) body = `<p class="why">${t('pw_why_res')}</p><div class="grid grid-2"><div class="form-row"><label class="field" for="pf-capital">${t('capital')}</label>
        <input type="number" id="pf-capital" inputmode="numeric" min="0" max="100000000" step="1000" value="${esc(p.capital_sar)}"></div>
      <div class="form-row"><label class="field" for="pf-hours">${t('hours')}</label><input type="number" id="pf-hours" inputmode="numeric" min="1" max="80" step="1" value="${esc(p.hours_per_week)}"></div></div>`;
    if (step === 5) body = `<h3>${t('pw_review')}</h3>${profileSummary(p)}`;
    el.innerHTML = `${opts.header || ''}<div class="wizard">
      <aside class="wz-side"><div class="eyebrow">${t('pw_title')}</div><p class="muted small">${t('pw_sub')}</p>
        <ol class="wz-steps">${steps.map((s, i) => `<li class="${i + 1 === step ? 'active' : i + 1 < step ? 'done' : ''}"><span>${num(i + 1)}</span>${t(s)}</li>`).join('')}</ol>
        <p class="small muted wz-local">${t('pw_local')}</p></aside>
      <div class="wz-main"><div class="eyebrow">${L(`الخطوة ${num(step)} من ${num(5)}`, `Step ${step} of 5`)}</div><h2>${t(steps[step - 1])}</h2>
        <div class="view-enter">${body}</div><div id="pf-error" class="section"></div>
        <div class="wz-actions">${step > 1 ? `<button class="btn ghost" id="pw-prev" type="button">${t('pw_prev')}</button>` : '<span></span>'}
          ${step < 5 ? `<button class="btn" id="pw-next" type="button">${t('pw_next')}</button>` : `<button class="btn big" id="pf-go" type="button">${opts.saveLabel || t('pw_save')}</button>`}</div></div></div>`;
    bindChips(el);
    const prev = el.querySelector('#pw-prev'), next = el.querySelector('#pw-next'), go = el.querySelector('#pf-go');
    if (prev) prev.onclick = () => { collect(); step--; draw(); };
    if (next) next.onclick = () => { collect(); const e = validate(); if (e.length) { el.querySelector('#pf-error').innerHTML = infoBox(e.join(' · '), '', 'error'); return; } step++; draw(); };
    if (go) go.onclick = () => { saveProfile(p); opts.onDone ? opts.onDone(p) : (location.hash = '#/discover'); };
    if (opts.onRender) opts.onRender();
  };
  draw();
}
function viewProfile(el) { return profileWizard(el, { onDone: () => { location.hash = '#/discover'; } }); }

/* ================= DISCOVERY ================= */
const DISC = { sort: 'priority', filter: 'all', q: '', n: 5 };
async function viewDiscoverW(el) {
  el.innerHTML = loadingBox();
  try { await loadRef(); } catch (e) { el.innerHTML = errorBox(e, 'retry-d'); el.querySelector('#retry-d').onclick = () => viewDiscoverW(el); return; }
  const p = getProfile();
  if (!p) return profileWizard(el, { header: `<div class="eyebrow">${t('j_b_title').replace(/<[^>]+>/g, '')}</div>`, onDone: () => viewDiscoverW(el) });
  el.innerHTML = `${pageHead({ eyebrow: L('أبحث عن فرصة', 'Find an opportunity'), title: t('d_title'), lead: t('d_sub_plain'), actions: `<a class="btn ghost small" href="#/profile">${t('change')} · ${t('profile_summary')}</a>` })}
    <div class="pill-tabs" role="tablist"><button class="active" data-t="mine" role="tab">${t('d_for_you')}</button><button data-t="all" role="tab">${t('d_all')}</button></div>
    <div id="d-mine"></div><div id="d-all" hidden></div>
    <p class="small muted section">${t('ev_legend')}</p>`;
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
    el.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('active', x === b));
    el.querySelector('#d-mine').hidden = b.dataset.t !== 'mine'; el.querySelector('#d-all').hidden = b.dataset.t !== 'all';
  });
  drawRecs(el.querySelector('#d-mine'), p);
  drawAll(el.querySelector('#d-all'));
}
async function drawRecs(box, p) {
  box.innerHTML = `<div class="toolbar"><div><label class="field small" for="rec-n">${t('more_count')}</label><select id="rec-n">${[3, 5, 8, 16].map(n => `<option ${n === DISC.n ? 'selected' : ''}>${n}</option>`).join('')}</select></div></div><div id="rec-list">${loadingBox(t('computing'))}</div>`;
  box.querySelector('#rec-n').onchange = e => { DISC.n = parseInt(e.target.value, 10); drawRecs(box, p); };
  const list = box.querySelector('#rec-list');
  try {
    const r = await api.recommendations(p, DISC.n);
    if (!r.recommendations.length) { list.innerHTML = emptyBox(t('empty_recs')); return; }
    const tb = box.querySelector('.toolbar');
    if (tb && !tb.querySelector('#save-recs')) {
      tb.insertAdjacentHTML('beforeend', `<div class="save-recs"><button class="btn ghost small" id="save-recs" type="button">${t('a_save_recs')}</button><span id="save-recs-out" class="small"></span></div>`);
      tb.querySelector('#save-recs').onclick = async () => {
        const keep = ['category_code', 'category_name', 'category_name_en', 'localization_opportunity_score', 'founder_fit_score', 'evidence_level', 'opportunity_status'];
        const items = r.recommendations.map(o => Object.fromEntries(keep.filter(k => k in o).map(k => [k, o[k]])));
        if (!requireAuth({ type: 'save_recs', items, profile: p })) return;
        try { await api.saveRecs(items, p); tb.querySelector('#save-recs-out').textContent = '✓ ' + t('a_recs_saved'); }
        catch (e) { tb.querySelector('#save-recs-out').textContent = authErr(e); }
      };
    }
    list.innerHTML = (r.note ? infoBox(t('ranking_incomplete'), '', 'warn') : '') + r.recommendations.map((o, i) => {
      const cls = o.evidence_level === 'supported' ? '' : o.evidence_level === 'exploratory' ? 'explore' : 'weak';
      return `<article class="rec-row ${cls} view-enter" style="animation-delay:${i * 60}ms" data-code="${esc(o.category_code)}">
        <div class="rank">${num(i + 1)}</div>
        <div><h2 style="margin-bottom:4px">${esc(LANG === 'ar' ? o.category_name : o.category_name_en)}</h2>
          <div class="tags">${evLabel(o.evidence_level)} ${o.chosen_by_founder ? `<span class="badge outline">${t('chosen_by_you')}</span>` : ''}</div>
          ${o.evidence_level !== 'supported' && evidenceIssues(o).length ? `<p class="small" style="margin:6px 0 0;color:var(--warn-ink)">${esc(evidenceIssues(o).map(i => i.text).join(' '))}</p>` : ''}
          ${scorePair(o, true)}
          <b class="small">${t('card_why')}</b><ul class="reasons small">${arReasons(o, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
          <a class="link-cta" href="#/opportunity/${esc(o.category_code)}">${t('open_opp_plain')} ←</a></div></article>`;
    }).join('');
  } catch (e) { list.innerHTML = errorBox(e, 'retry-r'); list.querySelector('#retry-r').onclick = () => drawRecs(box, p); }
}
async function drawAll(box) {
  box.innerHTML = loadingBox();
  let data;
  try { data = await api.categories(); } catch (e) { box.innerHTML = errorBox(e, 'retry-all'); box.querySelector('#retry-all').onclick = () => drawAll(box); return; }
  const keys = { priority: 'priority', gap: 'gap', pain: 'pain', demand: 'demand', reg: 'regulatory', name: null };
  const draw = () => {
    let rows = data.categories.filter(c => (DISC.filter === 'all' || c.evidence === DISC.filter) &&
      (!DISC.q || `${c.category} ${c.category_name_en} ${c.code}`.toLowerCase().includes(DISC.q.toLowerCase())));
    const k = keys[DISC.sort];
    rows = rows.slice().sort((a, b) => k ? ((b[k] ?? -1) - (a[k] ?? -1)) : catName(a.code).localeCompare(catName(b.code), LANG));
    grid.innerHTML = rows.length ? rows.map((c, i) => `<a class="opp-tile ${esc(c.evidence)} view-enter" style="animation-delay:${i * 30}ms" href="#/opportunity/${esc(c.code)}" data-code="${esc(c.code)}">
        <div class="tags">${evLabel(c.evidence)}</div>
        <h3 style="margin:4px 0 0">${esc(LANG === 'ar' ? c.category : c.category_name_en)}</h3>
        <div><span class="big">${num(c.priority)}</span> <span class="small muted">/100 · ${L('جاذبية فرصة التوطين', 'opportunity appeal')}</span>${c.missing ? ` <span class="small muted">(${L('بين', 'between')} ${num(c.priority_min)}–${num(c.priority_max)})</span>` : ''}</div>
        <span class="small muted">${num(c.saudi_products)} ${t('tile_saudi')}</span></a>`).join('') : emptyBox(t('none'));
  };
  box.innerHTML = `<div class="toolbar">
      <div><label class="field small" for="d-q">${t('d_search')}</label><input type="search" id="d-q" value="${esc(DISC.q)}"></div>
      <div><label class="field small" for="d-sort">${t('d_sort')}</label><select id="d-sort">${Object.keys(keys).map(k => `<option value="${k}" ${DISC.sort === k ? 'selected' : ''}>${t('s_' + k)}</option>`).join('')}</select></div>
      <div><label class="field small" for="d-f">${t('d_filter')}</label><select id="d-f">${['all', 'supported', 'exploratory', 'insufficient'].map(f => `<option value="${f}" ${DISC.filter === f ? 'selected' : ''}>${f === 'all' ? t('all') : t('ev_' + f)}</option>`).join('')}</select></div>
      <div class="small muted" style="align-self:center">${L('جاذبية فرصة التوطين', 'Opportunity appeal')} ${tip(t('priority_tip'))}</div></div>
    <div class="opp-grid" id="d-grid"></div>`;
  const grid = box.querySelector('#d-grid');
  box.querySelector('#d-q').oninput = e => { DISC.q = e.target.value; draw(); };
  box.querySelector('#d-sort').onchange = e => { DISC.sort = e.target.value; draw(); };
  box.querySelector('#d-f').onchange = e => { DISC.filter = e.target.value; draw(); };
  draw();
}

/* ================= OPPORTUNITY: score block with raw vs normalized ================= */
function rawNormBlock(o) {
  const I = o.indicators, fi = I.future_search_interest;
  const row = (name, rawTxt, norm, meaning, cls, extra = '') => `<div class="ind"><div class="ind-top"><span class="ind-name">${name}</span>${extra}</div>
    <div class="rawnorm"><div><span class="muted">${t('o_raw')}</span><b>${rawTxt}</b></div><div><span class="muted">${t('o_norm')} ${tip(t('tip_norm'))}</span><b>${norm === null || norm === undefined ? '—' : num(norm)}</b>${bar(norm === null || norm === undefined ? null : norm / 100, cls)}</div></div>
    ${meaning ? `<p class="small muted ltr" style="margin:6px 0 0">${esc(meaning)}</p>` : ''}</div>`;
  const pain = I.pain || {};
  const painRaw = pain.score === null || pain.score === undefined ? t('missing') : `${(pain.score * 100).toFixed(1)}%${pain.n_valid ? ` <span class="small muted">(${num(pain.n_local_negative)} / ${num(pain.n_valid)})</span>` : ''}`;
  return `<div class="card"><h3>${t('o_scores_title')}</h3>
    ${row(t('gap'), I.gap && I.gap.score !== null && I.gap.score !== undefined ? Number(I.gap.score).toFixed(3) : t('missing'), I.gap && I.gap.scaled_0_100, I.gap && I.gap.meaning, '', `<span class="tags">${I.gap && I.gap.low_data ? `<span class="badge burgundy">${t('low_data')}</span>` : ''}${I.gap ? confBadge(I.gap.confidence) : ''}</span>`)}
    ${row(t('pain'), painRaw, pain.scaled_0_100, pain.n_valid ? `${(pain.score * 100).toFixed(1)}% ${t('pain_raw_note')}` : pain.meaning, 'burgundy', `<span class="tags">${pain.low_data ? `<span class="badge burgundy">${t('low_data')}</span>` : ''}${confBadge(pain.confidence)}</span>`)}
    ${row(t('interest'), fi.future_interest_score === null || fi.future_interest_score === undefined ? t('missing') : Number(fi.future_interest_score).toFixed(3), fi.scaled_0_100, fi.meaning, 'gold', fi.reliability_level ? relBadge(fi.reliability_level) : `<span class="badge gray">${t('no_forecast')}</span>`)}
    ${row(t('regulatory'), I.regulatory && I.regulatory.score !== null && I.regulatory.score !== undefined ? Number(I.regulatory.score).toFixed(3) : t('missing'), I.regulatory && I.regulatory.scaled_0_100, I.regulatory ? `${t('regulatory_source')}: ${I.regulatory.source}` : '', 'sky')}
    <p class="small muted">${t('weights_note')}</p></div>`;
}

/* ================= METHODOLOGY ================= */
async function viewMethodology(el) {
  el.innerHTML = loadingBox();
  let m;
  try { m = await request('GET', '/methodology'); } catch (e) { el.innerHTML = errorBox(e, 'retry-m'); el.querySelector('#retry-m').onclick = () => viewMethodology(el); return; }
  const metric = (label, v, d = 3) => `<span class="metric"><b>${v === null || v === undefined ? '—' : Number(v).toFixed(d)}</b><span>${esc(label)}</span></span>`;
  const m01rows = m.m01.model_comparison || [];
  const sel01 = m01rows.filter(r => r.selected);
  const m02sel = (m.m02.models || []).find(x => x.selected) || (m.m02.models || []).find(x => x.model === m.m02.selected_model);
  const rag = m.rag.replay_metrics || {};
  el.innerHTML = `${pageHead({ eyebrow: t('nav_method'), title: t('me_title'), lead: t('me_sub') })}
  <div class="method-grid">
    <div class="card method-card"><h2>${t('me_m01')}</h2><p>${t('me_m01_b')}</p>
      <div>${sel01.map(r => metric(`${r.experiment} · ${r.model} · ${r.validation_metric} (CV)`, r.cv_mean)).join('')}</div>
      <details class="small"><summary>${t('view_json')} — ${num(m01rows.length)} rows</summary><div class="table-wrap"><table><thead><tr><th>experiment</th><th>model</th><th>CV</th><th>test</th><th>${t('me_selected')}</th></tr></thead><tbody>
        ${m01rows.map(r => `<tr><td class="ltr">${esc(r.experiment)}</td><td class="ltr">${esc(r.model)}</td><td class="num">${r.cv_mean === null || r.cv_mean === undefined ? '—' : Number(r.cv_mean).toFixed(3)}</td><td class="num">${r.test_score === null || r.test_score === undefined ? '—' : Number(r.test_score).toFixed(3)}</td><td>${r.selected ? '✓' : ''}</td></tr>`).join('')}</tbody></table></div></details>
      <p class="small muted ltr">${esc(m.m01.label_status || '')} · ${t('me_src')}: ${esc(m.m01.source)}</p></div>
    <div class="card method-card"><h2>${t('me_m02')}</h2><p>${t('me_m02_b')}</p>
      ${m02sel ? `<div><span class="badge green">${t('me_selected')}: ${esc(m02sel.model)}</span></div><div>${metric(`MAE ${t('me_val')}`, m02sel.val_mae, 2)}${metric(`MAE ${t('me_test')}`, m02sel.test_mae, 2)}${metric(`R² ${t('me_test')}`, m02sel.test_r2, 3)}
        ${metric(`MAE h1 (${t('me_test')})`, m02sel.bt_test_mae_h1, 2)}${metric(`MAE h12 (${t('me_test')})`, m02sel.bt_test_mae_h12, 2)}${metric('80% interval coverage', m.m02.interval_test_coverage, 2)}</div>` : emptyBox(t('none'))}
      <p class="small muted ltr">${esc(m.m02.selection_rule || '')} · ${t('me_src')}: ${esc(m.m02.source)}</p></div>
    <div class="card method-card"><h2>${t('me_m03')}</h2><p>${t('me_m03_b')}</p>
      <h3 class="small">${t('me_weights')}</h3>${Object.entries(m.m03.weights).map(([k, w]) => `<div class="ind-top small"><span>${esc(t({ gap: 'gap', pain: 'pain', demand: 'interest', regulatory: 'regulatory' }[k]))}</span><b class="ltr">${Math.round(w * 100)}%</b></div>${bar(w / .3, k === 'pain' ? 'burgundy' : k === 'demand' ? 'gold' : k === 'regulatory' ? 'sky' : '')}`).join('')}
      <div style="margin-top:10px">${metric('accuracy', m.m03.idea_model_reported.accuracy)}${metric('top-3 accuracy', m.m03.idea_model_reported.top3_accuracy)}${metric('macro-F1', m.m03.idea_model_reported.macro_f1)}</div>
      <p class="small muted ltr">${esc(m.m03.idea_model_reported.provenance)} · ${esc(m.m03.idea_model_reported.test_set)}</p></div>
    <div class="card method-card"><h2>${t('me_rag')}</h2><p>${t('me_rag_b')}</p>
      <div><span class="badge gold">${t('me_dev')}</span></div>
      <div>${['Hit@1', 'Hit@3', 'Hit@5', 'Hit@10', 'Hit@30', 'MRR'].map(k => metric(k, rag[k])).join('')}</div>
      <p class="small muted ltr">${esc(m.rag.kind)} · ${t('me_src')}: ${esc(m.rag.source)}</p>
      ${m.m04 ? `<p class="small muted ltr">${esc(m.m04.message || '')}</p>` : ''}</div>
  </div>
  ${chapter(5, t('me_limits'), `<ul class="reasons">${t('me_l').map(x => `<li>${esc(x)}</li>`).join('')}</ul>`)}`;
}

/* ================= PROJECTS ================= */
async function viewProjectsW(el) {
  el.innerHTML = loadingBox();
  try {
    const r = await api.projects();
    el.innerHTML = `${pageHead({ eyebrow: esc(agentName('advisor')), title: t('p_title'), lead: t('p_sub'), actions: `<a class="btn" href="#/start">${t('nav_start')}</a>` })}
      ${r.projects.length ? `<ol class="proj-list">${r.projects.map((p, i) => `<li><a class="proj-row ${esc(p.evidence_level)}" href="#/project/${esc(p.id)}" data-id="${esc(p.id)}">
          <span class="pr-n">${num(i + 1)}</span><span class="pr-main"><b>${esc(LANG === 'ar' ? p.category_name : p.category_name_en)}</b><span class="tags">${evLabel(p.evidence_level)}<span class="small muted ltr">${esc(String(p.created_at || '').slice(0, 10))}</span></span></span>
          <span class="link-cta">${t('p_open')} ←</span></a></li>`).join('')}</ol>`
        : nextBand({ tone: 'hurr', art: 'assets/characters/hurr-art.jpg', eyebrow: esc(agentName('advisor')), title: t('p_empty_t'), text: t('p_empty'), actions: `<a class="btn" href="#/discover">${t('l_cta2')}</a><a class="btn ghost light" href="#/idea">${t('j_a_go')}</a>` })}`;
  } catch (e) { el.innerHTML = errorBox(e, 'retry-p'); el.querySelector('#retry-p').onclick = () => viewProjectsW(el); }
}

/* ================= HURR STRATEGIC WORKSPACE ================= */
const WS_SECTIONS = [
  { id: 'idea', tasks: ['why_recommended', 'product_direction'] }, { id: 'problem', tasks: ['problem', 'solution'] },
  { id: 'customer', tasks: ['target_customer'] }, { id: 'competitors', tasks: ['product_direction'] },
  { id: 'gap', tasks: ['localization_requirements'] }, { id: 'mvp', tasks: ['mvp_features'] },
  { id: 'tech', tasks: ['technical_skills'] }, { id: 'team', tasks: ['technical_skills', 'funding'] },
  { id: 'roadmap', tasks: ['roadmap_advice', 'funding'] }, { id: 'risks', tasks: ['risks', 'regulatory'] }];
const WS = {};  // per project cache: {p, plan, opp, roadmap, log}

async function viewWorkspace(el, id, sec) {
  sec = WS_SECTIONS.find(s => s.id === sec) ? sec : 'idea';
  el.innerHTML = loadingBox(t('ws_loading_plan'));
  let c = WS[id];
  try {
    await loadRef();
    const p = await api.project(id);
    if (!c) {
      const s = p.snapshot;
      const [plan, opp, rm] = await Promise.all([
        api.plan(id, { with_ai: false, language: LANG }).catch(e => ({ error: e })),
        api.opportunity(s.category_code, s.founder, s.idea || null).catch(e => ({ error: e })),
        api.roadmap(id, { with_ai: false, language: LANG }).catch(e => ({ error: e }))]);
      const conv = await api.conversation(id).catch(() => ({ conversation: [] }));
      const log = [];
      (conv.conversation || []).forEach(m => {
        if (m.role === 'user') log.push({ label: m.text || (m.task ? t('t_' + m.task) : '') });
        else if (m.role === 'advisor' && log.length && !log[log.length - 1].r) log[log.length - 1].r = m.reply;
      });
      c = WS[id] = { plan, opp, rm, log };
    }
    c.p = p;
  } catch (e) {
    el.innerHTML = e.status === 404 ? infoBox('404', esc(t('proj_none')), 'error') : errorBox(e, 'retry-ws');
    const rb = el.querySelector('#retry-ws'); if (rb) rb.onclick = () => viewWorkspace(el, id, sec);
    return;
  }
  const s = c.p.snapshot, idx = WS_SECTIONS.findIndex(x => x.id === sec);
  if (typeof setCtx === 'function') setCtx(s.idea ? 'A' : 'B', s.idea ? 5 : 4);
  el.innerHTML = `${pageHead({ eyebrow: `${t('ws_title')} · ${esc(agentName('advisor'))}`, title: esc(LANG === 'ar' ? s.category_name : s.category_name_en), actions: evLabel(s.evidence_level) })}
    ${infoBox(t('ai_assisted'), esc(t('ws_ai_note')), 'warn')}
    <div class="ws section">
      <nav class="ws-nav" aria-label="${t('ws_title')}">${WS_SECTIONS.map((x, i) => `<a href="#/project/${esc(id)}/${x.id}" class="${x.id === sec ? 'active' : ''}" ${x.id === sec ? 'aria-current="page"' : ''}><span class="num">${num(i + 1)}</span>${esc(t('ws_sec')[i])}</a>`).join('')}</nav>
      <section class="card sec-card view-enter" id="ws-main"><h2><span class="num">${num(idx + 1)}</span>${esc(t('ws_sec')[idx])}</h2><div id="ws-body"></div></section>
      <aside class="ws-hurr" aria-label="${esc(agentName('advisor'))}"><div class="head"><span class="av">${av('hurr', 'welcome')}</span><div><b>${esc(agentName('advisor'))}</b><div class="small muted">${esc(agentTag('advisor'))}</div></div></div>
        <div class="log" id="hurr-log"></div>
        <div class="foot"><div class="small muted" style="margin-bottom:6px">${t('ws_ask')}:</div><div class="chips" style="margin-bottom:8px">${WS_SECTIONS[idx].tasks.map(k => `<button class="chip" type="button" data-task="${k}">${t('t_' + k)}</button>`).join('')}</div>
          <form class="composer" id="hurr-form"><label class="sr-only" for="hurr-q">${t('ws_hurr_ph')}</label><textarea id="hurr-q" rows="2" maxlength="4000" placeholder="${esc(t('ws_hurr_ph'))}"></textarea><button class="btn" type="submit">${t('send')}</button></form></div></aside>
    </div>`;
  wsSection(el.querySelector('#ws-body'), sec, c);
  hurrPanel(el, c);
  if (location.hash.endsWith('/ask')) {
    history.replaceState(null, '', `#/project/${id}/${sec}`);
    if (!c.log.length) { const b = el.querySelector('[data-task="why_recommended"]'); if (b) b.click(); }
    const hp = el.querySelector('.ws-hurr'); if (hp && window.innerWidth < 1180) hp.scrollIntoView({ block: 'start' });
  }
  const nav = el.querySelector('.ws-nav'), act = nav.querySelector('a.active');
  if (nav.scrollWidth > nav.clientWidth && act) nav.scrollLeft += act.getBoundingClientRect().left - nav.getBoundingClientRect().left - 12;
}

function wsField(c, key) {
  const v = c.p.fields[key];
  return v ? `<div class="state info"><span class="ic">✓</span><div><b>${t('ws_confirmed_val')}</b><p style="white-space:pre-wrap;margin:0">${esc(Array.isArray(v) ? v.join(', ') : v)}</p></div></div>`
    : `<p class="muted small">${t('ws_none_yet')}</p>`;
}
function roadmapPlain(O, fields) {
  const ff = O.founder_fit || {}, roles = w => (ff.missing_roles || []).filter(r => r.when === w);
  const feats = (fields.mvp_features ? [fields.mvp_features] : (O.observed_feature_gaps || []).map(g => g.feature)).slice(0, 6);
  const pk = ((O.indicators || {}).future_search_interest || {}).peak_search_interest;
  return [
    { title: L('تحقّق من الفرصة', 'Validate the opportunity'), items: [
      ...evidenceIssues(O).map(i => i.text),
      ...['target_customer', 'problem', 'solution'].filter(k => !fields[k]).map(k => L(`حدّد ${{ target_customer: 'العميل المستهدف', problem: 'المشكلة', solution: 'الحل' }[k]} واعتمده مع حُرّ.`, `Define and confirm the ${k.replace('_', ' ')} with Hurr.`)),
      ...(O.customer_complaints || []).slice(0, 3).map(c => L(`قابل عملاء واسألهم عن «${c.aspect_ar}» (${num(c.negative_reviews)} تقييمًا سلبيًا).`, `Interview customers about "${c.aspect_en}" (${num(c.negative_reviews)} negative reviews).`))] },
    { title: L('ابنِ النسخة الأولى', 'Build the MVP'), items: [
      ...roles('من البداية').map(r => L(`وفّر دور ${r.role} (${num(r.monthly_salary_sar)} ريال شهريًا تقريبًا).`, `Cover the ${r.role} role (about ${num(r.monthly_salary_sar)} SAR/month).`)),
      ...feats.map(f => L(`ابنِ ووثّق: ${f}`, `Build and document: ${f}`))] },
    { title: L('جهّز للإطلاق', 'Prepare the launch'), items: [
      ...roles('قبل الإطلاق').map(r => L(`وفّر دور ${r.role}.`, `Cover the ${r.role} role.`)),
      L('راجع المتطلبات التنظيمية مع المصادر الرسمية الحالية.', 'Check regulatory requirements against current official sources.'),
      ...(pk ? [L(`خطّط لتسويق الإطلاق حول شهر ذروة البحث (${monthName(pk.peak_search_interest_month)} — تاريخيًا).`, `Plan launch communication around the peak search month (${monthName(pk.peak_search_interest_month)}, historical).`)] : [])] },
    { title: L('بعد الإطلاق', 'After launch'), items: [
      ...roles('بعد الإطلاق').map(r => L(`وفّر دور ${r.role}.`, `Cover the ${r.role} role.`)),
      L('تابع شكاوى العملاء والاهتمام بالبحث مقارنةً بنقطة البداية في هذا المشروع.', 'Track complaints and search interest against this project\'s baseline.')] }];
}

function wsSection(box, sec, c) {
  const s = c.p.snapshot, P = c.plan && !c.plan.error ? c.plan.sections : null, O = c.opp && !c.opp.error ? c.opp.opportunity : null;
  const F = c.p.fields || {};
  const planErr = c.plan && c.plan.error ? errorBox(c.plan.error) : '';
  const oppErr = c.opp && c.opp.error ? errorBox(c.opp.error) : '';
  const head = txt => `<h3 style="margin-top:20px">${txt}</h3>`;
  const ul = arr => arr.length ? `<ul class="reasons">${arr.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p class="muted">${t('none')}</p>`;
  const tech = inner => `<details class="tech small" style="margin-top:16px"><summary><b>${t('how_calc')}</b></summary><div class="section">${inner}</div></details>`;
  let h = '';
  if (sec === 'idea') {
    h = !O ? oppErr : `<div class="tags" style="margin-bottom:10px">${evLabel(O.evidence_level)}</div>${scorePair(O)}
      <div class="evidence-panel"><b>${t('ev_limits')}</b>${issuesBlock(O)}</div>
      ${s.idea ? `${head(t('step_idea'))}<p>${esc(s.idea)}</p>` : ''}
      ${head(t('card_why'))}${ul(arReasons(O))}
      ${head(t('t_product_direction'))}${wsField(c, 'product_direction')}
      ${tech(`<ul class="list ltr small">${O.recommendation_reasons.map(r => `<li>${esc(r)}</li>`).join('')}</ul><p class="small ltr">final_ranking_score: ${fmt(O.final_ranking_score, 1)}</p>`)}`;
  } else if (sec === 'problem') {
    h = `${O && O.customer_complaints.length ? `${head(t('top_complaints'))}${barChart(O.customer_complaints.map(x => ({ label: LANG === 'ar' ? x.aspect_ar : x.aspect_en, v: x.negative_reviews })), 'burgundy')}` : ''}
      ${O ? `<div class="facts" style="margin-top:14px">${factTile(painFact(O), 'burgundy')}</div>` : oppErr}
      ${head(t('t_problem'))}${wsField(c, 'problem')}${head(t('t_solution'))}${wsField(c, 'solution')}`;
  } else if (sec === 'customer') {
    h = `${wsField(c, 'target_customer')}${O ? `${head(t('q4'))}<div class="facts">${factTile(painFact(O), 'burgundy')}</div>
      ${barChart(O.customer_complaints.map(x => ({ label: LANG === 'ar' ? x.aspect_ar : x.aspect_en, v: x.negative_reviews })), 'burgundy')}<p class="muted small">${t('complaints_plain')}</p>` : oppErr}`;
  } else if (sec === 'competitors') {
    const pairs = O ? O.foreign_vs_saudi_products || {} : {};
    h = !O ? oppErr : `<p class="note">${t('comp_note')}</p>${pairList(pairs.foreign_products_weakest_saudi_match || [])}
      ${head(t('saudi_closest'))}${barChart((pairs.saudi_products_most_often_closest || []).map(x => ({ label: x.saudi_product, v: x.closest_to_n_foreign })))}
      <p class="small muted">${L('عدد المنتجات الأجنبية التي كان هذا المنتج السعودي أقرب بديل لها.', 'How many foreign products this Saudi product was the closest alternative to.')}</p>
      <p class="small">${t('saudi_n')}: <b>${num(O.saudi_competitors_in_sample)}</b></p>
      ${tech(`<div class="table-wrap"><table><thead><tr><th>${t('foreign')}</th><th>${t('similarity')}</th></tr></thead><tbody>${(pairs.foreign_products_weakest_saudi_match || []).map(x => `<tr><td>${esc(x.foreign_product)}</td><td class="num">${fmt(x.semantic_similarity, 3)}</td></tr>`).join('')}</tbody></table></div>`)}`;
  } else if (sec === 'gap') {
    h = `${O ? `${gapChart(O.observed_feature_gaps) || `<p class="muted">${t('none')}</p>`}<p class="note">${t('gap_caveat')}</p>` : oppErr}
      ${P ? `${head(t('t_localization_requirements'))}<div class="facts">${factTile({ value: num(P.localization_requirements.indicators.arabic_language_negative_reviews), text: t('arabic_neg') })}${factTile({ value: num(P.localization_requirements.indicators.saudi_specific_negative_reviews), text: t('saudi_neg') })}</div>
        <p class="muted small">${t('reg_note')}</p>${evidenceBlocksW(P.localization_requirements.evidence)}` : planErr}`;
  } else if (sec === 'mvp') {
    h = planErr || `<p class="muted small">${t('gap_caveat')}</p>${head(t('candidates'))}<div class="table-wrap"><table><thead><tr><th>${t('feature')}</th><th>${t('foreign_doc')}</th><th>${t('saudi_doc')}</th></tr></thead><tbody>
      ${P.mvp_feature_candidates.candidates.map(x => `<tr><td><b>${esc(x.feature)}</b></td><td class="num">${esc(x.foreign)}</td><td class="num">${esc(x.saudi)}</td></tr>`).join('') || `<tr><td colspan="3">${t('none')}</td></tr>`}</tbody></table></div>
      ${head(t('ws_confirmed_val'))}${wsField(c, 'mvp_features')}`;
  } else if (sec === 'tech') {
    const ff = O && O.founder_fit;
    h = `${ff ? `<div class="grid grid-2"><div><b>${t('skills_have')}</b><div class="tags">${ff.skills_available.map(x => `<span class="badge green">${esc(skillName(x))}</span>`).join(' ') || t('none')}</div></div>
        <div><b>${t('skills_missing')}</b><div class="tags">${ff.skills_missing.map(x => `<span class="badge burgundy">${esc(skillName(x))}</span>`).join(' ') || t('none')}</div></div></div>` : oppErr}
      ${P ? `${head(t('t_localization_requirements'))}<p class="muted small">${t('reg_note')}</p>${evidenceBlocksW(P.localization_requirements.evidence)}` : planErr}`;
  } else if (sec === 'team') {
    h = planErr || `${head(t('roles_needed'))}<div class="table-wrap"><table><thead><tr><th>${t('role')}</th><th>${t('when')}</th><th>${t('salary')}</th></tr></thead><tbody>
      ${P.team_and_skills.missing_roles.map(r => `<tr><td>${esc(r.role)}<div class="small muted">${esc(r.why || '')}</div></td><td>${esc(r.when)}</td><td class="num">${num(r.monthly_salary_sar)} <span class="small muted">(${basisTxt(r.salary_basis)})</span></td></tr>`).join('') || `<tr><td colspan="3">${t('none')}</td></tr>`}</tbody></table></div>
      ${O ? `<div class="facts" style="margin-top:14px">${factTile({ value: `${num(O.founder_fit.monthly_cost_starting_roles_sar)} ${t('sar')}`, text: t('monthly_cost') })}${factTile({ value: num(O.founder_fit.capital_covers_months, 1), text: t('months_cover') })}</div>` : ''}
      <p class="small muted">${t('indicative')}</p>
      ${head(t('t_funding'))}<p class="muted small">${t('reg_note')}</p>${evidenceBlocksW(P.funding_and_business_development.evidence)}`;
  } else if (sec === 'roadmap') {
    h = !O ? oppErr : `<div class="grid grid-2">${roadmapPlain(O, F).map((ph, i) => `<div class="card flat"><div class="eyebrow">${t('phase')} ${num(i + 1)}</div><h3>${esc(ph.title)}</h3>
        ${ph.items.length ? `<ul class="reasons small">${ph.items.map(it => `<li>${esc(it)}</li>`).join('')}</ul>` : `<p class="muted small">${t('none')}</p>`}</div>`).join('')}</div>
      <div class="facts" style="margin-top:14px">${factTile({ value: `${num(O.founder_fit.monthly_cost_starting_roles_sar)} ${t('sar')}`, text: t('monthly_cost') })}${factTile({ value: num(O.founder_fit.capital_covers_months, 1), text: t('months_cover') })}</div>
      <p class="small muted">${L('المنصة لا تقدّر مدد المراحل — حددوها مع فريقكم.', 'The platform does not estimate phase durations — set them with your team.')}</p>
      ${c.rm && !c.rm.error ? tech(`<pre class="json">${esc(JSON.stringify(c.rm.phases, null, 1))}</pre>`) : ''}`;
  } else if (sec === 'risks') {
    h = `${O ? `${head(t('q7'))}<ul class="reasons risk">${risksList(O).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : oppErr}
      ${P ? `${head(t('reg_sources'))}<p class="muted small">${t('reg_note')}</p>${evidenceBlocksW(P.regulatory_considerations.evidence)}
      ${tech(`<ul class="list ltr small">${P.risks_and_verification.data_limitations.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`)}` : planErr}`;
  }
  box.innerHTML = h;
}

function evidenceBlocksW(blocks) {
  return (blocks || []).map(b => `<div style="margin:8px 0"><b class="small">${esc(b.query)}</b> ${b.status === 'retrieved' ? '' : statusBadge(b.status)}${citations(b.sources) || `<p class="small muted">${t('no_sources')}</p>`}</div>`).join('') || `<p class="small muted">${t('no_sources')}</p>`;
}

function hurrPanel(el, c) {
  const out = el.querySelector('#hurr-log');
  const pid = c.p.id;
  const draw = () => {
    out.innerHTML = `<div class="msg"><span class="av">${av('hurr')}</span><div class="bubble small">${t('hurr_welcome')}</div></div>` +
      c.log.map(m => userBubble(m.label) + (m.r ? agentBubble(plainHurr(m.r, c), 'hurr') + (m.r.proposed_project_update ? proposalCardW(m.r.proposed_project_update) : '') : m.err ? errorBox(m.err) : thinkingBubble('hurr'))).join('');
    out.scrollTop = out.scrollHeight;
    out.querySelectorAll('[data-confirm]').forEach(b => b.onclick = () => decide(b.dataset.confirm, true));
    out.querySelectorAll('[data-reject]').forEach(b => b.onclick = () => decide(b.dataset.reject, false));
  };
  const decide = async (prop, ok) => {
    try {
      const np = ok ? await api.confirmProposal(pid, prop) : await api.rejectProposal(pid, prop);
      c.log.forEach(m => { if (m.r && m.r.proposed_project_update && m.r.proposed_project_update.proposal_id === prop) m.r.proposed_project_update.status = ok ? 'confirmed' : 'rejected'; });
      c.p.fields = np.fields; draw();
      const cur = (location.hash.split('/')[3]) || 'idea'; wsSection(el.querySelector('#ws-body'), cur, c);
    } catch (e) { out.insertAdjacentHTML('beforeend', errorBox(e)); }
  };
  const send = async body => {
    const m = { label: body.message || t('t_' + body.task) };
    c.log.push(m); draw();
    try { m.r = await api.advisor(pid, { ...body, language: LANG }); } catch (e) { m.err = e; }
    if (document.body.contains(out)) draw();
  };
  el.querySelectorAll('[data-task]').forEach(b => b.onclick = () => send({ task: b.dataset.task }));
  const f = el.querySelector('#hurr-form'), ta = el.querySelector('#hurr-q');
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
  f.onsubmit = e => { e.preventDefault(); const q = ta.value.trim(); if (q) { ta.value = ''; send({ message: q }); } };
  draw();
}
/* Hurr's data-only answer ("why recommended") carries the backend's English reason strings: show them as plain
   language built from the same opportunity record, and keep the original text under «كيف حسبنا النتائج؟». */
function plainHurr(r, c) {
  const O = c.opp && !c.opp.error ? c.opp.opportunity : null;
  if (r.answer_origin !== 'platform_data' || !O) return r;
  return { ...r, answer: arReasons(O).map(x => `• ${x}`).join('\n'), evidence_limitations: [...(r.evidence_limitations || []), ...(r.answer ? [`${t('how_calc')} — ${r.answer}`] : [])] };
}
function proposalCardW(prop) {
  return `<div class="card flat" style="margin:6px 0 10px;border-inline-start:4px solid var(--c-gold)" data-prop="${esc(prop.proposal_id)}"><div class="tags"><span class="ai-label">✦ ${t('ai_assisted')}</span>
    <b class="small">${t('proposal')}: ${esc(t('t_' + prop.field))}</b><span class="badge ${prop.status === 'confirmed' ? 'green' : prop.status === 'rejected' ? 'gray' : 'gold'}">${esc(prop.status === 'pending_confirmation' ? t('pending_confirm') : t(prop.status))}</span></div>
    ${prop.status === 'pending_confirmation' ? `<div class="actions" style="margin-top:8px"><button class="btn small" data-confirm="${esc(prop.proposal_id)}">${t('confirm')}</button><button class="btn small ghost" data-reject="${esc(prop.proposal_id)}">${t('reject')}</button></div>` : ''}</div>`;
}
