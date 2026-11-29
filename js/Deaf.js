(function () {
  "use strict";

  var P = window.ProfilePage;
  var U = ISHARA.util;

  function value(v) { return v ? String(v) : "—"; }

  var customers = ISHARA.store.get().customers;
  var id = P.getId() || (customers[0] || {}).user_id;
  var user = id ? ISHARA.services.user.getById(id) : null;
  var c = id ? ISHARA.services.profile.getCustomer(id) : null;
  if (!user || !c || user.roles.indexOf("customer") === -1) { P.notFound(); return; }

  document.title = user.full_name + " – ISHARA";

  var needs = c.interpreter_needs || [];
  var access = c.accessibility_needs || [];
  var place = P.place(c.location);

  P.text("user-name", user.full_name);
  P.setPhoto(P.$("profile-photo"), c.profile_picture, user.full_name);
  if (place) P.text("user-location-tag", place); else P.hide("#user-location-tag");

  P.text("fact-sign", value(c.sign_language));
  P.text("fact-communication", value(c.communication));
  P.text("fact-interpreter", needs.length ? "Yes" : "No");

  P.text("user-bio", c.bio || "This member has not written a bio yet.");

  P.text("sign-language", value(c.sign_language));
  P.text("other-languages", value(c.other_languages));
  P.text("communication", value(c.communication));
  P.text("reading-writing", value(c.reading_writing));

  if (access.length) P.chips("accessibility-list", access); else P.hide("#accessibility");
  if (needs.length) P.chips("interpreter-needs-list", needs); else P.hide("#interpreter-needs");

  P.text("personal-name", user.full_name);
  P.text("user-location", value([c.address, place].filter(Boolean).join(", ")));
  P.text("member-since", U.fmtDate(user.created_at));

  P.text("contact-phone", value(user.phone));
  P.text("contact-email", value(user.email));

  var ec = c.emergency_contact;
  if (ec && ec.name) {
    P.text("emergency-name", value(ec.name));
    P.text("emergency-relation", value(ec.relation));
    P.text("emergency-phone", value(ec.phone));
  } else {
    P.hide("#emergency");
  }

  var message = P.$("message-link");
  if (message && user.email) message.href = "mailto:" + user.email;
})();
