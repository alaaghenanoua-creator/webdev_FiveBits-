/* ============================================================
   ISHARA — Interpreter-Teacher dashboard entry point
   One central account, two roles.
   ============================================================ */
(function () {
  "use strict";

  const role = "interpreter-teacher";

  const nav = [
    { route: "overview", label: "Overview", icon: "dashboard" },
    { route: "incoming", label: "Incoming Interpretation Requests", icon: "inbox" },
    { route: "appointments", label: "My Appointments", icon: "calendar-check" },
    { route: "courses", label: "My Courses", icon: "book-open" },
    { route: "course-requests", label: "Course Requests", icon: "users" },
    { route: "profile", label: "Profile", icon: "user" },
    { route: "settings", label: "Settings", icon: "settings" }
  ];

  const headerNav = [
    { label: "Incoming", icon: "inbox", route: "incoming" },
    { label: "Appointments", icon: "calendar", route: "appointments" },
    { label: "Course Requests", icon: "users", route: "course-requests" }
  ];

  const pageFactories = {
    overview: function (ctx) { return ISHARA.features.overviews.interpreterTeacher(ctx); },
    incoming: function (ctx) { return ISHARA.features.requestPages.incoming(ctx); },
    appointments: function (ctx) { return ISHARA.features.requestPages.appointments(ctx); },
    courses: function (ctx) { return ISHARA.features.coursePages.myCourses(ctx); },
    "course-requests": function (ctx) { return ISHARA.features.coursePages.courseRequests(ctx); },
    profile: function (ctx) { return ISHARA.features.profilePages.interpreterTeacher(ctx); },
    settings: function (ctx) { return ISHARA.features.settingsPages.interpreterTeacher(ctx); },
    help: function (ctx) { return ISHARA.features.helpPage.page(ctx); }
  };

  // Match the regular Interpreter dashboard: load request records from the PHP
  // APIs before initializing pages that use the shared request actions.
  syncRequestDataToStore().then(function () {
    ISHARA.layout.init({
    role: role,
    roleLabel: "Interpreter-Teacher",
    title: "ISHARA Interpreter-Teacher Dashboard",
    nav: nav,
    headerNav: headerNav,
    pageFactories: pageFactories,
    profileRoute: "profile",
    access: function (user) {
      return user.roles.indexOf("interpreter") !== -1 && user.roles.indexOf("teacher") !== -1;
    },
    badges: function (route, user) {
      if (route === "incoming") {
        return ISHARA.services.request.getInterpreterStats(user.user_id).pending;
      }
      if (route === "appointments") {
        return ISHARA.services.request.getInterpreterStats(user.user_id).upcoming;
      }
      if (route === "course-requests") {
        return ISHARA.services.request.getCourseRequestStats(user.user_id).pending;
      }
      if (route === "courses") {
        return ISHARA.services.course.getCourseStats(user.user_id).pending;
      }
      return null;
    },
    notices: function (user) {
      const notices = [];
      const verification = user.teacher && user.teacher.verification_status;
      if (verification === "pending") {
        notices.push({
          tone: "warning",
          icon: "shield",
          title: "Teaching verification pending",
          message: "Your teaching documents are waiting for admin review. New courses also need admin approval before public listing."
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
