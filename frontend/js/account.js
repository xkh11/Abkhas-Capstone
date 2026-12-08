/* ABKHAS accounts — sign in / sign up / recovery / personal account.
   Real server-side sessions (HttpOnly cookie set by the backend). Nothing about the session lives in localStorage:
   the browser only keeps the founder profile draft so visitors can explore before signing up. */

Object.assign(I18N.ar, {
  w_title_m: 'ازهلها يا {n}، احنا أبخص.', w_title_f: 'ازهليها يا {n}، احنا أبخص.', w_title: 'يا هلا يا {n}، احنا أبخص.', w_title_anon: 'يا هلا، احنا أبخص.',
  w_form_q: 'كيف نخاطبك؟', w_form_m: 'بصيغة المذكّر', w_form_f: 'بصيغة المؤنّث', a_address: 'كيف نخاطبك؟', a_address_none: 'لم تحدَّد بعد', w_sub: 'هنا تبدأ رحلتك في صناعة التقنية المحلية.', w_q: 'كيف تود أن تبدأ رحلتك؟',
  w_idea: 'عندي فكرة', w_idea_d: 'حلّل فكرتك واكتشف فرص توطينها في السوق السعودي.', w_idea_go: 'ابدأ بفكرتك',
  w_opp: 'أبحث عن فرصة', w_opp_d: 'اكتشف فرص التوطين التقني المناسبة لقدراتك وطموحك.', w_opp_go: 'اكتشف الفرص',
  w_later: 'لاحقًا — انتقل إلى حسابي', w_art: 'لوحة زيتية: من قصر الطين والقافلة إلى أفق الرياض ومساحات الابتكار.',
  a_signin: 'تسجيل الدخول', a_signup: 'إنشاء حساب', a_signout: 'تسجيل الخروج', a_account: 'حسابي', a_profile: 'ملفي الشخصي',
  a_projects: 'مشاريعي', a_saved: 'التوصيات المحفوظة', a_settings: 'الإعدادات', a_menu: 'قائمة الحساب',
  a_hero: 'أهل الديار أبخص باحتياجها.', a_hero2: 'من الأرض التي نعرف دروبها،<br>إلى التقنية التي نصنعها بأيدينا.', a_hero_sub: 'ابدأ رحلتك نحو صناعة التقنية المحلية.',
  a_back_home: 'الرجوع إلى الرئيسية', a_email: 'البريد الإلكتروني', a_password: 'كلمة المرور', a_confirm: 'تأكيد كلمة المرور',
  a_name: 'الاسم الكامل', a_show: 'إظهار', a_hide: 'إخفاء', a_remember: 'تذكّرني على هذا الجهاز', a_forgot: 'نسيت كلمة المرور؟',
  a_no_account: 'ما عندك حساب؟', a_have_account: 'عندك حساب؟', a_signin_t: 'أهلًا بعودتك', a_signin_sub: 'سجّل دخولك لتكمل مشاريعك مع حُرّ وتحفظ ملفك وتوصياتك.',
  a_signup_t: 'أنشئ حسابك', a_signup_sub: 'حساب واحد يحفظ ملفك كمؤسس، وتوصياتك، ومشاريعك ومحادثاتك مع حُرّ — خاصة بك وحدك.',
  a_terms: 'أوافق على <a href="#/privacy" target="_blank">الشروط وإشعار الخصوصية</a>', a_pw_rule: '٨ أحرف على الأقل، فيها حروف ورقم.',
  a_forgot_t: 'استعادة كلمة المرور', a_forgot_sub: 'اكتب بريدك، ونجهّز لك رابطًا لمرة واحدة صالحًا لمدة ٣٠ دقيقة.', a_send_link: 'جهّز رابط الاستعادة',
  a_reset_t: 'كلمة مرور جديدة', a_reset_sub: 'اختر كلمة مرور جديدة. بعد الحفظ نسجّل خروجك من كل الأجهزة.', a_save_pw: 'احفظ كلمة المرور',
  a_reset_ok: 'تم تغيير كلمة المرور. سجّل دخولك بكلمة المرور الجديدة.',
  a_outbox: 'خدمة البريد غير مفعّلة على هذا الخادم، فلم يُرسَل أي بريد. إذا كان الحساب موجودًا، كُتب رابط الاستعادة في ملف runtime/outbox.log على الخادم (للعرض المحلي فقط).',
  a_emailed: 'إذا كان الحساب موجودًا، أُرسل رابط الاستعادة إلى بريدك.',
  a_need_t: 'سجّل دخولك للمتابعة', a_need: 'هذه الخطوة تحفظ بياناتك في حسابك. ما راح تضيع خطواتك: نرجعك لنفس المكان بعد الدخول.',
  a_welcome: 'مرحبًا', a_member_since: 'عضو منذ', a_profile_none: 'ما حفظت ملفك كمؤسس بعد.', a_profile_edit: 'عدّل ملفي كمؤسس',
  a_profile_build: 'أكمل ملفي كمؤسس', a_saved_none: 'ما حفظت توصيات بعد. احفظها من صفحة الفرص المقترحة.', a_open: 'افتح', a_delete: 'احذف',
  a_name_save: 'احفظ الاسم', a_pw_change: 'تغيير كلمة المرور', a_pw_current: 'كلمة المرور الحالية', a_pw_new: 'كلمة المرور الجديدة',
  a_pw_changed: 'تم تغيير كلمة المرور، وسجّلنا خروجك من الأجهزة الأخرى.', a_saved_ok: 'تم الحفظ.', a_danger: 'حذف الحساب',
  a_danger_body: 'يحذف حسابك وملفك ومشاريعك ومحادثاتك من هذا الخادم نهائيًا.', a_delete_account: 'احذف حسابي نهائيًا',
  a_save_recs: 'احفظ هذه التوصيات في حسابي', a_recs_saved: 'حُفظت التوصيات في حسابك.', a_profile_synced: 'ملفك محفوظ في حسابك',
  a_projects_moved: 'نقلنا مشاريع هذه الجلسة إلى حسابك.', a_continue: 'تابع', a_stats_projects: 'مشروع', a_stats_saved: 'قائمة توصيات محفوظة',
  a_stats_profile: 'ملف المؤسس', a_ready: 'محفوظ', a_missing: 'غير مكتمل', a_last_login: 'آخر دخول',
  a_private: 'بياناتك خاصة: لا يراها مستخدم آخر، ولا تُستخدم لتدريب أي نموذج.', a_privacy_t: 'الشروط وإشعار الخصوصية',
  e_bad_credentials: 'البريد أو كلمة المرور غير صحيحة.', e_email_taken: 'يوجد حساب بهذا البريد. سجّل دخولك بدلًا من ذلك.',
  e_invalid_email: 'اكتب بريدًا إلكترونيًا صحيحًا.', e_weak_password: 'كلمة المرور ضعيفة: ٨ أحرف على الأقل، فيها حروف ورقم.',
  e_password_mismatch: 'كلمتا المرور غير متطابقتين.', e_terms_required: 'وافق على الشروط وإشعار الخصوصية للمتابعة.',
  e_invalid_name: 'اكتب اسمك الكامل (٢–٨٠ حرفًا).', e_rate_limited: 'محاولات كثيرة. حاول مرة ثانية بعد {m} دقيقة.',
  e_invalid_token: 'رابط الاستعادة غير صالح أو انتهت صلاحيته. اطلب رابطًا جديدًا.', e_hashing_unavailable: 'الخادم غير مهيأ لحفظ كلمات المرور (argon2-cffi غير مثبّت).',
  e_auth_required: 'سجّل دخولك للمتابعة.',
});
Object.assign(I18N.en, {
  w_title_m: 'Leave it to us, {n} — we know best.', w_title_f: 'Leave it to us, {n} — we know best.', w_title: 'Leave it to us, {n} — we know best.', w_title_anon: 'Leave it to us — we know best.',
  w_form_q: 'How should we address you in Arabic?', w_form_m: 'Masculine', w_form_f: 'Feminine', a_address: 'How should we address you (Arabic)?', a_address_none: 'Not set yet', w_sub: 'This is where your journey in building local technology begins.', w_q: 'How would you like to begin?',
  w_idea: 'I have an idea', w_idea_d: 'Analyse your idea and discover how to localise it for the Saudi market.', w_idea_go: 'Start with your idea',
  w_opp: 'Find an opportunity', w_opp_d: 'Discover tech-localisation opportunities that fit your skills and ambition.', w_opp_go: 'Explore opportunities',
  w_later: 'Later — go to my account', w_art: 'Oil painting: from the mud-brick fort and the caravan to the Riyadh skyline and spaces of innovation.',
  a_signin: 'Sign in', a_signup: 'Create account', a_signout: 'Sign out', a_account: 'My account', a_profile: 'My profile',
  a_projects: 'My projects', a_saved: 'Saved recommendations', a_settings: 'Settings', a_menu: 'Account menu',
  a_hero: 'The people of the land know its needs best.', a_hero2: 'From the land whose paths we know,<br>to the technology we build with our own hands.', a_hero_sub: 'Start your journey towards building local technology.',
  a_back_home: 'Back to home', a_email: 'E-mail', a_password: 'Password', a_confirm: 'Confirm password', a_name: 'Full name',
  a_show: 'Show', a_hide: 'Hide', a_remember: 'Remember me on this device', a_forgot: 'Forgot password?', a_no_account: 'No account yet?',
  a_have_account: 'Already have an account?', a_signin_t: 'Welcome back', a_signin_sub: 'Sign in to continue your projects with Hurr and keep your profile and recommendations.',
  a_signup_t: 'Create your account', a_signup_sub: 'One account keeps your founder profile, recommendations, projects and conversations with Hurr — private to you.',
  a_terms: 'I accept the <a href="#/privacy" target="_blank">terms and privacy notice</a>', a_pw_rule: 'At least 8 characters, with letters and a number.',
  a_forgot_t: 'Recover your password', a_forgot_sub: 'Enter your e-mail and we prepare a one-time link valid for 30 minutes.', a_send_link: 'Prepare reset link',
  a_reset_t: 'New password', a_reset_sub: 'Choose a new password. Saving it signs you out on every device.', a_save_pw: 'Save password',
  a_reset_ok: 'Password changed. Sign in with your new password.',
  a_outbox: 'E-mail delivery is not configured on this server, so no e-mail was sent. If the account exists, the reset link was written to runtime/outbox.log on the server (local demo only).',
  a_emailed: 'If an account exists for this e-mail, a reset link has been sent.',
  a_need_t: 'Sign in to continue', a_need: 'This step saves your data to your account. Nothing is lost: we bring you back to the same place after signing in.',
  a_welcome: 'Welcome', a_member_since: 'Member since', a_profile_none: 'You have not saved your founder profile yet.', a_profile_edit: 'Edit my founder profile',
  a_profile_build: 'Complete my founder profile', a_saved_none: 'No saved recommendations yet. Save them from the suggestions page.', a_open: 'Open', a_delete: 'Delete',
  a_name_save: 'Save name', a_pw_change: 'Change password', a_pw_current: 'Current password', a_pw_new: 'New password',
  a_pw_changed: 'Password changed and other devices signed out.', a_saved_ok: 'Saved.', a_danger: 'Delete account',
  a_danger_body: 'Permanently deletes your account, profile, projects and conversations from this server.', a_delete_account: 'Delete my account permanently',
  a_save_recs: 'Save these recommendations to my account', a_recs_saved: 'Recommendations saved to your account.', a_profile_synced: 'Profile saved to your account',
  a_projects_moved: 'This session\'s projects were moved into your account.', a_continue: 'Continue', a_stats_projects: 'projects', a_stats_saved: 'saved recommendation lists',
  a_stats_profile: 'Founder profile', a_ready: 'saved', a_missing: 'incomplete', a_last_login: 'Last sign-in',
  a_private: 'Your data is private: no other user can see it, and it is never used to train a model.', a_privacy_t: 'Terms and privacy notice',
  e_bad_credentials: 'E-mail or password is incorrect.', e_email_taken: 'An account with this e-mail exists. Sign in instead.',
  e_invalid_email: 'Enter a valid e-mail address.', e_weak_password: 'Weak password: at least 8 characters with letters and a number.',
  e_password_mismatch: 'Passwords do not match.', e_terms_required: 'Accept the terms and privacy notice to continue.',
  e_invalid_name: 'Enter your full name (2–80 characters).', e_rate_limited: 'Too many attempts. Try again in {m} min.',
  e_invalid_token: 'This reset link is invalid or expired. Ask for a new one.', e_hashing_unavailable: 'The server cannot store passwords (argon2-cffi not installed).',
  e_auth_required: 'Sign in to continue.',
});

