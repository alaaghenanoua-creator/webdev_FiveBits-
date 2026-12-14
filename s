[1mdiff --git a/assets/js/Interpreter.js b/assets/js/interpreter-profile.js[m
[1mindex d40d8db..c32353b 100644[m
[1m--- a/assets/js/Interpreter.js[m
[1m+++ b/assets/js/interpreter-profile.js[m
[36m@@ -1,48 +1,38 @@[m
[31m-const REQUEST_URL = "../dashboards/customer/customer.html";[m
[32m+[m[32m(function () {[m
[32m+[m[32m  "use strict";[m
 [m
[31m-function showInterpreter() {[m
[31m-  const id = getId() || (ISHARA.publicData.getAllApprovedInterpreters()[0] || {}).user_id;[m
[31m-  const interpreter = id ? ISHARA.publicData.getInterpreterById(id) : null;[m
[32m+[m[32m  var P = window.ProfilePage;[m
[32m+[m[32m  var id = P.getId() || (ISHARA.publicData.getAllApprovedInterpreters()[0] || {}).user_id;[m
[32m+[m[32m  var REQUEST_URL = id ? "request-interpreter.html?interpreter=" + encodeURIComponent(id) : "request-interpreter.html";[m
[32m+[m[32m  var p = id ? ISHARA.publicData.getInterpreterById(id) : null;[m
[32m+[m[32m  if (!p) { P.notFound(); return; }[m
 [m
[31m-  if (!interpreter) {[m
[31m-    notFound();[m
[31m-    return;[m
[31m-  }[m
[32m+[m[32m  document.title = p.full_name + " – ISHARA";[m
 [m
[31m-  const methods = methodNames(interpreter.service_methods);[m
[32m+[m[32m  P.text("interpreter-name", p.full_name);[m
[32m+[m[32m  P.setPhoto(P.$("profile-photo"), p.profile_picture, p.full_name);[m
[32m+[m[32m  P.text("interpreter-location", P.place(p.location));[m
[32m+[m[32m  P.text("interpreter-methods", P.methods(p.service_methods).join(" & ") || "—");[m
 [m
[31m-  document.title = interpreter.full_name + " – ISHARA";[m
[32m+[m[32m  P.text("interpreter-experience", p.years_experience ? p.years_experience + " years" : "New");[m
[32m+[m[32m  P.text("interpreter-languages-count", String(p.languages.length));[m
[32m+[m[32m  P.text("interpreter-certs-count", String(p.certificates.length));[m
 [m
[31m-  setText("#interpreter-name", interpreter.full_name);[m
[31m-  showPhoto(document.querySelector("#profile-photo"), interpreter.profile_picture, interpreter.full_name);[m
[31m-  setText("#interpreter-location", placeText(interpreter.location));[m
[31m-  setText("#interpreter-methods", methods.join(" & ") || "—");[m
[32m+[m[32m  P.text("bio", p.bio || "This interpreter has not written a bio yet.");[m
 [m
[31m-  setText("#interpreter-experience", interpreter.years_experience ? `${interpreter.years_experience} years` : "New");[m
[31m-  setText("#interpreter-languages-count", String(interpreter.languages.length));//length here is to count number of languages [m
[31m-  setText("#interpreter-certs-count", String(interpreter.certificates.length));[m
[32m+[m[32m  P.chips("interpreter-languages", p.languages);[m
[32m+[m[32m  P.chips("interpreter-services", P.methods(p.service_methods));[m
[32m+[m[32m  P.listItems("interpreter-certs", p.certificates.map(function (c) {[m
[32m+[m[32m    return c.title + " · " + c.issuer + ", " + c.year;[m
[32m+[m[32m  }), "No certificates added yet");[m
 [m
[31m-  setText("#bio", interpreter.bio || "This interpreter has not written a bio yet.");[m
[32m+[m[32m  P.renderHours(ISHARA.services.availability.getWorkingSummary(p.user_id, "interpreter"));[m
 [m
[31m-  addChips("#interpreter-languages", interpreter.languages);[m
[31m-  addChips("#interpreter-services", methods);[m
[32m+[m[32m  P.rows("rates-body", [[m
[32m+[m[32m    ["Hourly rate", ISHARA.util.money(p.hourly_rate, p.currency), false],[m
[32m+[m[32m    ["Rating", p.rating ? Number(p.rating).toFixed(1) + " / 5" : "No ratings yet", !p.rating][m
[32m+[m[32m  ]);[m
 [m
[31m-  if (interpreter.certificates.length > 0) {[m
[31m-    addListItems("#interpreter-certs", certificateLines(interpreter.certificates));[m
[31m-  } else {[m
[31m-    addListItems("#interpreter-certs", ["No certificates added yet"]);[m
[31m-  }[m
[31m-[m
[31m-  showHours(ISHARA.services.availability.getWorkingSummary(interpreter.user_id, "interpreter"));[m
[31m-[m
[31m-  addRow("#rates-body", "Hourly rate", ISHARA.util.money(interpreter.hourly_rate, interpreter.currency), false);[m
[31m-  if (interpreter.rating) {[m
[31m-    addRow("#rates-body", "Rating", `${Number(interpreter.rating).toFixed(1)} / 5`, false);[m
[31m-  } else {[m
[31m-    addRow("#rates-body", "Rating", "No ratings yet", true);[m
[31m-  }[m
[31m-[m
[31m-  setLink("#request-link", REQUEST_URL);[m
[31m-}[m
[31m-[m
[31m-showInterpreter();[m
[32m+[m[32m  var request = P.$("request-link");[m
[32m+[m[32m  if (request) request.href = REQUEST_URL;[m
[32m+[m[32m})();[m
