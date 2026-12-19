/* ============================================================
   ISHARA — Admin dashboard entry point
   ============================================================ */
(function () {
  "use strict";

  const role = "admin";

  const nav = [
    { route: "overview", label: "Overview", icon: "dashboard" },
    { route: "account-verification", label: "Account Verification", icon: "shield-check" },
    { route: "course-verification", label: "Course Verification", icon: "book-open" },
    { route: "role-upgrades", label: "Role Upgrade Requests", icon: "award" },
    { route: "account-management", label: "Account Management", icon: "users" },
    { route: "verification-history", label: "Verification History", icon: "list" },
    { route: "profile", label: "Profile", icon: "user" },
    { route: "settings", label: "Settings", icon: "settings" }
  ];

  const headerNav = [
    { label: "Accounts", icon: "shield-check", route: "account-verification" },
    { label: "Courses", icon: "book-open", route: "course-verification" },
    { label: "Role upgrades", icon: "award", route: "role-upgrades" }
  ];

  const pageFactories = {
    overview: function (ctx) { return ISHARA.features.overviews.admin(ctx); },
    "account-verification": function (ctx) { return ISHARA.features.adminPages.accountVerification(ctx); },
    "course-verification": function (ctx) { return ISHARA.features.adminPages.courseVerification(ctx); },
    "role-upgrades": function (ctx) { return ISHARA.features.adminPages.roleUpgrades(ctx); },
    "account-management": function (ctx) { return ISHARA.features.adminPages.accountManagement(ctx); },
    "verification-history": function (ctx) { return ISHARA.features.adminPages.verificationHistory(ctx); },
    profile: function (ctx) { return ISHARA.features.profilePages.admin(ctx); },
    settings: function (ctx) { return ISHARA.features.settingsPages.admin(ctx); },
    help: function (ctx) { return ISHARA.features.helpPage.page(ctx); }
  };

  ISHARA.layout.init({
    role: role,
    roleLabel: "Administrator",
    title: "ISHARA Admin Dashboard",
    nav: nav,
    headerNav: headerNav,
    pageFactories: pageFactories,
    profileRoute: "profile",
    access: function (user) { return user.roles.indexOf("admin") !== -1; },
    badges: function (route, user) {
      const pending = ISHARA.services.verification.getPendingCounts();
      if (route === "account-verification") return pending.account;
      if (route === "course-verification") return pending.course;
      if (route === "role-upgrades") return pending.roleUpgrades;
      return null;
    },
    notices: function () { return []; }
  });
})();
