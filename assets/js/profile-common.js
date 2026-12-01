const DAY_NAMES = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday"
};

const METHOD_NAMES = {
  remote: "Remote (online)",
  "on-site": "On-site"
};

function getId() {
  return new URLSearchParams(window.location.search).get("id");
}

function setText(selector, value) {//it take a selector and fill that element with a text 
  const element = document.querySelector(selector);
  if (element) {
    element.textContent = value;
  }
}

function setLink(selector, url) {
  const element = document.querySelector(selector);
  if (element) {
    element.href = url;
  }
}

function hide(selector) {
  const element = document.querySelector(selector);
  if (element) {
    element.hidden = true;
  }
}

function setTextOrHide(selector, value) {
  if (value) {
    setText(selector, value);
  } else {
    hide(selector);
  }
}

function placeText(place) {
  if (!place) {
    return "";
  }
  return [place.city, place.country].filter(Boolean).join(", ");
}

function methodNames(list) {
  const names = [];
  for (const method of list || []) {
    names.push(METHOD_NAMES[method] || method);
  }
  return names;
}

function certificateLines(certificates) {
  const lines = [];
  for (const certificate of certificates) {
    lines.push(`${certificate.title} · ${certificate.issuer}, ${certificate.year}`);
  }
  return lines;
}

function addChips(selector, items) {//for remote or one site 
  const box = document.querySelector(selector);
  for (const item of items) {
    const chip = document.createElement("span");
    chip.className = "chip";
    chip.textContent = item;
    box.append(chip);
  }
}

function addListItems(selector, items) {
  const list = document.querySelector(selector);
  for (const item of items) {
    const li = document.createElement("li");
    li.textContent = item;
    list.append(li);
  }
}

function addRow(bodySelector, label, value, isGrey) {
  const row = document.createElement("tr");
  const labelCell = document.createElement("td");
  const valueCell = document.createElement("td");
  labelCell.textContent = label;
  valueCell.textContent = value;
  if (isGrey) {
    valueCell.className = "off";
  }
  row.append(labelCell, valueCell);
  document.querySelector(bodySelector).append(row);
}

function setLines(selector, lines) {
  const box = document.querySelector(selector);
  for (let i = 0; i < lines.length; i++) {
    if (i > 0) {
      box.append(document.createElement("br"));
    }
    box.append(lines[i]);
  }
}

function showPhoto(img, src, personName) {
  img.alt = "Profile photo of " + personName;
  if (!src) {
    return;
  }
  img.addEventListener(
    "error",
    () => {
      img.src = "assets/images/profile.png";
    },
    { once: true }
  );
  img.src = src;
}

function showHours(summary) {
  if (!summary) {
    hide("#availability");
    return;
  }
  for (const day of summary.weekly) {
    const dayName = DAY_NAMES[day.day] || day.day;
    if (day.enabled) {
      addRow("#hours-body", dayName, `${day.start} – ${day.end}`, false);
    } else {
      addRow("#hours-body", dayName, "Not available", true);
    }
  }
  if (summary.enabled_days > 0) {
    setText("#hours-status", "Available");
  } else {
    hide("#hours-status");
  }
}

function createCourseCard(course) {
  const isFree = course.course_type === "free";

  const title = document.createElement("h3");
  title.textContent = course.title;

  const dateItem = document.createElement("li");
  dateItem.textContent = ISHARA.util.fmtDateTime(course.start_datetime);

  const durationItem = document.createElement("li");
  durationItem.textContent = ISHARA.util.durationLabel(course.duration);

  const meta = document.createElement("ul");
  meta.className = "course-meta";
  meta.append(dateItem, durationItem);

  const info = document.createElement("div");
  info.append(title, meta);

  const type = document.createElement("span");
  type.className = "chip";
  type.textContent = isFree ? "Free" : "Paid";

  const price = document.createElement("span");
  price.className = "course-price";
  price.textContent = isFree ? "Free" : ISHARA.util.money(course.price, course.currency);

  const link = document.createElement("a");
  link.className = "link-btn";
  link.href = "course.html?id=" + encodeURIComponent(course.course_id);
  link.textContent = "View course";

  const side = document.createElement("div");
  side.className = "course-side";
  side.append(type, price, link);

  const card = document.createElement("article");
  card.className = "course-card";
  card.append(info, side);
  return card;
}

function notFound() {
  document.title = "Profile not found – ISHARA";
  document.querySelector("main").innerHTML = `
    <section class="card" style="padding:2rem;text-align:center">
      <h2>Profile not found</h2>
      <p>This profile does not exist or has not been approved yet.</p>
    </section>`;
}
