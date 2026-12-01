/* ============================================================
   ISHARA — Client-side data store
   ------------------------------------------------------------
   The frontend prototype persists its non-sensitive development
   data in localStorage. Replace this module's read/write layer
   with PHP API calls later; services only talk to this API.
   ============================================================ */
(function () {
  "use strict";

  const KEY = "ishara.db.v1";
  const VERSION = "1.0.0";
  let db = null;
  let lastRaw = null;
  let saving = false;

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function buildDb() {
    const seed = ISHARA.seed || {};
    return {
      meta: {
        version: VERSION,
        seeded_at: new Date().toISOString(),
        demo: true,
        data_source: "seeded-demo"
      },
      users: clone(seed.users || []),
      customers: clone(seed.customers || []),
      interpreters: clone(seed.interpreters || []),
      teachers: clone(seed.teachers || []),
      providers: clone(seed.providers || []),
      courses: clone(seed.courses || []),
      interpreterRequests: clone(seed.interpreterRequests || []),
      serviceRequests: clone(seed.serviceRequests || []),
      courseRequests: clone(seed.courseRequests || []),
      availability: clone(seed.availability || []),
      verifications: {
        account: clone(seed.accountVerifications || []),
        course: clone(seed.courseVerifications || []),
        roleUpgrades: clone(seed.roleUpgrades || []),
        history: clone(seed.verificationHistory || [])
      },
      notifications: clone(seed.notifications || []),
      analytics: clone(seed.analytics || { demo: null }),
      settings: {},
      supportTickets: []
    };
  }


  function mergeSeedIntoDb(target) {
    const seed = ISHARA.seed || {};
    const collections = [
      "users", "customers", "interpreters", "teachers", "providers", "courses",
      "interpreterRequests", "serviceRequests", "courseRequests", "availability", "notifications"
    ];
    let changed = false;
    collections.forEach(function (name) {
      const incoming = Array.isArray(seed[name]) ? seed[name] : [];
      if (!Array.isArray(target[name])) target[name] = [];
      const existing = target[name];
      const identity = function (item) {
        return item && (item.user_id || item.request_id || item.course_id || item.availability_id || item.notification_id || item.id);
      };
      incoming.forEach(function (item) {
        const id = identity(item);
        const record = id && existing.find(function (entry) { return identity(entry) === id; });
        if (!id || !record) {
          existing.push(clone(item));
          changed = true;
        } else if (name === "customers") {
          // Repair older demo customer records by filling missing/empty fields from seeds.
          // Preserve populated values so existing profile edits are not overwritten.
          function fillMissing(destination, source) {
            Object.keys(source || {}).forEach(function (key) {
              const current = destination[key];
              const incomingValue = source[key];
              const isEmpty = current === undefined || current === null || current === "" ||
                (Array.isArray(current) && current.length === 0) ||
                (current && typeof current === "object" && !Array.isArray(current) && Object.keys(current).length === 0);
              if (isEmpty) {
                destination[key] = clone(incomingValue);
                changed = true;
              } else if (current && incomingValue && typeof current === "object" && typeof incomingValue === "object" &&
                         !Array.isArray(current) && !Array.isArray(incomingValue)) {
                fillMissing(current, incomingValue);
              }
            });
          }
          fillMissing(record, item);
        }
      });
    });
    return changed;
  }

  function readRaw() {
    try { return localStorage.getItem(KEY); }
    catch (error) { console.warn("[ISHARA] localStorage is unavailable.", error); return null; }
  }

  function writeRaw(raw) {
    try {
      localStorage.setItem(KEY, raw);
      lastRaw = raw;
    } catch (error) {
      console.error("[ISHARA] Could not persist the data store.", error);
      ISHARA.bus.emit("store:error", error);
    }
  }

  function load() {
    const raw = readRaw();
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.meta && parsed.meta.version === VERSION && Array.isArray(parsed.users)) {
          db = parsed;
          const merged = mergeSeedIntoDb(db);
          lastRaw = raw;
          if (merged) save();
          return db;
        }
      } catch (error) {
        console.warn("[ISHARA] Stored data was unreadable. Reseeding.", error);
      }
    }
    db = buildDb();
    writeRaw(JSON.stringify(db));
    return db;
  }

  function get() {
    if (!db) load();
    return db;
  }

  function save() {
    if (!db) return;
    if (saving) return;
    saving = true;
    try { writeRaw(JSON.stringify(db)); }
    finally { saving = false; }
  }

  /**
   * Apply a mutation atomically, persist it, and notify listeners.
   * The mutator receives the live database object. If it throws,
   * the previous state is restored.
   */
  function update(mutator, reason) {
    const snapshot = JSON.stringify(get());
    try {
      const result = mutator(db);
      save();
      ISHARA.bus.emit("db:changed", { reason: reason || "update", source: "local" });
      return result;
    } catch (error) {
      db = JSON.parse(snapshot);
      throw error;
    }
  }

  function reset() {
    db = buildDb();
    save();
    ISHARA.bus.emit("db:changed", { reason: "reset", source: "local" });
    return db;
  }

  function refreshFromStorage() {
    const raw = readRaw();
    if (!raw || raw === lastRaw) return false;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.meta) return false;
      db = parsed;
      lastRaw = raw;
      ISHARA.bus.emit("db:changed", { reason: "external", source: "external" });
      return true;
    } catch (error) {
      console.warn("[ISHARA] Ignored invalid external data.", error);
      return false;
    }
  }

  function nextId(prefix, collection) {
    const list = collection || [];
    const fields = ["request_id", "course_id", "verification_id", "history_id",
      "user_id", "notification_id", "service_id", "availability_id", "certificate_id",
      "ticket_id", "id"];
    let max = 0;
    list.forEach(function (item) {
      fields.forEach(function (field) {
        const value = item[field];
        if (typeof value !== "string") return;
        const match = value.match(new RegExp("^" + prefix + "-(\\d+)$"));
        if (match) max = Math.max(max, Number(match[1]));
      });
    });
    return prefix + "-" + String(max + 1).padStart(3, "0");
  }

  // Cross-tab synchronisation: same-origin storage events.
  window.addEventListener("storage", function (event) {
    if (event.key === KEY) refreshFromStorage();
  });

  // Extra safety for file:// previews where storage events may be limited.
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") refreshFromStorage();
  });

  ISHARA.store = {
    KEY: KEY,
    VERSION: VERSION,
    get: get,
    load: load,
    save: save,
    update: update,
    reset: reset,
    refreshFromStorage: refreshFromStorage,
    nextId: nextId
  };
})();
