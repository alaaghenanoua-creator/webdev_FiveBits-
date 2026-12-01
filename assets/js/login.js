/* ISHARA — sign-in page behaviour (vanilla JS, no dependencies)
   Uses DemoAuth (js/demo-auth.js) to simulate the sign-in API. */
(function () {
  'use strict';

  var SESSION_KEY = 'ishara.session';

  var form = document.getElementById('signin-form');
  var email = document.getElementById('email');
  var password = document.getElementById('password');
  var remember = document.getElementById('remember');
  var emailField = document.getElementById('email-field');
  var passwordField = document.getElementById('password-field');
  var alertBox = document.getElementById('form-alert');
  var submitBtn = document.getElementById('submit-btn');
  var toggle = document.getElementById('toggle-pw');
  var demoBox = document.getElementById('demo-accounts');
  var idleLabel = submitBtn.innerHTML;

  /* ---------- Session helpers ---------- */
  function readSession(store) {
    try { var raw = store.getItem(SESSION_KEY); return raw ? JSON.parse(raw) : null; }
    catch (e) { return null; }
  }
  function getSession() { return readSession(window.sessionStorage) || readSession(window.localStorage); }

  function saveSession(result, keep) {
    var data = JSON.stringify({
      user_id: result.user_id,
      dashboard: result.dashboard,
      full_name: result.full_name || "",
      signed_in_at: new Date().toISOString()
    });
    try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
    try { localStorage.removeItem(SESSION_KEY); } catch (e) {}
    try {
      // "Remember me" ticked -> survives closing the browser.
      // Not ticked -> gone when the tab closes.
      (keep ? localStorage : sessionStorage).setItem(SESSION_KEY, data);
      return true;
    } catch (e) { return false; }
  }

  function goToDashboard(dashboard) {
    var url = window.DemoAuth && DemoAuth.dashboardUrl(dashboard);
    var target = "";
    try {
      var params = new URLSearchParams(window.location.search);
      target = params.get("returnTo") || sessionStorage.getItem("ishara.returnTo") || localStorage.getItem("ishara.returnTo") || "";
      if (target && !/^(request-interpreter|request-provider|courses)\.html(?:[?#][^\\]*)?$/.test(target)) target = "";
      sessionStorage.removeItem("ishara.returnTo");
      localStorage.removeItem("ishara.returnTo");
    } catch (e) { target = ""; }
    if (target) window.location.href = target;
    else if (url) window.location.href = url;
  }

  // Already signed in? Skip the form.
  var existing = getSession();
  if (existing && window.DemoAuth && DemoAuth.dashboardUrl(existing.dashboard)) {
    goToDashboard(existing.dashboard);
    return;
  }

  // Right after a successful sign-up (redirected from sign-up.html), confirm it.
  try {
    if (new URLSearchParams(window.location.search).has("created")) {
      var createdBox = document.getElementById("created-alert");
      if (createdBox) createdBox.hidden = false;
    }
  } catch (e) { /* very old browser */ }

  /* ---------- Show / hide password ---------- */
  toggle.addEventListener('click', function () {
    var show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    toggle.textContent = show ? 'Hide' : 'Show';
    toggle.setAttribute('aria-pressed', String(show));
  });

  function setError(field, input, hasError) {
    field.classList.toggle('field-error', hasError);
    input.setAttribute('aria-invalid', hasError ? 'true' : 'false');
  }

  // Clear errors as the person corrects them
  email.addEventListener('input', function () { setError(emailField, email, false); alertBox.hidden = true; });
  password.addEventListener('input', function () { setError(passwordField, password, false); alertBox.hidden = true; });

  function showFailure(message) {
    var p = alertBox.querySelector('p');
    if (p && message) p.textContent = message;
    alertBox.hidden = false;
    submitBtn.disabled = false;
    submitBtn.innerHTML = idleLabel;
  }

  /* ---------- Submit ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    alertBox.hidden = true;

    var emailBad = !email.value.trim() || !email.validity.valid;
    var passBad = !password.value;
    setError(emailField, email, emailBad);
    setError(passwordField, password, passBad);

    if (emailBad) { email.focus(); return; }
    if (passBad) { password.focus(); return; }

    if (!window.DemoAuth) {
      showFailure('Demo sign-in is unavailable (demo-auth.js did not load).');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in…';

    DemoAuth.signIn(email.value, password.value).then(function (result) {
      if (!result.ok) { showFailure('Check your email and password, then try again.'); return; }
      if (!saveSession(result, remember.checked)) {
        showFailure('Your browser blocked storage, so we could not keep you signed in.');
        return;
      }
      goToDashboard(result.dashboard); // keep the button disabled while redirecting
    });
  });

  /* ---------- Demo accounts helper (demo mode only) ---------- */
  if (demoBox && window.DemoAuth) {
    var list = demoBox.querySelector('.demo-list');
    DemoAuth.listDemoAccounts().forEach(function (acc) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'demo-fill';
      btn.innerHTML = '<strong></strong><span></span>';
      btn.querySelector('strong').textContent = acc.label;
      btn.querySelector('span').textContent = acc.email;
      btn.addEventListener('click', function () {
        email.value = acc.email;
        password.value = acc.password;
        setError(emailField, email, false);
        setError(passwordField, password, false);
        alertBox.hidden = true;
        submitBtn.focus();
      });
      li.appendChild(btn);
      list.appendChild(li);
    });
  }
})();
