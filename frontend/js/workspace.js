/* =====================================================================================================
   v7 — authenticated workspace (approved Direction A «الأصالة المعاصرة») + public storytelling landing.
   Sidebar structure from Tarfa's site: مساحة العمل (صفحتي · مشاريعي · فرص السوق) / الحساب (ملف المؤسس · الإعدادات · تسجيل الخروج).
   Every number on these screens comes from the signed-in account (projects, confirmations, saved lists, profile). No sample data.
   ===================================================================================================== */
Object.assign(I18N.ar, {
  ws_group_main: 'مساحة العمل', ws_group_acc: 'الحساب', ws_dash: 'صفحتي', ws_projects: 'مشاريعي', ws_market: 'فرص السوق',
  ws_profile: 'ملف المؤسس', ws_settings: 'الإعدادات', ws_logout: 'تسجيل الخروج', ws_hide: 'إخفاء القائمة', ws_show: 'إظهار القائمة',
  ws_morning: 'صباح الخير', ws_evening: 'مساء الخير', ws_hello: 'أهلًا {n}',
  ws_has_projects: 'عندك {k} في أبخص. آخر مشروع اشتغلت عليه: «{p}».', ws_no_projects: 'ما عندك مشاريع للحين. ابدأ بأحد الطريقين، وكل اللي تسويه يتحفظ هنا.',
  ws_continue: 'أكمل من حيث توقفت', ws_current: 'المشروع الحالي', ws_progress: 'تقدّم التخطيط', ws_of: '{a} من {b} عناصر مؤكدة',
  ws_tasks: 'المهام القادمة', ws_notes: 'التنبيهات', ws_all_projects: 'كل المشاريع', ws_open: 'فتح', ws_next_sec: 'التالي: «{s}». أكمله مع حُرّ داخل المشروع.',
  ws_all_done: 'أكدت كل عناصر التخطيط الأساسية. تقدر تراجع خارطة الطريق والمخاطر مع حُرّ.', ws_open_project: 'افتح المشروع',
  ws_task_field: 'أكّد «{f}»', ws_task_props: 'راجع {n} من اقتراحات حُرّ', ws_task_profile: 'أكمل ملف المؤسس', ws_task_profile_d: 'تُبنى عليه توصيات فرص السوق',
  ws_no_tasks: 'ما عندك مهام حاليًا.', ws_no_notes: 'ما عندك تنبيهات حاليًا.', ws_no_proj_t: 'لا توجد مشاريع بعد', ws_no_proj: 'أول ما تحفظ فرصة أو فكرة، تصير مشروعًا هنا وتكمل تخطيطه مع حُرّ.',
  ws_n_props: 'حُرّ اقترح {n} للتأكيد', ws_created: 'أُنشئ المشروع', ws_saved_list: 'حفظت قائمة من {n} فرص', ws_profile_upd: 'تم تحديث ملف المؤسس',
  ws_profile_cta_t: 'ابدأ بملف المؤسس', ws_profile_cta: 'ملف المؤسس (مهاراتك، خبرتك، وقتك ورأس المال) هو اللي تُبنى عليه توصيات الفرص.', ws_profile_cta_b: 'أكمل ملف المؤسس',
  ws_j_idea_d: 'حلّل فكرتك واكتشف فرص توطينها في السوق السعودي.', ws_j_opp_d: 'اكتشف فرص التوطين التقني المناسبة لقدراتك وطموحك.',
  ws_proj_lead: 'كل فكرة أو فرصة حفظتها تصير مشروعًا خاصًا بك، تخطط له قسمًا قسمًا مع حُرّ.', ws_with_hurr: 'أكمل التخطيط مع حُرّ', ws_updated: 'آخر تحديث',
  ws_saved_t: 'الفرص المحفوظة', ws_profile_lead: 'تُبنى عليه توصيات فرص السوق. تقدر تعدّله متى ما تبي.', ws_settings_lead: 'بيانات حسابك، طريقة الخطاب، وكلمة المرور.',
  ws_k_project: ['مشروع واحد', 'مشروعان', '{n} مشاريع', '{n} مشروعًا'],
  f_problem: 'المشكلة', f_solution: 'الحل', f_target_customer: 'الفئة المستهدفة', f_product_direction: 'اتجاه المنتج', f_mvp_features: 'مزايا المنتج الأولي',
  /* public landing story */
  pn_about: 'عن أبخص', pn_vision: 'رؤيتنا', pn_mission: 'رسالتنا', pn_values: 'قيمنا', pn_workspace: 'مساحتي',
  st_about_k: 'من نحن', st_about_h: 'من معرفة الاحتياج، إلى صناعة الحل.',
  st_about_p: 'أبخص منصة ذكاء اصطناعي تدعم التوطين التقني، وتمكّن رواد الأعمال من اكتشاف الفرص وبناء منتجات محلية تنطلق من احتياجات السوق السعودي.',
  st_vision_k: 'رؤيتنا', st_vision_h: 'تقنية سعودية، تنطلق من احتياج سعودي.',
  st_vision_p: 'أن نسهم في بناء منظومة تقنية محلية قادرة على الابتكار والمنافسة، وتحويل الاحتياجات المحلية إلى فرص ريادية واعدة.',
  st_mission_k: 'رسالتنا', st_mission_h: 'نُمكّن من يصنع المستقبل.',
  st_mission_p: 'تمكين رواد الأعمال من اتخاذ قرارات مبنية على المعرفة والبيانات والذكاء الاصطناعي، لدعم صناعة المنتجات التقنية المحلية.',
  st_values_k: 'قيمنا', st_values: [['الاعتزاز بالمحلي', 'نؤمن بقدرة الإنسان السعودي على صناعة الحلول.'], ['المعرفة أولًا', 'نستند إلى البيانات والأدلة في دعم القرار.'],
    ['التمكين', 'نحوّل المعرفة إلى فرص قابلة للتطوير.'], ['الابتكار المسؤول', 'نوظف التقنية لخدمة الاحتياجات الحقيقية.']],
  st_start_k: 'بداية رحلتك', st_start_h: 'المستقبل الذي نريده، نصنعه بأيدينا.', st_start_b: 'ابدأ رحلتك',
  /* public Shaheen */
  sh_pub_welcome: 'حيّاك الله! أنا شاهين، دليلك للتعرف على أبخص. كيف أقدر أساعدك؟',
  sh_pub_scope: 'قبل تسجيل الدخول أجاوب عن أبخص وطريقة البداية فقط. التحليلات والتوصيات متاحة بعد إنشاء حساب.',
  st_account_required: 'يحتاج حساب', st_out_of_scope: 'خارج نطاق الدليل', o_public_guide: 'دليل أبخص', o_public_guide_scope: 'دليل أبخص', o_account_required: 'دليل أبخص',
  sh_pub_q: ['وش هي منصة أبخص؟', 'كيف تدعمون التوطين التقني؟', 'كيف أستفيد من المنصة؟', 'كيف أبدأ رحلتي؟'], sh_pub_register: 'أنشئ حسابك',
});
Object.assign(I18N.en, {
  ws_group_main: 'Workspace', ws_group_acc: 'Account', ws_dash: 'My page', ws_projects: 'My projects', ws_market: 'Market opportunities',
  ws_profile: 'Founder profile', ws_settings: 'Settings', ws_logout: 'Log out', ws_hide: 'Hide menu', ws_show: 'Show menu',
  ws_morning: 'Good morning', ws_evening: 'Good evening', ws_hello: 'Hello {n}',
  ws_has_projects: 'You have {k} in ABKHAS. Last project you worked on: “{p}”.', ws_no_projects: 'No projects yet. Start with one of the two paths — everything you do is saved here.',
  ws_continue: 'Continue where you left off', ws_current: 'Current project', ws_progress: 'Planning progress', ws_of: '{a} of {b} items confirmed',
  ws_tasks: 'Upcoming tasks', ws_notes: 'Notifications', ws_all_projects: 'All projects', ws_open: 'Open', ws_next_sec: 'Next: “{s}”. Complete it with Hurr inside the project.',
  ws_all_done: 'All core planning items are confirmed. Review the roadmap and risks with Hurr.', ws_open_project: 'Open the project',
  ws_task_field: 'Confirm “{f}”', ws_task_props: 'Review {n} of Hurr’s proposals', ws_task_profile: 'Complete your founder profile', ws_task_profile_d: 'Market opportunities are built on it',
  ws_no_tasks: 'No tasks right now.', ws_no_notes: 'No notifications right now.', ws_no_proj_t: 'No projects yet', ws_no_proj: 'Once you save an opportunity or an idea, it becomes a project here and you plan it with Hurr.',
  ws_n_props: 'Hurr proposed {n} to confirm', ws_created: 'Project created', ws_saved_list: 'You saved a list of {n} opportunities', ws_profile_upd: 'Founder profile updated',
  ws_profile_cta_t: 'Start with your founder profile', ws_profile_cta: 'Your founder profile (skills, experience, time and capital) is what opportunity recommendations are built on.', ws_profile_cta_b: 'Complete the founder profile',
  ws_j_idea_d: 'Analyse your idea and discover how to localise it for the Saudi market.', ws_j_opp_d: 'Discover tech-localisation opportunities that fit your skills and ambition.',
  ws_proj_lead: 'Every idea or opportunity you save becomes a private project you plan, section by section, with Hurr.', ws_with_hurr: 'Continue planning with Hurr', ws_updated: 'Updated',
  ws_saved_t: 'Saved opportunities', ws_profile_lead: 'Market opportunities are built on it. Edit it any time.', ws_settings_lead: 'Your account details, form of address and password.',
  ws_k_project: ['one project', 'two projects', '{n} projects', '{n} projects'],
  f_problem: 'Problem', f_solution: 'Solution', f_target_customer: 'Target customers', f_product_direction: 'Product direction', f_mvp_features: 'MVP features',
  pn_about: 'About', pn_vision: 'Vision', pn_mission: 'Mission', pn_values: 'Values', pn_workspace: 'My workspace',
  st_about_k: 'About us', st_about_h: 'From knowing the need, to building the solution.',
  st_about_p: 'ABKHAS is an AI platform that supports technology localization, helping entrepreneurs discover opportunities and build local products rooted in the needs of the Saudi market.',
  st_vision_k: 'Our vision', st_vision_h: 'Saudi technology, rooted in Saudi needs.',
  st_vision_p: 'To help build a local technology ecosystem able to innovate and compete, turning local needs into promising entrepreneurial opportunities.',
  st_mission_k: 'Our mission', st_mission_h: 'We empower those who build the future.',
  st_mission_p: 'Helping entrepreneurs make decisions grounded in knowledge, data and artificial intelligence, to support the making of local technology products.',
  st_values_k: 'Our values', st_values: [['Pride in the local', 'We believe in the ability of Saudi people to build solutions.'], ['Knowledge first', 'We ground decisions in data and evidence.'],
    ['Empowerment', 'We turn knowledge into opportunities that can grow.'], ['Responsible innovation', 'We use technology to serve real needs.']],
  st_start_k: 'Your journey', st_start_h: 'The future we want, we build with our own hands.', st_start_b: 'Start your journey',
  sh_pub_welcome: 'Welcome! I’m Shaheen, your guide to ABKHAS. How can I help?',
  sh_pub_scope: 'Before you sign in I only answer questions about ABKHAS and how to start. Analyses and recommendations are available after you create an account.',
  st_account_required: 'Account needed', st_out_of_scope: 'Outside the guide', o_public_guide: 'ABKHAS guide', o_public_guide_scope: 'ABKHAS guide', o_account_required: 'ABKHAS guide',
  sh_pub_q: ['What is ABKHAS?', 'How do you support technology localization?', 'How can I benefit from the platform?', 'How do I start my journey?'], sh_pub_register: 'Create your account',
});

