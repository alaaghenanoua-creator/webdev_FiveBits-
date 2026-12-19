(function () {
  "use strict";

  function valueOrDash(value) {
    if (Array.isArray(value)) value = value.filter(Boolean).join(", ");
    return value ? String(value) : "—";
  }
  function session() {
    if (window.IsharaSession && window.IsharaSession.get) return window.IsharaSession.get();
    try {
      return JSON.parse(sessionStorage.getItem("ishara.session") || localStorage.getItem("ishara.session") || "null");
    } catch (error) { return null; }
  }

  function showProfile() {
    var params = new URLSearchParams(window.location.search);
    var id = params.get("id");
    var requestId = params.get("request");
    var requestType = params.get("type");
    var active = session();
    if (!active || !active.user_id || !id || !requestId) { notFound(); return; }

    var actor = ISHARA.services.user.getById(active.user_id);
    var user = ISHARA.services.user.getById(id);
    var customer = ISHARA.services.profile.getCustomer(id);
    var request = null;
    var recipientProfile = null;
    var allowed = false;
    var canSeeEmergency = false;

    if (requestType === "interpreter") {
      request = ISHARA.services.request.getInterpreterRequest(requestId);
      recipientProfile = ISHARA.services.profile.getInterpreter(active.user_id);
      allowed = !!(request && actor && actor.roles.includes("interpreter") && recipientProfile &&
        recipientProfile.verification_status === "approved" && request.inter_id === active.user_id && request.cust_id === id);
      canSeeEmergency = allowed;
    } else if (requestType === "service") {
      request = ISHARA.services.request.getServiceRequest(requestId);
      recipientProfile = ISHARA.services.profile.getProvider(active.user_id);
      allowed = !!(request && actor && actor.roles.includes("service_provider") && recipientProfile &&
        recipientProfile.verification_status === "approved" && request.serv_id === active.user_id && request.cust_id === id);
      canSeeEmergency = allowed;
    } else if (requestType === "course") {
      request = ISHARA.services.request.getCourseRequest(requestId);
      var course = request && ISHARA.services.course.getCourseById(request.course_id);
      recipientProfile = ISHARA.services.profile.getTeacher(active.user_id);
      allowed = !!(request && course && actor && actor.roles.includes("teacher") && recipientProfile &&
        recipientProfile.verification_status === "approved" && course.creator_user_id === active.user_id &&
        request.creator_user_id === active.user_id && request.cust_id === id);
    }

    if (!allowed || !user || !customer || !user.roles.includes("customer")) { notFound(); return; }

    var needs = Array.isArray(customer.interpreter_needs) ? customer.interpreter_needs : [];
    var access = Array.isArray(customer.accessibility_needs) ? customer.accessibility_needs : [];
    var city = placeText(customer.location);
    document.title = user.full_name + " – ISHARA";
    setText("#user-name", user.full_name);
    showPhoto(document.querySelector("#profile-photo"), customer.profile_picture, user.full_name);
    setTextOrHide("#user-location-tag", city);
    setText("#fact-sign", valueOrDash(customer.sign_language));
    setText("#fact-communication", valueOrDash(customer.communication || customer.comm_pref));
    setText("#fact-interpreter", needs.length ? "Yes" : "No");
    setText("#user-bio", customer.bio || "This member has not written a bio yet.");
    setText("#sign-language", valueOrDash(customer.sign_language));
    setText("#other-languages", valueOrDash(customer.other_languages));
    setText("#communication", valueOrDash(customer.communication || customer.comm_pref));
    setText("#reading-writing", valueOrDash(customer.reading_writing));
    if (access.length) addChips("#accessibility-list", access); else hide("#accessibility");
    if (needs.length) addChips("#interpreter-needs-list", needs); else hide("#interpreter-needs");
    setText("#personal-name", user.full_name);
    setText("#user-location", valueOrDash([customer.address, city].filter(Boolean).join(", ")));
    setText("#member-since", ISHARA.util.fmtDate(user.created_at));
    setText("#contact-phone", valueOrDash(user.phone));
    setText("#contact-email", valueOrDash(user.email));

    var emergency = customer.emergency_contact;
    if (canSeeEmergency && emergency && emergency.name) {
      setText("#emergency-name", valueOrDash(emergency.name));
      setText("#emergency-relation", valueOrDash(emergency.relation));
      setText("#emergency-phone", valueOrDash(emergency.phone));
    } else hide("#emergency");
  }

  showProfile();
})();
