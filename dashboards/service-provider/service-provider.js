/* ============================================================
   ISHARA — Service provider dashboard entry point
   ============================================================ */
(function () {
  "use strict";

  const role = "service-provider";

  const nav = [
    { route: "overview", label: "Overview", icon: "dashboard" },
    { route: "service-requests", label: "Service Requests", icon: "inbox" },
    { route: "my-services", label: "My Services", icon: "briefcase" },
    { route: "availability", label: "Availability", icon: "calendar" },
    { route: "profile", label: "Organization Profile", icon: "building" },
    { route: "settings", label: "Settings", icon: "settings" }
  ];

  const headerNav = [
    { label: "Requests", icon: "inbox", route: "service-requests" },
    { label: "Availability", icon: "calendar", route: "availability" },
    { label: "Services", icon: "briefcase", route: "my-services" }
  ];

  const pageFactories = {
    overview: function (ctx) { return ISHARA.features.overviews.provider(ctx); },
    "service-requests": function (ctx) { return ISHARA.features.providerPages.serviceRequests(ctx); },
    "my-services": function (ctx) { return ISHARA.features.providerPages.myServices(ctx); },
    availability: function (ctx) { return ISHARA.features.providerPages.availability(ctx); },
    profile: function (ctx) { return ISHARA.features.profilePages.provider(ctx); },
    settings: function (ctx) { return ISHARA.features.settingsPages.provider(ctx); },
    help: function (ctx) { return ISHARA.features.helpPage.page(ctx); }
  };

  syncRequestDataToStore().then(function () {
    ISHARA.layout.init({
    role: role,
    roleLabel: "Service Provider",
    title: "ISHARA Service Provider Dashboard",
    nav: nav,
    headerNav: headerNav,
    pageFactories: pageFactories,
    profileRoute: "profile",
    access: function (user) { return user.roles.indexOf("service_provider") !== -1; },
    badges: function (route, user) {
      if (route === "service-requests") {
        return ISHARA.services.request.getProviderStats(user.user_id).pending;
      }
      return null;
    },
    notices: function (user) {
      const notices = [];
      const verification = user.provider && user.provider.verification_status;
      if (verification === "pending") {
        notices.push({
          tone: "warning",
          icon: "shield",
          title: "Organization verification pending",
          message: "Your organization documents are waiting for admin review. Your public provider profile stays hidden until approval."
        });
      } else if (verification === "rejected") {
        notices.push({
          tone: "error",
          icon: "alert",
          title: "Organization verification rejected",
          message: "Your organization verification was rejected. Contact support to resolve the issue."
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
