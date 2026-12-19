
// Base URL of the PHP APIs
// Base URL of the PHP APIs
const API_BASE = new URL("../../api/", document.currentScript.src).href;

// General function to communicate with PHP
async function apiRequest(url, method = "GET", data = null) {

    const options = {
        method: method,
        headers: {
            "Content-Type": "application/json"
        }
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

    const result = await response.json();

    // Handle HTTP errors
    if (!response.ok) {
        throw new Error(result.error || "Something went wrong");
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


// Load the PHP request records into the existing UI store before a dashboard renders.
// This keeps the current synchronous dashboard components working while PHP JSON
// files remain the source of truth for interpreter and service requests.
async function syncRequestDataToStore() {
    const results = await Promise.all([
        getInterpreterRequests(),
        getServiceRequests()
    ]);

    if (!Array.isArray(results[0]) || !Array.isArray(results[1])) {
        throw new Error("The request API returned an invalid response.");
    }

    ISHARA.store.update(function (db) {
        db.interpreterRequests = results[0];
        db.serviceRequests = results[1];
    }, "php-requests-loaded");

    return { interpreterRequests: results[0], serviceRequests: results[1] };
}