const PLAN_FIELDS = ['problem', 'solution', 'target_customer', 'product_direction', 'mvp_features'];
const FIELD_SECTION = { problem: 'problem', solution: 'problem', target_customer: 'customer', product_direction: 'idea', mvp_features: 'mvp' };
const PUBLIC_ROUTES = ['', 'login', 'register', 'forgot', 'reset', 'welcome', 'privacy', 'about', 'vision', 'mission', 'values'];
const SIDE = { main: [['dash', '#/account', 'ws_dash', 'home'], ['projects', '#/projects', 'ws_projects', 'folder'], ['market', '#/discover', 'ws_market', 'layers']],
  acc: [['profile', '#/account/profile', 'ws_profile', 'user'], ['settings', '#/account/settings', 'ws_settings', 'gear']] };
const WICON = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>', folder: '<path d="M3 6h6l2 2h10v11H3z"/>', layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', logout: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', panel: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M15 4v16"/>', arrow: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
};
const wic = (n, s = 19) => `<svg class="wic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WICON[n]}</svg>`;
const tf = (k, o) => Object.entries(o).reduce((s, [a, b]) => s.split('{' + a + '}').join(b), t(k));
function projCount(n) { const f = t('ws_k_project'); return (n === 1 ? f[0] : n === 2 ? f[1] : n <= 10 ? f[2] : f[3]).replace('{n}', num(n)); }
function projTitle(p) { return LANG === 'ar' ? p.category_name : (p.category_name_en || p.category_name); }
function journeyLabel(j) { return j === 'idea' || j === 'A' ? t('w_idea') : t('w_opp'); }
function nextField(p) { return PLAN_FIELDS.find(f => !(p.confirmed || []).includes(f)); }
function planDone(p) { return PLAN_FIELDS.filter(f => (p.confirmed || []).includes(f)).length; }
function ago(iso) {
  const d = new Date(iso); if (isNaN(d)) return '';
  const m = Math.round((Date.now() - d) / 60000), ar = LANG === 'ar';
  if (m < 2) return ar ? 'الآن' : 'just now';
  if (m < 60) return ar ? `قبل ${num(m)} دقيقة` : `${m} min ago`;
  const h = Math.round(m / 60); if (h < 24) return ar ? `قبل ${num(h)} ساعة` : `${h} h ago`;
  const dd = Math.round(h / 24); return ar ? (dd === 1 ? 'أمس' : `قبل ${num(dd)} أيام`) : (dd === 1 ? 'yesterday' : `${dd} days ago`);
}
function progressBar(p) { const a = planDone(p), b = PLAN_FIELDS.length; return `<div class="wprog" role="img" aria-label="${esc(tf('ws_of', { a: num(a), b: num(b) }))}"><i style="width:${Math.round(a / b * 100)}%"></i></div><span class="wpn">${esc(tf('ws_of', { a: num(a), b: num(b) }))}</span>`; }