const AUTH = { user: null, ready: false, hasher: null, smtp: false };
Object.assign(api, {
  me: () => request('GET', '/auth/me'),
  login: (email, password, remember) => request('POST', '/auth/login', { email, password, remember }),
  register: b => request('POST', '/auth/register', b),
  logout: () => request('POST', '/auth/logout'),
  forgot: email => request('POST', '/auth/forgot', { email }),
  reset: (token, password, confirm) => request('POST', '/auth/reset', { token, password, confirm }),
  updateName: name => request('PATCH', '/account', { name }),
  setAddressForm: f => request('PATCH', '/account', { address_form: f }),
  changePassword: b => request('POST', '/account/password', b),
  deleteAccount: password => request('POST', '/account/delete', { password }),
  getAccountProfile: () => request('GET', '/account/profile'),
  putAccountProfile: profile => request('PUT', '/account/profile', { profile }),
  savedRecs: () => request('GET', '/account/recommendations'),
  saveRecs: (items, profile) => request('POST', '/account/recommendations', { items, profile }),
  deleteRec: id => request('DELETE', `/account/recommendations/${encodeURIComponent(id)}`),
  conversation: id => request('GET', `/projects/${encodeURIComponent(id)}/conversation`),
});

function authErr(e) {
  const b = (e && e.body) || {};
  if (b.code && I18N.ar['e_' + b.code]) return t('e_' + b.code).replace('{m}', num(Math.ceil((b.retry_after || 60) / 60)));
  return e.message || String(e);
}

