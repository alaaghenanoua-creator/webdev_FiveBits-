
"use strict";

const container = document.querySelector("#course-grid");
const count = document.querySelector("#course-count");

const typeFilter = document.querySelector("#type-filter");
const levelFilter = document.querySelector("#level-filter");
const modeFilter = document.querySelector("#mode-filter");
const cityFilter = document.querySelector("#city-filter");

// Courses will now be loaded from the PHP API.
let courses = [];

// Get the course mode, supporting both possible property names.
function getCourseMode(course) {
    return course.delivery || "";
}

// Get the course city, supporting both possible property names.
function getCourseCity(course) {
    return course.city || (course.venue && course.venue.city) || "";
}

function escapeCourseText(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character];
    });
}

// Display courses
function displayCourses(coursesToDisplay) {

    container.innerHTML = "";

    coursesToDisplay.forEach(function(course) {

        const card = document.createElement("div");
        card.classList.add("profile-card", "course-card");

        card.dataset.type = course.course_type || "";
        card.dataset.level = course.level || "";
        card.dataset.mode = getCourseMode(course);
        card.dataset.city = getCourseCity(course);

        card.innerHTML = `
            <div class="card-head">
                <div>
                    <h3>${escapeCourseText(course.title)}</h3>
                    <span class="course-type">${escapeCourseText(course.course_type)}</span>
                </div>

                ${course.verification_status === "approved"
                    ? '<span class="approved-badge">Approved</span>'
                    : ''}
            </div>

            <div class="card-info">
                <p>${escapeCourseText(course.description)}</p>
                <p><strong>Instructor:</strong> ${escapeCourseText(course.creator_user_id)}</p>
                <p><strong>Duration:</strong> ${escapeCourseText(course.duration)} minutes</p>
                <p><strong>Price:</strong>
                    ${course.course_type === "free"
                        ? "Free"
                        : escapeCourseText(course.price) + " " + escapeCourseText(course.currency)}
                </p>
            </div>

            <div class="card-buttons">
                <a href="course.html?id=${encodeURIComponent(course.course_id)}"
                   class="main-btn">
                    view course
                </a>
            </div>
        `;

        container.appendChild(card);
    });

    count.textContent = coursesToDisplay.length + " courses found";

    if (coursesToDisplay.length === 0) {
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
            (level === "" || !course.level || course.level === "All levels" || course.level === level) &&
            (mode === "" || getCourseMode(course) === mode) &&
            (city === "" || getCourseCity(course) === city)
        );

    });

    displayCourses(filteredCourses);
}


// Listen to filter changes
typeFilter.addEventListener("change", filterCourses);
levelFilter.addEventListener("change", filterCourses);
modeFilter.addEventListener("change", filterCourses);
cityFilter.addEventListener("change", filterCourses);


// Load courses from the PHP API
async function loadCourses() {

    container.innerHTML = "<p>Loading courses...</p>";

    try {

        courses = await getCourses();

        if (!Array.isArray(courses)) {
            throw new Error("The courses API returned invalid data.");
        }

        displayCourses(courses);

    } catch (error) {

        console.error("Could not load courses:", error);

        container.innerHTML = "<p>Could not load courses. Please try again later.</p>";
        count.textContent = "Courses unavailable";

    }
}


// Initial loading
loadCourses();

