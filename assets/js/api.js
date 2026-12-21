// Base URL of the PHP APIs
const API_BASE = new URL("../../api/", document.currentScript.src).href;

// General function to communicate with PHP
async function apiRequest(url, method = "GET", data = null) {

    const options = {
        method: method,
        headers: {
            "Content-Type": "application/json"
        },
        // PHP session cookies are the source of truth for API authorization.
        credentials: "same-origin"
    };

    // Send a body only when data is provided
    if (data !== null) {
        options.body = JSON.stringify(data);
    }

    const response = await fetch(url, options);

    // DELETE may return 204 with no response body
    if (response.status === 204) {
        return null;
    }

    let result;
    try {
        result = await response.json();
    } catch (e) {
        throw new Error("The server did not answer correctly. Open the site through XAMPP (http://localhost/...).");
    }

    // Handle HTTP errors
    if (!response.ok) {
        const error = new Error(result.error || "Something went wrong");
        error.status = response.status;
        error.field = result.field || null;
        throw error;
    }

    return result;
}


// ======================================
// INTERPRETER REQUESTS
// ======================================

// GET: retrieve all interpreter requests
async function getInterpreterRequests() {
    return await apiRequest(
        API_BASE + "interpreter-requests.php"
    );
}

// GET: retrieve one interpreter request
async function getInterpreterRequest(id) {
    return await apiRequest(
        API_BASE + "interpreter-requests.php?id=" + encodeURIComponent(id)
    );
}

// POST: create an interpreter request
async function createInterpreterRequest(data) {
    return await apiRequest(
        API_BASE + "interpreter-requests.php",
        "POST",
        data
    );
}

// PUT: update an interpreter request
async function updateInterpreterRequest(id, data) {
    return await apiRequest(
        API_BASE + "interpreter-requests.php?id=" + encodeURIComponent(id),
        "PUT",
        data
    );
}

// DELETE: delete an interpreter request
async function deleteInterpreterRequest(id) {
    return await apiRequest(
        API_BASE + "interpreter-requests.php?id=" + encodeURIComponent(id),
        "DELETE"
    );
}


// ======================================
// SERVICE REQUESTS
// ======================================

// GET: retrieve all service requests
async function getServiceRequests() {
    return await apiRequest(
        API_BASE + "service-requests.php"
    );
}

// GET: retrieve one service request
async function getServiceRequest(id) {
    return await apiRequest(
        API_BASE + "service-requests.php?id=" + encodeURIComponent(id)
    );
}

// POST: create a service request
async function createServiceRequest(data) {
    return await apiRequest(
        API_BASE + "service-requests.php",
        "POST",
        data
    );
}

// PUT: update a service request
async function updateServiceRequest(id, data) {
    return await apiRequest(
        API_BASE + "service-requests.php?id=" + encodeURIComponent(id),
        "PUT",
        data
    );
}

// DELETE: delete a service request
async function deleteServiceRequest(id) {
    return await apiRequest(
        API_BASE + "service-requests.php?id=" + encodeURIComponent(id),
        "DELETE"
    );
}

// ======================================
// COURSES
// ======================================

// GET: retrieve all courses
// Optional filters: creator_user_id and verification_status
async function getCourses(filters = {}) {
    const params = new URLSearchParams(filters);

    return await apiRequest(
        API_BASE + "courses.php" +
        (params.toString() ? "?" + params.toString() : "")
    );
}

// GET: retrieve one course by its ID
async function getCourse(id) {
    return await apiRequest(
        API_BASE + "courses.php?id=" + encodeURIComponent(id)
    );
}

// POST: create a new course
async function createCourse(data) {
    return await apiRequest(
        API_BASE + "courses.php",
        "POST",
        data
    );
}

// PUT: update an existing course
async function updateCourse(id, data) {
    return await apiRequest(
        API_BASE + "courses.php?id=" + encodeURIComponent(id),
        "PUT",
        data
    );
}

// DELETE: delete a course
async function deleteCourse(id) {
    return await apiRequest(
        API_BASE + "courses.php?id=" + encodeURIComponent(id),
        "DELETE"
    );
}


// ======================================
// AVAILABILITY
// ======================================

// GET: retrieve all availability records
// Optional filter: owner_id
async function getAvailability(filters = {}) {
    const params = new URLSearchParams(filters);

    return await apiRequest(
        API_BASE + "availability.php" +
        (params.toString() ? "?" + params.toString() : "")
    );
}

// GET: retrieve one availability record by its ID
async function getAvailabilityById(id) {
    return await apiRequest(
        API_BASE + "availability.php?id=" + encodeURIComponent(id)
    );
}

// GET: retrieve availability records for one owner
async function getAvailabilityForOwner(ownerId) {
    return await getAvailability({ owner_id: ownerId });
}

// POST: create an availability record
async function createAvailability(data) {
    return await apiRequest(
        API_BASE + "availability.php",
        "POST",
        data
    );
}

