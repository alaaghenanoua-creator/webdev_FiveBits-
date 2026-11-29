(function () {
  "use strict";

  var P = window.ProfilePage;
  var U = ISHARA.util;
  var type = document.body.getAttribute("data-type");

  function chips(items) {
    var list = (items || []).slice(0, 3);
    if (!list.length) return "";
    return "<div class=\"chips\">" + list.map(function (i) {
      return "<span class=\"chip\">" + P.esc(i) + "</span>";
    }).join("") + "</div>";
  }

  function card(o) {
    return "<a class=\"dir-card\" href=\"" + o.href + "\" data-search=\"" + P.esc(o.search.toLowerCase()) + "\">" +
      "<div class=\"dir-top\"><div class=\"dir-photo\"><img src=\"profile.png\" alt=\"\" data-photo=\"" +
      P.esc(o.photo || "") + "\" data-name=\"" + P.esc(o.name) + "\"></div>" +
      "<div><h2>" + P.esc(o.name) + "</h2><p class=\"dir-sub\">" + P.esc(o.sub) + "</p></div></div>" +
      (o.desc ? "<p class=\"dir-desc\">" + P.esc(o.desc) + "</p>" : "") +
      chips(o.chips) +
      "<div class=\"dir-foot\"><span>" + o.foot + "</span><span class=\"dir-link\">View profile →</span></div></a>";
  }

  var builders = {
    interpreters: function () {
      return ISHARA.publicData.getAllApprovedInterpreters().map(function (p) {
        var place = P.place(p.location);
        return {
          href: "InterpreterProfile.html?id=" + encodeURIComponent(p.user_id),
          photo: p.profile_picture, name: p.full_name,
          sub: place || "Sign language interpreter",
          chips: p.languages,
          foot: "<b>" + P.esc(U.money(p.hourly_rate, p.currency)) + "</b> / hour" +
            (p.rating ? " · ★ " + Number(p.rating).toFixed(1) : ""),
          search: [p.full_name, place].concat(p.languages || []).join(" ")
        };
      });
    },
    teachers: function () {
      var courses = ISHARA.publicData.getApprovedCourses({ futureOnly: false });
      return ISHARA.publicData.getAllApprovedTeachers().map(function (t) {
        var count = courses.filter(function (c) { return c.creator_user_id === t.user_id; }).length;
        return {
          href: "Teacher.html?id=" + encodeURIComponent(t.user_id),
          photo: t.profile_picture, name: t.full_name,
          sub: "Sign language teacher" + (t.years_experience ? " · " + t.years_experience + "+ years" : ""),
          chips: t.specialties,
          foot: "<b>" + count + "</b> " + (count === 1 ? "course" : "courses"),
          search: [t.full_name].concat(t.specialties || []).join(" ")
        };
      });
    },
    providers: function () {
      return ISHARA.publicData.getAllApprovedServiceProviders().map(function (p) {
        var name = p.organization_name || p.full_name;
        var place = P.place(p.location);
        var prices = p.services.map(function (s) { return s.price; }).filter(Number.isFinite);
        var from = prices.length ? "From <b>" + P.esc(U.money(Math.min.apply(null, prices), p.services[0].currency)) + "</b>" : "";
        return {
          href: "ProviderProfile.html?id=" + encodeURIComponent(p.user_id),
          photo: p.profile_picture, name: name,
          sub: p.service_type + (place ? " · " + place : ""),
          desc: p.description,
          chips: p.services.map(function (s) { return s.name; }),
          foot: from || "<b>" + p.services.length + "</b> services",
          search: [name, p.service_type, place].concat(p.services.map(function (s) { return s.name; })).join(" ")
        };
      });
    },
    courses: function () {
      return ISHARA.publicData.getApprovedCourses({ futureOnly: false }).map(function (c) {
        var teacher = ISHARA.publicData.getTeacherById(c.creator_user_id);
        var teacherName = (teacher && teacher.full_name) || c.creator_name || "Instructor";
        var free = c.course_type === "free";
        return {
          href: "course.html?id=" + encodeURIComponent(c.course_id),
          photo: teacher && teacher.profile_picture, name: c.title,
          sub: "Taught by " + teacherName,
          desc: c.description,
          chips: [U.fmtDateTime(c.start_datetime), U.durationLabel(c.duration)],
          foot: "<b>" + (free ? "Free" : P.esc(U.money(c.price, c.currency))) + "</b>",
          search: [c.title, teacherName].join(" ")
        };
      });
    }
  };

  var items = (builders[type] || function () { return []; })();
  var list = P.$("dir-list");
  var count = P.$("dir-count");
  var search = P.$("search");

  list.innerHTML = items.length
    ? items.map(card).join("")
    : "<p class=\"dir-empty\">Nothing to show yet.</p>";

  Array.prototype.forEach.call(list.querySelectorAll("img[data-photo]"), function (img) {
    P.setPhoto(img, img.getAttribute("data-photo"), img.getAttribute("data-name"));
  });

  function update() {
    var q = (search.value || "").trim().toLowerCase();
    var cards = list.querySelectorAll(".dir-card");
    var shown = 0;
    Array.prototype.forEach.call(cards, function (el) {
      var match = !q || el.getAttribute("data-search").indexOf(q) !== -1;
      el.hidden = !match;
      if (match) shown++;
    });
    count.textContent = shown + (shown === 1 ? " result" : " results");
  }

  search.addEventListener("input", update);
  update();
})();
