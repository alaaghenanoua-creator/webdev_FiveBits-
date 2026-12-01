/* ============================================================
   ISHARA — User service
   Central identity lookups and account-level operations.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.services = ISHARA.services || {};

  function db() { return ISHARA.store.get(); }

  function getById(userId) {
    return db().users.find(function (u) { return u.user_id === userId; }) || null;
  }

  function getMany(userIds) {
    const ids = new Set(userIds || []);
    return db().users.filter(function (u) { return ids.has(u.user_id); });
  }

  function getAll() { return db().users.slice(); }

  function listByRole(role) {
    return db().users.filter(function (u) {
      return Array.isArray(u.roles) && u.roles.indexOf(role) !== -1;
    });
  }

  function getCustomers() { return listByRole("customer"); }
  function getInterpreters() { return listByRole("interpreter"); }
  function getTeachers() { return listByRole("teacher"); }
  function getProviders() { return listByRole("service_provider"); }
  function getAdmins() { return listByRole("admin"); }

  function hasRole(userId, role) {
    const user = getById(userId);
    return !!user && Array.isArray(user.roles) && user.roles.indexOf(role) !== -1;
  }

  function hasAllRoles(userId, roles) {
    return roles.every(function (role) { return hasRole(userId, role); });
  }

  function addRoleIn(dbRef, userId, role) {
    const user = dbRef.users.find(function (u) { return u.user_id === userId; });
    if (!user) return null;
    user.roles = Array.isArray(user.roles) ? user.roles : [];
    if (user.roles.indexOf(role) === -1) user.roles.push(role);
    return user;
  }

  function addRole(userId, role) {
    return ISHARA.store.update(function (dbRef) {
      return addRoleIn(dbRef, userId, role);
    }, "role-added");
  }

  function setStatusIn(dbRef, userId, status) {
    const user = dbRef.users.find(function (u) { return u.user_id === userId; });
    if (user) user.account_status = status;
    return user;
  }

  function setStatus(userId, status) {
    return ISHARA.store.update(function (dbRef) {
      return setStatusIn(dbRef, userId, status);
    }, "account-status");
  }

  function getVerificationStatus(userId) {
    const d = db();
    const profiles = [d.interpreters, d.teachers, d.providers];
    for (let i = 0; i < profiles.length; i++) {
      const profile = profiles[i].find(function (p) { return p.user_id === userId; });
      if (profile && profile.verification_status) return profile.verification_status;
    }
    const user = getById(userId);
    if (user && user.roles.indexOf("admin") !== -1) return "not_required";
    return null;
  }

  function getSummary() {
    const users = getAll();
    const count = function (role) {
      return users.filter(function (u) { return u.roles.indexOf(role) !== -1; }).length;
    };
    return {
      total: users.length,
      customers: count("customer"),
      interpreters: count("interpreter"),
      teachers: count("teacher"),
      providers: count("service_provider"),
      admins: count("admin"),
      pending_verification: users.filter(function (u) {
        return u.account_status === "pending_verification";
      }).length,
      suspended: users.filter(function (u) {
        return u.account_status === "suspended";
      }).length
    };
  }

  function getPublicUser(userId) {
    const user = getById(userId);
    if (!user) return null;
    return {
      user_id: user.user_id,
      full_name: user.full_name,
      roles: user.roles.slice(),
      account_status: user.account_status,
      member_since: user.created_at
    };
  }

  function getVerificationForUser(userId) {
    return db().verifications.account
      .filter(function (v) { return v.user_id === userId; })
      .sort(function (a, b) { return new Date(b.submission_date) - new Date(a.submission_date); })[0] || null;
  }

  ISHARA.services.user = {
    getById: getById,
    getMany: getMany,
    getAll: getAll,
    listByRole: listByRole,
    getCustomers: getCustomers,
    getInterpreters: getInterpreters,
    getTeachers: getTeachers,
    getProviders: getProviders,
    getAdmins: getAdmins,
    hasRole: hasRole,
    hasAllRoles: hasAllRoles,
    addRole: addRole,
    addRoleIn: addRoleIn,
    setStatus: setStatus,
    setStatusIn: setStatusIn,
    getVerificationStatus: getVerificationStatus,
    getSummary: getSummary,
    getPublicUser: getPublicUser,
    getVerificationForUser: getVerificationForUser
  };
})();
