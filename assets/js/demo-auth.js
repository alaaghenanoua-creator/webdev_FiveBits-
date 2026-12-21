
/* ============================================================
   ISHARA — demo account helper

   Lists the sample accounts shown on the login page and gives
   the path of each dashboard. Sign-in itself is done by
   api/users.php. Remove the demo panel before real use.
   ============================================================ */

(function () {
  "use strict";

  // ----------------------------------------------------------
  // 1. PREDEFINED DEMO ACCOUNTS
  // ----------------------------------------------------------
  // This array acts like a fake database of example users.
  //
  // Each object represents one account.
  //
  // user_id     = unique identifier of the user
  // full_name  = user's name
  // email      = login email
  // password   = demo password
  // dashboard  = dashboard folder/type used after login
  // label      = readable name used in the demo accounts panel

  var ACCOUNTS = [
    { user_id: "cust-001", full_name: "Amina Yusuf", email: "amina.yusuf@example.com", password: "Customer@123", dashboard: "customer", label: "Customer" },
    { user_id: "inter-001", full_name: "Daniel Mwangi", email: "daniel.mwangi@example.com", password: "Interpreter@123", dashboard: "interpreter", label: "Interpreter" },
    { user_id: "teach-001", full_name: "Sara Haddad", email: "sara.haddad@example.com", password: "Teacher@123", dashboard: "teacher", label: "Teacher" },
    { user_id: "inter-002", full_name: "Karim Nasser", email: "karim.nasser@example.com", password: "InterTeach@123", dashboard: "interpreter-teacher", label: "Interpreter-Teacher" },
    { user_id: "serv-001", full_name: "Layla Trabelsi", email: "layla.trabelsi@bridgeaccess.example", password: "Provider@123", dashboard: "service-provider", label: "Service Provider" },
    { user_id: "admin-001", full_name: "Nadia Ferchichi", email: "nadia.ferchichi@ishara.example", password: "Admin@123", dashboard: "admin", label: "Admin" },

    // Additional sample accounts.
    // Some of these accounts are used to simulate pending verification.
    { user_id: "cust-002", full_name: "Marc Lefevre", email: "marc.lefevre@example.com", password: "Customer@123", dashboard: "customer", label: "Customer 2" },
    { user_id: "cust-003", full_name: "Emna Trabelsi", email: "emna.trabelsi@example.com", password: "Customer@123", dashboard: "customer", label: "Customer 3" },
    { user_id: "inter-003", full_name: "Salma Bouazizi", email: "salma.bouazizi@example.com", password: "Interpreter@123", dashboard: "interpreter", label: "Interpreter (pending)" },
    { user_id: "teach-003", full_name: "Omar Kacem", email: "omar.kacem@example.com", password: "Teacher@123", dashboard: "teacher", label: "Teacher (pending)" },
    { user_id: "serv-002", full_name: "Nizar Ben Amor", email: "nizar.benamor@handspeak.example", password: "Provider@123", dashboard: "service-provider", label: "Provider (pending)" }
  ];


  // ----------------------------------------------------------
  // 2. ALLOWED DASHBOARDS
  // ----------------------------------------------------------
  // This array contains the names of dashboards that exist.
  //
  // We use it later to make sure we don't generate a URL
  // for an unknown or invalid dashboard name.

  var DASHBOARDS = [
    "customer",
    "interpreter",
    "teacher",
    "interpreter-teacher",
    "service-provider",
    "admin"
  ];


  // ----------------------------------------------------------
  // 3. GENERATE A DASHBOARD URL
  // ----------------------------------------------------------
  // Receives a dashboard name, for example "customer".
  //
  // Returns the path to that dashboard's HTML file.
  // If the name isn't in our allowed list, returns null.

  function dashboardUrl(dashboard) {

    // indexOf() searches the array for the given value.
    // If it doesn't find it, it returns -1.
    //
    // So if dashboard isn't allowed, stop and return null.
    if (DASHBOARDS.indexOf(dashboard) === -1) return null;

    // Build the path using string concatenation (+).
    //
    // Example:
    // dashboard = "customer"
    //
    // Result:
    // dashboards/customer/customer.html
    return "dashboards/" + dashboard + "/" + dashboard + ".html";
  }


  // ----------------------------------------------------------
  // 4. GET DEMO ACCOUNTS FOR THE LOGIN PAGE
  // ----------------------------------------------------------
  // Only fills the demo panel. The real password check happens
  // on the server, in api/users.php.

  function listDemoAccounts() {
    return ACCOUNTS.map(function (a) {
      return { email: a.email, password: a.password, label: a.label };
    });
  }


  // ----------------------------------------------------------
  // 5. MAKE THE FUNCTIONS AVAILABLE TO OTHER JS FILES
  // ----------------------------------------------------------

  window.DemoAuth = {

    // Function that constructs the dashboard URL.
    dashboardUrl: dashboardUrl,

    // Function that returns accounts for the demo panel.
    listDemoAccounts: listDemoAccounts

  };

})(); // End of IIFE