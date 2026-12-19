/* ISHARA — public-page session UI and protected-action guard.
   Demo-only authentication: a real deployment must validate sessions server-side. */
(function (window, document) {
  "use strict";

  var SESSION_KEY = "ishara.session";
  var RETURN_KEY = "ishara.returnTo";

  function read(store, key) {
    try { var raw = store.getItem(key); return raw ? JSON.parse(raw) : null; }
    catch (error) { return null; }
  }
  function session() {
    return read(window.sessionStorage, SESSION_KEY) || read(window.localStorage, SESSION_KEY);
  }
  function getRegisteredUser(id) {
    var db = null;
    try { db = JSON.parse(localStorage.getItem("ishara.db.v1") || "null"); } catch (error) {}
    if (db) {
      var account = (db.users || []).find(function (item) { return item.user_id === id; });
      var profiles = ["customers", "interpreters", "teachers", "providers"];
      var profile = null;
      profiles.some(function (key) {
        profile = (db[key] || []).find(function (item) { return item.user_id === id; }) || null;
        return !!profile;
      });
      if (account || profile) return {
        user_id: id,
        name: account && account.full_name || (profile && profile.organization_name) || "My profile",
        profile_picture: profile && profile.profile_picture || ""
      };
    }
    var entries;
    try { entries = JSON.parse(localStorage.getItem("newAccounts") || "[]"); }
    catch (error) { entries = []; }
    var entry = Array.isArray(entries) && entries.find(function (item) { return item && item.data && item.data.user_id === id; });
    if (!entry) return null;
    var data = entry.data;
    return { user_id: id, name: data.name || data.full_name || data.organization_name || "My profile", profile_picture: data.profile_picture || "" };
  }
  function dashboardUrl(value) {
    var allowed = ["customer", "interpreter", "teacher", "interpreter-teacher", "service-provider", "admin"];
    return allowed.indexOf(value) !== -1 ? "dashboards/" + value + "/" + value + ".html" : "login.html";
  }
  function redirectToLogin() {
    var target = window.location.pathname.split("/").pop() + window.location.search + window.location.hash;
    try { sessionStorage.setItem(RETURN_KEY, target); } catch (error) { /* storage unavailable */ }
    window.location.replace("login.html?returnTo=" + encodeURIComponent(target));
  }
  function imageUrl(value) {
    if (!value || typeof value !== "string") return "";
    return /^(data:image\/|https?:\/\/|\/)/i.test(value) ? value : "";
  }
  function initials(name) {
    return String(name || "Ishara").trim().split(/\s+/).slice(0, 2).map(function (part) { return part.charAt(0); }).join("").toUpperCase() || "I";
  }
  function accountMarkup(s) {
    var user = getRegisteredUser(s.user_id) || { name: "My profile" };
    var name = s.full_name || user.name || "My profile";
    var img = imageUrl(user.profile_picture);
    return '<a class="ishara-account-link" href="' + dashboardUrl(s.dashboard) + '#profile" aria-label="Open profile for ' + escapeHtml(name) + '" title="' + escapeHtml(name) + '">' +
      (img ? '<img src="' + escapeHtml(img) + '" alt="" class="ishara-account-photo">' : '<span class="ishara-account-initials" aria-hidden="true">' + escapeHtml(initials(name)) + '</span>') +
      '<span class="ishara-account-name">' + escapeHtml(name) + '</span></a>';
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]; });
  }
  function updateNavigation() {
    var current = session();
    if (!current || !current.user_id || !current.dashboard) return;
    var markup = accountMarkup(current);
    document.querySelectorAll(".nav-actions").forEach(function (container) { container.innerHTML = markup; });
    document.querySelectorAll(".mobile-nav-actions").forEach(function (container) { container.innerHTML = markup; });
    document.querySelectorAll(".login-btn").forEach(function (button) { button.outerHTML = markup; });
  }

  // Do not show registration again to a member who is already signed in.
  var page = (window.location.pathname.split("/").pop() || "").toLowerCase();
  var activeSession = session();
  if (page === "sign-up.html" && activeSession && activeSession.user_id && activeSession.dashboard) {
    window.location.replace(dashboardUrl(activeSession.dashboard));
    return;
  }

  // Requests are customer-only services. Protect both direct URLs and links.
  if (page === "request-interpreter.html" || page === "request-provider.html") {
    var current = session();
    if (!current || !current.user_id) {
      redirectToLogin();
      return;
    }
    if (current.dashboard !== "customer") {
      window.location.replace(dashboardUrl(current.dashboard));
      return;
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", updateNavigation);
  else updateNavigation();
  window.addEventListener("storage", updateNavigation);
  window.addEventListener("pageshow", function () {
    if (!session() && document.querySelector(".ishara-account-link")) window.location.reload();
    else updateNavigation();
  });
  window.IsharaPublicAuth = { getSession: session, dashboardUrl: dashboardUrl };
})(window, document);
