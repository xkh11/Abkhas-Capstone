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
          firstName: meta.firstName, lastName: meta.lastName, gender: meta.gender, avatar: meta.avatar || null });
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
    /* Name and gender from the profile page. The email is never changed: it is the account's sign-in. */
    async updateProfile({ firstName, lastName, gender }) {
      const user = store.get("user", null);
      if (!user) return;
      const name = [firstName, lastName].filter(Boolean).join(" ");
      const data = { firstName, lastName, name, ...(["male", "female"].includes(gender) ? { gender } : {}) };
      if (sb) {
        const { error } = await sb.auth.updateUser({ data });
        if (error) throw error;
      }
      store.set("user", { ...user, ...data });
    },
    /* Profile photo: a small square JPEG (the page resizes it), in the public "avatars" bucket (supabase/011_avatars.sql) */
    async setAvatar(blob) {
      const user = store.get("user", null);
      if (!user) return null;
      let url;
      if (sb) {
        const path = `${user.id}/avatar-${Date.now()}.jpg`;
        const { error } = await sb.storage.from("avatars").upload(path, blob, { contentType: "image/jpeg", upsert: true });
        if (error) throw error;
        url = sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
        const { error: metaError } = await sb.auth.updateUser({ data: { avatar: url } });
        if (metaError) throw metaError;
        // the previous photos of this user are not needed any more
        const { data: old } = await sb.storage.from("avatars").list(user.id);
        const stale = (old || []).map(file => `${user.id}/${file.name}`).filter(name => name !== path);
        if (stale.length) await sb.storage.from("avatars").remove(stale);
      } else {
        url = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      }
      store.set("user", { ...store.get("user", user), avatar: url });
      return url;
    },
    async removeAvatar() {
      const user = store.get("user", null);
      if (!user) return;
      if (sb) {
        const { error } = await sb.auth.updateUser({ data: { avatar: null } });
        if (error) throw error;
        const { data: old } = await sb.storage.from("avatars").list(user.id);
        if (old?.length) await sb.storage.from("avatars").remove(old.map(file => `${user.id}/${file.name}`));
      }
      store.set("user", { ...user, avatar: null });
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
  const BASE_COLUMNS = "id,name,description,problem,category,customers,features,capital,weekly_hours,city," +
    "tech_skills,business_skills,timeline,stage,risk,status,interview,analysis,improvement,score,score_source,created_at,updated_at";
  /* launched_at comes with supabase/009_project_launch.sql; until it is run, projects load and save without it */
  let hasLaunchColumn = true;
  const projectColumns = () => BASE_COLUMNS + (hasLaunchColumn ? ",launched_at" : "");
  const missingLaunch = error => hasLaunchColumn && error && ["42703", "PGRST204"].includes(error.code) && /launched_at/.test(error.message || "");
  async function projectsQuery(build) {
    let result = await build(projectColumns());
    if (missingLaunch(result.error)) {
      hasLaunchColumn = false;
      result = await build(projectColumns());
    }
    if (result.error) throw result.error;
    return result.data;
  }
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
      score: number(idea.score), score_source: idea.scoreSource ?? null,
      ...(hasLaunchColumn ? { launched_at: idea.launchedAt ?? null } : {})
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
    if (row.launched_at) idea.launchedAt = row.launched_at;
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
      const data = await projectsQuery(columns => sb.from("projects")
        .select(columns + ",project_steps(key,value)")
        .eq("user_id", userId)
        .eq("project_steps.key", "section")
        .order("updated_at", { ascending: false })
        .abortSignal(AbortSignal.timeout(4500)));
      return data.map(projectFromRow);
    },
    /* one project of the signed-in user, or null */
    async getIdea(id) {
      id = String(id || "").replace(/^idea-/, "");
      if (!sb) return (await DB.listIdeas()).find(idea => idea.id === id || idea.id === "idea-" + id) || null;
      const userId = await projectOwner();
      if (!UUID.test(id)) return null;
      const data = await projectsQuery(columns => sb.from("projects")
        .select(columns + ",project_steps(key,value)")
        .eq("user_id", userId).eq("id", id)
        .eq("project_steps.key", "section")
        .abortSignal(AbortSignal.timeout(4500))
        .maybeSingle());
      return data && projectFromRow(data);
    },
    async saveIdea(idea, { requireRemote = false } = {}) {
      const userId = await projectOwner();
      // no Supabase settings at all (local accounts): keep the project in this browser instead of blocking Hur
      if (requireRemote && !sb && hasAuthConfig) {
        throw Object.assign(new Error("Project database unavailable"), { code: "PROJECT_CONFIG" });
      }
      if (sb) {
        const data = await projectsQuery(columns => sb.from("projects").upsert(projectRow(idea, userId), { onConflict: "id" })
          .select(columns).single().abortSignal(AbortSignal.timeout(8000)));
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
    /* monthly subscribers and revenue of a launched project — public.project_metrics (supabase/009_project_launch.sql)
       metric: { month: "YYYY-MM-01", subscribers, revenue } */
    async listMetrics(projectId) {
      const userId = await projectOwner();
      if (!sb) return store.get("metrics:" + userId + ":" + projectId, []).sort((a, b) => a.month.localeCompare(b.month));
      const { data, error } = await sb.from("project_metrics").select("month,subscribers,revenue")
        .eq("user_id", userId).eq("project_id", projectId).order("month").abortSignal(AbortSignal.timeout(4500));
      if (error) throw error;
      return data.map(row => ({ month: row.month, subscribers: Number(row.subscribers), revenue: Number(row.revenue) }));
    },
    async saveMetric(projectId, metric) {
      const userId = await projectOwner();
      if (!sb) {
        const key = "metrics:" + userId + ":" + projectId;
        store.set(key, [...store.get(key, []).filter(item => item.month !== metric.month), metric]);
        return metric;
      }
      const { error } = await sb.from("project_metrics").upsert({ project_id: projectId, user_id: userId, ...metric }, { onConflict: "project_id,month" })
        .abortSignal(AbortSignal.timeout(8000));
      if (error) throw error;
      return metric;
    },
    async deleteMetric(projectId, month) {
      const userId = await projectOwner();
      if (!sb) {
        const key = "metrics:" + userId + ":" + projectId;
        store.set(key, store.get(key, []).filter(item => item.month !== month));
        return;
      }
      const { error } = await sb.from("project_metrics").delete().eq("user_id", userId).eq("project_id", projectId).eq("month", month);
      if (error) throw error;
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
    /* ticked steps of a checklist for every project of the user: { projectId: count } (projects page filters) */
    async checklistCounts(name) {
      const done = await DB.checklistDone(name);
      return Object.fromEntries(Object.entries(done).map(([id, steps]) => [id, steps.length]));
    },
    /* ticked steps of a checklist for every project of the user: { projectId: ["1", "4", …] } */
    async checklistDone(name) {
      const userId = await projectOwner();
      const prefix = name + ":";
      const done = {};
      if (sb) {
        const { data, error } = await sb.from("project_steps").select("project_id,key,value")
          .eq("user_id", userId).like("key", prefix + "%").abortSignal(AbortSignal.timeout(4500));
        if (error) throw error;
        data.filter(row => row.value === true).forEach(row => { (done[row.project_id] ||= []).push(row.key.slice(prefix.length)); });
        return done;
      }
      store.get("ideas:" + userId, []).forEach(idea => {
        const steps = store.get("project_progress:" + JSON.stringify([userId, idea.id]), {});
        done[idea.id] = Object.entries(steps).filter(([key, value]) => key.startsWith(prefix) && value === true).map(([key]) => key.slice(prefix.length));
      });
      return done;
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

  /* ---------- Investors and founders (supabase/012_investors.sql) ----------
     A founder lists a launched project; an investor (an individual) shows interest, meets, offers and,
     once both sides confirm, the deal is "invested". No money moves through Abkhas.
     Without Supabase (demo) everything is kept in this browser, shared by the accounts used in it. */
  const LISTING_COLUMNS = "project_id,founder_id,name,pitch,category,city,price,ask_amount,equity_percent,use_of_funds,show_metrics,launched_at,status,created_at,updated_at";
  const DEAL_COLUMNS = "id,project_id,founder_id,investor_id,project_name,status,message,investor_contact,founder_contact,meeting_at," +
    "amount,equity_percent,terms,offered_by,investor_confirmed,founder_confirmed,created_at,updated_at";
  const listingFromRow = row => row && ({
    projectId: row.project_id, founderId: row.founder_id, name: row.name, pitch: row.pitch, category: row.category, city: row.city,
    price: number(row.price), ask: number(row.ask_amount), equity: number(row.equity_percent), useOfFunds: row.use_of_funds,
    showMetrics: row.show_metrics, launchedAt: row.launched_at, status: row.status, created: row.created_at, updated: row.updated_at
  });
  const listingRow = (listing, founderId) => ({
    project_id: listing.projectId, founder_id: founderId, name: listing.name, pitch: listing.pitch, category: listing.category ?? null,
    city: listing.city ?? null, price: number(listing.price), ask_amount: number(listing.ask), equity_percent: number(listing.equity),
    use_of_funds: listing.useOfFunds || null, show_metrics: Boolean(listing.showMetrics), launched_at: listing.launchedAt ?? null,
    status: listing.status || "open"
  });
  const dealFromRow = row => ({
    id: row.id, projectId: row.project_id, founderId: row.founder_id, investorId: row.investor_id, projectName: row.project_name,
    status: row.status, message: row.message, investorContact: row.investor_contact, founderContact: row.founder_contact,
    meetingAt: row.meeting_at, amount: number(row.amount), equity: number(row.equity_percent), terms: row.terms, offeredBy: row.offered_by,
    investorConfirmed: row.investor_confirmed, founderConfirmed: row.founder_confirmed, created: row.created_at, updated: row.updated_at
  });
  const DEAL_FIELDS = { status: "status", message: "message", investorContact: "investor_contact", founderContact: "founder_contact",
    meetingAt: "meeting_at", amount: "amount", equity: "equity_percent", terms: "terms",
    investorConfirmed: "investor_confirmed", founderConfirmed: "founder_confirmed" };
  async function rows(query, ms = 4500) {
    const { data, error } = await query.abortSignal(AbortSignal.timeout(ms));
    if (error) throw error;
    return data;
  }
  /* demo: the same steps the database allows (012_investors.sql → deals_guard), kept loose */
  function demoDealUpdate(deal, patch, actor) {
    const next = { ...deal, ...patch, updated: new Date().toISOString() };
    if (["declined", "withdrawn"].includes(deal.status) && next.status === "interest") {
      Object.assign(next, { founderContact: null, meetingAt: null, amount: null, equity: null, terms: null, offeredBy: null,
        investorConfirmed: false, founderConfirmed: false });
    }
    if (next.status === "offer" && ("amount" in patch || "equity" in patch || deal.status !== "offer")) next.offeredBy = actor;
    if (next.status === "agreed" && next.investorConfirmed && next.founderConfirmed) next.status = "invested";
    return next;
  }

  const Invest = {
    /* investor profile: { interests: [field codes or text], ticketMin, ticketMax, city, bio } */
    async getProfile() {
      const userId = await projectOwner();
      if (!sb) return store.get("investor_profile:" + userId, null);
      const data = await rows(sb.from("investor_profiles").select("interests,ticket_min,ticket_max,city,bio,updated_at").eq("user_id", userId).maybeSingle());
      return data && { interests: data.interests || [], ticketMin: number(data.ticket_min), ticketMax: number(data.ticket_max),
        city: data.city, bio: data.bio, updated: data.updated_at };
    },
    async saveProfile(profile) {
      const userId = await projectOwner();
      if (!sb) { store.set("investor_profile:" + userId, profile); return profile; }
      await rows(sb.from("investor_profiles").upsert({ user_id: userId, interests: profile.interests, ticket_min: number(profile.ticketMin),
        ticket_max: number(profile.ticketMax), city: profile.city || null, bio: profile.bio || null }, { onConflict: "user_id" }), 8000);
      return profile;
    },

    /* the founder's listing of one of their projects, or null */
    async getListing(projectId) {
      const userId = await projectOwner();
      if (!sb) { const item = store.get("listings", {})[projectId]; return item && item.founderId === userId ? item : null; }
      return listingFromRow(await rows(sb.from("project_listings").select(LISTING_COLUMNS).eq("founder_id", userId).eq("project_id", projectId).maybeSingle()));
    },
    async saveListing(listing) {
      const userId = await projectOwner();
      if (!sb) {
        const all = store.get("listings", {});
        const now = new Date().toISOString();
        const saved = { ...all[listing.projectId], ...listing, founderId: userId, status: listing.status || "open",
          created: all[listing.projectId]?.created || now, updated: now };
        store.set("listings", { ...all, [listing.projectId]: saved });
        return saved;
      }
      return listingFromRow(await rows(sb.from("project_listings").upsert(listingRow(listing, userId), { onConflict: "project_id" })
        .select(LISTING_COLUMNS).single(), 8000));
    },
    /* open listings for investors, newest first */
    async openListings() {
      await projectOwner();
      if (!sb) return Object.values(store.get("listings", {})).filter(item => item.status === "open").sort((a, b) => (b.updated || "").localeCompare(a.updated || ""));
      return (await rows(sb.from("project_listings").select(LISTING_COLUMNS).eq("status", "open").order("updated_at", { ascending: false }))).map(listingFromRow);
    },
    /* one listing the user may see: open, or one they have a deal on */
    async listing(projectId) {
      await projectOwner();
      if (!sb) return store.get("listings", {})[projectId] || null;
      if (!UUID.test(String(projectId))) return null;
      return listingFromRow(await rows(sb.from("project_listings").select(LISTING_COLUMNS).eq("project_id", projectId).maybeSingle()));
    },
    /* monthly numbers of a listed project, when its founder shows them */
    async listingMetrics(listing) {
      await projectOwner();
      if (!sb) return store.get("metrics:" + listing.founderId + ":" + listing.projectId, []).sort((a, b) => a.month.localeCompare(b.month));
      const data = await rows(sb.from("project_metrics").select("month,subscribers,revenue").eq("project_id", listing.projectId).order("month"));
      return data.map(row => ({ month: row.month, subscribers: Number(row.subscribers), revenue: Number(row.revenue) }));
    },

    /* every deal the user is part of (as investor or founder), latest change first */
    async myDeals() {
      const userId = await projectOwner();
      if (!sb) return store.get("deals", []).filter(deal => [deal.investorId, deal.founderId].includes(userId)).sort((a, b) => b.updated.localeCompare(a.updated));
      return (await rows(sb.from("deals").select(DEAL_COLUMNS).or(`investor_id.eq.${userId},founder_id.eq.${userId}`)
        .order("updated_at", { ascending: false }))).map(dealFromRow);
    },
    async projectDeals(projectId) {
      return (await Invest.myDeals()).filter(deal => deal.projectId === projectId);
    },
    /* the investor shows interest in a listing, with a note and the contact they share with the founder */
    async requestDeal(listing, { message, contact }) {
      const userId = await projectOwner();
      if (!sb) {
        const now = new Date().toISOString();
        const deal = { id: crypto.randomUUID(), projectId: listing.projectId, founderId: listing.founderId, investorId: userId, projectName: listing.name,
          status: "interest", message, investorContact: contact, founderContact: null, meetingAt: null, amount: null, equity: null, terms: null,
          offeredBy: null, investorConfirmed: false, founderConfirmed: false, created: now, updated: now };
        store.set("deals", [...store.get("deals", []), deal]);
        return deal;
      }
      return dealFromRow(await rows(sb.from("deals").insert({ project_id: listing.projectId, founder_id: listing.founderId,
        message: message || null, investor_contact: contact }).select(DEAL_COLUMNS).single(), 8000));
    },
    /* the next step of a deal: patch with status, meetingAt, amount, equity, terms, contacts or a confirmation */
    async updateDeal(deal, patch) {
      const userId = await projectOwner();
      if (!sb) {
        const all = store.get("deals", []);
        const current = all.find(item => item.id === deal.id);
        if (!current) throw Object.assign(new Error("Deal not found"), { code: "PGRST116" });
        const next = demoDealUpdate(current, patch, current.investorId === userId ? "investor" : "founder");
        store.set("deals", all.map(item => (item.id === deal.id ? next : item)));
        return next;
      }
      const row = Object.fromEntries(Object.entries(patch).filter(([key]) => DEAL_FIELDS[key]).map(([key, value]) => [DEAL_FIELDS[key], value ?? null]));
      return dealFromRow(await rows(sb.from("deals").update(row).eq("id", deal.id).select(DEAL_COLUMNS).single(), 8000));
    },

    /* listings the investor saved: [projectId] */
    async watchlist() {
      const userId = await projectOwner();
      if (!sb) return store.get("watch:" + userId, []);
      return (await rows(sb.from("investor_watchlist").select("project_id").eq("investor_id", userId))).map(row => row.project_id);
    },
    async toggleWatch(projectId) {
      const userId = await projectOwner();
      const saved = await Invest.watchlist();
      const on = !saved.includes(projectId);
      if (!sb) {
        const next = on ? [...saved, projectId] : saved.filter(id => id !== projectId);
        store.set("watch:" + userId, next);
        return next;
      }
      if (on) await rows(sb.from("investor_watchlist").insert({ investor_id: userId, project_id: projectId }), 8000);
      else await rows(sb.from("investor_watchlist").delete().eq("investor_id", userId).eq("project_id", projectId), 8000);
      return on ? [...saved, projectId] : saved.filter(id => id !== projectId);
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
  window.Invest = Invest;
  window.API = API;
})();
