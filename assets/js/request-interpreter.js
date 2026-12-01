const form = document.getElementById('request_form');
const dateInput = document.getElementById('date');
const timeInput = document.getElementById('start_time');
const durationInput = document.getElementById('expected_duration');

const inPersonRadio = document.getElementById('in_person');
const remoteRadio = document.getElementById('remote');
const locationDetails = document.getElementById('location_details');
const locationFields = locationDetails.querySelectorAll('input, select, textarea');
const placeType = document.getElementById('place_type');
const addressInput = document.getElementById('address');
const cityInput = document.getElementById('city');
const mapInput = document.getElementById('map_link');
const phoneInput = document.getElementById('contact_phone');
const notesInput = document.getElementById('access_notes');
const notesCounter = document.getElementById('notes_counter');

const whereChoices = document.getElementById('where_choices');
const purposeChoices = document.getElementById('purpose_choices');

const menuToggle = document.getElementById('menuToggle');
const mobileNav = document.getElementById('mobileNav');
const mainNav = document.getElementById('mainNav');
const navIndicator = document.getElementById('navIndicator');

// The interpreter is chosen by the page address, e.g. request.html?interpreter=inter-001
const interpreterId = new URLSearchParams(window.location.search).get('interpreter');

function findInterpreter(id) {
    if (!id) return null;
    // The directory pages list everyone in the seed data, so the form must
    // accept any of them — the approved-only public view is only a fallback.
    const list = (ISHARA.seed && ISHARA.seed.interpreters) || [];
    const direct = list.find(function (i) { return i.user_id === id; });
    if (direct) {
        // The seed profile has no name of its own; it lives on the user record.
        const user = ((ISHARA.seed && ISHARA.seed.users) || []).find(function (u) {
            return u.user_id === id;
        });
        return Object.assign({}, direct, {
            full_name: user ? user.full_name : direct.user_id
        });
    }
    if (ISHARA.publicData) return ISHARA.publicData.getInterpreterById(id) || null;
    return null;
}

const interpreter = findInterpreter(interpreterId);

// Add one "label: value" line to the side card (skipped when there is no value)
function addFact(list, label, value) {
    if (!value) return;
    const row = document.createElement('div');
    const term = document.createElement('dt');
    const text = document.createElement('dd');
    term.textContent = label;
    text.textContent = value;
    row.append(term, text);
    list.appendChild(row);
}

function initials(name) {
    return name.split(/\s+/).filter(Boolean).slice(0, 2)
        .map(function (w) { return w[0]; }).join('').toUpperCase();
}

function methodLabel(method) {
    return method === 'remote' ? 'Remote' : 'In person';
}

// Fade and block the methods that are not offered
function limitMethods(methods) {
    if (!methods || !methods.length) return;
    inPersonRadio.disabled = !methods.some(function (m) { return m !== 'remote'; });
    remoteRadio.disabled = !methods.includes('remote');
    [inPersonRadio, remoteRadio].forEach(function (radio) {
        if (radio.disabled) radio.checked = false;
        radio.closest('label').style.opacity = radio.disabled ? '0.5' : '';
    });
}

function isVerified(person) {
    if (person.verification_status) return person.verification_status === 'approved';
    const approved = ISHARA.publicData?.getAllApprovedInterpreters() || [];
    return approved.some(function (i) { return i.user_id === person.user_id; });
}

// Fill the side card with the selected interpreter
function showInterpreter() {
    if (!interpreter) return;

    const name = interpreter.full_name;
    const place = [interpreter.location?.city, interpreter.location?.country].filter(Boolean).join(', ');
    document.getElementById('interpreter_name').textContent = name;
    document.getElementById('interpreter_details').textContent =
        ['Sign-language interpreter', place].filter(Boolean).join(' · ');
    document.getElementById('interpreter_avatar').textContent = initials(name);

    const facts = document.getElementById('interpreter_facts');
    facts.textContent = '';
    addFact(facts, 'Languages', (interpreter.languages || []).join(', '));
    addFact(facts, 'Experience', interpreter.years_experience ? interpreter.years_experience + ' years' : '');
    addFact(facts, 'Works', (interpreter.service_methods || []).map(methodLabel).join(', '));
    addFact(facts, 'Hourly rate', interpreter.hourly_rate
        ? (ISHARA.util?.money
            ? ISHARA.util.money(interpreter.hourly_rate, interpreter.currency)
            : interpreter.hourly_rate + ' ' + (interpreter.currency || ''))
        : '');
    addFact(facts, 'Rating', interpreter.rating ? Number(interpreter.rating).toFixed(1) + ' / 5' : '');

    const verified = isVerified(interpreter);
    document.getElementById('chip_verified').hidden = !verified;
    document.getElementById('chip_unverified').hidden = verified;

    const link = document.getElementById('interpreter_link');
    link.textContent = 'Choose another interpreter';

    limitMethods(interpreter.service_methods);
}

