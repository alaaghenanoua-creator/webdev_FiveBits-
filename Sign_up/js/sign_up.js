/* sign_up.js — role step -> details step inside one card (no page change). */

var STORAGE_KEY = 'newEntries';

function getStored() {
  try {
    var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch (e) {
    return [];
  }
}

// Adds the previously saved objects back into siteData on every page load
getStored().forEach(function (entry) {
  (siteData[entry.list] = siteData[entry.list] || []).push(entry.data);
});

(function () {
  'use strict';

  var form = document.getElementById('details-form');
  if (!form) return;                         // other pages only need the saved entries above

  var TITLES = {
    customer:    'Your details',
    interpreter: 'Your details · Interpreter',
    provider:    'Your details · Service provider',
    teacher:     'Your details · Teacher'
  };

  // Change the text in quotes to match the name="..." attributes in sign_up.html
  var FIELDS = {
    name: 'name', city: 'city', mode: 'mode', gender: 'gender', date: 'date',
    languages: 'languages', speciality: 'speciality',
    category: 'category', services: 'services'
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

    groups.forEach(function (g) {
      var on = g.dataset.role === role;
      g.hidden = !on;
      g.disabled = !on;            // disabled fields are skipped by validation AND not submitted
    });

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
  function getValues(key) {
    var values = [];
    form.querySelectorAll('[name="' + FIELDS[key] + '"], [name="' + FIELDS[key] + '[]"]').forEach(function (f) {
      if (f.matches(':disabled')) return;
      if ((f.type === 'checkbox' || f.type === 'radio') && !f.checked) return;
      if (f.multiple && f.options) {
        Array.prototype.forEach.call(f.selectedOptions, function (o) { values.push(o.value); });
      } else if (f.value.trim()) {
        values.push(f.value.trim());
      }
    });
    return values;
  }

  function getValue(key) { return getValues(key).join(' '); }

  // allows "Arabic, French" typed in one input, or several checkboxes
  function getList(key) {
    return getValues(key).join(',').split(',')
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function addNewObject(role) {
    var listName = role + 's';               // interpreters, providers, customers, teachers
    var list = siteData[listName] || [];
    var name = getValue('name');

    var obj = {
      id: list.reduce(function (max, item) { return Math.max(max, item.id); }, 0) + 1,
      name: name,
      city: getValue('city')
    };

    if (role === 'interpreter') {
      obj.mode = getValue('mode');
      obj.gender = getValue('gender');
      obj.date = getValue('date');           // "week" or "month"
      obj.languages = getList('languages');
      obj.speciality = getValue('speciality');
      obj.availability = obj.date ? 'Available this ' + obj.date : '';
    } else if (role === 'provider') {
      obj.category = getValue('category');
      obj.mode = getValue('mode');
      obj.services = getList('services');
      obj.availability = 'Registration open';
    }

    obj.initials = name.split(/\s+/).map(function (w) { return w.charAt(0); })
      .join('').slice(0, 2).toUpperCase();

    // save first, so a failed save does not leave a half-added entry
    var stored = getStored();
    stored.push({ list: listName, data: obj });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

    list.push(obj);
    siteData[listName] = list;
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

    if (!getValue('name')) {
      alert('Not saved: no name was found. Check the FIELDS names in sign_up.js.');
      return;
    }

    try {
      var created = addNewObject(roleInput.value);
      console.log('New object:', created);
      alert('Your information has been saved.');
      form.reset();
    } catch (err) {
      console.error(err);
      alert('Your information could not be saved.');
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