// PUT: update an availability record
async function updateAvailability(id, data) {
    return await apiRequest(
        API_BASE + "availability.php?id=" + encodeURIComponent(id),
        "PUT",
        data
    );
}

// DELETE: delete an availability record
async function deleteAvailability(id) {
    return await apiRequest(
        API_BASE + "availability.php?id=" + encodeURIComponent(id),
        "DELETE"
    );
}


// ======================================
// COURSE REQUESTS
// ======================================

// GET: retrieve all course requests
// Optional filters: course_id, cust_id, creator_user_id
async function getCourseRequests(filters = {}) {
    const params = new URLSearchParams(filters);

    return await apiRequest(
        API_BASE + "course-requests.php" +
        (params.toString() ? "?" + params.toString() : "")
    );
}

// GET: retrieve one course request by its ID
async function getCourseRequest(id) {
    return await apiRequest(
        API_BASE + "course-requests.php?id=" + encodeURIComponent(id)
    );
}

// GET: retrieve requests for one course
async function getCourseRequestsByCourse(courseId) {
    return await getCourseRequests({ course_id: courseId });
}

// GET: retrieve requests made by one customer
async function getCourseRequestsByCustomer(customerId) {
    return await getCourseRequests({ cust_id: customerId });
}

// GET: retrieve requests for courses created by one user
async function getCourseRequestsByCreator(creatorId) {
    return await getCourseRequests({ creator_user_id: creatorId });
}

// POST: create a course request
async function createCourseRequest(data) {
    return await apiRequest(
        API_BASE + "course-requests.php",
        "POST",
        data
    );
}

// PUT: update a course request
async function updateCourseRequest(id, data) {
    return await apiRequest(
        API_BASE + "course-requests.php?id=" + encodeURIComponent(id),
        "PUT",
        data
    );
}

// DELETE: delete a course request
async function deleteCourseRequest(id) {
    return await apiRequest(
        API_BASE + "course-requests.php?id=" + encodeURIComponent(id),
        "DELETE"
    );
}


// ======================================
// SYNC EXISTING REQUEST DATA WITH THE UI
// ======================================


// Load the PHP request records into the existing UI store before a dashboard renders.
// This keeps the current synchronous dashboard components working while PHP JSON
// files remain the source of truth for interpreter and service requests.
async function syncRequestDataToStore() {
    // Fetch only the request types the signed-in account is allowed to view.
    // Customers and admins can view both types; professionals fetch only
    // requests belonging to their own professional role.
    const account = await getCurrentAccount();
    const roles = Array.isArray(account.roles) ? account.roles : [];
    const isAdmin = roles.includes("admin");
    const isCustomer = roles.includes("customer");
    const isInterpreter = roles.includes("interpreter");
    const isServiceProvider = roles.includes("service_provider");

    const [interpreterRequests, serviceRequests] = await Promise.all([
        (isAdmin || isCustomer || isInterpreter)
            ? getInterpreterRequests()
            : Promise.resolve([]),
        (isAdmin || isCustomer || isServiceProvider)
            ? getServiceRequests()
            : Promise.resolve([])
    ]);

    if (!Array.isArray(interpreterRequests) || !Array.isArray(serviceRequests)) {
        throw new Error("The request API returned an invalid response.");
    }

    ISHARA.store.update(function (db) {
        db.interpreterRequests = interpreterRequests;
        db.serviceRequests = serviceRequests;
    }, "php-requests-loaded");

    return { interpreterRequests, serviceRequests };
}


// ======================================
// USERS: authentication and registration
// ======================================

const USERS_API = API_BASE + "users.php";

function registerUser(data) {
    return apiRequest(USERS_API + "?action=register", "POST", data);
}

function loginUser(email, password, remember) {
    return apiRequest(USERS_API + "?action=login", "POST", { email, password, remember });
}

function logoutUser() {
    return apiRequest(USERS_API + "?action=logout", "POST");
}

function getCurrentAccount() {
    return apiRequest(USERS_API + "?action=me");
}

// Admin only
function getUsers() {
    return apiRequest(USERS_API);
}

function getUser(id) {
    return apiRequest(USERS_API + "?id=" + encodeURIComponent(id));
}

// Role upgrades (interpreter -> teacher)
function getRoleUpgradeRequests() {
    return apiRequest(USERS_API + "?action=role-upgrades");
}

function requestRoleUpgrade(data) {
    return apiRequest(USERS_API + "?action=role-upgrades", "POST", data);
}

function reviewRoleUpgradeRequest(id, decision, reason) {
    return apiRequest(USERS_API + "?action=role-upgrades&id=" + encodeURIComponent(id), "PUT", { decision, reason });
}

// Account verification
function getVerificationRequests() {
    return apiRequest(USERS_API + "?action=verifications");
}

function requestVerification(data) {
    return apiRequest(USERS_API + "?action=verifications", "POST", data);
}

function reviewVerificationRequest(id, decision, reason) {
    return apiRequest(USERS_API + "?action=verifications&id=" + encodeURIComponent(id), "PUT", { decision, reason });
}
