const type = document.body.dataset.type;
const list = document.querySelector("#dir-list");
const count = document.querySelector("#dir-count");
const search = document.querySelector("#search");

function getInterpreterItems() {
  const items = [];
  for (const person of ISHARA.publicData.getAllApprovedInterpreters()) {
    const city = placeText(person.location);
    let after = " / hour";
    if (person.rating) {
      after += ` · ★ ${Number(person.rating).toFixed(1)}`;
    }
    items.push({
      href: "InterpreterProfile.html?id=" + encodeURIComponent(person.user_id),
      photo: person.profile_picture,
      name: person.full_name,
      sub: city || "Sign language interpreter",
      chips: person.languages,
      before: "",
      bold: ISHARA.util.money(person.hourly_rate, person.currency),
      after: after,
      search: [person.full_name, city, ...person.languages].join(" ")
    });
  }
  return items;
}

function getTeacherItems() {
  const items = [];
  const courses = ISHARA.publicData.getApprovedCourses({ futureOnly: false });
  for (const teacher of ISHARA.publicData.getAllApprovedTeachers()) {
    const total = courses.filter((course) => course.creator_user_id === teacher.user_id).length;
    let sub = "Sign language teacher";
    if (teacher.years_experience) {
      sub += ` · ${teacher.years_experience}+ years`;
    }
    items.push({
      href: "teacher-profile.html?id=" + encodeURIComponent(teacher.user_id),
      photo: teacher.profile_picture,
      name: teacher.full_name,
      sub: sub,
      chips: teacher.specialties,
      before: "",
      bold: String(total),
      after: total === 1 ? " course" : " courses",
      search: [teacher.full_name, ...teacher.specialties].join(" ")
    });
  }
  return items;
}

function getProviderItems() {
  const items = [];
  for (const provider of ISHARA.publicData.getAllApprovedServiceProviders()) {
    const providerName = provider.organization_name || provider.full_name;
    const city = placeText(provider.location);

    const serviceNames = [];
    const prices = [];
    for (const service of provider.services) {
      serviceNames.push(service.name);
      if (Number.isFinite(service.price)) {
        prices.push(service.price);
      }
    }

    let before = "";
    let bold = String(provider.services.length);
    let after = " services";
    if (prices.length > 0) {
      before = "From ";
      bold = ISHARA.util.money(Math.min(...prices), provider.services[0].currency);
      after = "";
    }

    items.push({
      href: "ProviderProfile.html?id=" + encodeURIComponent(provider.user_id),
      photo: provider.profile_picture,
      name: providerName,
      sub: provider.service_type + (city ? ` · ${city}` : ""),
      desc: provider.description,
      chips: serviceNames,
      before: before,
      bold: bold,
      after: after,
      search: [providerName, provider.service_type, city, ...serviceNames].join(" ")
    });
  }
  return items;
}

function getCourseItems() {
  const items = [];
  for (const course of ISHARA.publicData.getApprovedCourses({ futureOnly: false })) {
    const teacher = ISHARA.publicData.getTeacherById(course.creator_user_id);
    const teacherName = (teacher && teacher.full_name) || course.creator_name || "Instructor";
    const isFree = course.course_type === "free";
    items.push({
      href: "course.html?id=" + encodeURIComponent(course.course_id),
      photo: teacher && teacher.profile_picture,
      name: course.title,
      sub: "Taught by " + teacherName,
      desc: course.description,
      chips: [
        ISHARA.util.fmtDateTime(course.start_datetime),
        ISHARA.util.durationLabel(course.duration)
      ],
      before: "",
      bold: isFree ? "Free" : ISHARA.util.money(course.price, course.currency),
      after: "",
      search: course.title + " " + teacherName
    });
  }
  return items;
}

function createCard(item) {
  const image = document.createElement("img");
  image.src = "assets/images/profile.png";
  image.alt = "";
  showPhoto(image, item.photo, item.name);

  const photoBox = document.createElement("div");
  photoBox.className = "dir-photo";
  photoBox.append(image);

  const title = document.createElement("h2");
  title.textContent = item.name;

  const sub = document.createElement("p");
  sub.className = "dir-sub";
  sub.textContent = item.sub;

  const heading = document.createElement("div");
  heading.append(title, sub);

  const top = document.createElement("div");
  top.className = "dir-top";
  top.append(photoBox, heading);

  const card = document.createElement("a");
  card.className = "dir-card";
  card.href = item.href;
  card.append(top);

  if (item.desc) {
    const description = document.createElement("p");
    description.className = "dir-desc";
    description.textContent = item.desc;
    card.append(description);
  }

  if (item.chips && item.chips.length > 0) {
    const chipBox = document.createElement("div");
    chipBox.className = "chips";
    for (const label of item.chips.slice(0, 3)) {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = label;
      chipBox.append(chip);
    }
    card.append(chipBox);
  }

  const bold = document.createElement("b");
  bold.textContent = item.bold;

  const info = document.createElement("span");
  info.append(item.before, bold, item.after);

  const link = document.createElement("span");
  link.className = "dir-link";
  link.textContent = "View profile →";

  const foot = document.createElement("div");
  foot.className = "dir-foot";
  foot.append(info, link);

  card.append(foot);
  return card;
}

let items = [];
if (type === "interpreters") {
  items = getInterpreterItems();
} else if (type === "teachers") {
  items = getTeacherItems();
} else if (type === "providers") {
  items = getProviderItems();
} else if (type === "courses") {
  items = getCourseItems();
}

function render(shown) {
  list.replaceChildren();

  if (shown.length === 0) {
    const empty = document.createElement("p");
    empty.className = "dir-empty";
    empty.textContent = items.length === 0 ? "Nothing to show yet." : "No results match your search.";
    list.append(empty);
  }

  for (const item of shown) {
    list.append(createCard(item));
  }

  count.textContent = shown.length + (shown.length === 1 ? " result" : " results");
}

search.addEventListener("input", () => {
  const query = search.value.trim().toLowerCase();
  const matches = items.filter((item) => item.search.toLowerCase().includes(query));
  render(matches);
});

render(items);
