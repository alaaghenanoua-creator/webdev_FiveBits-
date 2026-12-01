"use strict";

const container = document.querySelector("#interpreter-grid");

const count = document.querySelector("#interpreter-count");

const users = ISHARA.seed.users;
const interpreterProfiles = ISHARA.seed.interpreters;
const availabilityRecords = ISHARA.seed.availability || [];

// Turns a weekly availability record (data/availability-data.js) into the
// short green line on the card, e.g. "Available Mon–Fri · 09:00–17:00".
function availabilityLine(record) {
    if (!record) return "Availability on request";

    const names = { mon: "Mon", tue: "Tue", wed: "Wed", thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun" };
    const enabled = record.weekly.filter(day => day.enabled);

    if (enabled.length === 0) return "Availability on request";

    const days = enabled.map(day => names[day.day]);
    const span = (enabled.length === 5 && days.join(",") === "Mon,Tue,Wed,Thu,Fri")
        ? "Mon–Fri"
        : days.join(", ");

    return "Available " + span + " · " + enabled[0].start + "–" + enabled[0].end;
}

const interpreters = users
    .filter(user => user.roles.includes("interpreter"))
    .map(user => {
        const profile = interpreterProfiles.find(
            item => item.user_id === user.user_id
        );

        if (!profile) return null;

        return {
            ...profile,
            name: user.full_name,
            city: profile.location.city,
            mode: profile.service_methods.join(", "),
            methods: profile.service_methods,
            gender: user.gender,
            speciality: "Sign language interpreting",
            availability: availabilityLine(
                availabilityRecords.find(item => item.owner_id === user.user_id)
            ),
            initials: user.full_name
                .split(" ")
                .map(part => part[0])
                .join("")
        };
    })
    .filter(interpreter => interpreter !== null && interpreter.verification_status === "approved");

function displayInterpreters(interpreters) {
    container.innerHTML = "";

    interpreters.forEach(function(interpreter) {

        const card = document.createElement("div");

        card.classList.add("profile-card");

        card.dataset.city = interpreter.city;
        card.dataset.mode = interpreter.mode;
        card.dataset.gender = interpreter.gender;
        card.dataset.date = interpreter.date;

        card.innerHTML = `
            <div class="card-head">
                <div class="avatar">
                    ${interpreter.initials}
                </div>

                <div>
                    <h3>${interpreter.name}</h3>
                    <span>Professional interpreter</span>
                </div>
            </div>

            <div class="card-info">
                <p><strong>Languages:</strong> ${interpreter.languages.join(", ")}</p>
                <p><strong>Speciality:</strong> ${interpreter.speciality}</p>
                <p><strong>Location:</strong> ${interpreter.city}</p>
                <p class="available">${interpreter.availability}</p>
            </div>

            <div class="card-buttons">
                <button class="outline-btn">View profile</button>
                <button class="main-btn">Send request</button>
            </div>
        `;

        // "View profile" → the interpreter's own profile page.
        card.querySelector(".outline-btn").addEventListener("click", function () {
            window.location.href = "interpreter-profile.html?id=" + interpreter.user_id;
        });

        // "Send request" → the request form with this interpreter preselected.
        card.querySelector(".main-btn").addEventListener("click", function () {
            window.location.href = "request-interpreter.html?interpreter=" + interpreter.user_id;
        });

        container.appendChild(card);

    });

    count.textContent = interpreters.length + " interpreters found";

    if (interpreters.length === 0) {
        container.innerHTML = "<p>No interpreters found.</p>";
    }

}

displayInterpreters(interpreters);

//filter result
function filterInterpreters() {
    const city = document.querySelector("#city-filter").value;
    const gender = document.querySelector("#gender-filter").value;
    const mode = document.querySelector("#mode-filter").value;

    // The selects offer F/M and person/online; the records store
    // female/male and on-site/remote — translated here, options untouched.
    const genderValue = gender === "F" ? "female" : gender === "M" ? "male" : gender;
    const modeValue = mode === "person" ? "on-site" : mode === "online" ? "remote" : mode;

    const results = interpreters.filter(interpreter => {

        return (
            (city === "" || interpreter.city === city) &&
            (gender === "" || interpreter.gender === genderValue) &&
            (mode === "" || interpreter.methods.includes(modeValue))
        );

    });

    displayInterpreters(results);
}

//search by name
function searchInterpreters() {
    const search = document.querySelector("#interpreter-search").value.toLowerCase();
    const results = interpreters.filter(interpreter =>
        interpreter.name.toLowerCase().includes(search)
    );

    displayInterpreters(results);
}

const interpreterSearch = document.querySelector("#interpreter-search");

if (interpreterSearch) {
    interpreterSearch.addEventListener("input", searchInterpreters);
}

// Header "Log in" → the sign-in page next to the homepage.
const loginBtn = document.querySelector(".login-btn");

if (loginBtn) {
    loginBtn.addEventListener("click", function () {
        window.location.href = "login.html";
    });
}
