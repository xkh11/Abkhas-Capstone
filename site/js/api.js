/* =========================================================
   Service layer: Supabase (auth + database) and Flask (AI).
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
  const hasAuthConfig = Boolean(CONFIG.SUPABASE_URL || CONFIG.SUPABASE_ANON_KEY);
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
    async logout() { if (sb) await sb.auth.signOut(); store.remove("user"); }
  };

  /* ---------- Database (profiles, ideas, saved, progress) ---------- */
  let projectAccountId;

  async function projectOwner() {
    const id = AuthService.current()?.id;
    if (!id || (projectAccountId && projectAccountId !== id)) throw Object.assign(new Error("Project account changed"), { code: "PROJECT_SESSION" });
    projectAccountId = id;
    if (sb) {
      let timer;
      const session = await Promise.race([
        sb.auth.getSession(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(Object.assign(new Error("Project session timed out"), { code: "PROJECT_SESSION" })), 3500);
        })
      ]).finally(() => clearTimeout(timer));
      const { data, error } = session;
      if (error || data?.session?.user?.id !== id || AuthService.current()?.id !== id) {
        throw Object.assign(new Error("Project session expired or changed"), { code: "PROJECT_SESSION" });
      }
    } else if (hasAuthConfig || !id.startsWith("local-")) {
      throw Object.assign(new Error("Project database unavailable"), { code: "PROJECT_CONFIG" });
    }
    return id;
  }

  async function projectProgress(ideaId, key, value) {
    const userId = await projectOwner();
    if (sb) {
      const { error } = await sb.from("project_progress").upsert(
        { user_id: userId, idea_id: ideaId, key, value },
        { onConflict: "user_id,idea_id,key" }
      );
      if (error) throw error;
      return;
    }
    const storageKey = "project_progress:" + JSON.stringify([userId, ideaId]);
    store.set(storageKey, { ...store.get(storageKey, {}), [key]: value });
  }

  const DB = {
    async getProfile() { return store.get("profile", null); },
    async saveProfile(profile) {
      store.set("profile", profile);
      if (sb) await sb.from("founders").upsert({ ...profile, user_id: AuthService.current()?.id });
      return profile;
    },
    async listIdeas() {
      const userId = await projectOwner();
      if (!sb) {
        return store.get("ideas:" + userId, []).map(idea => ({
          ...idea, lastSection: store.get("project_progress:" + JSON.stringify([userId, idea.id]), {}).section
        }));
      }
      const { data, error } = await sb.from("abkhas_projects")
        .select("id,data,project_progress(key,value)")
        .eq("user_id", userId)
        .eq("project_progress.key", "section")
        .abortSignal(AbortSignal.timeout(4500));
      if (error) throw error;
      return data.map(row => ({ ...row.data, id: row.id, lastSection: row.project_progress[0]?.value }));
    },
    async saveIdea(idea, { requireRemote = false } = {}) {
      const userId = await projectOwner();
      if (requireRemote && !sb) {
        throw Object.assign(new Error("Project database unavailable"), { code: "PROJECT_CONFIG" });
      }
      const { id, lastSection, ...data } = idea;
      if (sb) {
        const { error } = await sb.from("abkhas_projects").upsert(
          { user_id: userId, id, data }, { onConflict: "user_id,id" }
        ).select("id").single().abortSignal(AbortSignal.timeout(8000));
        if (error) throw error;
        return idea;
      }
      const key = "ideas:" + userId;
      const ideas = store.get(key, []);
      const i = ideas.findIndex(x => x.id === idea.id);
      if (i >= 0) ideas[i] = idea; else ideas.unshift(idea);
      store.set(key, ideas);
      return idea;
    },
    async deleteIdea(id) {
      const userId = await projectOwner();
      if (sb) {
        const { error } = await sb.from("abkhas_projects").delete().eq("user_id", userId).eq("id", id);
        if (error) throw error;
        return;
      }
      const key = "ideas:" + userId;
      store.set(key, store.get(key, []).filter(idea => idea.id !== id));
      store.remove("project_progress:" + JSON.stringify([userId, id]));
    },
    async listSaved() { return store.get("saved", []); },
    async toggleSaved(code) {
      const saved = store.get("saved", []);
      const next = saved.includes(code) ? saved.filter(c => c !== code) : [...saved, code];
      store.set("saved", next); return next;
    },
    async getChecklist(name, ideaId) {
      const userId = await projectOwner();
      if (!ideaId) return store.get("check_" + name + ":" + userId, {});
      const prefix = name + ":";
      let rows;
      if (sb) {
        const { data, error } = await sb.from("project_progress").select("key,value")
          .eq("user_id", userId).eq("idea_id", ideaId).like("key", prefix + "%");
        if (error) throw error;
        rows = data.map(({ key, value }) => [key, value]);
      } else {
        rows = Object.entries(store.get("project_progress:" + JSON.stringify([userId, ideaId]), {}));
      }
      return Object.fromEntries(rows.filter(([key]) => key.startsWith(prefix))
        .map(([key, value]) => [key.slice(prefix.length), value]));
    },
    async setChecklist(name, step, checked, ideaId) {
      if (ideaId) return projectProgress(ideaId, name + ":" + step, checked);
      const key = "check_" + name + ":" + await projectOwner();
      store.set(key, { ...store.get(key, {}), [step]: checked });
    },
    async setProjectSection(id, section) { return projectProgress(id, "section", section); },
    async clearAll() {
      ["profile", "ideas", "saved", "check_req", "check_road", "chat", "chat_cid"].forEach(k => store.remove(k));
      try { Object.keys(localStorage).filter(k => k.startsWith("abkhas_chat_hur_")).forEach(k => localStorage.removeItem(k)); } catch (e) { /* storage unavailable */ }
    }
  };

  /* ---------- Flask AI backend ---------- */
  const apiBase = () => CONFIG.API_BASE_URL || (/^https?:$/.test(location.protocol) ? location.origin : "");
  async function call(path, body, opts = {}) {
    const base = apiBase();
    if (!base) return { connected: false };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort("timeout"), opts.timeout || 30000);
    if (opts.signal) opts.signal.addEventListener("abort", () => ctrl.abort("user"));
    try {
      const res = await fetch(base + path, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json" },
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
