/* ============================================================
   ISHARA — Settings service
   Settings are stored per user and survive page reloads.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.services = ISHARA.services || {};

  const DEFAULTS = {
    customer: {
      preferences: {
        preferred_interpreter_gender: "no_preference",
        preferred_service_method: "remote"
      },
      notifications: {
        request_updates: true,
        course_updates: true,
        reminders: true,
        product_news: false,
        email: true,
        push: false
      },
      security: {
        session_timeout: 30
      }
    },
    interpreter: {
      preferences: {
        default_duration: 60,
        minimum_notice_hours: 24
      },
      notifications: {
        new_requests: true,
        request_updates: true,
        reminders: true,
        product_news: false,
        email: true,
        push: true
      },
      security: {
        session_timeout: 30
      }
    },
    teacher: {
      preferences: {
        default_duration: 90,
        default_course_type: "free"
      },
      notifications: {
        new_enrollments: true,
        course_updates: true,
        reminders: true,
        product_news: false,
        email: true,
        push: false
      },
      security: {
        session_timeout: 30
      }
    },
    service_provider: {
      preferences: {
        timezone: "Africa/Algiers",
        default_slot_duration: 60,
        capacity_per_slot: 4,
        booking_notice_hours: 24,
        access_mode: "manager_only"
      },
      notifications: {
        new_requests: true,
        request_updates: true,
        reminders: true,
        product_news: false,
        email: true,
        push: false
      },
      security: {
        session_timeout: 30
      }
    },
    interpreter_teacher: {
      preferences: {
        default_duration_interpretation: 60,
        default_duration_course: 90,
        minimum_notice_hours: 24,
        default_course_type: "free"
      },
      notifications: {
        new_requests: true,
        new_enrollments: true,
        request_updates: true,
        course_updates: true,
        reminders: true,
        product_news: false,
        email: true,
        push: true
      },
      security: {
        session_timeout: 30
      }
    },
    admin: {
      preferences: {
        items_per_page: 10,
        compact_tables: false,
        email_digest: true
      },
      notifications: {
        verification_queue: true,
        role_requests: true,
        course_reviews: true,
        product_news: false,
        email: true
      },
      security: {
        session_timeout: 30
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

  function isObject(value) {
    return value && typeof value === "object" && !Array.isArray(value);
  }

  function merge(base, extra) {
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    if (!isObject(extra)) return out;
    Object.keys(extra).forEach(function (key) {
      if (isObject(extra[key]) && isObject(out[key])) out[key] = merge(out[key], extra[key]);
      else out[key] = extra[key];
    });
    return out;
  }

  function get(userId, roleKey) {
    const key = roleKey || "customer";
    const defaults = DEFAULTS[key] || DEFAULTS.customer;
    const stored = (ISHARA.store.get().settings || {})[userId] || {};
    return merge(merge({}, defaults), stored);
  }

  function update(userId, roleKey, patch) {
    return ISHARA.store.update(function (dbRef) {
      if (!dbRef.settings) dbRef.settings = {};
      const key = roleKey || "customer";
      const defaults = DEFAULTS[key] || DEFAULTS.customer;
      const current = merge(merge({}, defaults), dbRef.settings[userId] || {});
      dbRef.settings[userId] = merge(current, patch || {});
      return dbRef.settings[userId];
    }, "settings-updated");
  }

  function getForUser(user) {
    return get(user.user_id, roleKeyFor(user));
  }

  ISHARA.services.settings = {
    DEFAULTS: DEFAULTS,
    roleKeyFor: roleKeyFor,
    get: get,
    update: update,
    getForUser: getForUser,
    merge: merge
  };
})();
