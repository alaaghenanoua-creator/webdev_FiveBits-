const form = document.getElementById('request_form');
const dateInput = document.getElementById('date');
const timeInput = document.getElementById('start_time');
const infoInput = document.getElementById('additional_info');

const inPersonRadio = document.getElementById('in_person');
const remoteRadio = document.getElementById('remote');
const whereChoices = document.getElementById('where_choices');
const purposeChoices = document.getElementById('purpose_choices');

const menuToggle = document.getElementById('menuToggle');
const mobileNav = document.getElementById('mobileNav');
const mainNav = document.getElementById('mainNav');
const navIndicator = document.getElementById('navIndicator');

// The provider is chosen by the page address, e.g. request_provider.html?provider=serv-001
const providerId = new URLSearchParams(window.location.search).get('provider');

function findProvider(id) {
    if (!id) return null;
    // The directory pages list everyone in the seed data, so the form must
    // accept any of them — the approved-only public view is only a fallback.
    const list = (ISHARA.seed && ISHARA.seed.providers) || [];
    const direct = list.find(function (p) { return p.user_id === id; });
    if (direct) return direct;
    if (ISHARA.publicData) return ISHARA.publicData.getServiceProviderById(id) || null;
    return null;
}

const provider = findProvider(providerId);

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
    const approved = ISHARA.publicData?.getAllApprovedServiceProviders() || [];
    return approved.some(function (p) { return p.user_id === person.user_id; });
}

// Fill the side card with the selected provider
function showProvider() {
    if (!provider) return;

    const name = provider.organization_name || provider.full_name;
    const place = [provider.location?.city, provider.location?.country].filter(Boolean).join(', ');
    document.getElementById('provider_name').textContent = name;
    document.getElementById('provider_details').textContent =
        [provider.service_type, place].filter(Boolean).join(' · ');
    document.getElementById('provider_avatar').textContent = initials(name);

    const facts = document.getElementById('provider_facts');
    facts.textContent = '';
    addFact(facts, 'Address', provider.location?.address);
    addFact(facts, 'Contact person', provider.operator_name);
    addFact(facts, 'Works', (provider.supported_methods || []).map(methodLabel).join(', '));
    addFact(facts, 'Services', (provider.services || []).map(function (s) { return s.name; }).join(', '));

    const verified = isVerified(provider);
    document.getElementById('chip_verified').hidden = !verified;
    document.getElementById('chip_unverified').hidden = verified;

    document.getElementById('provider_link').textContent = 'Choose another provider';

    limitMethods(provider.supported_methods);
}

// Show a red message right after the given element
function showError(target, message) {
    const error = document.createElement('p');
    error.className = 'error-message';
    error.setAttribute('role', 'alert');
    error.textContent = message;
    target.insertAdjacentElement('afterend', error);
    if (target.matches('input')) {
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

// Today's date as yyyy-mm-dd (local time), to compare with the date input
function todayString() {
    const d = new Date();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + month + '-' + day;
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

    // --- Where: one radio must be checked ---
    if (!form.querySelector('input[name="where"]:checked')) {
        showError(whereChoices, 'Please choose in person or remote.');
        valid = false;
    }

    // --- Purpose: one radio must be checked ---
    if (!form.querySelector('input[name="purpose"]:checked')) {
        showError(purposeChoices, 'Please choose a purpose.');
        valid = false;
    }

    return valid;
}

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

// Gather everything the user entered, in the format of the data file
function collectFormData() {
    const purpose = form.querySelector('input[name="purpose"]:checked');
    return {
        request_id: 'sr-' + Date.now(),
        cust_id: CUSTOMER_ID,
        serv_id: provider.user_id,
        created_at: new Date().toISOString(),
        requested_datetime: new Date(ISHARA.slotStart || dateInput.value + 'T' + timeInput.value).toISOString(),
        service_method: remoteRadio.checked ? 'remote' : 'on-site',
        purpose: purpose.closest('label').textContent.trim(),
        additional_info: infoInput.value.trim(),
        status: 'pending',
        decision: null,
        cancelled_at: null,
        completed_at: null

    };
}

// Add the request to the list saved in this browser.
// saved-requests.js reads this list. Returns false if saving failed.
function saveRequest(request) {
    const key = 'ishara_new_service_requests';
    try {
        const requests = JSON.parse(localStorage.getItem(key) || '[]');
        requests.push(request);
        localStorage.setItem(key, JSON.stringify(requests));
        ISHARA.seed?.serviceRequests?.push(request);
        return true;
    } catch (e) {
        return false;
    }
}

// Run the check when "Review request" is pressed (or Enter in a field)
form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!signedIn || !CUSTOMER_ID) { window.location.href = 'login.html?returnTo=' + encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search); return; }

    if (!provider) {
        alert('No provider is selected. Please choose a provider first.');
        return;
    }

    if (validateForm()) {
       if (saveRequest(collectFormData())) {
    window.location.href = 'dashboards/customer/customer.html#requests';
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
    setTimeout(clearErrors);
});
// "Cancel" goes back to the previous page
form.addEventListener('reset', function (event) {
    event.preventDefault();
    history.back();
});

// Remove an error as soon as the user fixes the field
[dateInput, timeInput].forEach(function (input) {
    input.addEventListener('input', function () {
        clearError(input);
    });
});

form.querySelectorAll('input[name="where"], input[name="purpose"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
        clearError(radio.name === 'where' ? whereChoices : purposeChoices);
    });
});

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

showProvider();