
"use strict";

const container = document.querySelector("#course-grid");
const count = document.querySelector("#course-count");

const typeFilter = document.querySelector("#type-filter");
const levelFilter = document.querySelector("#level-filter");
const modeFilter = document.querySelector("#mode-filter");
const cityFilter = document.querySelector("#city-filter");

const courses = ISHARA.seed.courses;


// Display courses
function displayCourses(courses) {

    container.innerHTML = "";

    courses.forEach(function(course) {

        const card = document.createElement("div");
        card.classList.add("profile-card", "course-card");

        card.dataset.type = course.course_type;
        card.dataset.level = course.level;
        card.dataset.mode = course.mode;
        card.dataset.city = course.city;

card.innerHTML = `
    <div class="card-head">
        <div>
            <h3>${course.title}</h3>
            <span class="course-type">${course.course_type}</span>
        </div>

        ${course.verification_status === "approved"
            ? '<span class="approved-badge">Approved</span>'
            : ''}
    </div>

    <div class="card-info">
        <p>${course.description}</p>
        <p><strong>Instructor:</strong> ${course.creator_user_id}</p>
        <p><strong>Duration:</strong> ${course.duration} minutes</p>
        <p><strong>Price:</strong>
            ${course.course_type === "free"
                ? "Free"
                : course.price + " " + course.currency}
        </p>
    </div>

    <div class="card-buttons">
        <button class="main-btn apply-btn" data-id="${course.course_id}">
            Apply for course
        </button>
    </div>
`;


        container.appendChild(card);
    });

    count.textContent = courses.length + " courses found";

    if (courses.length === 0) {
        container.innerHTML = "<p>No courses found.</p>";
    }
}

// Filter courses
function filterCourses() {

    const type = typeFilter.value;
    const level = levelFilter.value;
    const mode = modeFilter.value;
    const city = cityFilter.value;

    const filteredCourses = courses.filter(function(course) {

        return (
            (type === "" || course.course_type === type) &&
            (level === "" || course.level === level) &&
            (mode === "" || course.mode === mode) &&
            (city === "" || course.city === city)
        );

    });

    displayCourses(filteredCourses);
}

// Listen to filter changes
typeFilter.addEventListener("change", filterCourses);
levelFilter.addEventListener("change", filterCourses);
modeFilter.addEventListener("change", filterCourses);
cityFilter.addEventListener("change", filterCourses);

// Initial display
displayCourses(courses);

// "Apply for course" → sign-in first; enrolment happens inside the dashboards.
container.addEventListener("click", function (event) {
    const button = event.target.closest(".apply-btn");
    if (button) {
        let session = null;
        try { session = JSON.parse(sessionStorage.getItem("ishara.session") || localStorage.getItem("ishara.session") || "null"); } catch (e) {}
        if (!session || !session.user_id) {
            const target = window.location.pathname.split("/").pop() + window.location.search + "#courses";
            window.location.href = "login.html?returnTo=" + encodeURIComponent(target);
        } else {
            const destination = window.IsharaPublicAuth && window.IsharaPublicAuth.dashboardUrl(session.dashboard);
            window.location.href = destination ? destination + "#courses" : "login.html";
        }
    }
});

// Header "Log in" → the sign-in page next to the homepage.
const loginBtn = document.querySelector(".login-btn");

if (loginBtn) {
    loginBtn.addEventListener("click", function () {
        window.location.href = "login.html";
    });
}
