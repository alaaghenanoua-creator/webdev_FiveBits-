/* ISHARA — loads users, verification requests and role upgrades from
   api/users.php into the browser store BEFORE the dashboard is drawn, so
   the existing screens keep working. The server is the original; the
   browser store is a copy. Must load after api.js and layout.js. */
(function () {
  "use strict";

  function findById(list, id) {
    return list.find(function (item) { return item.user_id === id; });
  }

  // A basic profile, so people who signed up in another browser can be shown
  function addProfile(list, user, extra) {
    var existing = findById(list, user.user_id);
    if (!existing) {
      var p = user.profile || {};
      existing = Object.assign({
        user_id: user.user_id,
        profile_picture: null,
        location: Object.assign({ city: "", country: "Algeria" }, p.location),
        bio: "",
        years_experience: p.experience || 0,
        languages: [], service_methods: [], certificates: [], specialties: [],
        organization_name: p.org || "", service_type: p.service || "",
        categories: p.service ? [p.service] : [],
        services: p.service ? [{ name: p.service }] : [],
        supported_methods: []
      }, extra);
      list.push(existing);
    }
    return existing;
  }

  function copyUser(db, user) {
    var local = findById(db.users, user.user_id);
    if (!local) { local = { user_id: user.user_id }; db.users.push(local); }
    ["full_name", "email", "phone", "gender", "created_at", "roles"].forEach(function (key) {
      if (user[key] !== undefined) local[key] = user[key];
    });
    // Suspension is still handled only in the browser, so do not undo it
    if (local.account_status !== "suspended") local.account_status = user.account_status;

    var lists = { customer: db.customers, interpreter: db.interpreters,
                  teacher: db.teachers, service_provider: db.providers };
    user.roles.forEach(function (role) {
      if (!lists[role]) return;
      var profile = addProfile(lists[role], user, {});
      if (role !== "customer" && user.verification_status !== "not_required") {
        // An interpreter who became a teacher was approved by the role upgrade
        var upgraded = role === "teacher" && user.roles.indexOf("interpreter") !== -1;
        profile.verification_status = upgraded ? "approved" : user.verification_status;
      }
    });
  }

  // Server records replace the browser's copy (for one user, or for everyone)
  function replace(list, records, userId) {
    var others = userId ? list.filter(function (r) { return r.user_id !== userId; }) : [];
    return others.concat(records);
  }

  // Decisions made in another browser still belong in the history page
  function addHistory(db, records, type, idKey) {
    records.forEach(function (r) {
      if (r.status === "pending") return;
      var known = db.verifications.history.some(function (h) { return h.reference_id === r[idKey]; });
      if (known) return;
      var user = findById(db.users, r.user_id);
      db.verifications.history.push({
        history_id: "vh-" + r[idKey],
        verification_type: type,
        reference_id: r[idKey],
        target_user_id: r.user_id,
        admin_id: r.reviewed_by,
        decision: r.status,
        reason: r.rejection_reason,
        created_at: r.decision_date,
        title: (type === "account" ? "Account " : "Teaching role ") + r.status +
          " — " + (user ? user.full_name : r.user_id)
      });
    });
  }

  async function syncVerificationData() {
    var me = await getCurrentAccount();
    var isAdmin = me.roles.indexOf("admin") !== -1;
    var results = await Promise.all([
      isAdmin ? getUsers() : Promise.resolve([me]),
      getVerificationRequests(),
      getRoleUpgradeRequests()
    ]);
    var only = isAdmin ? null : me.user_id;

    ISHARA.store.update(function (db) {
      results[0].forEach(function (user) { copyUser(db, user); });
      var v = db.verifications;
      v.account = replace(v.account, results[1], only);
      v.roleUpgrades = replace(v.roleUpgrades, results[2], only);
      addHistory(db, results[1], "account", "verification_id");
      addHistory(db, results[2], "role_upgrade", "request_id");
    }, "php-verifications-loaded");
  }

  window.syncVerificationData = syncVerificationData;

  // Every dashboard starts with ISHARA.layout.init: load the data first
  var init = ISHARA.layout.init;
  ISHARA.layout.init = function (config) {
    syncVerificationData().catch(function (error) {
      console.warn("Showing browser data only:", error.message);
    }).then(function () { init(config); });
  };
})();
