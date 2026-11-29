(function () {
  "use strict";

  var P = window.ProfilePage;
  var id = P.getId() || (ISHARA.publicData.getAllApprovedTeachers()[0] || {}).user_id;
  var t = id ? ISHARA.publicData.getTeacherById(id) : null;
  if (!t) { P.notFound(); return; }

  var full = ISHARA.publicData.getUserProfile(id);
  var asInterpreter = full && full.interpreter;

  document.title = t.full_name + " – ISHARA";

  P.text("teacher-name", t.full_name);
  P.setPhoto(P.$("profile-photo"), t.profile_picture, t.full_name);
  var loc = P.place(t.location || (asInterpreter && asInterpreter.location));
  if (loc) P.text("teacher-location", loc); else P.hide("#teacher-location");

  var courses = ISHARA.publicData.getApprovedCourses({ futureOnly: false })
    .filter(function (c) { return c.creator_user_id === t.user_id; });

  P.text("teacher-experience", t.years_experience ? t.years_experience + "+ years" : "New");
  P.text("teacher-courses-count", String(courses.length));
  P.text("teacher-specialties-count", String(t.specialties.length));

  P.text("bio", t.bio || "This teacher has not written a bio yet.");

  var box = P.$("course-list");
  if (!courses.length) {
    box.innerHTML = '<p class="note">No courses are open right now.</p>';
  } else {
    box.innerHTML = courses.map(function (c) {
      var free = c.course_type === "free";
      return '<article class="course-card"><div>' +
        "<h3>" + P.esc(c.title) + "</h3>" +
        '<ul class="course-meta">' +
        "<li>" + P.esc(ISHARA.util.fmtDateTime(c.start_datetime)) + "</li>" +
        "<li>" + P.esc(ISHARA.util.durationLabel(c.duration)) + "</li>" +
        "</ul></div>" +
        '<div class="course-side">' +
        '<span class="chip">' + (free ? "Free" : "Paid") + "</span>" +
        '<span class="course-price">' + (free ? "Free" : P.esc(ISHARA.util.money(c.price, c.currency))) + "</span>" +
        '<a class="link-btn" href="course.html?id=' + encodeURIComponent(c.course_id) + '">View course</a>' +
        "</div></article>";
    }).join("");
  }

  P.chips("teacher-specialties", t.specialties);

  if (asInterpreter && asInterpreter.languages.length) {
    P.chips("teacher-languages", asInterpreter.languages);
  } else {
    P.hide("#languages");
  }
  if (asInterpreter && asInterpreter.certificates.length) {
    P.listItems("teacher-quals", asInterpreter.certificates.map(function (c) {
      return c.title + " · " + c.issuer + ", " + c.year;
    }));
  } else {
    P.hide("#qualifications");
  }
})();
