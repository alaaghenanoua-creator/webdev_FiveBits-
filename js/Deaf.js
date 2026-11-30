function valueOrDash(value) {
  return value ? String(value) : "—";
}

function showProfile() {
  const customers = ISHARA.store.get().customers;
  const id = getId() || (customers[0] || {}).user_id;
  const user = id ? ISHARA.services.user.getById(id) : null;
  const customer = id ? ISHARA.services.profile.getCustomer(id) : null;

  if (!user || !customer || !user.roles.includes("customer")) {
    notFound();
    return;
  }

  const needs = customer.interpreter_needs || [];
  const access = customer.accessibility_needs || [];
  const city = placeText(customer.location);

  document.title = user.full_name + " – ISHARA";

  setText("#user-name", user.full_name);
  showPhoto(document.querySelector("#profile-photo"), customer.profile_picture, user.full_name);
  setTextOrHide("#user-location-tag", city);

  setText("#fact-sign", valueOrDash(customer.sign_language));
  setText("#fact-communication", valueOrDash(customer.communication));
  setText("#fact-interpreter", needs.length > 0 ? "Yes" : "No");

  setText("#user-bio", customer.bio || "This member has not written a bio yet.");

  setText("#sign-language", valueOrDash(customer.sign_language));
  setText("#other-languages", valueOrDash(customer.other_languages));
  setText("#communication", valueOrDash(customer.communication));
  setText("#reading-writing", valueOrDash(customer.reading_writing));

  if (access.length > 0) {
    addChips("#accessibility-list", access);
  } else {
    hide("#accessibility");
  }

  if (needs.length > 0) {
    addChips("#interpreter-needs-list", needs);
  } else {
    hide("#interpreter-needs");
  }

  setText("#personal-name", user.full_name);
  setText("#user-location", valueOrDash([customer.address, city].filter(Boolean).join(", ")));
  setText("#member-since", ISHARA.util.fmtDate(user.created_at));

  setText("#contact-phone", valueOrDash(user.phone));
  setText("#contact-email", valueOrDash(user.email));

  const emergency = customer.emergency_contact;
  if (emergency && emergency.name) {
    setText("#emergency-name", valueOrDash(emergency.name));
    setText("#emergency-relation", valueOrDash(emergency.relation));
    setText("#emergency-phone", valueOrDash(emergency.phone));
  } else {
    hide("#emergency");
  }

  if (user.email) {
    setLink("#message-link", "mailto:" + user.email);
  }
}

showProfile();
