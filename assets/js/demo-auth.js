/* ============================================================
   ISHARA — DEMO AUTHENTICATION (front-end simulation only)
   ------------------------------------------------------------
   This file stands in for the real sign-in API.
     - It is the ONLY place passwords exist.
     - It is loaded by the login page only (never by dashboards).
     - Passwords are plain text because this is a throwaway demo.

   When the real backend exists:
     1. Replace DemoAuth.signIn() with a fetch() to the auth API.
     2. Delete this file.
   Keep the same return shape: { ok, user_id, dashboard }.
   ============================================================ */
(function () {
  "use strict";

  // user_id values match ishara/data/users-data.js.
  // `dashboard` is the folder name inside ishara/dashboards/.
  var ACCOUNTS = [
    { user_id: "cust-001", full_name: "Amina Yusuf",  email: "amina.yusuf@example.com",          password: "Customer@123",    dashboard: "customer",            label: "Customer" },
    { user_id: "inter-001", full_name: "Daniel Mwangi", email: "daniel.mwangi@example.com",        password: "Interpreter@123", dashboard: "interpreter",         label: "Interpreter" },
    { user_id: "teach-001", full_name: "Sara Haddad", email: "sara.haddad@example.com",          password: "Teacher@123",     dashboard: "teacher",             label: "Teacher" },
    { user_id: "inter-002", full_name: "Karim Nasser", email: "karim.nasser@example.com",         password: "InterTeach@123",  dashboard: "interpreter-teacher", label: "Interpreter-Teacher" },
    { user_id: "serv-001", full_name: "Layla Trabelsi",  email: "layla.trabelsi@bridgeaccess.example", password: "Provider@123", dashboard: "service-provider",    label: "Service Provider" },
    { user_id: "admin-001", full_name: "Nadia Ferchichi", email: "nadia.ferchichi@ishara.example",   password: "Admin@123",       dashboard: "admin",               label: "Admin" },

    // Extra sample accounts (some are still pending verification)
    { user_id: "cust-002", full_name: "Marc Lefevre",  email: "marc.lefevre@example.com",         password: "Customer@123",    dashboard: "customer",            label: "Customer 2" },
    { user_id: "cust-003", full_name: "Emna Trabelsi",  email: "emna.trabelsi@example.com",        password: "Customer@123",    dashboard: "customer",            label: "Customer 3" },
    { user_id: "inter-003", full_name: "Salma Bouazizi", email: "salma.bouazizi@example.com",       password: "Interpreter@123", dashboard: "interpreter",         label: "Interpreter (pending)" },
    { user_id: "teach-003", full_name: "Omar Kacem", email: "omar.kacem@example.com",           password: "Teacher@123",     dashboard: "teacher",             label: "Teacher (pending)" },
    { user_id: "serv-002", full_name: "Nizar Ben Amor",  email: "nizar.benamor@handspeak.example",  password: "Provider@123",    dashboard: "service-provider",    label: "Provider (pending)" }
  ];

  var DASHBOARDS = ["customer", "interpreter", "teacher", "interpreter-teacher", "service-provider", "admin"];

  // Path from the site root (login.html) to a dashboard
  function dashboardUrl(dashboard) {
    if (DASHBOARDS.indexOf(dashboard) === -1) return null;
    return "dashboards/" + dashboard + "/" + dashboard + ".html";
  }

  // Simulates POST /api/login. Resolves after a short delay like a network call.
  // Never returns the password.
  function signIn(email, password) {
    return new Promise(function (resolve) {
      setTimeout(function () {
        var wanted = String(email || "").trim().toLowerCase();
        var dynamic = [];
        try { dynamic = JSON.parse(localStorage.getItem("ishara.registeredCredentials") || "[]"); } catch (e) {}
        var allAccounts = ACCOUNTS.concat(Array.isArray(dynamic) ? dynamic : []);
        var match = allAccounts.filter(function (a) {
          return String(a.email || "").toLowerCase() === wanted && a.password === password;
        })[0];
        if (!match) { resolve({ ok: false, reason: "invalid_credentials" }); return; }
        resolve({ ok: true, user_id: match.user_id, dashboard: match.dashboard, full_name: match.full_name || "" });
      }, 600);
    });
  }

  // For the "demo accounts" helper panel on the login page
  function listDemoAccounts() {
    var dynamic = [];
    try { dynamic = JSON.parse(localStorage.getItem("ishara.registeredCredentials") || "[]"); } catch (e) {}
    return ACCOUNTS.concat(Array.isArray(dynamic) ? dynamic : []).map(function (a) {
      return { email: a.email, password: a.password, label: a.label };
    });
  }

  window.DemoAuth = {
    signIn: signIn,
    dashboardUrl: dashboardUrl,
    listDemoAccounts: listDemoAccounts
  };
})();
