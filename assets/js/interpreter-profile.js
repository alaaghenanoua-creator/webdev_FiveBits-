const REQUEST_URL = "request-interpreter.html";

async function showInterpreter() {
  const id = getId() || (ISHARA.publicData.getAllApprovedInterpreters()[0] || {}).user_id;
    const localProfile = id ? ISHARA.publicData.getInterpreterById(id) : null;

  if (!localProfile) {
    notFound();
    return;
  }

  const interpreter = await loadProfile("api/interpreter-profile.php", localProfile);
  const methods = methodNames(interpreter.service_methods);

  document.title = interpreter.full_name + " – ISHARA";

  setText("#interpreter-name", interpreter.full_name);
  showPhoto(document.querySelector("#profile-photo"), interpreter.profile_picture, interpreter.full_name);
  setText("#interpreter-location", placeText(interpreter.location));
  setText("#interpreter-methods", methods.join(" & ") || "—");

  setText("#interpreter-experience", interpreter.years_experience ? `${interpreter.years_experience} years` : "New");
  setText("#interpreter-languages-count", String(interpreter.languages.length));//length here is to count number of languages 
  setText("#interpreter-certs-count", String(interpreter.certificates.length));

  setText("#bio", interpreter.bio || "This interpreter has not written a bio yet.");

  addChips("#interpreter-languages", interpreter.languages);
  addChips("#interpreter-services", methods);

  if (interpreter.certificates.length > 0) {
    addListItems("#interpreter-certs", certificateLines(interpreter.certificates));
  } else {
    addListItems("#interpreter-certs", ["No certificates added yet"]);
  }

  showHours(ISHARA.services.availability.getWorkingSummary(interpreter.user_id, "interpreter"));

  addRow("#rates-body", "Hourly rate", ISHARA.util.money(interpreter.hourly_rate, interpreter.currency), false);
  if (interpreter.rating) {
    addRow("#rates-body", "Rating", `${Number(interpreter.rating).toFixed(1)} / 5`, false);
  } else {
    addRow("#rates-body", "Rating", "No ratings yet", true);
  }

setupRequestButton("#request-link", REQUEST_URL + "?interpreter=" + encodeURIComponent(interpreter.user_id));
}

showInterpreter();
