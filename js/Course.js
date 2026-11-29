(function () {
  "use strict";

  var P = window.ProfilePage;
  var U = ISHARA.util;

  var approved = ISHARA.publicData.getApprovedCourses({ futureOnly: false });
  var id = P.getId() || (approved[0] || {}).course_id;
  var course = id ? ISHARA.services.course.getCourseById(id) : null;
  if (!course || course.verification_status !== "approved") { P.notFound(); return; }

  var publicCourse = ISHARA.publicData.getCourseById(id);
  var teacherId = course.creator_user_id;
  var teacher = ISHARA.publicData.getTeacherById(teacherId);
  var profile = ISHARA.publicData.getUserProfile(teacherId);
  var asInterpreter = profile && profile.interpreter;
  var teacherName = (teacher && teacher.full_name) || (publicCourse && publicCourse.creator_name) || "Instructor";
  var teacherUrl = "Teacher.html?id=" + encodeURIComponent(teacherId);

  var free = course.course_type === "free";
  var venue = course.venue || null;
  var started = new Date(course.start_datetime).getTime() <= Date.now();
  var placeText = venue ? P.place(venue) : P.place((teacher && teacher.location) || (asInterpreter && asInterpreter.location));

  function showTag(id, text) {
    if (text) P.text(id, text); else P.hide("#" + id);
  }

  document.title = course.title + " – ISHARA";

  P.text("course-title", course.title);
  var link = P.$("course-teacher-link");
  link.textContent = teacherName;
  link.href = "#teacher";

  showTag("course-level", course.level);
  showTag("course-delivery", course.delivery);
  showTag("course-place", placeText);
  showTag("course-certificate", course.certificate_included ? "Certificate included" : "");

  P.text("fact-duration", U.durationLabel(course.duration));
  P.text("fact-price", free ? "Free" : U.money(course.price, course.currency));
  P.text("fact-start", U.fmtShortDate(course.start_datetime));
  P.text("fact-seats", course.seats ? String(course.seats) : "—");

  P.text("course-description", course.description);

  if (course.learn && course.learn.length) P.listItems("course-learn", course.learn);
  else P.hide("#learn");

  if (course.plan && course.plan.length) {
    P.$("course-plan").innerHTML = course.plan.map(function (step) {
      return "<li><span class=\"step-time\">" + P.esc(step.time) + "</span>" +
        "<h3>" + P.esc(step.title) + "</h3><p>" + P.esc(step.text) + "</p></li>";
    }).join("");
  } else {
    P.hide("#syllabus");
  }

  if (course.audience && course.audience.length) P.chips("course-audience", course.audience);
  else P.hide("#audience");

  P.text("teacher-name", teacherName);
  P.setPhoto(P.$("teacher-photo-img"), teacher && teacher.profile_picture, teacherName);
  P.text("teacher-role", "Sign Language Teacher" +
    (teacher && teacher.years_experience ? " · " + teacher.years_experience + "+ years of experience" : ""));
  P.text("teacher-bio", (teacher && teacher.bio) || "");
  P.$("teacher-profile-link").href = teacherUrl;

  var status = P.$("course-status");
  status.textContent = started ? "Already started" : "Open for enrollment";

  var venueBox = P.$("course-venue");
  if (venue) {
    venueBox.innerHTML = [venue.name, [venue.address, [venue.city, venue.country].filter(Boolean).join(", ")]
      .filter(Boolean).join(", ")].filter(Boolean).map(P.esc).join("<br>");
  } else if (course.delivery === "Online") {
    venueBox.textContent = "Online course";
  } else {
    P.hide(venueBox);
  }

  var schedule = [
    ["Start date", U.fmtDate(course.start_datetime), false],
    ["Time", U.fmtTime(course.start_datetime), false],
    ["Session length", U.durationLabel(course.duration), false]
  ];
  if (course.seats) schedule.push(["Seats per group", String(course.seats), false]);
  P.rows("schedule-body", schedule);

  var price = P.$("course-price");
  if (free) {
    price.textContent = "Free";
    price.className = "price free";
  } else {
    price.innerHTML = P.esc(Number(course.price).toLocaleString("en-GB")) + " <small>" + P.esc(course.currency) + "</small>";
  }

  var fees = [];
  if (typeof course.materials_included === "boolean") {
    fees.push(["Materials", course.materials_included ? "Included" : "Not included", true]);
  }
  if (typeof course.certificate_included === "boolean") {
    fees.push(["Certificate", course.certificate_included ? "Included" : "Not included", true]);
  }
  if (fees.length) P.rows("fees-body", fees); else P.hide("#fees-table");

  P.$("see-courses").href = teacherUrl + "#courses";

  var others = approved.filter(function (c) {
    return c.creator_user_id === teacherId && c.course_id !== course.course_id;
  });
  if (others.length) {
    P.$("more-courses-list").innerHTML = others.map(function (c) {
      var isFree = c.course_type === "free";
      return "<article class=\"course-card\"><div>" +
        "<h3>" + P.esc(c.title) + "</h3>" +
        "<ul class=\"course-meta\"><li>" + P.esc(U.fmtDateTime(c.start_datetime)) + "</li>" +
        "<li>" + P.esc(U.durationLabel(c.duration)) + "</li></ul></div>" +
        "<div class=\"course-side\"><span class=\"chip\">" + (isFree ? "Free" : "Paid") + "</span>" +
        "<span class=\"course-price\">" + (isFree ? "Free" : P.esc(U.money(c.price, c.currency))) + "</span>" +
        "<a class=\"link-btn\" href=\"course.html?id=" + encodeURIComponent(c.course_id) + "\">View course</a>" +
        "</div></article>";
    }).join("");
  } else {
    P.hide("#more-courses");
  }
})();
