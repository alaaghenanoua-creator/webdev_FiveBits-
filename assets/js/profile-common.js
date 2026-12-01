(function () {
  "use strict";

  var DAY_NAMES = {
    mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday",
    fri: "Friday", sat: "Saturday", sun: "Sunday"
  };
  var METHOD_NAMES = { remote: "Remote (online)", "on-site": "On-site" };

  function $(id) { return document.getElementById(id); }

  function esc(value) {
    return ISHARA.util.escapeHtml(value == null ? "" : String(value));
  }

  function getId() {
    return new URLSearchParams(location.search).get("id");
  }

  function text(id, value) {
    var el = $(id);
    if (el) el.textContent = value;
  }

  function hide(target) {
    var el = typeof target === "string" ? document.querySelector(target) : target;
    if (el) el.hidden = true;
  }

  function place(location) {
    if (!location) return "";
    return [location.city, location.country].filter(Boolean).join(", ");
  }

  function methods(list) {
    return (list || []).map(function (m) { return METHOD_NAMES[m] || m; });
  }

  function chips(id, items) {
    var el = $(id);
    if (!el) return;
    el.innerHTML = (items || []).map(function (item) {
      return '<span class="chip">' + esc(item) + "</span>";
    }).join("");
  }

  function listItems(id, items, emptyText) {
    var el = $(id);
    if (!el) return;
    if (!items || !items.length) items = [emptyText];
    el.innerHTML = items.map(function (item) {
      return "<li>" + esc(item) + "</li>";
    }).join("");
  }

  function setPhoto(img, src, name) {
    if (!img) return;
    img.alt = "Profile photo of " + name;
    if (!src) return;
    var base = src.replace(/\.(jpe?g|png|webp)$/i, "");
    var tries = [".jpg", ".jpeg", ".png", ".webp"];
    var i = 0;
    img.onerror = function () {
      if (i < tries.length) { img.src = base + tries[i++]; }
      else { img.onerror = null; img.src = "assets/images/profile-placeholder.png"; }
    };
    img.src = src;
  }

  function rows(bodyId, pairs) {
    var body = $(bodyId);
    if (!body) return;
    body.innerHTML = pairs.map(function (pair) {
      var off = pair[2] ? ' class="off"' : "";
      return "<tr><td>" + esc(pair[0]) + "</td><td" + off + ">" + esc(pair[1]) + "</td></tr>";
    }).join("");
  }

  function renderHours(summary) {
    var section = $("availability");
    if (!summary) { hide(section); return; }
    var pairs = summary.weekly.map(function (row) {
      return row.enabled
        ? [DAY_NAMES[row.day] || row.day, row.start + " – " + row.end, false]
        : [DAY_NAMES[row.day] || row.day, "Not available", true];
    });
    rows("hours-body", pairs);
    var status = $("hours-status");
    if (status) {
      if (summary.enabled_days > 0) status.textContent = "Available";
      else hide(status);
    }
  }

  function notFound() {
    document.title = "Profile not found – ISHARA";
    document.querySelector("main").innerHTML =
      '<section class="card" style="padding:2rem;text-align:center">' +
      "<h2>Profile not found</h2>" +
      "<p>This profile does not exist or has not been approved yet.</p>" +
      "</section>";
  }

  window.ProfilePage = {
    $: $, esc: esc, getId: getId, text: text, hide: hide, place: place,
    methods: methods, chips: chips, listItems: listItems, setPhoto: setPhoto,
    rows: rows, renderHours: renderHours, notFound: notFound
  };
})();
