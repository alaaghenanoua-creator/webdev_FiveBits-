/* ============================================================
   ISHARA — Analytics service
   Real local page views are stored separately from the seeded demo
   analytics so the two are never mixed.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.services = ISHARA.services || {};

  let serverOverview = null;
  const LOCAL_KEY = "ishara.analytics.local.v1";

  function readLocal() {
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function writeLocal(list) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(list)); }
    catch (error) { console.warn("[ISHARA] Local analytics could not be saved.", error); }
  }

  function trackPageView(role, route) {
    const list = readLocal();
    list.push({ at: new Date().toISOString(), role: role, route: route });
    while (list.length > 500) list.shift();
    writeLocal(list);
    if (typeof recordDashboardPageView === "function") {
      return recordDashboardPageView(role, route).catch(function (error) {
        console.warn("[ISHARA] Could not record dashboard activity.", error);
      });
    }
    return Promise.resolve();
  }

  function getLocalStats() {
    const list = readLocal();
    const byRole = {};
    const byRoute = {};
    const today = new Date().toDateString();
    let todayCount = 0;
    list.forEach(function (entry) {
      byRole[entry.role] = (byRole[entry.role] || 0) + 1;
      byRoute[entry.route] = (byRoute[entry.route] || 0) + 1;
      if (new Date(entry.at).toDateString() === today) todayCount++;
    });
    return {
      total: list.length,
      today: todayCount,
      byRole: byRole,
      byRoute: byRoute,
      source: "local-tracking"
    };
  }

  function getDemoAnalytics() {
    const data = ISHARA.store.get().analytics;
    return data && data.demo ? data.demo : null;
  }

  function getPlatformStats() {
    return {
      users: ISHARA.services.user.getSummary(),
      requests: ISHARA.services.request.getPlatformStats(),
      verification: ISHARA.services.verification.getQueueSummary(),
      courses: {
        total: ISHARA.services.course.getAllCourses().length,
        approved: ISHARA.services.course.getAllCourses().filter(function (c) {
          return c.verification_status === "approved";
        }).length,
        pending: ISHARA.services.course.getAllCourses().filter(function (c) {
          return c.verification_status === "pending";
        }).length,
        rejected: ISHARA.services.course.getAllCourses().filter(function (c) {
          return c.verification_status === "rejected";
        }).length
      }
    };
  }

  ISHARA.services.analytics = {
    setServerOverview: function (data) { serverOverview = data; },
    getServerOverview: function () { return serverOverview; },
    LOCAL_KEY: LOCAL_KEY,
    trackPageView: trackPageView,
    getLocalStats: getLocalStats,
    getDemoAnalytics: getDemoAnalytics,
    getPlatformStats: getPlatformStats
  };
})();
