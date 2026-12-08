/* Hash router.  #/ landing · #/start · #/profile · #/idea · #/discover · #/opportunity/CODE · #/projects · #/project/ID/SECTION
   · #/shaheen · #/methodology · #/status   (old #/assistant and #/categories still work) */
const ROUTES = {
  '': ['', viewLanding], about: ['about', viewLanding], vision: ['vision', viewLanding], mission: ['mission', viewLanding], values: ['values', viewLanding],
  start: ['start', el => { location.replace('#/account'); }], profile: ['discover', viewProfile], idea: ['start', el => viewIdea(el)],
  discover: ['discover', viewDiscoverW], categories: ['discover', viewDiscoverW], projects: ['projects', viewProjectsA],
  shaheen: ['shaheen', viewShaheen], assistant: ['shaheen', viewShaheen], methodology: ['methodology', viewMethodology], status: ['status', viewStatus],
  login: ['', viewLogin], register: ['', viewRegister], forgot: ['', viewForgot], privacy: ['', viewPrivacy], account: ['', viewDashboard], welcome: ['', viewWelcome],
};

/* context bar: which journey the user is in and where (shared by every internal page) */
const CTX = {
  A: { ar: ['عندي فكرة', ['فكرتك', 'المجال', 'ملفك', 'تحليل الفكرة', 'مشروعك مع حُرّ']], en: ['I have an idea', ['Your idea', 'Field', 'Your profile', 'Idea analysis', 'Project with Hurr']] },
  B: { ar: ['أبحث عن فرصة', ['ملفك', 'الفرص المقترحة', 'تحليل الفرصة', 'مشروعك مع حُرّ']], en: ['Find an opportunity', ['Your profile', 'Suggested opportunities', 'Opportunity analysis', 'Project with Hurr']] },
};
const CTX_HREF = { B: ['#/profile', '#/discover', null, '#/projects'], A: ['#/idea', null, null, null, '#/projects'] };
function setCtx(journey, cur, title) {
  const bar = document.getElementById('ctxbar'); if (!bar) return;
  if (!journey && !title) { bar.hidden = true; return; }
  bar.hidden = false;
  const lang = LANG === 'ar' ? 'ar' : 'en';
  if (!journey && document.body.classList.contains('in-app')) { bar.hidden = true; return; }   // the workspace top bar already names the page
  if (!journey) { bar.querySelector('.in').innerHTML = `<span class="jn">${esc(title)}</span>`; return; }
  const [name, steps] = CTX[journey][lang];
  bar.querySelector('.in').innerHTML = `<span class="jn">${esc(name)}</span><ol>${steps.map((s, i) => {
    const st = i + 1 < cur ? 'done' : i + 1 === cur ? 'cur' : '', href = CTX_HREF[journey][i];
    const inner = `<span class="n">${num(i + 1)}</span>${esc(s)}`;
    return `<li class="${st}">${st === 'done' && href ? `<a href="${href}">${inner}</a>` : inner}</li>`; }).join('')}</ol>`;
}
function routeCtx(parts) {
  const r = parts[0], ar = LANG === 'ar';
  if (r === 'profile') return setCtx('B', 1);
  if (r === 'discover' || r === 'categories') return setCtx('B', getProfile() ? 2 : 1);
  if (r === 'opportunity') return setCtx('B', 3);
  if (r === 'project') return setCtx('B', 4);
  if (r === 'idea') return setCtx('A', 1);
  if (r === 'start') return setCtx(null, 0, ar ? 'من وين تبدأ؟' : 'Where do you start?');
  if (r === 'projects') return setCtx(null, 0, ar ? 'مشاريعي' : 'My projects');
  if (r === 'shaheen' || r === 'assistant') return setCtx(null, 0, ar ? 'شاهين — يوصلك للمعرفة.' : 'Shaheen — takes you to knowledge.');
  if (r === 'methodology') return setCtx(null, 0, ar ? 'المنهجية والشفافية' : 'Methodology & transparency');
  if (r === 'status') return setCtx(null, 0, ar ? 'حالة النظام' : 'System status');
  if (r === 'account') return setCtx(null, 0, ar ? 'حسابي' : 'My account');
  if (r === 'privacy') return setCtx(null, 0, ar ? 'الشروط والخصوصية' : 'Terms & privacy');
  return setCtx(null);
}

