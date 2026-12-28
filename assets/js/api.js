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


// ======================================
// USER PROFILE, SETTINGS AND NOTIFICATIONS
// ======================================

function getUserProfile(role) {
    const query = role ? "?role=" + encodeURIComponent(role) : "";
    return apiRequest(API_BASE + "profile.php" + query);
}

function updateUserProfile(role, data) {
    const query = role ? "?role=" + encodeURIComponent(role) : "";
    return apiRequest(API_BASE + "profile.php" + query, "PATCH", data);
}

function getUserSettings() {
    return apiRequest(API_BASE + "settings.php");
}

function updateUserSettings(data) {
    return apiRequest(API_BASE + "settings.php", "PATCH", data);
}

function getUserNotifications() {
    return apiRequest(API_BASE + "notifications.php");
}

function markUserNotificationRead(id) {
    return apiRequest(API_BASE + "notifications.php?id=" + encodeURIComponent(id), "PATCH", {});
}

function markAllUserNotificationsRead() {
    return apiRequest(API_BASE + "notifications.php?action=read-all", "PATCH", {});
}

// The dashboard renders synchronously. Load the signed-in account's server
// data before rendering and keep a browser copy for the existing components.
let dashboardApiAccount = null;

async function loadDashboardUserData() {
    const account = await getCurrentAccount();
    const roles = (account.roles || []).filter(function (role) {
        return ["customer", "interpreter", "teacher", "service_provider", "admin"].includes(role);
    });
    const [profiles, settings, notifications] = await Promise.all([
        Promise.all(roles.map(getUserProfile)),
        getUserSettings(),
        getUserNotifications()
    ]);
    const lists = { customer: "customers", interpreter: "interpreters",
        teacher: "teachers", service_provider: "providers" };

    ISHARA.store.update(function (db) {
        let user = db.users.find(function (u) { return u.user_id === account.user_id; });
        if (!user) { user = { user_id: account.user_id }; db.users.push(user); }
        ["full_name", "email", "phone", "gender", "roles", "created_at",
            "account_status", "verification_status"].forEach(function (key) {
            if (account[key] !== undefined) user[key] = account[key];
        });
        profiles.forEach(function (result) {
            const p = result.profile || {};
            if (result.role === "admin") {
                user.profile_picture = p.profile_picture || null;
                return;
            }
            const list = db[lists[result.role]];
            if (!list) return;
            let local = list.find(function (item) { return item.user_id === account.user_id; });
            if (!local) { local = {}; list.push(local); }
            const extras = {};
            // These collections are managed by their own features.
            ["certificates", "services", "categories", "supported_methods", "currency", "rating", "total_sessions", "id_document_reference", "qualification_document_reference"].forEach(function (key) {
                if (local[key] !== undefined) extras[key] = local[key];
            });
            Object.keys(local).forEach(function (key) { delete local[key]; });
            Object.assign(local, {
                user_id: account.user_id, location: { city: "", country: "" },
                profile_picture: null, bio: "", languages: [], service_methods: [],
                specialties: [], certificates: [], services: [], categories: [],
                supported_methods: [], other_languages: [], accessibility_needs: [],
                interpreter_needs: [], years_experience: 0, hourly_rate: 0,
                verification_status: account.verification_status
            }, extras, p);
            local.location = Object.assign({ city: "", country: "" }, local.location || {});
        });
        db.settings = db.settings || {};
        db.settings[account.user_id] = settings.settings;
        db.notifications = (db.notifications || []).filter(function (n) {
            return n.user_id !== account.user_id;
        }).concat(notifications.notifications || []);
    }, "php-user-data-loaded");
    dashboardApiAccount = account;
    ISHARA.integration.provideCurrentUser(account);
}

async function saveDashboardProfile(userId, role, patch) {
    if (!dashboardApiAccount || dashboardApiAccount.user_id !== userId) {
        throw new Error("Please sign in again.");
    }
    const result = await updateUserProfile(role, patch);
    ISHARA.store.update(function (db) {
        const user = db.users.find(function (u) { return u.user_id === userId; });
        ["full_name", "phone"].forEach(function (key) {
            if (result[key] !== undefined) {
                user[key] = result[key];
                dashboardApiAccount[key] = result[key];
            }
        });
        if (role === "admin") {
            user.profile_picture = result.profile.profile_picture || null;
            dashboardApiAccount.profile_picture = user.profile_picture;
        } else {
            const list = db[{ customer: "customers", interpreter: "interpreters",
                teacher: "teachers", service_provider: "providers" }[role]];
            const local = list.find(function (p) { return p.user_id === userId; });
            Object.assign(local, result.profile);
        }
    }, "profile-updated");
    return result;
}

