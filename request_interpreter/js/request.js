const form = document.getElementById('request_form');
const dateInput = document.getElementById('date');
const timeInput = document.getElementById('start_time');
const durationInput = document.getElementById('expected_duration');

const inPersonRadio = document.getElementById('in_person');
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

    if (validateForm()) {
        // Everything is OK -> continue to the review step here
        saveRequest(collectFormData());
     alert('Your request has been saved.');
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

// Correct state if the browser restores a previous choice
toggleLocation();
updateCounter();
window.addEventListener('pageshow', function () {
    toggleLocation();
    updateCounter();
});

// Gather everything the user entered into one object
function collectFormData() {
    const where = form.querySelector('input[name="where"]:checked').value;
    const purpose = form.querySelector('input[name="purpose"]:checked').value;

    const data = {
        id: Date.now(),
        createdAt: new Date().toISOString(),
        status: 'pending',
        date: dateInput.value,
        startTime: timeInput.value,
        duration: durationInput.value.trim(),
        where: where,
        purpose: purpose,
        location: null
    };

    if (inPersonRadio.checked) {
        data.location = {
            placeType: placeType.value,
            address: addressInput.value.trim(),
            city: cityInput.value.trim(),
            mapLink: mapInput.value.trim(),
            phone: phoneInput.value.trim(),
            accessNotes: notesInput.value.trim()
        };
    }

    return data;
}

// Add the request to the saved list
function saveRequest(request) {
    const requests = JSON.parse(localStorage.getItem('requests') || '[]');
    requests.push(request);
    localStorage.setItem('requests', JSON.stringify(requests));
}