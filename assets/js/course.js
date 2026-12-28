function createPlanStep(step) {
  const time = document.createElement("span");
  time.className = "step-time";
  time.textContent = step.time;

  const title = document.createElement("h3");
  title.textContent = step.title;

  const text = document.createElement("p");
  text.textContent = step.text;

  const item = document.createElement("li");
  item.append(time, title, text);
  return item;
}

async function showCourse() {
  const util = ISHARA.util;
  let approved;
  try {
    const response = await fetch(new URL("api/courses.php", document.baseURI));
    if (!response.ok) throw new Error("Courses unavailable");
    approved = await response.json();
    if (!Array.isArray(approved)) throw new Error("Invalid course data");
  } catch (error) {
    notFound();
    return;
  }
  const id = getId() || (approved[0] || {}).course_id;
  const course = approved.find(function (item) { return item.course_id === id; }) || null;

  if (!course || course.verification_status !== "approved") {
    notFound();
    return;
  }

  const publicCourse = ISHARA.publicData.getCourseById(id);
  const teacherId = course.creator_user_id;
  const teacher = ISHARA.publicData.getTeacherById(teacherId);
  const profile = ISHARA.publicData.getUserProfile(teacherId);
  const asInterpreter = profile && profile.interpreter;
  const teacherName =
    (teacher && teacher.full_name) || (publicCourse && publicCourse.creator_name) || "Instructor";
  const teacherUrl = "teacher-profile.html?id=" + encodeURIComponent(teacherId);

  const isFree = course.course_type === "free";
  const venue = course.venue || null;
  const hasStarted = new Date(course.start_datetime).getTime() <= Date.now();

  let city = "";
  if (venue) {
    city = placeText(venue);
  } else {
    city = placeText((teacher && teacher.location) || (asInterpreter && asInterpreter.location));
  }

  document.title = course.title + " – ISHARA";

  setText("#course-title", course.title);
  setText("#course-teacher-link", teacherName);
  setLink("#course-teacher-link", "#teacher");

  setTextOrHide("#course-level", course.level);
  setTextOrHide("#course-delivery", course.delivery);
  setTextOrHide("#course-place", city);
  setTextOrHide("#course-certificate", course.certificate_included ? "Certificate included" : "");

  setText("#fact-duration", util.durationLabel(course.duration));
  setText("#fact-price", isFree ? "Free" : util.money(course.price, course.currency));
  setText("#fact-start", util.fmtShortDate(course.start_datetime));
  setText("#fact-seats", course.seats ? String(course.seats) : "—");

  setText("#course-description", course.description);

  if (course.learn && course.learn.length > 0) {
    addListItems("#course-learn", course.learn);
  } else {
    hide("#learn");
  }

  if (course.plan && course.plan.length > 0) {
    const planList = document.querySelector("#course-plan");
    for (const step of course.plan) {
      planList.append(createPlanStep(step));
    }
  } else {
    hide("#syllabus");
  }

  if (course.audience && course.audience.length > 0) {
    addChips("#course-audience", course.audience);
  } else {
    hide("#audience");
  }

  setText("#teacher-name", teacherName);
  showPhoto(
    document.querySelector("#teacher-photo-img"),
    teacher && teacher.profile_picture,
    teacherName
  );

  let teacherRole = "Sign Language Teacher";
  if (teacher && teacher.years_experience) {
    teacherRole += ` · ${teacher.years_experience}+ years of experience`;
  }
  setText("#teacher-role", teacherRole);
  setText("#teacher-bio", (teacher && teacher.bio) || "");
  setLink("#teacher-profile-link", teacherUrl);

  setText("#course-status", hasStarted ? "Already started" : "Open for enrollment");

  if (venue) {
    const cityLine = [venue.city, venue.country].filter(Boolean).join(", ");
    const addressLine = [venue.address, cityLine].filter(Boolean).join(", ");
    setLines("#course-venue", [venue.name, addressLine].filter(Boolean));
  } else if (course.delivery === "Online") {
    setText("#course-venue", "Online course");
  } else {
    hide("#course-venue");
  }

  addRow("#schedule-body", "Start date", util.fmtDate(course.start_datetime), false);
  addRow("#schedule-body", "Time", util.fmtTime(course.start_datetime), false);
  addRow("#schedule-body", "Session length", util.durationLabel(course.duration), false);
  if (course.seats) {
    addRow("#schedule-body", "Seats per group", String(course.seats), false);
  }

  const priceBox = document.querySelector("#course-price");
  if (isFree) {
    priceBox.textContent = "Free";
    priceBox.classList.add("free");
  } else {
    const currency = document.createElement("small");
    currency.textContent = course.currency;
    priceBox.append(Number(course.price).toLocaleString("en-GB") + " ", currency);
  }

  const hasMaterials = typeof course.materials_included === "boolean";
  const hasCertificate = typeof course.certificate_included === "boolean";
  if (hasMaterials) {
    addRow("#fees-body", "Materials", course.materials_included ? "Included" : "Not included", true);
  }
  if (hasCertificate) {
    addRow("#fees-body", "Certificate", course.certificate_included ? "Included" : "Not included", true);
  }
  if (!hasMaterials && !hasCertificate) {
    hide("#fees-table");
  }

  setLink("#see-courses", teacherUrl + "#courses");

  const otherCourses = approved.filter(
    (other) => other.creator_user_id === teacherId && other.course_id !== course.course_id
  );
  if (otherCourses.length > 0) {
    const moreList = document.querySelector("#more-courses-list");
    for (const other of otherCourses) {
      moreList.append(createCourseCard(other));
    }
  } else {
    hide("#more-courses");
  }
}

showCourse();
