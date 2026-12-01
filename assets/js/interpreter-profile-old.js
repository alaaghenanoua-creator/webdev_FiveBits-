(function () {
  "use strict";

  var P = window.ProfilePage;
  var id = P.getId() || (ISHARA.publicData.getAllApprovedInterpreters()[0] || {}).user_id;
  var REQUEST_URL = id ? "request-interpreter.html?interpreter=" + encodeURIComponent(id) : "request-interpreter.html";
  var p = id ? ISHARA.publicData.getInterpreterById(id) : null;
  if (!p) { P.notFound(); return; }

  document.title = p.full_name + " – ISHARA";

  P.text("interpreter-name", p.full_name);
  P.setPhoto(P.$("profile-photo"), p.profile_picture, p.full_name);
  P.text("interpreter-location", P.place(p.location));
  P.text("interpreter-methods", P.methods(p.service_methods).join(" & ") || "—");

  P.text("interpreter-experience", p.years_experience ? p.years_experience + " years" : "New");
  P.text("interpreter-languages-count", String(p.languages.length));
  P.text("interpreter-certs-count", String(p.certificates.length));

  P.text("bio", p.bio || "This interpreter has not written a bio yet.");

  P.chips("interpreter-languages", p.languages);
  P.chips("interpreter-services", P.methods(p.service_methods));
  P.listItems("interpreter-certs", p.certificates.map(function (c) {
    return c.title + " · " + c.issuer + ", " + c.year;
  }), "No certificates added yet");

  P.renderHours(ISHARA.services.availability.getWorkingSummary(p.user_id, "interpreter"));

  P.rows("rates-body", [
    ["Hourly rate", ISHARA.util.money(p.hourly_rate, p.currency), false],
    ["Rating", p.rating ? Number(p.rating).toFixed(1) + " / 5" : "No ratings yet", !p.rating]
  ]);

  var request = P.$("request-link");
  if (request) request.href = REQUEST_URL;
})();
