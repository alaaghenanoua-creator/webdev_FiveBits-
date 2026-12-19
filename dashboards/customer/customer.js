/* ============================================================
   ISHARA — Customer dashboard entry point
   ============================================================ */
(function () {
  "use strict";

  const role = "customer";

  const nav = [
    { route: "overview", label: "Overview", icon: "dashboard" },
    { route: "requests", label: "My Requests", icon: "requests" },
    { route: "profile", label: "Profile", icon: "user" },
    { route: "settings", label: "Settings", icon: "settings" }
  ];

  const headerNav = [
    { label: "Find Interpreter", icon: "hand", href: "../../interpreters.html" },
    { label: "Courses", icon: "graduation-cap", href: "../../courses.html" },
    { label: "Service Providers", icon: "building", href: "../../providers.html" }
  ];

  const pageFactories = {
    overview: function (ctx) { return ISHARA.features.overviews.customer(ctx); },
    requests: function (ctx) { return ISHARA.features.requestPages.customer(ctx); },
    profile: function (ctx) { return ISHARA.features.profilePages.customer(ctx); },
    settings: function (ctx) { return ISHARA.features.settingsPages.customer(ctx); },
    help: function (ctx) { return ISHARA.features.helpPage.page(ctx); }
  };

  syncRequestDataToStore().then(function () {
    ISHARA.layout.init({
    role: role,
    roleLabel: "Customer",
    title: "ISHARA Customer Dashboard",
    nav: nav,
    headerNav: headerNav,
    pageFactories: pageFactories,
    profileRoute: "profile",
    access: function (user) { return user.roles.indexOf("customer") !== -1; },
    badges: function (route, user) {
      if (route === "requests") {
        return ISHARA.services.request.getCustomerStats(user.user_id).pending;
      }
      return null;
    },
    notices: function () { return []; }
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
