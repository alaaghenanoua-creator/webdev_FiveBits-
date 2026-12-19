
"use strict";

const container = document.querySelector("#provider-grid");
const count = document.querySelector("#provider-count");

const users = ISHARA.seed.users;
const providerProfiles = ISHARA.seed.providers;
const providerAvailability = ISHARA.seed.availability || [];

// Turns a weekly availability record into a short line on the card.
function availabilityLine(record) {
    if (!record) return "Availability on request";

    const names = {
        mon: "Mon", tue: "Tue", wed: "Wed",
        thu: "Thu", fri: "Fri", sat: "Sat", sun: "Sun"
    };

    const enabled = record.weekly.filter(day => day.enabled);

    if (enabled.length === 0) return "Availability on request";

    const days = enabled.map(day => names[day.day]);

    const span = (enabled.length === 5 && days.join(",") === "Mon,Tue,Wed,Thu,Fri")
        ? "Mon–Fri"
        : days.join(", ");

    return "Available " + span + " · " + enabled[0].start + "–" + enabled[0].end;
}

// Check whether the user is logged in.
function hasSignedInSession() {
    try {
        const active = JSON.parse(sessionStorage.getItem("ishara.session") || localStorage.getItem("ishara.session") || "null");
        return !!(active && active.user_id && active.dashboard);
    } catch (error) { return false; }
}
const isLoggedIn = hasSignedInSession();

// Connect users with their provider profiles.
const allProviders = users
    .filter(user => user.roles.includes("service_provider"))
    .map(user => {
        const profile = providerProfiles.find(
            item => item.user_id === user.user_id
        );

        if (!profile) return null;

        const methods = profile.supported_methods || profile.service_methods || [];

        return {
            ...profile,
            name: user.full_name,
            city: profile.location.city,
            category: (profile.categories || []).join(", "),
            categories: profile.categories || [],
            services: (profile.services || []).map(service => service.name),
            mode: methods.join(", "),
            methods: methods,
            availability: availabilityLine(
                providerAvailability.find(item => item.owner_id === user.user_id)
            ),
            initials: user.full_name
                .split(" ")
                .map(part => part[0])
                .join("")
        };
    })
    .filter(provider =>
        provider !== null &&
        provider.verification_status === "approved"
    );

function displayProviders(providers = allProviders) {
    container.innerHTML = "";

    providers.forEach(function(provider) {

        const card = document.createElement("div");

        card.classList.add("profile-card");
        card.classList.add("provider-card");

        card.dataset.city = provider.city;
        card.dataset.category = provider.category;
        card.dataset.mode = provider.mode;

        card.innerHTML = `
            <div class="card-head">
                <div class="avatar">
                    ${provider.initials}
                </div>

                <div>
                    <h3>${provider.name}</h3>
                    <span>${provider.organization_name || "Professional provider"}</span>
                </div>
            </div>

            <div class="card-info">
                <p><strong>Category:</strong> ${provider.category}</p>
                <p><strong>Services:</strong> ${provider.services.join(", ")}</p>
                <p><strong>Location:</strong> ${provider.city}</p>
                <p><strong>Methods:</strong> ${provider.methods.join(", ")}</p>
                <p class="available">${provider.availability}</p>
            </div>

            <div class="card-buttons">
                <button class="outline-btn">View profile</button>

                <a href="${isLoggedIn
                    ? 'request-provider.html?provider=' + provider.user_id
                    : 'login.html'}"
                   class="main-btn">
                    Send request
                </a>
            </div>
        `;

        // View profile.
        card.querySelector(".outline-btn").addEventListener("click", function () {
            window.location.href = "provider-profile.html?id=" + provider.user_id;
        });

        container.appendChild(card);
    });

    if (providers.length === 0) {
        container.textContent = "No providers found.";
    }

    count.textContent = providers.length + " providers found";
}

displayProviders();

// Filter providers.
function filterProviders() {
    const city = document.querySelector("#city-filter").value;
    const categ = document.querySelector("#category").value;
    const mode = document.querySelector("#provider-mode").value;

    // Translate the select values into the values stored in the data.
    const modeValue = mode === "person"
        ? "on-site"
        : mode === "online"
            ? "remote"
            : mode;

    const results = allProviders.filter(provider => {

        return (
            (city === "" || provider.city === city) &&
            (categ === "" || provider.categories.some(
                category => category.toLowerCase() === categ.toLowerCase()
            )) &&
            (mode === "" || provider.methods.includes(modeValue))
        );
    });

    displayProviders(results);
}

// Search by provider name or organization name.
function searchProviders() {
    const search = document.querySelector("#provider-search").value.toLowerCase();

    const results = allProviders.filter(provider =>
        provider.name.toLowerCase().includes(search) ||
        (provider.organization_name || "").toLowerCase().includes(search)
    );

    displayProviders(results);
}

const providerSearch = document.querySelector("#provider-search");

if (providerSearch) {
    providerSearch.addEventListener("input", searchProviders);
}