async function refreshMe() {
  try { const r = await api.me(); AUTH.user = r.user; AUTH.hasher = r.password_hasher; AUTH.smtp = r.smtp_configured; }
  catch (e) { AUTH.user = null; }
  AUTH.ready = true; renderAcct();
  return AUTH.user;
}

/* The founder profile: the browser draft lets visitors explore; for signed-in users every save also goes to the account. */
const _saveProfileLocal = saveProfile;
saveProfile = function (p) { _saveProfileLocal(p); if (AUTH.user) api.putAccountProfile(p).catch(() => {}); };
async function syncProfileAfterSignIn() {
  try {
    const r = await api.getAccountProfile();
    if (r.profile) _saveProfileLocal({ ...DEFAULT_PROFILE, ...r.profile });
    else if (getProfile()) await api.putAccountProfile(getProfile());
  } catch (e) { /* keep the local draft */ }
}

/* Gate: returns true when signed in; otherwise remembers what the user was doing and opens sign-in. */
function requireAuth(pending) {
  if (AUTH.user) return true;
  try { if (pending) sessionStorage.setItem('abkhas_pending', JSON.stringify(pending)); } catch (e) { /* ignore */ }
  location.hash = '#/login?next=' + encodeURIComponent(location.hash || '#/');
  return false;
}
async function runPending() {
  let p = null;
  try { p = JSON.parse(sessionStorage.getItem('abkhas_pending')); sessionStorage.removeItem('abkhas_pending'); } catch (e) { p = null; }
  if (!p) return null;
  if (p.type === 'create_project') {
    const list = await api.projects();
    let pr = list.projects.find(x => x.code === p.code);
    if (!pr) pr = await api.createProject(p.code, p.profile, p.idea, p.journey);
    return `#/project/${pr.id}/idea/ask`;
  }
  if (p.type === 'save_recs') { await api.saveRecs(p.items, p.profile); return '#/account/saved'; }
  return null;
}
async function afterSignIn(r, next, { isNew = false } = {}) {
  AUTH.user = r.user; renderAcct();
  if (typeof SH === 'object') SH.items = [];        // public-guide conversation does not carry into the account
  await syncProfileAfterSignIn();
  let dest = null;
  try { dest = await runPending(); } catch (e) { dest = null; }
  if (r.projects_moved) toast(t('a_projects_moved'));
  if (!dest && isNew) { location.hash = '#/welcome'; return; }   // first-time welcome, only right after registration
  location.hash = dest || (next && next.startsWith('#/') && !/^#\/(login|register|forgot|reset)/.test(next) ? next : '#/account');
}
async function signOut() {
  try { await api.logout(); } catch (e) { /* the cookie is cleared server-side when possible */ }
  AUTH.user = null;
  if (typeof SH === 'object') SH.items = [];
  try { localStorage.removeItem('platform_profile'); sessionStorage.removeItem('abkhas_pending'); } catch (e) { /* ignore */ }
  if (typeof WS === 'object') Object.keys(WS).forEach(k => delete WS[k]);
  renderAcct(); location.hash = '#/';
}
function toast(msg) {
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg;
  document.body.appendChild(d); setTimeout(() => d.classList.add('in'), 10); setTimeout(() => { d.classList.remove('in'); setTimeout(() => d.remove(), 400); }, 3600);
}

/* ---------------- header: sign in / sign up, or the account menu ---------------- */
function initials(name) { return (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join(''); }
function renderAcct() {
  const box = document.getElementById('acct'); if (!box) return;
  if (!AUTH.ready) { box.innerHTML = ''; return; }
  const next = encodeURIComponent(location.hash || '#/');
  if (!AUTH.user) {
    box.innerHTML = `<a class="acct-link" href="#/login?next=${next}">${t('a_signin')}</a><a class="acct-btn" href="#/register?next=${next}">${t('a_signup')}</a>`;
    return;
  }
  // signed in: one way back into the workspace (the sidebar there holds profile, settings and log out)
  box.innerHTML = `<a class="acct-btn" id="acctWs" href="#/account"><span class="acct-av" aria-hidden="true">${esc(initials(AUTH.user.name))}</span><span class="acct-lbl">${t('pn_workspace')}</span></a>`;
}

/* ---------------- sign-in / sign-up / recovery pages ---------------- */
function hashQuery() { const q = location.hash.split('?')[1] || ''; return Object.fromEntries(new URLSearchParams(q)); }
function pwField(id, label, auto, hint = '') {
  return `<div class="af"><label for="${id}">${label}</label><div class="pw"><input id="${id}" type="password" autocomplete="${auto}" required maxlength="128" ${hint ? `aria-describedby="${id}-h"` : ''}>
    <button type="button" class="pw-toggle" data-for="${id}" aria-pressed="false">${t('a_show')}</button></div>${hint ? `<p class="af-hint" id="${id}-h">${hint}</p>` : ''}</div>`;
}
function authShell(el, inner, { needed = false, hero = 'a_hero' } = {}) {
  el.innerHTML = `<div class="auth">
    <aside class="auth-art" aria-hidden="true"><div class="auth-art-in"><img class="auth-logo" src="assets/brand/logo-abkhas-light.svg" alt="">
      <h2 class="${hero === 'a_hero2' ? 'two-lines' : ''}">${t(hero)}</h2><p>${t('a_hero_sub')}</p></div></aside>
    <section class="auth-main"><a class="auth-home" href="#/">← ${t('a_back_home')}</a>
      <div class="auth-form">${needed ? `<div class="state info" style="margin-bottom:18px"><span class="ic">i</span><div><p><b>${t('a_need_t')}</b></p><p class="small">${t('a_need')}</p></div></div>` : ''}${inner}</div></section></div>`;
  el.querySelectorAll('.pw-toggle').forEach(b => b.onclick = () => {
    const i = el.querySelector('#' + b.dataset.for), show = i.type === 'password';
    i.type = show ? 'text' : 'password'; b.textContent = show ? t('a_hide') : t('a_show'); b.setAttribute('aria-pressed', String(show));
  });
}
function formErr(el, e) { const b = el.querySelector('#a-err'); b.innerHTML = `<div class="state error" role="alert"><span class="ic">!</span><p>${esc(authErr(e))}</p></div>`; }
function busy(btn, on) { btn.disabled = on; btn.classList.toggle('is-busy', on); }

function viewLogin(el) {
  const q = hashQuery();
  if (AUTH.user) { location.hash = q.next || '#/account'; return; }
  let pending = false; try { pending = !!sessionStorage.getItem('abkhas_pending'); } catch (e) { /* ignore */ }
  authShell(el, `<div class="eyebrow">${t('a_signin')}</div><h1>${t('a_signin_t')}</h1><p class="lead">${t('a_signin_sub')}</p>
    <form id="a-form" novalidate><div class="af"><label for="a-email">${t('a_email')}</label><input id="a-email" type="email" autocomplete="email" required class="ltr-input"></div>
      ${pwField('a-pw', t('a_password'), 'current-password')}
      <div class="af-row"><label class="check"><input type="checkbox" id="a-rem"> ${t('a_remember')}</label><a href="#/forgot">${t('a_forgot')}</a></div>
      <div id="a-err"></div><button class="btn big wide" type="submit">${t('a_signin')}</button></form>
    <p class="auth-alt">${t('a_no_account')} <a href="#/register${q.next ? '?next=' + encodeURIComponent(q.next) : ''}">${t('a_signup')}</a></p>`, { needed: pending || !!q.next && /projects|project|account/.test(q.next), hero: 'a_hero2' });
  const f = el.querySelector('#a-form');
  f.onsubmit = async e => {
    e.preventDefault(); const btn = f.querySelector('[type=submit]'); busy(btn, true);
    try { await afterSignIn(await api.login(f['a-email'].value, f['a-pw'].value, f['a-rem'].checked), q.next); }
    catch (err) { formErr(el, err); f['a-pw'].value = ''; f['a-pw'].focus(); }
    busy(btn, false);
  };
  el.querySelector('#a-email').focus();
}

function viewRegister(el) {
  const q = hashQuery();
  if (AUTH.user) { location.hash = q.next || '#/account'; return; }
  authShell(el, `<div class="eyebrow">${t('a_signup')}</div><h1>${t('a_signup_t')}</h1><p class="lead">${t('a_signup_sub')}</p>
    <form id="a-form" novalidate><div class="af"><label for="a-name">${t('a_name')}</label><input id="a-name" type="text" autocomplete="name" required maxlength="80"></div>
      <div class="af"><label for="a-email">${t('a_email')}</label><input id="a-email" type="email" autocomplete="email" required class="ltr-input"></div>
      ${pwField('a-pw', t('a_password'), 'new-password', t('a_pw_rule'))}${pwField('a-pw2', t('a_confirm'), 'new-password')}
      <label class="check"><input type="checkbox" id="a-terms"> <span>${t('a_terms')}</span></label>
      <div id="a-err"></div><button class="btn big wide" type="submit">${t('a_signup')}</button></form>
    <p class="auth-alt">${t('a_have_account')} <a href="#/login${q.next ? '?next=' + encodeURIComponent(q.next) : ''}">${t('a_signin')}</a></p>
    <p class="small muted auth-note">${t('a_private')}</p>`, { hero: 'a_hero2' });
  const f = el.querySelector('#a-form');
  f.onsubmit = async e => {
    e.preventDefault(); const btn = f.querySelector('[type=submit]');
    if (f['a-pw'].value !== f['a-pw2'].value) { formErr(el, { body: { code: 'password_mismatch' } }); return; }
    busy(btn, true);
    try { await afterSignIn(await api.register({ name: f['a-name'].value, email: f['a-email'].value, password: f['a-pw'].value, confirm: f['a-pw2'].value, accept_terms: f['a-terms'].checked }), q.next, { isNew: true }); }
    catch (err) { formErr(el, err); }
    busy(btn, false);
  };
  el.querySelector('#a-name').focus();
}

function viewForgot(el) {
  authShell(el, `<div class="eyebrow">${t('a_forgot')}</div><h1>${t('a_forgot_t')}</h1><p class="lead">${t('a_forgot_sub')}</p>
    <form id="a-form" novalidate><div class="af"><label for="a-email">${t('a_email')}</label><input id="a-email" type="email" autocomplete="email" required class="ltr-input"></div>
      <div id="a-err"></div><button class="btn big wide" type="submit">${t('a_send_link')}</button></form>
    <p class="auth-alt"><a href="#/login">${t('a_signin')}</a></p>`);
  const f = el.querySelector('#a-form');
  f.onsubmit = async e => {
    e.preventDefault(); const btn = f.querySelector('[type=submit]'); busy(btn, true);
    try {
      const r = await api.forgot(f['a-email'].value);
      el.querySelector('#a-err').innerHTML = `<div class="state ${r.delivery === 'email' ? 'info' : 'warn'}" role="status"><span class="ic">${r.delivery === 'email' ? '✓' : '!'}</span><p>${t(r.delivery === 'email' ? 'a_emailed' : 'a_outbox')}</p></div>`;
    } catch (err) { formErr(el, err); }
    busy(btn, false);
  };
}

function viewReset(el, token) {
  authShell(el, `<div class="eyebrow">${t('a_forgot_t')}</div><h1>${t('a_reset_t')}</h1><p class="lead">${t('a_reset_sub')}</p>
    <form id="a-form" novalidate>${pwField('a-pw', t('a_pw_new'), 'new-password', t('a_pw_rule'))}${pwField('a-pw2', t('a_confirm'), 'new-password')}
      <div id="a-err"></div><button class="btn big wide" type="submit">${t('a_save_pw')}</button></form>`);
  const f = el.querySelector('#a-form');
  f.onsubmit = async e => {
    e.preventDefault(); const btn = f.querySelector('[type=submit]'); busy(btn, true);
    try { await api.reset(token, f['a-pw'].value, f['a-pw2'].value); AUTH.user = null; renderAcct(); toast(t('a_reset_ok')); location.hash = '#/login'; }
    catch (err) { formErr(el, err); }
    busy(btn, false);
  };
}

function viewPrivacy(el) {
  el.innerHTML = `${pageHead({ eyebrow: t('a_account'), title: t('a_privacy_t'), lead: L('ما نحفظه عنك، وأين، ولماذا — بلغة واضحة.', 'What we store about you, where, and why — in plain words.') })}
    ${chapter(1, L('ما نحفظه', 'What we store'), `<ul class="reasons"><li>${L('اسمك وبريدك الإلكتروني، وكلمة مرورك مشفّرة بخوارزمية Argon2id (لا نحفظها كنص أبدًا).', 'Your name and e-mail, and your password hashed with Argon2id (never stored as text).')}</li>
      <li>${L('ملفك كمؤسس، والتوصيات التي تحفظها، ومشاريعك، ومحادثاتك مع حُرّ داخل كل مشروع.', 'Your founder profile, the recommendations you save, your projects and your conversations with Hurr inside each project.')}</li></ul>`)}
    ${chapter(2, L('أين ولماذا', 'Where and why'), `<ul class="reasons"><li>${L('تُحفظ في قاعدة بيانات على خادم هذه المنصة فقط، ولا يطّلع عليها مستخدم آخر.', 'They are stored only in this platform server\'s database; no other user can see them.')}</li>
      <li>${L('لا تُرسل إلى قاعدة المعرفة العامة ولا تُستخدم لتدريب أي نموذج. شاهين لا يرى مشاريعك.', 'They are not sent to the public knowledge base or used to train any model. Shaheen cannot see your projects.')}</li>
      <li>${L('نتائج المنصة مؤشرات بحثية مبنية على بيانات المشروع — وليست دراسة جدوى أو توصية استثمارية.', 'Platform results are research indicators built on the project data — not a feasibility study or investment advice.')}</li></ul>`)}
    ${chapter(3, L('تحكّمك', 'Your control'), `<p>${L('تقدر تعدّل اسمك وكلمة مرورك، أو تحذف حسابك وكل بياناته نهائيًا من صفحة الإعدادات.', 'You can change your name and password, or permanently delete your account and all its data from Settings.')}</p>`)}`;
}

/* ---------------- personal account ---------------- */
function accountShell(el, tab, body) {
  const heads = { profile: [t('ws_group_acc'), t('ws_profile'), t('ws_profile_lead')], settings: [t('ws_group_acc'), t('ws_settings'), t('ws_settings_lead')],
    saved: [t('ws_market'), t('ws_saved_t'), ''] };
  const [eb, title, lead] = heads[tab] || heads.profile;
  el.innerHTML = `<div class="ws-page">${wsHead(eb, title, lead)}
    <div class="acct-body ws-acct" id="acBody">${body || loadingBox()}</div></div>`;
  return el.querySelector('#acBody');
}
function profileSummary(p) {
  const row = (label, xs) => `<div class="ps-row"><span>${label}</span><div class="tags">${xs.length ? xs.map(x => `<span class="badge outline">${esc(x)}</span>`).join(' ') : `<span class="muted">${t('none')}</span>`}</div></div>`;
  return `<div class="ps">${row(t('skills'), (p.skills || []).map(skillName))}${row(t('team_skills'), (p.team_skills || []).map(skillName))}
    ${row(t('experience'), (p.experience || []).map(catName))}${row(t('interests'), (p.interests || []).map(catName))}
    ${glance([{ value: `${num(p.capital_sar)} <small>${t('sar')}</small>`, text: t('capital') }, { value: num(p.hours_per_week), text: t('hours') }, { value: num(p.team_size || 1), text: L('أفراد الفريق', 'Team size') }])}</div>`;
}
async function viewAccount(el, tab = '') {
  const box = accountShell(el, tab);
  try {
    await loadRef();
    if (tab === '' || !['profile', 'saved', 'settings'].includes(tab)) { location.replace('#/account'); return; }
    if (tab === 'profile') {
      const pf = await api.getAccountProfile();
      box.innerHTML = `${pf.profile ? `<p class="note">${t('a_profile_synced')} · <span class="ltr">${esc(String(pf.updated_at).slice(0, 16).replace('T', ' '))}</span></p>${profileSummary(pf.profile)}`
          : `<p class="muted">${t('a_profile_none')}</p>`}
        <div class="actions"><a class="btn" href="#/profile">${pf.profile ? t('a_profile_edit') : t('a_profile_build')}</a></div>`;
    } else if (tab === 'saved') {
      const sv = await api.savedRecs();
      box.innerHTML = `${sv.saved.length ? sv.saved.map(s => `<article class="saved-list"><div class="sl-head"><span class="ltr small muted">${esc(String(s.created_at).slice(0, 16).replace('T', ' '))}</span>
          <button class="btn ghost small" data-del="${esc(s.id)}">${t('a_delete')}</button></div>
          <ol class="proj-list">${s.items.map((it, i) => `<li><a class="proj-row" href="#/opportunity/${esc(it.category_code)}"><span class="pr-n">${num(i + 1)}</span>
            <span class="pr-main"><b>${esc(LANG === 'ar' ? it.category_name : (it.category_name_en || it.category_name))}</b><span class="tags">${it.evidence_level ? evLabel(it.evidence_level) : ''}
            ${it.localization_opportunity_score != null ? `<span class="small muted">${L('جاذبية الفرصة', 'Opportunity appeal')} ${num(it.localization_opportunity_score)}/100</span>` : ''}</span></span>
            <span class="link-cta">${t('a_open')} ←</span></a></li>`).join('')}</ol></article>`).join('') : `<div class="state empty"><span class="ic">∅</span><p>${t('a_saved_none')}</p></div>`}`;
      box.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => { await api.deleteRec(b.dataset.del); viewAccount(el, 'saved'); });
    } else if (tab === 'settings') {
      box.innerHTML = `<form class="acct-form" id="f-name"><div class="af"><label for="s-name">${t('a_name')}</label><input id="s-name" type="text" maxlength="80" value="${esc(AUTH.user.name)}" autocomplete="name"></div>
          <div class="af"><label for="s-form">${t('a_address')}</label><select id="s-form"><option value="" ${AUTH.user.address_form ? '' : 'selected'} disabled>${t('a_address_none')}</option>
            <option value="m" ${AUTH.user.address_form === 'm' ? 'selected' : ''}>${t('w_form_m')}</option><option value="f" ${AUTH.user.address_form === 'f' ? 'selected' : ''}>${t('w_form_f')}</option></select></div>
          <div class="out"></div><button class="btn" type="submit">${t('a_name_save')}</button></form>
        <form class="acct-form" id="f-pw"><h3>${t('a_pw_change')}</h3>${pwField('s-cur', t('a_pw_current'), 'current-password')}${pwField('s-new', t('a_pw_new'), 'new-password', t('a_pw_rule'))}${pwField('s-new2', t('a_confirm'), 'new-password')}
          <div class="out"></div><button class="btn" type="submit">${t('a_save_pw')}</button></form>
        <form class="acct-form danger" id="f-del"><h3>${t('a_danger')}</h3><p class="small">${t('a_danger_body')}</p>${pwField('s-delpw', t('a_password'), 'current-password')}
          <div class="out"></div><button class="btn burgundy" type="submit">${t('a_delete_account')}</button></form>`;
      box.querySelectorAll('.pw-toggle').forEach(b => b.onclick = () => { const i = box.querySelector('#' + b.dataset.for), s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.textContent = s ? t('a_hide') : t('a_show'); });
      const out = (f, ok, e) => { f.querySelector('.out').innerHTML = ok ? `<div class="state info" role="status"><span class="ic">✓</span><p>${esc(ok)}</p></div>` : `<div class="state error" role="alert"><span class="ic">!</span><p>${esc(authErr(e))}</p></div>`; };
      box.querySelector('#f-name').onsubmit = async e => { e.preventDefault(); const f = e.target; try { let r = await api.updateName(f['s-name'].value); if (f['s-form'].value && f['s-form'].value !== r.user.address_form) r = await api.setAddressForm(f['s-form'].value); AUTH.user = r.user; renderAcct(); out(f, t('a_saved_ok')); } catch (err) { out(f, null, err); } };
      box.querySelector('#f-pw').onsubmit = async e => { e.preventDefault(); const f = e.target; try { await api.changePassword({ current: f['s-cur'].value, password: f['s-new'].value, confirm: f['s-new2'].value }); f.reset(); out(f, t('a_pw_changed')); } catch (err) { out(f, null, err); } };
      box.querySelector('#f-del').onsubmit = async e => {
        e.preventDefault(); const f = e.target;
        if (!window.confirm(t('a_danger_body'))) return;
        try { await api.deleteAccount(f['s-delpw'].value); AUTH.user = null; try { localStorage.removeItem('platform_profile'); } catch (x) { /* ignore */ } renderAcct(); location.hash = '#/'; }
        catch (err) { out(f, null, err); }
      };
    }
  } catch (e) { box.innerHTML = errorBox(e); }
}


/* ---------- post-registration welcome (#/welcome) ---------- */
function firstName(name) { return String(name || '').trim().split(/\s+/)[0] || ''; }
function viewWelcome(el) {
  const fn = AUTH.user ? firstName(AUTH.user.name) : '';
  const form = AUTH.user && ['m', 'f'].includes(AUTH.user.address_form) ? AUTH.user.address_form : '';
  const key = form ? 'w_title_' + form : 'w_title';
  const title = fn ? esc(t(key)).replace('{n}', `<em>${esc(fn)}</em>`) : esc(t('w_title_anon'));
  const ask = AUTH.user && !form ? `<div class="welcome-form" role="group" aria-label="${esc(t('w_form_q'))}"><span>${esc(t('w_form_q'))}</span>
      <button type="button" data-form="m">${esc(t('w_form_m'))}</button><button type="button" data-form="f">${esc(t('w_form_f'))}</button></div>` : '';
  el.innerHTML = `<section class="welcome" aria-labelledby="w-h">
    <div class="welcome-bg" role="img" aria-label="${esc(t('w_art'))}"></div><div class="welcome-shade"></div>
    <div class="welcome-head">
      <div class="hero-over">A B K H A S</div>
      <h1 id="w-h">${title}</h1>
      <p class="welcome-sub">${esc(t('w_sub'))}</p>
      ${ask}
    </div>
    <div class="welcome-paths">
      <p class="welcome-q">${esc(t('w_q'))}</p>
      <div class="welcome-row">
        <a class="welcome-path" href="#/idea" id="w-idea"><h2>${esc(t('w_idea'))} <span class="arw" aria-hidden="true">←</span></h2>
          <p>${esc(t('w_idea_d'))}</p><span class="go">${esc(t('w_idea_go'))}</span></a>
        <a class="welcome-path" href="#/discover" id="w-opp"><h2>${esc(t('w_opp'))} <span class="arw" aria-hidden="true">←</span></h2>
          <p>${esc(t('w_opp_d'))}</p><span class="go">${esc(t('w_opp_go'))}</span></a>
      </div>
      ${AUTH.user ? `<a class="welcome-later" href="#/account">${esc(t('w_later'))}</a>` : ''}
    </div>
  </section>`;
  el.querySelectorAll('.welcome-form [data-form]').forEach(b => b.onclick = async () => {
    el.querySelectorAll('.welcome-form button').forEach(x => { x.disabled = true; });
    try { const r = await api.setAddressForm(b.dataset.form); AUTH.user = r.user; viewWelcome(el); }
    catch (err) { el.querySelectorAll('.welcome-form button').forEach(x => { x.disabled = false; }); toast(authErr(err)); }
  });
}
