/* ============================================================
   ISHARA — Teacher dashboard entry point
   ============================================================ */
(function () {
  "use strict";

  const role = "teacher";

  const nav = [
    { route: "overview", label: "Overview", icon: "dashboard" },
    { route: "courses", label: "My Courses", icon: "book-open" },
    { route: "course-requests", label: "Course Requests", icon: "users" },
    { route: "profile", label: "Profile", icon: "user" },
    { route: "settings", label: "Settings", icon: "settings" }
  ];

  const headerNav = [
    { label: "My Courses", icon: "book-open", route: "courses" },
    { label: "Course Requests", icon: "users", route: "course-requests" },
    { label: "Profile", icon: "user", route: "profile" }
  ];

  const pageFactories = {
    overview: function (ctx) { return ISHARA.features.overviews.teacher(ctx); },
    courses: function (ctx) { return ISHARA.features.coursePages.myCourses(ctx); },
    "course-requests": function (ctx) { return ISHARA.features.coursePages.courseRequests(ctx); },
    profile: function (ctx) { return ISHARA.features.profilePages.teacher(ctx); },
    settings: function (ctx) { return ISHARA.features.settingsPages.teacher(ctx); },
    help: function (ctx) { return ISHARA.features.helpPage.page(ctx); }
  };

  ISHARA.layout.init({
    role: role,
    roleLabel: "Teacher",
    title: "ISHARA Teacher Dashboard",
    nav: nav,
    headerNav: headerNav,
    pageFactories: pageFactories,
    profileRoute: "profile",
    access: function (user) { return user.roles.indexOf("teacher") !== -1; },
    badges: function (route, user) {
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
          title: "Teacher verification pending",
          message: "Your teaching documents are waiting for admin review. You can create courses, but they also need admin approval."
        });
      } else if (verification === "rejected") {
        notices.push({
          tone: "error",
          icon: "alert",
          title: "Teacher verification rejected",
          message: "Your teaching account verification was rejected. Contact support to resolve the issue."
        });
      }
      return notices;
    }
  });
})();
