/* ISHARA — shared registration data bridge.
   The prototype uses localStorage so registrations created on one page
   are available to directories and dashboards in the same browser. */
(function (window) {
  "use strict";

  var KEY = "newAccounts";
  var root = window.ISHARA = window.ISHARA || {};
  var ROLE_CONFIG = {
    customer: { list: "customers", role: "customer", dashboard: "customer", status: "active" },
    interpreter: { list: "interpreters", role: "interpreter", dashboard: "interpreter", status: "pending_verification" },
    provider: { list: "providers", role: "service_provider", dashboard: "service-provider", status: "pending_verification" },
    teacher: { list: "teachers", role: "teacher", dashboard: "teacher", status: "pending_verification" }
  };

  function readEntries() {
    try {
      var value = JSON.parse(window.localStorage.getItem(KEY) || "[]");
      return Array.isArray(value) ? value : [];
    } catch (error) { return []; }
  }

  function sync() {
    var root = window.ISHARA = window.ISHARA || {};
    var seed = root.seed = root.seed || {};
    var entries = readEntries();
    entries.forEach(function (entry) {
      if (!entry || !entry.data || !ROLE_CONFIG[entry.role]) return;
      var cfg = ROLE_CONFIG[entry.role];
      var data = entry.data;
      var id = String(data.user_id || "");
      if (!id) return;

      seed[cfg.list] = Array.isArray(seed[cfg.list]) ? seed[cfg.list] : [];
      if (!seed[cfg.list].some(function (item) { return item.user_id === id; })) {
        var profile = Object.assign({}, data);
        profile.location = profile.location || { city: profile.city || "", country: profile.country || "Algeria" };
        profile.location.country = profile.location.country || "Algeria";
        if (entry.role === "customer") {
          if (profile.communication == null) profile.communication = profile.comm_pref || "";
          delete profile.comm_pref;
        } else if (entry.role === "provider") {
          profile.organization_name = profile.org || profile.organization_name || "";
          profile.service_type = profile.service || profile.service_type || "";
          profile.categories = profile.categories || (profile.service ? [profile.service] : []);
          profile.services = profile.services || (profile.service ? [{ name: profile.service }] : []);
          profile.supported_methods = profile.supported_methods || [];
          if (profile.address && !profile.location.address) profile.location.address = profile.address;
        } else if (entry.role === "interpreter") {
          profile.languages = Array.isArray(profile.languages) ? profile.languages : [];
          profile.service_methods = Array.isArray(profile.service_methods) ? profile.service_methods : [];
          profile.certificates = Array.isArray(profile.certificates) ? profile.certificates : [];
          profile.years_experience = profile.years_experience == null ? Number(profile.experience || 0) : profile.years_experience;
          profile.main_service = profile.service || "";
        } else if (entry.role === "teacher") {
          profile.specialties = Array.isArray(profile.specialties) ? profile.specialties : (profile.subject ? [profile.subject] : []);
          profile.years_experience = profile.years_experience == null ? Number(profile.experience || 0) : profile.years_experience;
        }
        seed[cfg.list].push(profile);
      }

      seed.users = Array.isArray(seed.users) ? seed.users : [];
      var user = seed.users.find(function (item) { return item.user_id === id; });
      if (!user) {
        user = {
          user_id: id,
          full_name: data.name || data.full_name || data.operator_name || data.organization_name || data.org || "New Ishara member",
          email: data.email || "",
          phone: data.phone || "",
          created_at: data.created_at || new Date().toISOString(),
          account_status: cfg.status,
          roles: [cfg.role],
          gender: data.gender || null
        };
        seed.users.push(user);
      } else if (user.roles.indexOf(cfg.role) === -1) {
        user.roles.push(cfg.role);
      }
    });

    // Backwards-compatible, easy-to-inspect console aliases.
    seed.requestinterpreters = seed.interpreterRequests || seed.requestinterpreters || [];
    seed.requestproviders = seed.serviceRequests || seed.requestproviders || [];
    return seed;
  }

  root.registration = { sync: sync, readEntries: readEntries };
  sync();
})(window);
