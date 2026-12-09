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
    async logout() { if (sb) await sb.auth.signOut(); store.remove("user"); },
    async updateGender(gender) {
      const user = store.get("user", null);
      if (!user || !["male", "female"].includes(gender)) return false;
      if (sb) {
        const { error } = await sb.auth.updateUser({ data: { gender } });
        if (error) throw error;
      }
      store.set("user", { ...user, gender });
      return true;
    },
    /* Deletes the account with its projects, progress and founder profile (supabase/004_founder_profile_and_account.sql) */
    async deleteAccount() {
      const user = store.get("user", null);
      if (!user) return false;
      if (sb) {
        const { error } = await sb.rpc("delete_my_account");
        if (error) throw error;
        await sb.auth.signOut({ scope: "local" }).catch(() => {});
      }
      // this browser's copies too: the account's projects, chats and profile; display preferences stay
      try {
        Object.keys(localStorage)
          .filter(key => key.startsWith("abkhas_") && !["abkhas_fontSize", "abkhas_widerSpacing"].includes(key))
          .forEach(key => localStorage.removeItem(key));
      } catch (e) { /* storage unavailable */ }
      return true;
    }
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
      const { error } = await sb.from("project_steps").upsert(
        { project_id: ideaId, user_id: userId, key, value },
        { onConflict: "project_id,key" }
      );
      if (error) throw error;
      return;
    }
    const storageKey = "project_progress:" + JSON.stringify([userId, ideaId]);
    store.set(storageKey, { ...store.get(storageKey, {}), [key]: value });
  }

  /* public.projects has one column per project field (supabase/003_projects_table.sql);
     the pages keep using the same project object, converted here in both directions. */
  const PROJECT_COLUMNS = "id,name,description,problem,category,customers,features,capital,weekly_hours,city," +
    "tech_skills,business_skills,timeline,stage,risk,status,interview,analysis,improvement,score,score_source,created_at,updated_at";
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const number = value => (value === null || value === undefined || value === "" || !Number.isFinite(Number(value)) ? null : Number(value));
  const list = value => (Array.isArray(value) ? value : value ? [value] : []);

  function projectRow(idea, userId) {
    const d = idea.details || {};
    return {
      id: idea.id, user_id: userId,
      name: idea.name ?? null, description: idea.desc ?? null, problem: idea.problem ?? null,
      category: idea.category ?? null, customers: list(idea.customers), features: idea.features ?? null,
      capital: number(d.capital), weekly_hours: number(d.hours), city: d.city ?? null,
      tech_skills: list(d.tech), business_skills: list(d.biz),
      timeline: d.timeline ?? null, stage: d.stage ?? null, risk: d.risk ?? null,
      status: idea.status || "in_progress", interview: idea.intake ?? null, analysis: idea.analysis ?? null,
      improvement: idea.improvement ?? null,
      score: number(idea.score), score_source: idea.scoreSource ?? null
    };
  }

  function projectFromRow(row) {
    const details = Object.fromEntries(Object.entries({
      capital: row.capital === null ? null : String(row.capital), hours: row.weekly_hours === null ? null : String(row.weekly_hours),
      city: row.city, tech: row.tech_skills, biz: row.business_skills, timeline: row.timeline, stage: row.stage, risk: row.risk
    }).filter(([, value]) => value !== null && !(Array.isArray(value) && !value.length)));
    const idea = {
      id: row.id, date: row.created_at, updated: row.updated_at, status: row.status,
      name: row.name, desc: row.description, problem: row.problem, category: row.category,
      customers: row.customers || [], features: row.features, details,
      lastSection: row.project_steps?.[0]?.value
    };
    if (row.interview) idea.intake = row.interview;
    if (row.analysis) idea.analysis = row.analysis;
    if (row.improvement) idea.improvement = row.improvement;
    if (row.score !== null) idea.score = Number(row.score);
    if (row.score_source) idea.scoreSource = row.score_source;
    return idea;
  }

  const DB = {
    /* founder profile: { skills, experience, interests, capital, hours } — public.founder_profiles */
    async getProfile() {
      const userId = await projectOwner();
      if (!sb) return store.get("profile:" + userId, null);
      const { data, error } = await sb.from("founder_profiles")
        .select("skills,experience,interests,capital,weekly_hours,updated_at")
        .eq("user_id", userId).abortSignal(AbortSignal.timeout(4500)).maybeSingle();
      if (error) throw error;
      return data && { skills: data.skills, experience: data.experience, interests: data.interests,
        capital: data.capital === null ? null : Number(data.capital), hours: data.weekly_hours, updated: data.updated_at };
    },
    async saveProfile(profile) {
      const userId = await projectOwner();
      if (!sb) { store.set("profile:" + userId, profile); return profile; }
      const { error } = await sb.from("founder_profiles").upsert({
        user_id: userId, skills: profile.skills, experience: profile.experience, interests: profile.interests,
        capital: profile.capital, weekly_hours: profile.hours
      }, { onConflict: "user_id" }).abortSignal(AbortSignal.timeout(8000));
      if (error) throw error;
      return profile;
    },
    async listIdeas() {
      const userId = await projectOwner();
      if (!sb) {
        return store.get("ideas:" + userId, []).map(idea => ({
          ...idea, lastSection: store.get("project_progress:" + JSON.stringify([userId, idea.id]), {}).section
        })).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      }
      const { data, error } = await sb.from("projects")
        .select(PROJECT_COLUMNS + ",project_steps(key,value)")
        .eq("user_id", userId)
        .eq("project_steps.key", "section")
        .order("updated_at", { ascending: false })
        .abortSignal(AbortSignal.timeout(4500));
      if (error) throw error;
      return data.map(projectFromRow);
    },
    /* one project of the signed-in user, or null */
    async getIdea(id) {
      id = String(id || "").replace(/^idea-/, "");
      if (!sb) return (await DB.listIdeas()).find(idea => idea.id === id || idea.id === "idea-" + id) || null;
      const userId = await projectOwner();
      if (!UUID.test(id)) return null;
      const { data, error } = await sb.from("projects")
        .select(PROJECT_COLUMNS + ",project_steps(key,value)")
        .eq("user_id", userId).eq("id", id)
        .eq("project_steps.key", "section")
        .abortSignal(AbortSignal.timeout(4500))
        .maybeSingle();
      if (error) throw error;
      return data && projectFromRow(data);
    },
    async saveIdea(idea, { requireRemote = false } = {}) {
      const userId = await projectOwner();
      // no Supabase settings at all (local accounts): keep the project in this browser instead of blocking Hur
      if (requireRemote && !sb && hasAuthConfig) {
        throw Object.assign(new Error("Project database unavailable"), { code: "PROJECT_CONFIG" });
      }
      if (sb) {
        const { data, error } = await sb.from("projects").upsert(projectRow(idea, userId), { onConflict: "id" })
          .select(PROJECT_COLUMNS).single().abortSignal(AbortSignal.timeout(8000));
        if (error) throw error;
        return { ...projectFromRow(data), lastSection: idea.lastSection };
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
        const { error } = await sb.from("projects").delete().eq("user_id", userId).eq("id", id);
        if (error) throw error;
        return;
      }
      const key = "ideas:" + userId;
      store.set(key, store.get(key, []).filter(idea => idea.id !== id));
      store.remove("project_progress:" + JSON.stringify([userId, id]));
    },
    /* calendar events and reminders — public.calendar_events (supabase/006_calendar_events.sql)
       event: { id, title, notes, start (ISO), remind, kind: "event"|"requirement", projectId, requirement } */
    async listEvents({ from, to, projectId } = {}) {
      const userId = await projectOwner();
      if (!sb) {
        return store.get("events:" + userId, [])
          .filter(e => (!from || e.start >= from) && (!to || e.start < to) && (!projectId || e.projectId === projectId))
          .sort((a, b) => a.start.localeCompare(b.start));
      }
      let query = sb.from("calendar_events").select("id,title,notes,starts_at,remind,kind,category,category_label,project_id,requirement")
        .eq("user_id", userId).order("starts_at");
      if (from) query = query.gte("starts_at", from);
      if (to) query = query.lt("starts_at", to);
      if (projectId) query = query.eq("project_id", projectId);
      const { data, error } = await query.abortSignal(AbortSignal.timeout(4500));
      if (error) throw error;
      return data.map(row => ({ id: row.id, title: row.title, notes: row.notes, start: row.starts_at, remind: row.remind,
        kind: row.kind, category: row.category, categoryLabel: row.category_label, projectId: row.project_id, requirement: row.requirement }));
    },
    async saveEvent(event) {
      const userId = await projectOwner();
      const saved = { ...event, id: event.id || crypto.randomUUID(), kind: event.kind || "event", remind: Boolean(event.remind) };
      if (!sb) {
        const key = "events:" + userId;
        store.set(key, [...store.get(key, []).filter(e => e.id !== saved.id), saved]);
        return saved;
      }
      const { error } = await sb.from("calendar_events").upsert({
        id: saved.id, user_id: userId, title: saved.title, notes: saved.notes || null, starts_at: saved.start,
        remind: saved.remind, kind: saved.kind, category: saved.category || "other",
        category_label: saved.category === "other" ? saved.categoryLabel || null : null, project_id: saved.projectId || null, requirement: saved.requirement ?? null
      }, { onConflict: "id" }).abortSignal(AbortSignal.timeout(8000));
      if (error) throw error;
      return saved;
    },
    async deleteEvent(id) {
      const userId = await projectOwner();
      if (!sb) {
        const key = "events:" + userId;
        store.set(key, store.get(key, []).filter(e => e.id !== id));
        return;
      }
      const { error } = await sb.from("calendar_events").delete().eq("user_id", userId).eq("id", id);
      if (error) throw error;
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
        if (!UUID.test(ideaId)) return {};
        const { data, error } = await sb.from("project_steps").select("key,value")
          .eq("user_id", userId).eq("project_id", ideaId).like("key", prefix + "%");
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
    categoryScores: () => call("/api/categories", null, { timeout: 5000 }),
    /* POST /api/recommend {skills, hours_per_week, capital_sar, experience, interests} -> categories ranked for the founder */
    recommend: founder => call("/api/recommend", founder, { timeout: 15000 })
  };

  window.Store = store;
  window.AuthService = AuthService;
  window.DB = DB;
  window.API = API;
})();
