/* Thin client for the platform backend. Same origin (the website is served by the backend at /app). */
const API_BASE = window.PLATFORM_API_BASE || '';

class ApiError extends Error {
  constructor(status, body) {
    super((body && (body.error || (body.detail && JSON.stringify(body.detail)))) || `HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}

async function request(method, path, body, timeoutMs) {
  let res;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs || 330000);
  try {
    res = await fetch(API_BASE + path, {
      signal: ctl.signal, credentials: 'same-origin',
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    clearTimeout(timer);
    throw new ApiError(0, { error: e.name === 'AbortError' ? 'request timed out in the browser' : e.message });
  }
  clearTimeout(timer);
  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

const api = {
  health: () => request('GET', '/health'),
  modulesStatus: () => request('GET', '/modules/status'),
  categories: () => request('GET', '/categories'),
  skills: () => request('GET', '/skills'),
  localization: code => request('GET', `/localization/${encodeURIComponent(code)}`),
  forecast: code => request('GET', `/forecasts/${encodeURIComponent(code)}`),
  analyzeIdea: (text, profile) => request('POST', '/ideas/analyze', profile ? { text, profile } : { text }),
  founderProfile: profile => request('POST', '/founder/profile', profile),
  recommendations: (profile, n) => request('POST', '/recommendations', { profile, n }),
  opportunity: (code, profile, idea) => request('POST', '/opportunities/details', { code, profile, idea: idea || null }),
  handoff: (code, profile, idea) => request('POST', '/m04/handoff', { code, profile, idea: idea || null }),
  m04Status: () => request('GET', '/m04/status'),
  config: () => request('GET', '/config'),
  agents: () => request('GET', '/agents'),
  ragStatus: () => request('GET', '/rag/status'),
  assistantChat: (message, language) => request('POST', '/assistant/chat', { message, language }),
  sources: (query, k) => request('POST', '/sources/search', { query, k: k || 5 }),
  createProject: (code, profile, idea, journey) => request('POST', '/projects', { code, profile, idea: idea || null, journey }),
  projects: () => request('GET', '/projects'),
  project: id => request('GET', `/projects/${encodeURIComponent(id)}`),
  projectContext: id => request('GET', `/projects/${encodeURIComponent(id)}/context`),
  advisor: (id, body) => request('POST', `/projects/${encodeURIComponent(id)}/advisor`, body),
  plan: (id, body) => request('POST', `/projects/${encodeURIComponent(id)}/plan`, body),
  roadmap: (id, body) => request('POST', `/projects/${encodeURIComponent(id)}/roadmap`, body),
  confirmProposal: (id, pid) => request('POST', `/projects/${encodeURIComponent(id)}/proposals/${encodeURIComponent(pid)}/confirm`),
  rejectProposal: (id, pid) => request('POST', `/projects/${encodeURIComponent(id)}/proposals/${encodeURIComponent(pid)}/reject`),
};

/* Reference data (category names, skills) loaded once from the API. */
const REF = { categories: null, skills: null, skillsEn: {} };

async function loadRef() {
  if (!REF.categories) {
    const c = await api.categories();
    REF.categories = c.categories;
    REF.rankingMode = c.ranking_mode;
  }
  if (!REF.skills) {
    const s = await api.skills();
    REF.skills = s.skills;
    REF.skillsEn = s.skills_en || {};
  }
  return REF;
}

function catName(code) {
  const c = (REF.categories || []).find(x => x.code === code);
  if (!c) return code;
  return LANG === 'ar' ? c.category : (c.category_name_en || c.category);
}

function skillName(s) { return LANG === 'ar' ? s : (REF.skillsEn[s] || s); }

/* Configurable branding (config/branding.json via GET /config) */
let BRAND = null;
function brand(key) {
  if (!BRAND) return '';
  return BRAND.platform[`${key}_${LANG}`] || BRAND.platform[`${key}_en`] || '';
}
function agentName(id) { return BRAND ? (BRAND.agents[id][`name_${LANG}`] || id) : id; }
function agentDesc(id) { return BRAND ? (BRAND.agents[id][`description_${LANG}`] || '') : ''; }
function applyBrand() {
  if (!BRAND) return;
  document.title = `${BRAND.platform.name_ar} | ${BRAND.platform.name_en}`;
  const m = document.getElementById('footMotto'); if (m) m.textContent = brand('tagline');
  const fab = document.getElementById('shaheenFab'); if (fab) fab.setAttribute('aria-label', `${agentName('assistant')} — ${BRAND.agents.assistant['tagline_' + LANG] || ''}`);
}
