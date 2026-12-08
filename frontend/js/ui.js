/* Small UI helpers: escaping, states, badges, profile storage + form, forecast chart. No data is invented here. */
function esc(v) {
  if (v === null || v === undefined) return '';
  return String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function fmt(v, d = 2) {
  if (v === null || v === undefined || Number.isNaN(v)) return `<span class="muted">${t('missing')}</span>`;
  return typeof v === 'number' ? Number(v).toLocaleString(LANG === 'ar' ? 'ar-SA-u-nu-latn' : 'en-US', { maximumFractionDigits: d }) : esc(v);
}
function pct(v) { return (v === null || v === undefined) ? t('missing') : `${v > 0 ? '+' : ''}${Number(v).toFixed(1)}%`; }

function loadingBox(msg) { return `<div class="state loading" role="status"><span class="spinner"></span><p>${esc(msg || t('loading'))}</p></div>`; }
function emptyBox(msg) { return `<div class="state empty"><span class="ic">∅</span><p>${esc(msg)}</p></div>`; }
function infoBox(title, body, kind = 'info') {
  return `<div class="state ${kind}"><span class="ic">${kind === 'warn' ? '!' : kind === 'error' ? '×' : 'i'}</span><div><p><b>${esc(title)}</b></p>${body ? `<p>${body}</p>` : ''}</div></div>`;
}
function errorBox(err, retryId) {
  const status = err && err.status ? ` (HTTP ${err.status})` : '';
  const msg = err && err.message ? esc(err.message) : '';
  return `<div class="state error" role="alert"><span class="ic">×</span><div><p><b>${t('err_title')}${status}</b></p>
    <p class="small ltr">${msg}</p>${retryId ? `<div class="actions"><button class="btn small burgundy" id="${retryId}">${t('err_retry')}</button></div>` : ''}</div></div>`;
}

function evidenceBadge(level) {
  const map = { supported: ['green', 'ev_supported'], exploratory: ['gold', 'ev_exploratory'], insufficient: ['burgundy', 'ev_insufficient'] };
  const [cls, key] = map[level] || ['gray', level];
  return `<span class="badge ${cls}" title="${esc(t(key + '_l'))}">${esc(t(key))}</span>`;
}
function levelBadge(level) { return level ? `<span class="badge outline">${esc(t('lvl_' + level))}</span>` : ''; }
function confBadge(c) {
  if (!c) return '';
  const low = String(c).toLowerCase();
  const cls = low === 'low' || low === 'insufficient data' ? 'burgundy' : low === 'high' ? 'green' : 'gold';
  return `<span class="badge ${cls}">${t('confidence')}: ${esc(c)}</span>`;
}
function relBadge(r) {
  if (!r) return '';
  const low = String(r).toLowerCase();
  const cls = low === 'high' ? 'green' : low === 'medium' ? 'gold' : 'burgundy';
  return `<span class="badge ${cls}">${t('reliability')}: ${esc(r)}</span>`;
}
function bar(value01, cls = '') {
  if (value01 === null || value01 === undefined) return `<div class="bar"><span style="width:0"></span></div>`;
  return `<div class="bar ${cls}"><span style="width:${Math.max(0, Math.min(1, value01)) * 100}%"></span></div>`;
}
function rawJson(obj) { return `<details class="raw"><summary>${t('view_json')}</summary><pre class="json">${esc(JSON.stringify(obj, null, 1))}</pre></details>`; }

/* ---------- founder profile (stored only in this browser) ---------- */
const DEFAULT_PROFILE = { skills: [], team_skills: [], experience: [], interests: [], capital_sar: 100000, hours_per_week: 20 };
function getProfile() {
  try { const p = JSON.parse(localStorage.getItem('platform_profile')); return p ? { ...DEFAULT_PROFILE, ...p } : null; } catch (e) { return null; }
}
function saveProfile(p) { try { localStorage.setItem('platform_profile', JSON.stringify(p)); } catch (e) { /* ignore */ } }

function chipGroup(id, options, selected, labelFn, extraCls = '') {
  return `<div class="chips" id="${id}" role="group">${options.map(o =>
    `<button type="button" class="chip ${extraCls}" data-value="${esc(o)}" aria-pressed="${selected.includes(o)}">${esc(labelFn(o))}</button>`).join('')}</div>`;
}
function bindChips(root) {
  root.querySelectorAll('.chip').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true')));
}
function readChips(root, id) { return [...root.querySelectorAll(`#${id} .chip[aria-pressed="true"]`)].map(b => b.dataset.value); }

function profileForm(p) {
  const codes = REF.categories.map(c => c.code);
  return `
  <div class="card">
    <h2>${t('profile_title')}</h2><p class="muted small">${t('profile_saved')} · ${t('select_hint')}</p>
    <div class="form-row"><label class="field">${t('skills')}</label>${chipGroup('pf-skills', REF.skills, p.skills, skillName)}</div>
    <div class="form-row"><label class="field">${t('team_skills')}</label>${chipGroup('pf-team', REF.skills, p.team_skills, skillName)}</div>
    <div class="form-row"><label class="field">${t('experience')}</label>${chipGroup('pf-exp', codes, p.experience, catName)}</div>
    <div class="form-row"><label class="field">${t('interests')}</label>${chipGroup('pf-int', codes, p.interests, catName, 'interest')}</div>
    <div class="grid grid-2">
      <div class="form-row"><label class="field" for="pf-capital">${t('capital')}</label>
        <input type="number" id="pf-capital" min="0" max="100000000" step="1000" value="${esc(p.capital_sar)}"></div>
      <div class="form-row"><label class="field" for="pf-hours">${t('hours')}</label>
        <input type="number" id="pf-hours" min="1" max="80" step="1" value="${esc(p.hours_per_week)}"></div>
    </div>
    <div id="pf-error"></div>
  </div>`;
}
function readProfile(root) {
  const p = {
    skills: readChips(root, 'pf-skills'), team_skills: readChips(root, 'pf-team'), experience: readChips(root, 'pf-exp'),
    interests: readChips(root, 'pf-int'), capital_sar: parseInt(root.querySelector('#pf-capital').value, 10),
    hours_per_week: parseInt(root.querySelector('#pf-hours').value, 10),
  };
  const errs = [];
  if (!Number.isFinite(p.capital_sar) || p.capital_sar < 0) errs.push(t('capital'));
  if (!Number.isFinite(p.hours_per_week) || p.hours_per_week < 1 || p.hours_per_week > 80) errs.push(`${t('hours')} (1–80)`);
  return { profile: p, errors: errs };
}
function profileSummary(p) {
  const list = (arr, fn) => arr.length ? arr.map(x => `<span class="badge outline">${esc(fn(x))}</span>`).join(' ') : `<span class="muted">${t('none')}</span>`;
  return `<dl class="kv">
    <dt>${t('skills')}</dt><dd class="tags">${list(p.skills, skillName)}</dd>
    <dt>${t('team_skills')}</dt><dd class="tags">${list(p.team_skills, skillName)}</dd>
    <dt>${t('experience')}</dt><dd class="tags">${list(p.experience, catName)}</dd>
    <dt>${t('interests')}</dt><dd class="tags">${list(p.interests, catName)}</dd>
    <dt>${t('capital')}</dt><dd>${fmt(p.capital_sar, 0)} ${t('sar')}</dd>
    <dt>${t('hours')}</dt><dd>${fmt(p.hours_per_week, 0)} ${t('per_week')}</dd></dl>`;
}

/* ---------- forecast chart (real values from /forecasts/{code}) ---------- */
function forecastChart(fc) {
  const hist = (fc.recent_actual || []).map(r => ({ m: r.month, v: r.actual }));
  const fut = (fc.monthly_forecast || []).map(r => ({ m: r.month, v: r.predicted_interest, lo: r.lower_bound, hi: r.upper_bound }));
  const all = [...hist, ...fut];
  if (!all.length) return '';
  const W = 760, H = 260, L = 40, R = 14, T = 14, B = 34;
  const x = i => L + (i * (W - L - R)) / Math.max(1, all.length - 1);
  const maxV = Math.max(100, ...fut.map(f => f.hi || 0));
  const y = v => T + (1 - v / maxV) * (H - T - B);
  const path = (pts, off) => pts.map((p, i) => `${i ? 'L' : 'M'}${x(i + off).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const off = hist.length;
  let band = '';
  if (fut.length && fut[0].lo !== undefined && fut[0].lo !== null) {
    const up = fut.map((p, i) => `${x(i + off).toFixed(1)},${y(p.hi).toFixed(1)}`);
    const dn = fut.map((p, i) => `${x(i + off).toFixed(1)},${y(p.lo).toFixed(1)}`).reverse();
    band = `<polygon points="${[...up, ...dn].join(' ')}" fill="#00652D" opacity=".12"/>`;
  }
  const grid = [0, 25, 50, 75, 100].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".15" stroke-width="1"/>
    <text x="${L - 8}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="currentColor" fill-opacity=".65">${v}</text>`).join('');
  const ticks = all.map((p, i) => (i % 3 === 0 || i === all.length - 1) ? `<text x="${x(i)}" y="${H - 12}" font-size="10.5" text-anchor="middle" fill="currentColor" fill-opacity=".65">${p.m}</text>` : '').join('');
  const divider = off ? `<line x1="${x(off - 0.5)}" x2="${x(off - 0.5)}" y1="${T}" y2="${H - B}" stroke="#E4B34F" stroke-dasharray="4 4"/>` : '';
  const joint = off && fut.length ? `<path d="M${x(off - 1)},${y(hist[off - 1].v)} L${x(off)},${y(fut[0].v)}" stroke="#00652D" stroke-width="2" stroke-dasharray="3 3" fill="none"/>` : '';
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('forecast'))}">
    ${grid}${band}${divider}
    ${hist.length ? `<path d="${path(hist, 0)}" stroke="#4A544E" stroke-width="2" fill="none"/>` : ''}
    ${joint}${fut.length ? `<path d="${path(fut, off)}" stroke="#00652D" stroke-width="2.6" fill="none"/>` : ''}
    ${fut.map((p, i) => `<circle cx="${x(i + off)}" cy="${y(p.v)}" r="2.6" fill="#00652D"><title>${p.m}: ${p.v.toFixed(1)}</title></circle>`).join('')}
    ${ticks}</svg>
    <div class="legend"><span><i style="background:#4A544E"></i>${t('actual')}</span><span><i style="background:#00652D"></i>${t('predicted')}</span>
    ${band ? `<span><i style="background:rgba(0,108,53,.25);height:10px"></i>${t('interval')}</span>` : ''}</div>`;
}

function downloadJson(obj, name) {
  const blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
