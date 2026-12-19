/* ============================================================
   ISHARA — Interpreter dashboard entry point
   ============================================================ */
(function () {
  "use strict";

  const role = "interpreter";

  const nav = [
    { route: "overview", label: "Overview", icon: "dashboard" },
    { route: "incoming", label: "Incoming Requests", icon: "inbox" },
    { route: "appointments", label: "My Appointments", icon: "calendar-check" },
    { route: "profile", label: "Profile", icon: "user" },
    { route: "settings", label: "Settings", icon: "settings" }
  ];

  const headerNav = [
    { label: "Incoming", icon: "inbox", route: "incoming" },
    { label: "Appointments", icon: "calendar", route: "appointments" },
    { label: "Teaching role", icon: "graduation-cap", route: "profile" }
  ];

  const pageFactories = {
    overview: function (ctx) { return ISHARA.features.overviews.interpreter(ctx); },
    incoming: function (ctx) { return ISHARA.features.requestPages.incoming(ctx); },
    appointments: function (ctx) { return ISHARA.features.requestPages.appointments(ctx); },
    profile: function (ctx) { return ISHARA.features.profilePages.interpreter(ctx); },
    settings: function (ctx) { return ISHARA.features.settingsPages.interpreter(ctx); },
    help: function (ctx) { return ISHARA.features.helpPage.page(ctx); }
  };

  syncRequestDataToStore().then(function () {
    ISHARA.layout.init({
    role: role,
    roleLabel: "Interpreter",
    title: "ISHARA Interpreter Dashboard",
    nav: nav,
    headerNav: headerNav,
    pageFactories: pageFactories,
    profileRoute: "profile",
    access: function (user) { return user.roles.indexOf("interpreter") !== -1; },
    badges: function (route, user) {
      if (route === "incoming") {
        return ISHARA.services.request.getInterpreterStats(user.user_id).pending;
      }
      if (route === "appointments") {
        return ISHARA.services.request.getInterpreterStats(user.user_id).upcoming;
      }
      return null;
    },
    notices: function (user) {
      const notices = [];
      if (user.roles.indexOf("teacher") !== -1) {
        notices.push({
          tone: "success",
          icon: "badge-check",
          title: "Teaching role active",
          message: "Your account also has teacher access. Use the combined dashboard for courses and enrollments.",
          action: { label: "Open interpreter-teacher dashboard", href: "../interpreter-teacher/interpreter-teacher.html#profile" }
        });
      }
      const verification = user.interpreter && user.interpreter.verification_status;
      if (verification === "pending") {
        notices.push({
          tone: "warning",
          icon: "shield",
          title: "Account verification pending",
          message: "Your interpreter documents are waiting for admin review. Your public profile is hidden until approval."
        });
      } else if (verification === "rejected") {
        notices.push({
          tone: "error",
          icon: "alert",
          title: "Verification rejected",
          message: "Your account verification was rejected. Contact support or review your profile for details."
        });
      }
      return notices;
    }
    });
  }).catch(function (error) {
    console.error("Could not load requests from the PHP API:", error);
    const page = document.getElementById("page-root");
    if (page) {
      page.innerHTML = '<section class="card" style="padding:24px"><h2>Could not load requests</h2><p>' +
        String(error.message || error) +
        '</p><button type="button" class="btn btn-primary" onclick="window.location.reload()">Retry</button></section>';
    }
  });
})();
