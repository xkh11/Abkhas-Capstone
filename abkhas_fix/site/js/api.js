/* =========================================================
   Service layer: Supabase (login) and the Abkhas server (AI + each user's data).
   Until real keys/URLs are set, everything runs in DEMO mode
   and stores data in this browser only. No AI result is ever
   faked: endpoints return { connected: false } when the backend
   is missing, and the UI says so.
   ========================================================= */
window.CONFIG = Object.assign({
  SUPABASE_URL: "",        // public URL, served by the backend from its environment through /config.js
  SUPABASE_ANON_KEY: "",   // public anon key only — never the service role key
  API_BASE_URL: ""         // leave empty when backend/main.py serves this site (same origin)
}, window.ABKHAS_CONFIG || {});

(function () {
  const isLive = () => Boolean(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY && window.supabase);
  let sb = null;
  if (isLive()) sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);

  let recoveryUserId;
  let showPasswordRecovery;
  if (sb && document.getElementById("resetUpdateForm")) {
    sb.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" && session?.user) {
        recoveryUserId = session.user.id;
        showPasswordRecovery?.();
      } else if (event === "SIGNED_OUT" || (session && session.user.id !== recoveryUserId)) {
        recoveryUserId = undefined;
      }
    });
  }

  /* ---------- safe local storage ---------- */
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem("abkhas_" + key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, value) { try { localStorage.setItem("abkhas_" + key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ } },
    remove(key) { try { localStorage.removeItem("abkhas_" + key); } catch (e) { /* ignore */ } }
  };

  function demoEmailRegistered(email) {
    const current = store.get("user", null);
    return store.get("registeredEmails", []).includes(email) ||
      Boolean(current?.id?.startsWith("local-") && current.firstName && current.email.toLowerCase() === email);
  }

  /* ---------- Auth ---------- */
  const AuthService = {
    mode: () => (isLive() ? "live" : "demo"),
    current() { return store.get("user", null); },
    async registrationEmailAvailable(email) {
      const normalized = email.toLowerCase();
      if (!sb) return !demoEmailRegistered(normalized);
      const result = await call("/api/auth/email-availability", { email: normalized }, { timeout: 8500 });
      return typeof result.data?.available === "boolean" ? result.data.available : null;
    },
    async register({ firstName, lastName, email, password, gender, type }) {
      const profile = { name: firstName + " " + lastName, firstName, lastName, gender, type };
      if (sb) {
        const { data, error } = await sb.auth.signUp({ email, password, options: { data: profile } });
        if (["user_already_exists", "email_exists"].includes(error?.code) || data?.user?.identities?.length === 0) {
          return { emailInUse: true };
        }
        if (error) throw error;
        if (data.session) store.set("user", { id: data.user.id, email, ...profile });
        return { requiresEmailConfirmation: !data.session };
      }
      const normalized = email.toLowerCase();
      if (demoEmailRegistered(normalized)) return { emailInUse: true };
      const user = { id: "local-" + Date.now(), email, ...profile };
      store.set("registeredEmails", [...store.get("registeredEmails", []), normalized]);
      store.set("user", user);
      return { requiresEmailConfirmation: false };
    },
    async login({ email, password }) {
      if (sb) {
        const { data, error } = await sb.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const meta = data.user.user_metadata || {};
        store.set("user", { id: data.user.id, name: meta.name || email, email, type: meta.type || "founder",
          firstName: meta.firstName, lastName: meta.lastName, gender: meta.gender });
        return data.user;
      }
      const existing = store.get("user", null);
      const user = existing && existing.email === email ? existing : { id: "local-" + Date.now(), name: email.split("@")[0], email, type: "founder" };
      store.set("user", user);
      return user;
    },
    async changePassword(currentPassword, newPassword) {
      if (!sb || newPassword.length < 8) return false;
      const { data: { user }, error: userError } = await sb.auth.getUser();
      if (userError || !user?.email) return false;
      const { error: verificationError } = await sb.auth.signInWithPassword({
        email: user.email, password: currentPassword
      });
      if (verificationError) return false;
      const { error } = await sb.auth.updateUser({ password: newPassword });
      return !error;
    },
    async resetPassword(email, redirectTo) {
      if (!sb) return false;
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
      return true;
    },
    onPasswordRecovery(callback) {
      showPasswordRecovery = callback;
      if (recoveryUserId) callback();
    },
    async updateRecoveredPassword(password) {
      if (!sb || !recoveryUserId) return false;
      const { data } = await sb.auth.getUser();
      if (!recoveryUserId || data.user?.id !== recoveryUserId) return false;
      const { error } = await sb.auth.updateUser({ password });
      if (error) throw error;
      recoveryUserId = undefined;
      store.remove("user");
      await sb.auth.signOut({ scope: "local" });
      return true;
    },
    async logout() {
      if (sb) await sb.auth.signOut();
      store.remove("user");
      // live login on a shared computer: the next person must not see this account's projects (they stay on the server)
      if (sb && serverUserData) ["ideas", "saved", "profile"].forEach(k => store.remove(k));
      serverUserData = null;
    }
  };

  /* ---------- Database (profiles, ideas, saved, progress) ----------
     Logged in (Supabase) and the server has 002_user_data.sql: projects and saved categories live on the
     server (/api/me/*), and this browser keeps a copy so pages still open offline. Guests: this browser only.
     The site never writes Supabase tables directly; the server checks the login token first. */
  let serverUserData = null;   // null = not asked yet
  async function userDataOn() {
    if (!sb || !AuthService.current()) return false;
    if (serverUserData === null) {
      const h = await call("/api/health", null, { timeout: 5000 });
      serverUserData = Boolean(h.connected && h.data && h.data.user_data);
    }
    return serverUserData;
  }
  const DB = {
    async getProfile() { return store.get("profile", null); },
    async saveProfile(profile) { store.set("profile", profile); return profile; },
    async listIdeas() {
      const local = store.get("ideas", []);
      if (!(await userDataOn())) return local;
      const r = await call("/api/me/ideas", null, { timeout: 8000 });
      if (!r.connected || !r.data || !Array.isArray(r.data.ideas)) return local;
      const remote = r.data.ideas;
      // first login on this browser: upload projects that were made here as a guest
      const missing = local.filter(x => x && x.id && !remote.some(y => y.id === x.id));
      for (const idea of missing) await call("/api/me/ideas/" + encodeURIComponent(idea.id), idea, { method: "PUT" });
      const all = [...missing, ...remote];
      store.set("ideas", all);
      return all;
    },
    async saveIdea(idea) {
      const ideas = store.get("ideas", []);
      const i = ideas.findIndex(x => x.id === idea.id);
      if (i >= 0) ideas[i] = idea; else ideas.unshift(idea);
      store.set("ideas", ideas);
      if (await userDataOn()) await call("/api/me/ideas/" + encodeURIComponent(idea.id), idea, { method: "PUT" });
      return idea;
    },
    async deleteIdea(id) {
      store.set("ideas", store.get("ideas", []).filter(x => x.id !== id));
      if (await userDataOn()) await call("/api/me/ideas/" + encodeURIComponent(id), null, { method: "DELETE" });
    },
    async listSaved() {
      const local = store.get("saved", []);
      if (!(await userDataOn())) return local;
      const r = await call("/api/me/saved", null, { timeout: 5000 });
      if (!r.connected || !r.data || !Array.isArray(r.data.codes)) return local;
      const merged = [...new Set([...r.data.codes, ...local])];
      if (merged.length !== r.data.codes.length) await call("/api/me/saved", { codes: merged }, { method: "PUT" });
      store.set("saved", merged);
      return merged;
    },
    async toggleSaved(code) {
      const saved = store.get("saved", []);
      const next = saved.includes(code) ? saved.filter(c => c !== code) : [...saved, code];
      store.set("saved", next);
      if (await userDataOn()) await call("/api/me/saved", { codes: next }, { method: "PUT" });
      return next;
    },
    async getChecklist(name) { return store.get("check_" + name, {}); },
    async setChecklist(name, value) { store.set("check_" + name, value); },
    async clearAll() {
      ["profile", "ideas", "saved", "check_req", "check_road", "chat", "chat_cid"].forEach(k => store.remove(k));
      try { Object.keys(localStorage).filter(k => k.startsWith("abkhas_chat_hur_")).forEach(k => localStorage.removeItem(k)); } catch (e) { /* storage unavailable */ }
    }
  };

  /* ---------- Flask AI backend ---------- */
  async function authHeader() {
    if (!sb) return {};
    try {
      const { data } = await sb.auth.getSession();
      const tok = data && data.session && data.session.access_token;
      return tok ? { Authorization: "Bearer " + tok } : {};
    } catch (e) { return {}; }
  }
  const apiBase = () => CONFIG.API_BASE_URL || (/^https?:$/.test(location.protocol) ? location.origin : "");
  async function call(path, body, opts = {}) {
    const base = apiBase();
    if (!base) return { connected: false };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort("timeout"), opts.timeout || 30000);
    if (opts.signal) opts.signal.addEventListener("abort", () => ctrl.abort("user"));
    try {
      const res = await fetch(base + path, {
        method: opts.method || (body ? "POST" : "GET"),
        headers: { "Content-Type": "application/json", ...(await authHeader()) },
        body: body ? JSON.stringify(body) : undefined,
        signal: ctrl.signal
      });
      if (res.status === 404 || res.status === 405 || res.status === 501) return { connected: false };   // static hosting: no backend here
      const data = await res.json().catch(() => null);
      if (data && typeof data.answer === "string" && (data.answer || data.status)) {
        if (!data.answer && data.status) data.answer = "";                // e.g. {status:"unavailable"} with 503
        return { connected: true, data };
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      return { connected: true, data };
    } catch (e) {
      if (opts.signal && opts.signal.aborted) return { connected: false, aborted: true };
      return { connected: false, error: e.name === "AbortError" ? "timeout" : e.message };
    } finally { clearTimeout(timer); }
  }
  const API = {
    /* POST /api/analyze  -> { priority, gap, pain, demand, regulatory, shap, recommendation } */
    analyzeIdea: idea => call("/api/analyze", idea),
    /* POST /api/classify -> { category, confidence } */
    classifyIdea: text => call("/api/classify", { text }),
    /* POST /api/assistant {question, lang, role: "shaheen"|"hur", context} -> { answer, status, sources: [{id, title, url, authority}] }
       context carries only non-private project fields (category code, stage). Generation on CPU can take minutes, hence the long timeout. */
    ask: (question, lang, context, role = "shaheen", signal, conversationId) => call("/api/assistant", { question, lang, role, context: context || {}, conversation_id: conversationId || null }, { signal, timeout: 120000 }),
    /* GET /api/health -> { ok, rag_loaded } */
    health: () => call("/api/health", null, { timeout: 5000 }),
    /* GET /api/categories -> final model scores per category */
    categoryScores: () => call("/api/categories", null, { timeout: 5000 })
  };

  window.Store = store;
  window.AuthService = AuthService;
  window.DB = DB;
  window.API = API;
})();
