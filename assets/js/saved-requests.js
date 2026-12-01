/* ============================================================
   ISHARA — Requests sent from the request forms
   Adds the requests saved in this browser to the sample lists.
   Load it AFTER the two request data files (they stay unchanged).
   ============================================================ */
(function () {
  "use strict";

  ISHARA.seed = ISHARA.seed || {};

  function addSaved(listName, key) {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      ISHARA.seed[listName] = (ISHARA.seed[listName] || []).concat(saved);
    } catch (e) {
      console.warn("Saved requests could not be read.", e);
    }
  }

  addSaved("interpreterRequests", "ishara_new_interpreter_requests");
  addSaved("serviceRequests", "ishara_new_service_requests");
  ISHARA.seed.requestinterpreters = ISHARA.seed.interpreterRequests;
  ISHARA.seed.requestproviders = ISHARA.seed.serviceRequests;
})();