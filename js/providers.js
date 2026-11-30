"use strict";

const container = document.querySelector("#provider-grid");

const count = document.querySelector("#provider-count")

const users = ISHARA.seed.users;
const providerProfiles = ISHARA.seed.providers;

//to check the version of the page 
const isLoggedIn = document.body.dataset.user === "true";

//connect users with their provider profiles
const providers = users
    .filter(user => user.roles.includes("service_provider"))
    .map(user => {
        const profile = providerProfiles.find(
            item => item.user_id === user.user_id
        );

        if (!profile) return null;

        return {
            ...profile,
            name: user.full_name,
            city: profile.location.city,
            category: profile.categories,
            mode: profile.supported_methods,
            initials: user.full_name
                .split(" ")
                .map(part => part[0])
                .join("")
        };
    })
    .filter(provider => provider !== null);

function displayProviders(providers) {
  container.innerHTML = "";
    providers.forEach(function(provider) {

        const card = document.createElement("div");

        card.classList.add("profile-card");
        card.classList.add("provider-card");

        card.dataset.city = provider.city;
        card.dataset.category = provider.categories.join(" ");
        card.dataset.mode = provider.mode.join(" ");

        card.innerHTML = `
            <div class="card-head">
                <div class="avatar">
                    ${provider.initials}
                </div>

                <div>
                    <h3>${provider.name}</h3>
                    <span>${provider.organization_name}</span>
                </div>
            </div>

           <div class="card-info">
                <p><strong>Category:</strong>
                    ${provider.categories.join(", ")}
                </p>

                <p><strong>Services:</strong>
                    ${provider.services.map(service => service.name).join(", ")}
                </p>

                <p><strong>Location:</strong> ${provider.city}</p>

                <p><strong>Methods:</strong> ${provider.mode.join(", ")}</p>
            </div>
            <div class="card-buttons">
    <button class="outline-btn">View profile</button>
    <a href="${isLoggedIn ? 'request.html' : '../loginpage/login.html'}"
       class="main-btn">
        Send request
    </a>
</div>


        `;

        container.appendChild(card);

    });

    if(providers.length===0){
        container.textContent= "No providers found"
    }

    count.textContent= providers.length + " providers found "
    
}

displayProviders(providers);

//filter
function filterProviders() {
    const city = document.querySelector("#city-filter").value;
    const categ = document.querySelector("#category").value;
    const mode = document.querySelector("#provider-mode").value;

    const results = providers.filter(function(provider) {

        return (
            (city === "" || provider.city === city) &&
            (categ === "" || provider.category === categ) &&
            (mode === "" || provider.mode === mode)
        );

    });

    displayProviders(results);
}


//search by name
function searchProviders() {
    const search = document.querySelector("#provider-search").value.toLowerCase();
    const results = providers.filter(function(provider){
        return (
            provider.name.toLowerCase().includes(search) ||
            provider.organization_name.toLowerCase().includes(search)
        );
});
    displayProviders(results);
}

const providerSearch = document.querySelector("#provider-search");

if (providerSearch) {
    providerSearch.addEventListener("input", searchProviders);
}