// Show a red message right after the given element
function showError(target, message) {
    const error = document.createElement('p');
    error.className = 'error-message';
    error.setAttribute('role', 'alert');
    error.textContent = message;
    target.insertAdjacentElement('afterend', error);
    if (target.matches('input, select')) {
        target.classList.add('invalid');
        target.setAttribute('aria-invalid', 'true');
    }
}

// Remove the error (if any) attached to one element
function clearError(target) {
    target.classList.remove('invalid');
    target.removeAttribute('aria-invalid');
    const next = target.nextElementSibling;
    if (next && next.classList.contains('error-message')) next.remove();
}

// Remove every error message and red border
function clearErrors() {
    document.querySelectorAll('.error-message').forEach(function (e) {
        e.remove();
    });
    document.querySelectorAll('.invalid').forEach(function (i) {
        i.classList.remove('invalid');
        i.removeAttribute('aria-invalid');
    });
}

// Show the location fields only for "In person".
// Disabled fields are not sent with the form.
function toggleLocation() {
    const show = inPersonRadio.checked;
    locationDetails.hidden = !show;
    locationFields.forEach(function (field) {
        field.disabled = !show;
        if (!show) clearError(field);
    });
}

function updateCounter() {
    notesCounter.textContent = notesInput.value.length + ' / ' + notesInput.maxLength;
}

// Today's date as yyyy-mm-dd (local time), to compare with the date input
function todayString() {
    const d = new Date();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + month + '-' + day;
}

// Checks for the meeting place (only used for "In person")
function validateLocation() {
    let valid = true;

    if (!placeType.value) {
        showError(placeType, 'Please choose the type of place.');
        valid = false;
    }
    if (!addressInput.value.trim()) {
        showError(addressInput, 'Please enter the street address.');
        valid = false;
    }
    if (!cityInput.value.trim()) {
        showError(cityInput, 'Please enter the city.');
        valid = false;
    }

    // Optional fields: check the format only if filled in
    const link = mapInput.value.trim();
    if (link && (!/^https?:\/\//i.test(link) || !mapInput.checkValidity())) {
        showError(mapInput, 'Please enter a full link starting with https://');
        valid = false;
    }
    const phone = phoneInput.value.trim();
    const digits = phone.replace(/\D/g, '').length;
    if (phone && (!/^\+?[\d\s().-]+$/.test(phone) || digits < 8 || digits > 15)) {
        showError(phoneInput, 'Please enter a valid phone number.');
        valid = false;
    }

    return valid;
}

// Returns true when everything is correct
function validateForm() {
    clearErrors();
    let valid = true;

    // --- Date: required and not in the past ---
    if (!dateInput.value) {
        showError(dateInput, 'Please choose a date.');
        valid = false;
    } else if (dateInput.value < todayString()) {
        showError(dateInput, 'The date cannot be in the past.');
        valid = false;
    }

    // --- Start time: required (and not already passed if the date is today) ---
    if (!timeInput.value) {
        showError(timeInput, 'Please choose a start time.');
        valid = false;
    } else if (dateInput.value === todayString()) {
        const now = new Date();
        const currentTime =
            String(now.getHours()).padStart(2, '0') + ':' +
            String(now.getMinutes()).padStart(2, '0');
        if (timeInput.value <= currentTime) {
            showError(timeInput, 'The start time has already passed.');
            valid = false;
        }
    }

    // --- Duration: required and must be one of the datalist options ---
    const allowed = Array.from(document.querySelectorAll('#durations option'))
        .map(function (o) { return o.value.toLowerCase(); });
    const duration = durationInput.value.trim().toLowerCase();
    if (!duration) {
        showError(durationInput, 'Please choose an expected duration.');
        valid = false;
    } else if (!allowed.includes(duration)) {
        showError(durationInput, 'Please pick a duration from the list.');
        valid = false;
    }

    // --- Where: one radio must be checked ---
    if (!form.querySelector('input[name="where"]:checked')) {
        showError(whereChoices, 'Please choose in person or remote.');
        valid = false;
    } else if (inPersonRadio.checked && !validateLocation()) {
        valid = false;
    }

    // --- Purpose: one radio must be checked ---
    if (!form.querySelector('input[name="purpose"]:checked')) {
        showError(purposeChoices, 'Please choose a purpose.');
        valid = false;
    }

    return valid;
}

// Run the check when "Review request" is pressed (or Enter in a field)
form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!signedIn || !CUSTOMER_ID) { window.location.href = 'login.html?returnTo=' + encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search); return; }

    if (!interpreter) {
        alert('No interpreter is selected. Please choose an interpreter first.');
        return;
    }

    if (validateForm()) {
        // Everything is OK -> continue to the review step here
        if (saveRequest(collectFormData())) {
            alert('Your request has been saved.' +
            (signedIn ? ' You can follow it from My Requests in your dashboard.' : ''));
        } else {
            alert('Your request could not be saved. Please try again.');
        }
    } else {
        // Scroll to the first error so the user sees it
        const firstError = document.querySelector('.error-message');
        if (firstError) {
            firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }
});

