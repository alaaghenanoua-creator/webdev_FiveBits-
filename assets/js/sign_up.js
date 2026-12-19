/* sign_up.js — role step -> details step inside one card (no page change). */
var SCRIPT_URL = document.currentScript.src;
var STORAGE_KEY = 'newAccounts';

function getStored() {
  try {
    var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (e) {
    return [];
  }
}


function addToList(role, obj) {
  if (ISHARA.registration && ISHARA.registration.sync) ISHARA.registration.sync();
}

(function () {
  'use strict';

  var form = document.getElementById('details-form');
  if (!form) return;

  var ID_PREFIX = { customer: 'cust', interpreter: 'inter', provider: 'prov', teacher: 'teach' };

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
  function errorEl(field) { return form.querySelector('[data-error-for="' + field.id + '"]'); }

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

  /* ---------- Collect the entered info as a new object ---------- */
  var NUMBERS = ['hourly_rate', 'years_experience'];
  var LISTS = ['languages', 'service_methods', 'services'];

  function buildObject(role) {
    var obj = { user_id: ID_PREFIX[role] + '-' + Date.now(), created_at: new Date().toISOString() };

    activeFields().concat(Array.from(form.querySelectorAll('textarea:enabled'))).forEach(function (f) {
      var key = (f.name || f.id).replace('[]', '');
      // passwords are never written to the data file
      if (!key || f.type === 'password' || f.id === 'password' || f.dataset.match) return;
      if (['submit', 'button', 'reset'].indexOf(f.type) !== -1) return;
      if (f.type === 'radio' && !f.checked) return;

      if (f.type === 'file') {
        obj[key] = f.files[0] ? f.files[0].name : null;
      } else if (f.type === 'checkbox') {
        var several = form.querySelectorAll('[name="' + f.name + '"]').length > 1;
        if (!several && LISTS.indexOf(key) === -1) { obj[key] = f.checked; return; }
        obj[key] = obj[key] || [];
        if (f.checked) obj[key].push(f.value);
      } else if (f.multiple) {
        obj[key] = Array.from(f.selectedOptions, function (o) { return o.value; });
      } else if (LISTS.indexOf(key) !== -1) {
        obj[key] = f.value.split(',').map(function (v) { return v.trim(); }).filter(Boolean);
      } else if (NUMBERS.indexOf(key) !== -1) {
        obj[key] = f.value.trim() ? Number(f.value) : null;
      } else {
        obj[key] = f.value.trim();
      }
    });

    if ('city' in obj || 'country' in obj) {
      obj.location = { city: obj.city || '', country: obj.country || '' };
      if (obj.address) obj.location.address = obj.address;
      delete obj.city;
      delete obj.country;
    }
    if (role !== 'customer') obj.verification_status = 'pending';
    return obj;
  }

  /* ---------- Save the new account ---------- */
    function duplicateEmailError() {
    var err = new Error('An account with this email already exists. Please sign in instead.');
    err.fieldId = 'email';   // tells the submit handler where to show it
    return err;
  }
  function saveAccount(role) {
    var obj = buildObject(role);
    var stored = getStored();
    var credentials = [];
    try { credentials = JSON.parse(localStorage.getItem('ishara.registeredCredentials') || '[]'); } catch (e) {}
    if (!Array.isArray(credentials)) credentials = [];

    var emailKey = String(obj.email || "").toLowerCase();
    var oldIndex = stored.findIndex(function (entry) {
      return entry && entry.data && String(entry.data.email || "").toLowerCase() === emailKey;
    });
    var oldEntry = oldIndex >= 0 ? stored[oldIndex] : null;
    var hasCredential = credentials.some(function (account) {
      return String(account.email || "").toLowerCase() === emailKey;
    });
    var existsInSeed = (ISHARA.seed && ISHARA.seed.users || []).some(function (user) {
      return String(user.email || "").toLowerCase() === emailKey && (!oldEntry || user.user_id !== oldEntry.data.user_id);
    });

    // Older versions saved the profile but did not save a demo credential.
    // Let that same member complete registration once by choosing a password.
    if (oldEntry) {
      if (hasCredential || oldEntry.role !== role) {
       throw duplicateEmailError();
      }
      obj.user_id = oldEntry.data.user_id;
      obj = oldEntry.data;
    } else {
      if (existsInSeed || hasCredential) {
        throw duplicateEmailError();
      }
      stored.push({ role: role, data: obj });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
    }

    // Demo-only credentials are kept separately from public profile data.
    // A real application must send these to a secure backend instead.
    credentials.push({
      user_id: obj.user_id,
      full_name: obj.name || obj.full_name || obj.organization_name || "Ishara member",
      email: obj.email,
      password: form.querySelector('#password').value,
      dashboard: ({ customer: 'customer', interpreter: 'interpreter', provider: 'service-provider', teacher: 'teacher' })[role],
      label: ({ customer: 'Customer', interpreter: 'Interpreter', provider: 'Service Provider', teacher: 'Teacher' })[role]
    });
    localStorage.setItem('ishara.registeredCredentials', JSON.stringify(credentials));
    addToList(role, obj);
    return obj;
  }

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

    try {
      var created = saveAccount(roleInput.value);
     // Automatically sign in the newly registered user
var dashboard = {
    customer: 'customer',
    interpreter: 'interpreter',
    provider: 'service-provider',
    teacher: 'teacher'
}[roleInput.value];

sessionStorage.setItem('ishara.session', JSON.stringify({
    user_id: created.user_id,
    dashboard: dashboard
}));

// Redirect directly to the corresponding dashboard
var DASHBOARDS = {
    customer: '../../dashboards/customer/customer.html',
    interpreter: '../../dashboards/interpreter/interpreter.html',
    provider: '../../dashboards/service-provider/service-provider.html',
    teacher: '../../dashboards/teacher/teacher.html'
};

window.location.href = new URL(
    DASHBOARDS[roleInput.value],
    SCRIPT_URL
).href;
        } catch (err) {
      if (err.fieldId) {
        var field = document.getElementById(err.fieldId);
        setError(field, err.message);
        summary.textContent = 'Please fix 1 field below.';
        summary.hidden = false;
        field.focus();
        field.scrollIntoView({ block: 'center' });
        return;
      }
      console.error(err);
      alert('Not saved: ' + err.message);   // other failures, e.g. storage is full
    }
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