async function saveDashboardSettings(userId, patch) {
    if (!dashboardApiAccount || dashboardApiAccount.user_id !== userId) throw new Error("Please sign in again.");
    const result = await updateUserSettings(patch);
    ISHARA.store.update(function (db) {
        db.settings[userId] = result.settings;
    }, "settings-updated");
}

async function saveDashboardNotificationRead(id) {
    if (id) await markUserNotificationRead(id);
    else await markAllUserNotificationsRead();
    const result = await getUserNotifications();
    ISHARA.store.update(function (db) {
        db.notifications = db.notifications.filter(function (n) {
            return n.user_id !== dashboardApiAccount.user_id;
        }).concat(result.notifications || []);
    }, "notification-read");
}


// ======================================
// PRIVATE VERIFICATION DOCUMENTS
// ======================================

function verificationDocumentUrl(kind, id, documentId) {
    const params = new URLSearchParams({ kind: kind, id: id });
    if (documentId) params.set("document", documentId);
    return API_BASE + "verification-documents.php?" + params.toString();
}

async function uploadVerificationDocument(kind, id, file, index = 0, type = "") {
    const body = new FormData();
    body.append("document", file);
    body.append("index", String(index));
    if (type) body.append("type", type);
    const response = await fetch(verificationDocumentUrl(kind, id), {
        method: "POST", credentials: "same-origin",
        headers: { "X-Requested-With": "XMLHttpRequest" }, body: body
    });
    let result;
    try { result = await response.json(); }
    catch (error) { throw new Error("The document upload failed. Check the XAMPP PHP upload limits."); }
    if (!response.ok) throw new Error(result.error || "Could not upload document.");
    return result;
}

async function mountVerificationUploads(root, user) {
    const panel = root.querySelector("[data-verification-uploads]");
    if (!panel) return;
    try {
        const [verifications, upgrades] = await Promise.all([
            getVerificationRequests(), getRoleUpgradeRequests()
        ]);
        const pending = verifications.filter(r => r.user_id === user.user_id && r.status === "pending")
            .map(r => ({ kind: "verification", id: r.verification_id, docs: r.submitted_documents || [] }))
            .concat(upgrades.filter(r => r.user_id === user.user_id && r.status === "pending")
                .map(r => ({ kind: "role-upgrade", id: r.request_id, docs: r.qualification_documents || [] })));
        function addForm(kind, id, doc, index, resubmit) {
            const form = document.createElement("form");
            form.className = "form mt-3";
            const label = document.createElement("label");
            label.textContent = resubmit ? "New verification document" : (doc.name || doc.type || "Document");
            const input = document.createElement("input");
            input.type = "file"; input.required = true;
            input.accept = doc.type === "identity" ? "image/png,image/jpeg" : "application/pdf,image/png";
            const button = document.createElement("button");
            button.type = "submit"; button.className = "btn btn-secondary btn-sm";
            button.textContent = resubmit ? "Resubmit verification" : "Upload document";
            const status = document.createElement("p");
            status.setAttribute("role", "status");
            label.appendChild(input); form.append(label, button, status); panel.appendChild(form);
            form.addEventListener("submit", async function (event) {
                event.preventDefault();
                const file = input.files[0];
                if (!file) return;
                button.disabled = true;
                try {
                    if (resubmit) {
                        const record = await requestVerification({ document_reference: file.name });
                        id = record.verification_id;
                        resubmit = false;
                    }
                    await uploadVerificationDocument(kind, id, file, index, doc.type);
                    status.textContent = "Document uploaded for review.";
                    input.value = "";
                    button.textContent = "Replace document";
                } catch (error) { status.textContent = error.message; }
                finally { button.disabled = false; }
            });
        }
        if (pending.length) {
            panel.hidden = false;
            pending.forEach(r => {
                r.docs.forEach((doc, index) => addForm(r.kind, r.id, doc, index, false));
                const record = verifications.find(v => v.verification_id === r.id);
                if (r.kind === "verification" && record && record.submission_type === "interpreter" &&
                    !r.docs.some(doc => doc.type === "certificate")) {
                    addForm(r.kind, r.id, { type: "certificate", name: "Interpreter certificate" }, r.docs.length, false);
                }
            });
        } else {
            const rejected = verifications.some(r => r.user_id === user.user_id && r.status === "rejected");
            if (rejected && (user.roles || []).some(r => ["interpreter", "teacher", "service_provider"].includes(r))) {
                panel.hidden = false;
                addForm("verification", null, { type: "certificate", name: "Supporting certificate" }, 0, true);
            }
        }
    } catch (error) {
        panel.hidden = false;
        panel.append(document.createTextNode("Could not load verification uploads: " + error.message));
    }
}


// ======================================
// INTERPRETER PROFILE CERTIFICATES
// ======================================

function profileCertificateUrl(userId, certificateId) {
    const params = new URLSearchParams({ user_id: userId, id: certificateId });
    return API_BASE + "profile-certificates.php?" + params.toString();
}