/* ---------------- shell: sidebar + workspace top bar ---------------- */
function sideKey(parts) {
  const r = parts[0], s = parts[1];
  if (r === 'account') return s === 'profile' ? 'profile' : s === 'settings' ? 'settings' : s === 'saved' ? 'market' : 'dash';
  if (r === 'projects' || r === 'project') return 'projects';
  if (['discover', 'categories', 'opportunity'].includes(r)) return 'market';
  if (r === 'profile') return 'profile';
  return '';
}
function wsTitle(parts) {
  const k = sideKey(parts);
  if (k) return t('ws_' + (k === 'dash' ? 'dash' : k));
  if (parts[0] === 'idea') return t('w_idea');
  if (parts[0] === 'shaheen') return agentName('assistant');
  if (parts[0] === 'methodology') return t('nav_method');
  if (parts[0] === 'status') return t('nav_status');
  return '';
}
function inApp(parts) { return !!(AUTH.user && !PUBLIC_ROUTES.includes(parts[0])); }
function wsCollapsed() { try { return localStorage.getItem('abkhas_side_collapsed') === '1'; } catch (e) { return false; } }
function renderShell(parts) {
  const on = inApp(parts), side = document.getElementById('wside'), top = document.getElementById('wtop');
  document.body.classList.toggle('in-app', on);
  document.body.classList.toggle('side-collapsed', on && wsCollapsed());
  side.hidden = top.hidden = !on;
  if (!on) { document.body.classList.remove('nav-open'); return; }
  const key = sideKey(parts), link = ([k, href, label, icon]) => `<a href="${href}" class="${k === key ? 'on' : ''}" ${k === key ? 'aria-current="page"' : ''} data-side="${k}">${wic(icon)}<span>${t(label)}</span></a>`;
  side.innerHTML = `<div class="ws-head"><a href="#/account" class="ws-logo" aria-label="أبخص | ABKHAS"><img src="assets/brand/logo-abkhas-light.svg" alt="أبخص | ABKHAS"></a>
      <button class="ws-btn" type="button" id="wsHide" aria-label="${t('ws_hide')}">${wic('panel', 17)}</button></div>
    <div class="ws-glabel">${t('ws_group_main')}</div><nav class="wsn-nav" aria-label="${t('ws_group_main')}">${SIDE.main.map(link).join('')}</nav>
    <div class="ws-acc"><div class="ws-glabel">${t('ws_group_acc')}</div><nav class="wsn-nav" aria-label="${t('ws_group_acc')}">${SIDE.acc.map(link).join('')}
      <button type="button" class="ws-out" id="wsOut">${wic('logout')}<span>${t('ws_logout')}</span></button></nav></div>`;
  const u = AUTH.user;
  top.innerHTML = `<button class="ws-btn ws-tog" type="button" id="wsShow" aria-label="${t('ws_show')}" aria-controls="wside">${wic('menu')}</button>
    <div class="ws-ttl">${esc(wsTitle(parts))}</div>
    <div class="ws-tools"><button class="icon-btn" type="button" id="wsTheme" aria-label="theme"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></button>
      <button class="icon-btn" type="button" id="wsLang">${LANG === 'ar' ? 'EN' : 'ع'}</button>
      <a class="ws-av" href="#/account/settings" title="${esc(u.name)}" aria-label="${t('ws_settings')}">${esc(initials(u.name))}</a></div>`;
  const mobile = () => matchMedia('(max-width: 900px)').matches;
  side.querySelector('#wsHide').onclick = () => {
    if (mobile()) { document.body.classList.remove('nav-open'); return; }
    try { localStorage.setItem('abkhas_side_collapsed', '1'); } catch (e) { /* ignore */ }
    document.body.classList.add('side-collapsed'); top.querySelector('#wsShow').focus();
  };
  top.querySelector('#wsShow').onclick = () => {
    if (mobile()) { document.body.classList.toggle('nav-open'); return; }
    try { localStorage.setItem('abkhas_side_collapsed', '0'); } catch (e) { /* ignore */ }
    document.body.classList.remove('side-collapsed');
  };
  side.querySelectorAll('a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('nav-open')));
  side.querySelector('#wsOut').onclick = signOut;
  top.querySelector('#wsTheme').onclick = () => document.getElementById('themeBtn').click();
  top.querySelector('#wsLang').onclick = () => document.getElementById('langBtn').click();
}
document.addEventListener('click', e => { if (e.target.id === 'wsScrim') document.body.classList.remove('nav-open'); });

/* ---------------- page heads ---------------- */
function wsHead(eyebrow, title, lead, actions = '') {
  return `<header class="ws-phead"><div><div class="ws-eyb">${eyebrow}</div><h1>${title}</h1>${lead ? `<p>${lead}</p>` : ''}</div>${actions ? `<div class="ws-pha">${actions}</div>` : ''}</header>`;
}

/* ---------------- صفحتي ---------------- */
async function viewDashboard(el) {
  el.innerHTML = `<div class="ws-page">${loadingBox()}</div>`;
  let pr, sv, pf;
  try { [pr, sv, pf] = await Promise.all([api.projects(), api.savedRecs(), api.getAccountProfile()]); }
  catch (e) { el.innerHTML = `<div class="ws-page">${errorBox(e, 'retry-w')}</div>`; el.querySelector('#retry-w').onclick = () => viewDashboard(el); return; }
  if (!el.isConnected) return;
  const u = AUTH.user, fn = firstName(u.name), hour = new Date().getHours();
  const list = [...pr.projects].sort((a, b) => String(b.updated_at || b.created_at).localeCompare(String(a.updated_at || a.created_at)));
  const cur = list[0];
  const band = `<section class="ws-band"><div class="ws-band-art" role="img" aria-label="${esc(t('w_art'))}"></div><div class="ws-band-tx">
      <div class="ws-eyb">${t(hour < 12 ? 'ws_morning' : 'ws_evening')}</div><h1>${esc(tf('ws_hello', { n: fn }))}</h1>
      <p>${cur ? esc(tf('ws_has_projects', { k: projCount(list.length), p: projTitle(cur) })) : esc(t('ws_no_projects'))}</p>
      ${cur ? `<a class="ws-btn-gold" href="#/project/${esc(cur.id)}/${FIELD_SECTION[nextField(cur)] || 'roadmap'}">${t('ws_continue')} ${wic('arrow', 16)}</a>` : ''}</div></section>`;
  const journeys = (slim) => `<section class="ws-journeys${slim ? ' slim' : ''}"><a class="ws-jr" href="#/idea" id="ws-j-idea"><span class="jn">01</span><div><h3>${t('w_idea')}</h3><p>${t('ws_j_idea_d')}</p></div>${wic('arrow', 22)}</a>
      <a class="ws-jr" href="#/discover" id="ws-j-opp"><span class="jn">02</span><div><h3>${t('w_opp')}</h3><p>${t('ws_j_opp_d')}</p></div>${wic('arrow', 22)}</a></section>`;
  // tasks: real next steps derived from the account's projects and profile
  const tasks = [];
  if (!pf.profile) tasks.push({ t: t('ws_task_profile'), s: t('ws_task_profile_d'), href: '#/profile' });
  list.forEach(p => {
    if (p.pending_proposals) tasks.push({ t: tf('ws_task_props', { n: num(p.pending_proposals) }), s: projTitle(p), href: `#/project/${p.id}/idea` });
    const f = nextField(p); if (f) tasks.push({ t: tf('ws_task_field', { f: t('f_' + f) }), s: projTitle(p), href: `#/project/${p.id}/${FIELD_SECTION[f]}` });
  });
  // notifications: real account events, newest first
  const notes = [];
  list.forEach(p => {
    if (p.pending_proposals) notes.push({ at: p.updated_at, t: tf('ws_n_props', { n: num(p.pending_proposals) }), s: projTitle(p), href: `#/project/${p.id}/idea` });
    notes.push({ at: p.created_at, t: t('ws_created'), s: projTitle(p), href: `#/project/${p.id}/idea` });
  });
  sv.saved.forEach(s => notes.push({ at: s.created_at, t: tf('ws_saved_list', { n: num((s.items || []).length) }), s: t('ws_market'), href: '#/account/saved' }));
  if (pf.profile && pf.updated_at) notes.push({ at: pf.updated_at, t: t('ws_profile_upd'), s: t('ws_profile'), href: '#/account/profile' });
  notes.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const taskBox = `<section class="ws-panel"><div class="ws-ph"><h2>${t('ws_tasks')}</h2></div>${tasks.length ? `<ul class="ws-tasks">${tasks.slice(0, 4).map(x => `<li><a href="${x.href}"><span class="dot"></span><div><b>${esc(x.t)}</b><small>${esc(x.s)}</small></div></a></li>`).join('')}</ul>` : `<p class="ws-empty-s">${t('ws_no_tasks')}</p>`}</section>`;
  const noteBox = `<section class="ws-panel"><div class="ws-ph"><h2>${t('ws_notes')}</h2></div>${notes.length ? `<ul class="ws-notes">${notes.slice(0, 4).map(x => `<li><a href="${x.href}"><b>${esc(x.t)}</b><small>${esc(x.s)} · ${esc(ago(x.at))}</small></a></li>`).join('')}</ul>` : `<p class="ws-empty-s">${t('ws_no_notes')}</p>`}</section>`;
  if (!cur) {
    el.innerHTML = `<div class="ws-page">${band}${journeys(false)}<div class="ws-grid2">
      <section class="ws-panel"><div class="ws-ph"><h2>${t('ws_projects')}</h2></div><div class="ws-empty"><b>${t('ws_no_proj_t')}</b><p>${t('ws_no_proj')}</p></div></section>
      ${pf.profile ? taskBox : `<section class="ws-panel"><div class="ws-ph"><h2>${t('ws_profile_cta_t')}</h2></div><div class="ws-empty"><p>${t('ws_profile_cta')}</p><a class="btn" href="#/profile">${t('ws_profile_cta_b')}</a></div></section>`}</div>
      ${noteBox}</div>`;
    return;
  }
  const nf = nextField(cur);
  const curBox = `<section class="ws-panel ws-cur"><div class="ws-ph"><h2>${t('ws_current')}</h2></div><div class="ws-tag">${esc(journeyLabel(cur.journey))} · ${esc(evLabelText(cur.evidence_level))}</div>
      <h3 class="ws-big">${esc(cur.idea || projTitle(cur))}</h3>${progressBar(cur)}
      <ol class="ws-vsecs">${PLAN_FIELDS.map((f, i) => `<li class="${(cur.confirmed || []).includes(f) ? 'ok' : f === nf ? 'cur' : ''}"><span>${String(i + 1).padStart(2, '0')}</span>${t('f_' + f)}</li>`).join('')}</ol>
      <div class="wsn-hurr"><img src="assets/characters/hurr-avatar.png" alt="" width="46" height="46"><div><b>${esc(agentName('advisor'))}</b>
        <p>${nf ? esc(tf('ws_next_sec', { s: t('f_' + nf) })) : t('ws_all_done')}</p><a href="#/project/${esc(cur.id)}/${FIELD_SECTION[nf] || 'roadmap'}">${t('ws_open_project')}</a></div></div></section>`;
  const projBox = `<section class="ws-panel"><div class="ws-ph"><h2>${t('ws_projects')}</h2><a class="ws-more" href="#/projects">${t('ws_all_projects')}</a></div>
      <ul class="ws-elist">${list.slice(0, 4).map(p => `<li><div><b>${esc(projTitle(p))}</b><small>${esc(journeyLabel(p.journey))} · ${t('ws_updated')} ${esc(ago(p.updated_at || p.created_at))}</small></div>
        <div class="pc">${progressBar(p)}</div><a href="#/project/${esc(p.id)}/idea">${t('ws_open')} ${wic('arrow', 14)}</a></li>`).join('')}</ul></section>`;
  el.innerHTML = `<div class="ws-page">${band}<div class="ws-grid"><div class="ws-col">${curBox}</div><div class="ws-col">${taskBox}${noteBox}</div></div>${projBox}${journeys(true)}</div>`;
}

/* ---------------- مشاريعي ---------------- */
async function viewProjectsA(el) {
  el.innerHTML = `<div class="ws-page">${loadingBox()}</div>`;
  let r;
  try { r = await api.projects(); } catch (e) { el.innerHTML = `<div class="ws-page">${errorBox(e, 'retry-p')}</div>`; el.querySelector('#retry-p').onclick = () => viewProjectsA(el); return; }
  if (!el.isConnected) return;
  const list = [...r.projects].sort((a, b) => String(b.updated_at || b.created_at).localeCompare(String(a.updated_at || a.created_at)));
  const head = wsHead(t('ws_group_main'), t('ws_projects'), t('ws_proj_lead'), `<a class="btn" href="#/idea">${t('w_idea')}</a><a class="btn ghost" href="#/discover">${t('w_opp')}</a>`);
  el.innerHTML = `<div class="ws-page">${head}${list.length ? `<div class="ws-plist">${list.map(p => { const nf = nextField(p); return `<article class="ws-prow">
      <div><div class="ws-tag">${esc(journeyLabel(p.journey))} · ${esc(evLabelText(p.evidence_level))}</div><h3><a href="#/project/${esc(p.id)}/idea">${esc(projTitle(p))}</a></h3>
        ${p.idea ? `<p class="ws-idea">${esc(p.idea)}</p>` : ''}<div class="ws-pp">${progressBar(p)}</div>
        <small class="ws-muted">${nf ? esc(tf('ws_task_field', { f: t('f_' + nf) })) + ' · ' : ''}${t('ws_updated')} ${esc(ago(p.updated_at || p.created_at))}${p.pending_proposals ? ' · ' + esc(tf('ws_n_props', { n: num(p.pending_proposals) })) : ''}</small></div>
      <div class="ws-pa"><a class="btn" href="#/project/${esc(p.id)}/${FIELD_SECTION[nf] || 'roadmap'}">${t('ws_with_hurr')}</a></div></article>`; }).join('')}</div>`
    : `<section class="ws-panel"><div class="ws-empty"><b>${t('ws_no_proj_t')}</b><p>${t('ws_no_proj')}</p></div></section>`}</div>`;
}
function evLabelText(level) { const d = document.createElement('div'); d.innerHTML = evLabel(level); return d.textContent.trim(); }

/* ---------------- public landing: storytelling sections (hero unchanged above) ---------------- */
function landingStory() {
  const v = t('st_values');
  const cta = AUTH.user ? '#/account' : '#/register';
  return `
  <section class="st st-about" id="about"><div class="st-in">
    <div class="st-tx"><div class="st-k"><span>01</span>${t('st_about_k')}</div><h2>${t('st_about_h')}</h2><p>${t('st_about_p')}</p></div>
    <figure class="st-frame"><div class="st-art st-art-riders" role="img" aria-label="${esc(t('l_art_alt2'))}"></div></figure></div></section>
  <section class="st st-vision" id="vision"><div class="st-vart" aria-hidden="true"></div><div class="st-in">
    <div class="st-k light"><span>02</span>${t('st_vision_k')}</div><h2>${t('st_vision_h')}</h2><p>${t('st_vision_p')}</p></div></section>
  <section class="st st-mission" id="mission"><div class="st-in">
    <div class="st-k"><span>03</span>${t('st_mission_k')}</div>
    <div class="st-cols"><h2>${t('st_mission_h')}</h2><p>${t('st_mission_p')}</p></div></div></section>
  <section class="st st-values" id="values"><div class="st-in">
    <div class="st-k"><span>04</span>${t('st_values_k')}</div>
    <ol class="st-vlist">${v.map(([h, p], i) => `<li><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join('')}</ol></div></section>
  <section class="st st-start" id="start"><div class="st-in">
    <div class="st-k light"><span>05</span>${t('st_start_k')}</div><h2>${t('st_start_h')}</h2>
    <a class="st-cta" href="${cta}" id="st-cta">${t('st_start_b')}</a></div></section>`;
}
