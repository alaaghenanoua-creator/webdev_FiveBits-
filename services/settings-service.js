/* ISHARA — Per-user notification settings */
(function () {
  "use strict";
  ISHARA.services = ISHARA.services || {};
  const DEFAULTS = {
  "customer": {
    "notifications": {
      "request_updates": true,
      "course_updates": true,
      "reminders": true,
      "product_news": false,
      "email": true,
      "push": false
    }
  },
  "interpreter": {
    "notifications": {
      "new_requests": true,
      "request_updates": true,
      "reminders": true,
      "product_news": false,
      "email": true,
      "push": true
    }
  },
  "teacher": {
    "notifications": {
      "new_enrollments": true,
      "course_updates": true,
      "reminders": true,
      "product_news": false,
      "email": true,
      "push": false
    }
  },
  "service_provider": {
    "notifications": {
      "new_requests": true,
      "request_updates": true,
      "reminders": true,
      "product_news": false,
      "email": true,
      "push": false
    }
  },
  "interpreter_teacher": {
    "notifications": {
      "new_requests": true,
      "new_enrollments": true,
      "request_updates": true,
      "course_updates": true,
      "reminders": true,
      "product_news": false,
      "email": true,
      "push": true
    }
  },
  "admin": {
    "notifications": {
      "verification_queue": true,
      "role_requests": true,
      "course_reviews": true,
      "product_news": false,
      "email": true
    }
  }
};

  function roleKeyFor(user) {
    if (!user || !Array.isArray(user.roles)) return "customer";
    if (user.roles.indexOf("admin") !== -1) return "admin";
    if (user.roles.indexOf("interpreter") !== -1 && user.roles.indexOf("teacher") !== -1) return "interpreter_teacher";
    if (user.roles.indexOf("interpreter") !== -1) return "interpreter";
    if (user.roles.indexOf("teacher") !== -1) return "teacher";
    if (user.roles.indexOf("service_provider") !== -1) return "service_provider";
    return "customer";
  }

  function get(userId, roleKey) {
    const base = DEFAULTS[roleKey] || DEFAULTS.customer;
    const stored = (ISHARA.store.get().settings || {})[userId] || {};
    const notifications = Object.assign({}, base.notifications);
    Object.keys(notifications).forEach(function (key) {
      if (typeof (stored.notifications || {})[key] === "boolean") notifications[key] = stored.notifications[key];
    });
    return { notifications: notifications };
  }

  function update(userId, roleKey, patch) {
    if (!patch || Object.keys(patch).some(function (key) { return key !== "notifications"; }) || !patch.notifications) {
      throw new Error("Only notification settings can be updated.");
    }
    const current = get(userId, roleKey);
    Object.keys(patch.notifications).forEach(function (key) {
      if (!(key in current.notifications) || typeof patch.notifications[key] !== "boolean") {
        throw new Error("Invalid notification setting.");
      }
      current.notifications[key] = patch.notifications[key];
    });
    return ISHARA.store.update(function (db) {
      if (!db.settings) db.settings = {};
      db.settings[userId] = current;
      return current;
    }, "settings-updated");
  }

  ISHARA.services.settings = {
    DEFAULTS: DEFAULTS,
    roleKeyFor: roleKeyFor,
    get: get,
    update: update,
    getForUser: function (user) { return get(user.user_id, roleKeyFor(user)); }
  };
})();
