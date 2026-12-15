
/* ============================================================
   ISHARA — DEMO AUTHENTICATION (front-end simulation only)

   This file simulates the authentication process without a real
   server or database.

   It:
   - Stores example accounts inside this file.
   - Reads accounts created through registration from localStorage.
   - Checks the email and password when someone logs in.
   - Returns the user's information if the login is successful.
   - Helps the login page display demo account credentials.
   - Provides the URL of the correct dashboard.

   IMPORTANT:
   This is only a demo. Passwords are stored as plain text.
   This is NOT secure authentication and must not be used in production.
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
  // 4. SIGN IN — CHECK EMAIL AND PASSWORD
  // ----------------------------------------------------------
  // Receives the email and password entered in the login form.
  //
  // Returns a Promise because the result is delivered later,
  // just like a real request to a server would be.

  function signIn(email, password) {

    // A Promise represents a result that will be available later.
    //
    // resolve() is the function we use to deliver that result
    // and finish the Promise.
    return new Promise(function (resolve) {

      // Simulate a small network/server delay (600 milliseconds).
      // This is only for the demo; no real server is contacted.
      setTimeout(function () {

        // Normalize the email before comparing it.
        //
        // email || ""    -> use an empty string if email is missing
        // String(...)   -> convert the value into text
        // trim()        -> remove spaces around it
        // toLowerCase() -> make the email lowercase
        //
        // This prevents spaces or capital letters in the email
        // from causing an unnecessary login failure.
        var wanted = String(email || "").trim().toLowerCase();


        // ----------------------------------------------------
        // 4A. READ ACCOUNTS CREATED THROUGH REGISTRATION
        // ----------------------------------------------------
        // Start with an empty array in case reading the storage
        // fails or no registered accounts exist.
        var dynamic = [];

        try {

          // localStorage stores data as text.
          //
          // getItem() retrieves the value saved under this key:
          // "ishara.registeredCredentials"
          //
          // If nothing is saved, use the JSON text "[]",
          // which represents an empty array.
          //
          // JSON.parse() converts that text into JavaScript data.
          dynamic = JSON.parse(
            localStorage.getItem("ishara.registeredCredentials") || "[]"
          );

        } catch (e) {

          // If the stored text is invalid JSON, JSON.parse()
          // throws an error.
          //
          // catch prevents that error from stopping this script.
          // dynamic stays as the empty array we initialized above.
        }


        // ----------------------------------------------------
        // 4B. COMBINE ALL ACCOUNT SOURCES
        // ----------------------------------------------------
        // ACCOUNTS = predefined demo accounts
        // dynamic   = accounts created through registration
        //
        // concat() combines arrays and returns a new array.
        //
        // Array.isArray() checks that dynamic is actually an array.
        // If it isn't, we use an empty array instead.

        var allAccounts = ACCOUNTS.concat(
          Array.isArray(dynamic) ? dynamic : []
        );


        // ----------------------------------------------------
        // 4C. SEARCH FOR A MATCHING ACCOUNT
        // ----------------------------------------------------
        // filter() examines every account in allAccounts.
        //
        // "a" represents the current account being examined.
        //
        // An account passes only if BOTH its email and password
        // match the values entered by the user.

        var match = allAccounts.filter(function (a) {

          // Compare emails without case sensitivity.
          // Compare passwords exactly (passwords are case-sensitive).
          return String(a.email || "").toLowerCase() === wanted
            && a.password === password;

        })[0];

        // filter() returns an array of matching accounts.
        // [0] takes the first matching account object.
        //
        // If there are no matches, [0] will be undefined.


        // ----------------------------------------------------
        // 4D. HANDLE INVALID CREDENTIALS
        // ----------------------------------------------------
        // If match is undefined, no account passed both checks.
        //
        // !match means "match does not exist / is falsy".

        if (!match) {

          // Deliver a failure result to whoever called signIn().
          resolve({
            ok: false,
            reason: "invalid_credentials"
          });

          // Stop here.
          // Don't continue to the success result below.
          return;
        }


        // ----------------------------------------------------
        // 4E. HANDLE SUCCESSFUL LOGIN
        // ----------------------------------------------------
        // If we reach this point, the email and password matched.
        //
        // Return only the information needed by the login page.
        // We do NOT include the password in this result.

        resolve({
          ok: true,
          user_id: match.user_id,
          dashboard: match.dashboard,
          full_name: match.full_name || ""
        });

      }, 600); // End of simulated delay

    }); // End of Promise
  }


  // ----------------------------------------------------------
  // 5. GET DEMO ACCOUNTS FOR THE LOGIN PAGE
  // ----------------------------------------------------------
  // This function is separate from signIn().
  //
  // signIn() checks credentials.
  // listDemoAccounts() provides data for displaying the sample
  // account credentials in the login page's demo panel.

  function listDemoAccounts() {

    // Start with an empty array for safety.
    var dynamic = [];

    try {

      // Read accounts created through registration from storage.
      // If the key doesn't exist, parse an empty array instead.
      dynamic = JSON.parse(
        localStorage.getItem("ishara.registeredCredentials") || "[]"
      );

    } catch (e) {

      // If parsing fails, keep dynamic as an empty array.
    }


    // Combine predefined accounts with registered accounts.
    //
    // map() transforms each account into a smaller object.
    // We only keep the email, password and label because
    // those are the properties needed for the demo panel.

    return ACCOUNTS.concat(
      Array.isArray(dynamic) ? dynamic : []
    ).map(function (a) {

      // Create and return a NEW smaller object for each account.
      return {
        email: a.email,
        password: a.password,
        label: a.label
      };

    });
  }


  // ----------------------------------------------------------
  // 6. MAKE THE FUNCTIONS AVAILABLE TO OTHER JS FILES
  // ----------------------------------------------------------
  // Everything above is inside this IIFE, so it is private.
  //
  // We deliberately expose these three functions through a single
  // object attached to window.
  //
  // Other scripts can now access:
  //
  // DemoAuth.signIn(...)
  // DemoAuth.dashboardUrl(...)
  // DemoAuth.listDemoAccounts(...)

  window.DemoAuth = {

    // Function that checks login credentials.
    signIn: signIn,

    // Function that constructs the dashboard URL.
    dashboardUrl: dashboardUrl,

    // Function that returns accounts for the demo panel.
    listDemoAccounts: listDemoAccounts

  };

})(); // End of IIFE