function render() {
  const el = document.getElementById('view');
  const parts = location.hash.split('?')[0].replace(/^#\/?/, '').split('/');
  const AUTH_PAGES = ['login', 'register', 'forgot', 'reset'];
  if (['projects', 'project', 'account', 'welcome', 'idea', 'profile', 'discover', 'categories', 'opportunity', 'shaheen', 'assistant', 'start'].includes(parts[0]) && AUTH.ready && !AUTH.user) {   // private pages (the AI services need an account)
    location.replace('#/login?next=' + encodeURIComponent(location.hash)); return;
  }
  document.body.classList.toggle('is-auth', AUTH_PAGES.includes(parts[0]));
  let navKey = (ROUTES[parts[0]] || ROUTES[''])[0];
  if (parts[0] === 'opportunity') navKey = 'discover';
  if (parts[0] === 'project') navKey = 'projects';
  document.querySelectorAll('#nav a').forEach(a => { const on = a.dataset.route === navKey; a.classList.toggle('active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  document.getElementById('shaheenFab').hidden = parts[0] === 'shaheen' || parts[0] === 'assistant';
  document.body.classList.toggle('is-landing', parts[0] === 'welcome' || !['opportunity', 'project'].includes(parts[0]) && (ROUTES[parts[0]] || ROUTES[''])[1] === viewLanding);
  document.body.classList.toggle('is-welcome', parts[0] === 'welcome');
  renderShell(parts);
  routeCtx(parts);
  window.scrollTo(0, 0);
  el.classList.remove('view-enter'); void el.offsetWidth; el.classList.add('view-enter');
  if (parts[0] === 'opportunity' && parts[1]) { viewOpportunity(el, decodeURIComponent(parts[1])); return; }
  if (parts[0] === 'project' && parts[1]) { viewWorkspace(el, decodeURIComponent(parts[1]), parts[2] || 'idea'); return; }
  if (parts[0] === 'reset' && parts[1]) { viewReset(el, parts[1]); return; }
  if (parts[0] === 'account' && parts[1]) { viewAccount(el, parts[1]); return; }
  (ROUTES[parts[0]] || ROUTES[''])[1](el);
}

async function checkHealth() {
  const dot = document.getElementById('healthDot');
  try { const h = await api.health(); dot.className = 'health-dot ' + (h.status === 'ok' ? 'ok' : 'bad'); dot.title = `backend: ${h.status}`; }
  catch (e) { dot.className = 'health-dot bad'; dot.title = 'backend unreachable'; }
}

document.getElementById('langBtn').addEventListener('click', () => { setLang(LANG === 'ar' ? 'en' : 'ar'); applyBrand(); renderAcct(); render(); });
window.addEventListener('hashchange', render);
window.addEventListener('scroll', () => document.body.classList.toggle('scrolled', window.scrollY > 40), { passive: true });
setLang(LANG);
Promise.all([refreshMe(), api.config().then(b => { BRAND = b; applyBrand(); }).catch(() => null)]).then(() => render());
checkHealth();
// public header: on the landing page the four story links scroll to their section instead of re-rendering the page
document.getElementById('nav').addEventListener('click', e => {
  const a = e.target.closest('a[data-sec]'); if (!a) return;
  const sec = document.getElementById(a.dataset.sec);
  if (!sec || !document.body.classList.contains('is-landing')) return;
  e.preventDefault(); history.replaceState(null, '', '#/' + a.dataset.sec);
  sec.scrollIntoView({ behavior: 'smooth' });
  document.getElementById('nav').classList.remove('open'); document.getElementById('menuBtn').setAttribute('aria-expanded', 'false');
});
