(function () {
  "use strict";

  var P = window.ProfilePage;
  var U = ISHARA.util;
  var id = P.getId() || (ISHARA.publicData.getAllApprovedServiceProviders()[0] || {}).user_id;
  var BOOK_URL = id ? "request-provider.html?provider=" + encodeURIComponent(id) : "request-provider.html";
  var p = id ? ISHARA.publicData.getServiceProviderById(id) : null;
  if (!p) { P.notFound(); return; }

  var name = p.organization_name || p.full_name;
  document.title = name + " – ISHARA";

  P.text("provider-name", name);
  P.setPhoto(P.$("profile-photo"), p.profile_picture, name);
  P.text("provider-role", p.service_type + (p.operator_name ? " · " + p.operator_name : ""));
  P.text("provider-location", P.place(p.location));
  P.text("provider-type", p.service_type);

  P.text("provider-services-count", String(p.services.length));
  P.text("provider-methods-count", String(p.supported_methods.length));

  P.text("provider-bio", p.description || "This organization has not written a description yet.");

  P.$("provider-services").innerHTML = p.services.map(function (s) {
    return "<article class=\"service-card\"><div>" +
      "<h3>" + P.esc(s.name) + "</h3>" +
      "<p class=\"service-desc\">" + P.esc(s.description) + "</p>" +
      "<ul class=\"service-meta\"><li>" + P.esc(U.durationLabel(s.duration_minutes)) + "</li>" +
      P.methods(s.methods).map(function (m) { return "<li>" + P.esc(m) + "</li>"; }).join("") +
      "</ul></div>" +
      "<div class=\"service-price\">" + P.esc(U.money(s.price, s.currency)) + "</div></article>";
  }).join("") || "<p class=\"service-desc\">No services listed yet.</p>";

  if (p.supported_methods.length) P.chips("provider-methods", P.methods(p.supported_methods));
  else P.hide("#methods");

  P.renderHours(ISHARA.publicData.getProviderAvailability(p.user_id));

  var loc = p.location || {};
  var address = [loc.address, [loc.city, loc.country].filter(Boolean).join(", ")]
    .filter(Boolean).map(P.esc).join("<br>");
  P.$("provider-address").innerHTML = address || "Address not specified";

  var rows = [];
  if (p.operator_name) rows.push("<tr><td>Contact person</td><td>" + P.esc(p.operator_name) + "</td></tr>");
  if (p.website && /^https?:\/\//i.test(p.website)) {
    rows.push("<tr><td>Website</td><td><a href=\"" + P.esc(p.website) + "\" target=\"_blank\" rel=\"noopener\">" +
      P.esc(p.website.replace(/^https?:\/\//i, "")) + "</a></td></tr>");
  }
  P.$("contact-body").innerHTML = rows.join("");

  var book = P.$("book-link");
  if (book) book.href = BOOK_URL;
})();