// "Cancel" empties the form after a confirmation
form.addEventListener('reset', function (event) {
    if (!confirm('Clear everything you entered?')) {
        event.preventDefault();
        return;
    }
    // Wait until the browser has reset the values
    setTimeout(function () {
        clearErrors();
        toggleLocation();
        updateCounter();
    });
});

// Remove an error as soon as the user fixes the field
[dateInput, timeInput, durationInput, ...locationFields].forEach(function (input) {
    input.addEventListener('input', function () {
        clearError(input);
    });
});

form.querySelectorAll('input[name="where"], input[name="purpose"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
        clearError(radio.name === 'where' ? whereChoices : purposeChoices);
        if (radio.name === 'where') toggleLocation();
    });
});

notesInput.addEventListener('input', updateCounter);

// Mobile menu
menuToggle.addEventListener('click', function () {
    const open = mobileNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', open);
    menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});

// Coral underline: sits under the active link and follows the mouse
function moveIndicator(link) {
    navIndicator.style.width = link.offsetWidth + 'px';
    navIndicator.style.transform = 'translateX(' + link.offsetLeft + 'px)';
}

function resetIndicator() {
    moveIndicator(mainNav.querySelector('.nav-link.active'));
}

mainNav.querySelectorAll('.nav-link').forEach(function (link) {
    link.addEventListener('mouseenter', function () { moveIndicator(link); });
    link.addEventListener('focus', function () { moveIndicator(link); });
});
mainNav.addEventListener('mouseleave', resetIndicator);
mainNav.addEventListener('focusout', resetIndicator);
window.addEventListener('resize', resetIndicator);
document.fonts.ready.then(resetIndicator);
resetIndicator();

// The date picker does not allow past days
dateInput.min = todayString();

showInterpreter();

// Correct state if the browser restores a previous choice
toggleLocation();
updateCounter();
window.addEventListener('pageshow', function () {
    toggleLocation();
    updateCounter();
});

// Requests can only be submitted by a signed-in customer.
let CUSTOMER_ID = null;
let signedIn = false;
try {
  const session = JSON.parse(
    sessionStorage.getItem('ishara.session') ||
    localStorage.getItem('ishara.session') ||
    'null'
  );
  if (session && session.user_id && session.dashboard === 'customer') {
    CUSTOMER_ID = session.user_id;
    signedIn = true;
  }
} catch (e) { /* The shared page guard sends unauthenticated visitors to login. */ }

// "30 minutes", "2 hours", "Half day"... -> number of minutes
function durationInMinutes(text) {
    const value = text.trim().toLowerCase();
    if (value === 'half day') return 240;
    if (value === 'one day') return 480;
    return parseInt(value, 10) * (value.includes('hour') ? 60 : 1);
}

// Gather everything the user entered, in the format of the data file
function collectFormData() {
    const inPerson = inPersonRadio.checked;
    const purpose = form.querySelector('input[name="purpose"]:checked');
    const placeName = document.getElementById('place_name').value.trim();
    const building = document.getElementById('building').value.trim();

    return {
        request_id: 'ir-' + Date.now(),
        cust_id: CUSTOMER_ID,
        inter_id: interpreter.user_id,
        created_at: new Date().toISOString(),
        appointment_datetime: new Date(dateInput.value + 'T' + timeInput.value).toISOString(),
        expected_duration: durationInMinutes(durationInput.value),
        service_method: inPerson ? 'on-site' : 'remote',
        location: inPerson
            ? [placeName, addressInput.value.trim(), building, cityInput.value.trim()].filter(Boolean).join(', ')
            : null,
        location_details: inPerson
            ? { place_type: placeType.value, map_link: mapInput.value.trim(), phone: phoneInput.value.trim() }
            : null,
        online_platform: null,
        purpose: purpose.closest('label').textContent.trim(),
        preferences: { gender_preference: 'no_preference' },
        additional_info: inPerson ? notesInput.value.trim() : '',
        status: 'pending',
        decision: null,
        cancelled_at: null,
        completed_at: null
    };
}

// Add the request to the list saved in this browser.
// saved-requests.js reads this list. Returns false if saving failed.
function saveRequest(request) {
    const key = 'ishara_new_interpreter_requests';
    try {
        const requests = JSON.parse(localStorage.getItem(key) || '[]');
        requests.push(request);
        localStorage.setItem(key, JSON.stringify(requests));
        ISHARA.seed?.interpreterRequests?.push(request);
        return true;
    } catch (e) {
        return false;
    }
}