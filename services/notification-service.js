/* ============================================================
   ISHARA — Notification service
   `push` is used inside another service's store.update() mutator so
   that an event and its notification are saved atomically. `notify`
   is the standalone form.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.services = ISHARA.services || {};

  function db() { return ISHARA.store.get(); }

  function push(dbRef, userId, payload) {
    if (!dbRef.notifications) dbRef.notifications = [];
    const id = ISHARA.store.nextId("n", dbRef.notifications);
    const record = {
      notification_id: id,
      user_id: userId,
      type: payload.type || "system",
      title: String(payload.title || "Notification"),
      message: String(payload.message || ""),
      created_at: payload.created_at || new Date().toISOString(),
      read: false,
      link: payload.link || null,
      related_id: payload.related_id || null
    };
    dbRef.notifications.unshift(record);
    if (dbRef.notifications.length > 300) dbRef.notifications.length = 300;
    return record;
  }

  function notify(userId, payload) {
    return ISHARA.store.update(function (dbRef) {
      return push(dbRef, userId, payload);
    }, "notification");
  }

  function pushAdmins(dbRef, payload) {
    const admins = dbRef.users.filter(function (u) {
      return Array.isArray(u.roles) && u.roles.indexOf("admin") !== -1;
    });
    return admins.map(function (admin) {
      return push(dbRef, admin.user_id, payload);
    });
  }

  function notifyAdmins(payload) {
    return ISHARA.store.update(function (dbRef) { return pushAdmins(dbRef, payload); }, "notification");
  }

  function getForUser(userId, options) {
    const opts = options || {};
    let list = db().notifications
      .filter(function (n) { return n.user_id === userId; })
      .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
    if (opts.unreadOnly) list = list.filter(function (n) { return !n.read; });
    if (opts.limit) list = list.slice(0, opts.limit);
    return list;
  }

  function unreadCount(userId) {
    return db().notifications.filter(function (n) {
      return n.user_id === userId && !n.read;
    }).length;
  }

  function markRead(notificationId) {
    return ISHARA.store.update(function (dbRef) {
      const item = dbRef.notifications.find(function (n) {
        return n.notification_id === notificationId;
      });
      if (item) item.read = true;
      return item || null;
    }, "notification-read");
  }

  function markAllRead(userId) {
    return ISHARA.store.update(function (dbRef) {
      let count = 0;
      dbRef.notifications.forEach(function (n) {
        if (n.user_id === userId && !n.read) { n.read = true; count++; }
      });
      return count;
    }, "notifications-read");
  }

  ISHARA.services.notification = {
    push: push,
    notify: notify,
    pushAdmins: pushAdmins,
    notifyAdmins: notifyAdmins,
    getForUser: getForUser,
    unreadCount: unreadCount,
    markRead: markRead,
    markAllRead: markAllRead
  };
})();
