/* sign_up.js — role step -> details step inside one card (no page change). */
var SCRIPT_URL = document.currentScript.src;
(function () {
  'use strict';

  var form = document.getElementById('details-form');
  if (!form) return;

  var TITLES = {
    customer:    'Your details',
    interpreter: 'Your details · Interpreter',
    provider:    'Your details · Service provider',
    teacher:     'Your details · Teacher'
  };

  var panelRoles   = document.getElementById('panel-roles');
  var panelDetails = document.getElementById('panel-details');
  var roleInput    = document.getElementById('role-input');
  var title        = document.getElementById('step2-title');
  var summary      = form.querySelector('.error-summary');
  var groups       = form.querySelectorAll('.role-fields');

  /* ---------- Step switching (uses the URL hash so the browser Back button works) ---------- */
  function showRole(role) {
    if (!TITLES[role]) { showRoles(); return; }

    roleInput.value = role;
    title.textContent = TITLES[role];

    var isProvider = role === 'provider';
    form.querySelector('label[for="name"]').textContent = isProvider ? "Manager's name" : 'Full name';
    document.getElementById('name').dataset.errorRequired = isProvider ? "Enter the manager's name." : 'Enter your full name.';
    form.querySelector('label[for="email"]').textContent = isProvider ? "Organization's email" : 'Email';
    document.getElementById('email').dataset.errorRequired = isProvider ? "Enter the company's email." : 'Enter your email address.';

    groups.forEach(function (g) {
      var on = g.dataset.role === role;
      g.hidden = !on;
      g.disabled = !on;
    });
    var city = document.getElementById('i-city');
city.disabled = role === 'teacher';
city.closest('.field').hidden = role === 'teacher';
    clearErrors();
    panelRoles.hidden = true;
    panelDetails.hidden = false;
    form.querySelector('.panel-body').scrollTop = 0;
    title.focus();
  }

  function showRoles() {
    panelDetails.hidden = true;
    panelRoles.hidden = false;
  }

  function route() { showRole(location.hash.replace('#', '')); }

  window.addEventListener('hashchange', route);
  route();                                   // supports opening sign_up.html#teacher directly

  document.getElementById('back-btn').addEventListener('click', function () {
    if (location.hash) {
      history.pushState('', document.title, location.pathname + location.search);
    }
    showRoles();
    var first = panelRoles.querySelector('.role-card');
    if (first) first.focus();
  });

  /* ---------- Show / hide password ---------- */
  form.querySelector('.password-toggle').addEventListener('click', function () {
    var input = document.getElementById('password');
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    this.textContent = show ? 'Hide' : 'Show';
    this.setAttribute('aria-pressed', String(show));
    this.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });

  /* ---------- Validation ---------- */
  // Look inside the field's own block: three role sections reuse id="gender"
  function errorEl(field) {
    var box = field.closest('.field');
    return box && box.querySelector('[data-error-for="' + field.id + '"]');
  }

  // Checks the type and size of a chosen file
  function fileMessage(field) {
    var file = field.files[0];
    if (!file) return field.required ? field.dataset.errorRequired : '';

    var ext = file.name.split('.').pop().toLowerCase();
    if (field.dataset.types.split(',').indexOf(ext) === -1) return field.dataset.errorFile;
    if (file.size === 0) return 'This file is empty. Choose another one.';

    var maxMb = Number(field.dataset.maxMb);
    if (file.size > maxMb * 1024 * 1024) return 'The file must be ' + maxMb + ' MB or smaller.';
    return '';
  }

  function message(field) {
    if (field.type === 'file') return fileMessage(field);

    var v = field.value.trim();
    // a number field holding invalid text reports an empty value
    if (field.validity.badInput) return field.dataset.errorType || 'Check this value.';
    if (field.required && !v) return field.dataset.errorRequired || 'This field is required.';
    if (field.minLength > 0 && v && field.value.length < field.minLength)
      return field.dataset.errorMin || 'Too short.';
    if (field.dataset.match && field.value !== document.getElementById(field.dataset.match).value)
      return field.dataset.errorMatch || 'Values do not match.';
    if (v && !field.checkValidity())
      return field.dataset.errorType || 'Check this value.';
    return '';
  }

  function setError(field, msg) {
    var p = errorEl(field);
    if (msg) { field.setAttribute('aria-invalid', 'true'); }
    else     { field.removeAttribute('aria-invalid'); }
    if (p) { p.textContent = msg; p.hidden = !msg; }
  }

  function clearErrors() {
    form.querySelectorAll('[aria-invalid]').forEach(function (f) { setError(f, ''); });
    summary.hidden = true; summary.innerHTML = '';
  }

  function activeFields() {
    return Array.prototype.filter.call(form.querySelectorAll('input:not([type=hidden]), select'),
      function (f) { return !f.matches(':disabled'); });
  }

  /* ---------- Collect the entered info for the API ---------- */
  function buildObject(role) {
    var data = { role: role };
    activeFields().forEach(function (f) {
      var key = f.name || f.id;
      if (!key || f.dataset.match) return;               // skips "confirm password"
      if (f.type === 'file') data[key] = f.files[0] ? f.files[0].name : '';  // file name only
      else if (f.type === 'password' || f.id === 'password') data[key] = f.value;
      else data[key] = f.value.trim();
    });
    return data;
  }

  var registeredAccount = null;

  /* ---------- Submit ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();                      // stay on the page, the data is handled here

    var bad = [];
    activeFields().forEach(function (f) {
      var msg = message(f);
      setError(f, msg);
      if (msg) bad.push(f);
    });

    if (bad.length) {
      summary.hidden = false;
      summary.textContent = bad.length === 1 ? 'Please fix 1 field below.' : 'Please fix ' + bad.length + ' fields below.';
      bad[0].focus();
      bad[0].scrollIntoView({ block: 'center' });
      return;
    }

    summary.hidden = true;

    var button = form.querySelector('button[type="submit"]');
    button.disabled = true;

    var registration = registeredAccount ? Promise.resolve(registeredAccount) : registerUser(buildObject(roleInput.value));
    registration.then(async function (user) {
      registeredAccount = user;
      if ((user.roles || []).some(function (role) { return ['interpreter', 'teacher', 'service_provider'].includes(role); })) {
        var records = await getVerificationRequests();
        var record = records.find(function (r) { return r.user_id === user.user_id && r.status === 'pending'; });
        if (!record) throw new Error('Verification request not found.');
        var fileFields = activeFields().filter(function (f) {
          return f.type === 'file' && (f.name === 'certificate' || f.name === 'national_id');
        });
        if (!fileFields.some(function (f) { return f.name === 'certificate'; })) throw new Error('Choose your certificate.');
        for (var field of fileFields) {
          var type = field.name === 'national_id' ? 'identity' : 'certificate';
          var index = (record.submitted_documents || []).findIndex(function (d) { return d.type === type; });
          if (index < 0 || !field.files[0]) throw new Error('Choose your verification documents.');
          await uploadVerificationDocument('verification', record.verification_id, field.files[0], index);
        }
      }
      cacheSignedInUser(user);
      sessionStorage.setItem('ishara.session', JSON.stringify({
        user_id: user.user_id,
        dashboard: user.dashboard,
        full_name: user.full_name
      }));
      window.location.href = new URL(
        '../../dashboards/' + user.dashboard + '/' + user.dashboard + '.html',
        SCRIPT_URL
      ).href;
    }).catch(function (error) {
      button.disabled = false;
      if (registeredAccount) {
        summary.hidden = false;
        summary.textContent = 'Your account was created. Document upload failed. Retry here, or sign in and upload it from Settings. ' + error.message;
        return;
      }
      // Show the server's message under the field it belongs to
      var field = error.field && activeFields().filter(function (f) {
        return (f.name || f.id) === error.field;
      })[0];
      if (field) {
        setError(field, error.message);
        summary.textContent = 'Please fix 1 field below.';
        field.focus();
        field.scrollIntoView({ block: 'center' });
      } else {
        summary.textContent = error.message;
      }
      summary.hidden = false;
    });
  });

  // Clear a field's error as soon as the user fixes it
  form.addEventListener('input', function (e) {
    var f = e.target;
    if (f.getAttribute('aria-invalid') === 'true' && !message(f)) setError(f, '');
  });
  form.addEventListener('change', function (e) {
    var f = e.target;
    // files are checked immediately, so a wrong file is reported right away
    if (f.type === 'file') { setError(f, message(f)); return; }
    if (f.getAttribute('aria-invalid') === 'true' && !message(f)) setError(f, '');
  });
})();