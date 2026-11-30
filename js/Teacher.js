function showTeacher() {
  const id = getId() || (ISHARA.publicData.getAllApprovedTeachers()[0] || {}).user_id;
  const teacher = id ? ISHARA.publicData.getTeacherById(id) : null;

  if (!teacher) {
    notFound();
    return;
  }

  const fullProfile = ISHARA.publicData.getUserProfile(id);
  const asInterpreter = fullProfile && fullProfile.interpreter;
  const city = placeText(teacher.location || (asInterpreter && asInterpreter.location));

  const allCourses = ISHARA.publicData.getApprovedCourses({ futureOnly: false });
  const courses = allCourses.filter((course) => course.creator_user_id === teacher.user_id);

  document.title = teacher.full_name + " – ISHARA";

  setText("#teacher-name", teacher.full_name);
  showPhoto(document.querySelector("#profile-photo"), teacher.profile_picture, teacher.full_name);
  setTextOrHide("#teacher-location", city);

  setText("#teacher-experience", teacher.years_experience ? `${teacher.years_experience}+ years` : "New");
  setText("#teacher-courses-count", String(courses.length));
  setText("#teacher-specialties-count", String(teacher.specialties.length));

  setText("#bio", teacher.bio || "This teacher has not written a bio yet.");

  const courseList = document.querySelector("#course-list");
  if (courses.length === 0) {
    const note = document.createElement("p");
    note.className = "note";
    note.textContent = "No courses are open right now.";
    courseList.append(note);
  } else {
    for (const course of courses) {
      courseList.append(createCourseCard(course));
    }
  }

  addChips("#teacher-specialties", teacher.specialties);

  if (asInterpreter && asInterpreter.languages.length > 0) {
    addChips("#teacher-languages", asInterpreter.languages);
  } else {
    hide("#languages");
  }

  if (asInterpreter && asInterpreter.certificates.length > 0) {
    addListItems("#teacher-quals", certificateLines(asInterpreter.certificates));
  } else {
    hide("#qualifications");
  }
}

showTeacher();