async function uploadProfileCertificate(userId, details, file) {
    const body = new FormData();
    body.append("title", details.title);
    body.append("issuer", details.issuer);
    body.append("year", details.year);
    body.append("document", file);
    const response = await fetch(API_BASE + "profile-certificates.php", {
        method: "POST", credentials: "same-origin",
        headers: { "X-Requested-With": "XMLHttpRequest" }, body: body
    });
    let result;
    try { result = await response.json(); }
    catch (error) { throw new Error("Certificate upload failed. Check the PHP upload limit."); }
    if (!response.ok) throw new Error(result.error || "Could not upload certificate.");
    ISHARA.store.update(function (db) {
        const profile = db.interpreters.find(function (p) { return p.user_id === userId; });
        if (!profile) return;
        if (!Array.isArray(profile.certificates)) profile.certificates = [];
        profile.certificates.push(result);
    }, "profile-updated");
    return result;
}

// Retain older browser-only certificate references while loading server uploads.
const loadDashboardUserDataWithProfileCertificates = loadDashboardUserData;
loadDashboardUserData = async function () {
    const previous = ISHARA.store.get().interpreters || [];
    const references = previous.map(function (profile) {
        return { user_id: profile.user_id, certificates: (profile.certificates || []).filter(function (cert) {
            return !cert.document_id;
        }) };
    });
    await loadDashboardUserDataWithProfileCertificates();
    const id = dashboardApiAccount && dashboardApiAccount.user_id;
    const legacy = references.find(function (profile) { return profile.user_id === id; });
    if (!legacy || !legacy.certificates.length) return;
    ISHARA.store.update(function (db) {
        const profile = db.interpreters.find(function (p) { return p.user_id === id; });
        if (!profile) return;
        profile.certificates = profile.certificates || [];
        legacy.certificates.forEach(function (cert) {
            if (!profile.certificates.some(function (item) { return item.certificate_id === cert.certificate_id; })) {
                profile.certificates.push(cert);
            }
        });
    }, "profile-certificate-references-loaded");
};

// Course qualifications and reviews use the shared server store.
async function getCourseQualifications(userId) {
    return apiRequest(API_BASE + "course-qualifications.php?" + new URLSearchParams({ user_id: userId }));
}

async function resolveCourseQualification(userId, reference) {
    return apiRequest(API_BASE + "course-qualifications.php?" + new URLSearchParams({
        action: "resolve", user_id: userId, reference: reference || ""
    }));
}

function courseQualificationUrl(userId, reference) {
    return API_BASE + "course-qualifications.php?" + new URLSearchParams({
        action: "view", user_id: userId, reference: reference
    });
}

async function uploadCourseQualification(file) {
    const body = new FormData();
    body.append("document", file);
    const response = await fetch(API_BASE + "course-qualifications.php", {
        method: "POST", credentials: "same-origin",
        headers: { "X-Requested-With": "XMLHttpRequest" }, body: body
    });
    let result;
    try { result = await response.json(); }
    catch (error) { throw new Error("Certificate upload failed. Check the PHP upload limit."); }
    if (!response.ok) throw new Error(result.error || "Could not upload certificate.");
    return result;
}

async function reviewCourseOnServer(id, decision, reason) {
    return apiRequest(API_BASE + "courses.php?" + new URLSearchParams({ action: "review", id: id }),
        "PUT", { decision: decision, reason: reason });
}

async function syncDashboardCourses() {
    const courses = await getCourses({ action: "dashboard" });
    ISHARA.store.update(function (db) {
        db.courses = courses;
        db.verifications = db.verifications || {};
        db.verifications.course = courses.reduce(function (all, course) {
            return all.concat(course.verification_history || []);
        }, []);
    }, "server-courses-loaded");
}

const loadDashboardUserDataBeforeCourses = loadDashboardUserData;
loadDashboardUserData = async function () {
    await loadDashboardUserDataBeforeCourses();
    await syncDashboardCourses();
};

// Shared dashboard analytics.
async function recordDashboardPageView(role, route) {
    return apiRequest(API_BASE + "analytics.php", "POST", { role: role, route: route });
}

async function refreshAdminAnalytics() {
    try {
        const overview = await apiRequest(API_BASE + "analytics.php");
        ISHARA.services.analytics.setServerOverview(overview);
        return true;
    } catch (error) {
        ISHARA.services.analytics.setServerOverview(null);
        console.warn("[ISHARA] Could not load admin analytics.", error);
        return false;
    }
}

const loadDashboardUserDataBeforeAnalytics = loadDashboardUserData;
loadDashboardUserData = async function () {
    await loadDashboardUserDataBeforeAnalytics();
    if (dashboardApiAccount && (dashboardApiAccount.roles || []).includes("admin")) {
        await refreshAdminAnalytics();
    }
};
