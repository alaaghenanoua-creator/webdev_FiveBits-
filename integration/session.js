/* ============================================================
   ISHARA — Dashboard session guard (DEMO)
   ------------------------------------------------------------
   Loaded in the <head> of every dashboard page. It:
     1. Reads the session saved by the login page
        (sessionStorage, or localStorage if "Remember me" was ticked).
     2. Sends visitors who are not signed in to the login page.
     3. Sends visitors to THEIR dashboard if they opened another one.
     4. Tells current-user.js who is signed in (ISHARA_BOOT_USER).
     5. Registers the Log out hook (clears the session).

   The session holds only { user_id, dashboard } — never a password.

   Dev shortcut: pages opened with ?as=<user_id> skip the guard so
   the team can still preview any account.

   Real backend later: replace getSession() with a call that checks
   the server session / token.
   ============================================================ */
(function () {
  "use strict";

  var KEY = "ishara.session";
  var LOGIN_URL = "../../login.html";
  var DASHBOARDS = ["customer", "interpreter", "teacher", "interpreter-teacher", "service-provider", "admin"];

  function read(store) {
    try { var raw = store.getItem(KEY); return raw ? JSON.parse(raw) : null; }
    catch (error) { return null; }
  }
  function getSession() {
    var s = null;
    try { s = read(window.sessionStorage); } catch (e) { /* blocked */ }
    if (!s) { try { s = read(window.localStorage); } catch (e) { /* blocked */ } }
    return s;
  }
  function clearSession() {
    try { sessionStorage.removeItem(KEY); } catch (e) { /* noop */ }
    try { localStorage.removeItem(KEY); } catch (e) { /* noop */ }
  }

  window.IsharaSession = { get: getSession, clear: clearSession, KEY: KEY, LOGIN_URL: LOGIN_URL };

  // Which dashboard is this page? Taken from the file name, e.g. ".../admin/admin.html"
  var file = window.location.pathname.split("/").pop() || "";
  var page = file.replace(/\.html?$/i, "");

  // Dev preview (?as=...) skips the guard
  var devPreview = false;
  try { devPreview = new URLSearchParams(window.location.search).has("as"); } catch (e) { /* old browser */ }

  if (!devPreview && DASHBOARDS.indexOf(page) !== -1) {
    var session = getSession();
    var valid = session && session.user_id && DASHBOARDS.indexOf(session.dashboard) !== -1;

    if (!valid) {
      clearSession();
      window.location.replace(LOGIN_URL);
    } else if (session.dashboard !== page) {
      // Signed in, but this is not their dashboard -> send them to their own
      window.location.replace("../" + session.dashboard + "/" + session.dashboard + ".html");
    } else {
      window.ISHARA_BOOT_USER = { user_id: session.user_id };
    }
  }

  // Log out hook — registered once the page (and current-user.js) have loaded
  document.addEventListener("DOMContentLoaded", function () {
    var integ = window.ISHARA && window.ISHARA.integration;
    if (integ && integ.registerAuthHooks) {
      integ.registerAuthHooks({
        logout: function () {
          clearSession();
          // End the PHP session too (keepalive lets it finish during the redirect)
          fetch("../../api/users.php?action=logout", {
            method: "POST", headers: { "Content-Type": "application/json" }, keepalive: true
          }).catch(function () {});
          window.location.replace(LOGIN_URL);
          return { status: "signed-out" };
        }
      });
    }
  });
})();
