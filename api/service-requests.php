
<?php

header("Content-Type: application/json; charset=UTF-8");

// Location of the JSON storage file
$file = __DIR__ . "/../data/service-requests.json";

// Send a JSON response and stop execution
function answer($status, $data = null) {
    http_response_code($status);

    if ($data !== null) {
        echo json_encode($data);
    }

    exit;
}

// Read requests from the JSON file
function loadRequests($file) {

    if (!file_exists($file)) {
        if (file_put_contents($file, "[]") === false) {
            throw new Exception("Could not create JSON file");
        }
    }

    $data = json_decode(file_get_contents($file), true);

    if (!is_array($data) || json_last_error() !== JSON_ERROR_NONE) {
        throw new Exception("Invalid JSON storage file");
    }

    return $data;
}

// Save requests into the JSON file
function saveRequests($file, $requests) {

    $json = json_encode($requests, JSON_PRETTY_PRINT);

    if ($json === false) {
        throw new Exception("Could not encode JSON data");
    }

    $result = file_put_contents($file, $json, LOCK_EX);

    if ($result === false) {
        throw new Exception("Could not save requests");
    }
}

// Validate submitted request information
function validateRequest($request) {

    $required = [
        "cust_id",
        "serv_id",
        "requested_datetime",
        "service_method",
        

    ];

    foreach ($required as $field) {

        if (!isset($request[$field]) ||
            trim((string)$request[$field]) === "") {

            throw new InvalidArgumentException("$field is required");
        }
    }

    // Check the service method
    if (!in_array($request["service_method"], ["remote", "on-site"])) {
        throw new InvalidArgumentException("Invalid service method");
    }

    // Check the requested date and time
    if (strtotime($request["requested_datetime"]) === false) {
        throw new InvalidArgumentException("Invalid requested date and time");
    }
}

// Read the HTTP method
$method = $_SERVER["REQUEST_METHOD"];

// ID is provided through ?id=...
$id = $_GET["id"] ?? null;

try {

    // Load existing requests
    $requests = loadRequests($file);

    // GET: retrieve all requests or one request
    if ($method === "GET") {

        if ($id === null) {
            answer(200, $requests);
        }

        foreach ($requests as $request) {

            if (($request["request_id"] ?? null) === $id) {
                answer(200, $request);
            }
        }

        answer(404, ["error" => "Request not found"]);
    }

    // Check supported methods
    if (!in_array($method, ["POST", "PUT", "DELETE"])) {

        header("Allow: GET, POST, PUT, DELETE");

        answer(405, ["error" => "Method not allowed"]);
    }

    // Read JSON data (POST and PUT only)
    $input = [];

    if ($method === "POST" || $method === "PUT") {

        $input = json_decode(file_get_contents("php://input"), true);

        if (!is_array($input) ||
            json_last_error() !== JSON_ERROR_NONE) {

            throw new InvalidArgumentException("Invalid JSON input");
        }
    }

    // POST: create a new service request
    if ($method === "POST") {

        validateRequest($input);

        $input["request_id"] = "sr-" . uniqid();
        $input["created_at"] = date("c");
        $input["status"] = "pending";
        $input["decision"] = null;
        $input["cancelled_at"] = null;
        $input["completed_at"] = null;

        // Add the new request
        $requests[] = $input;

        saveRequests($file, $requests);

        answer(201, $input);
    }

    // Find the request index for PUT and DELETE
    $index = -1;

    if ($id !== null) {

        foreach ($requests as $i => $request) {

            if (($request["request_id"] ?? null) === $id) {
                $index = $i;
                break;
            }
        }
    }

    if ($index === -1) {
        answer(404, ["error" => "Request not found"]);
    }

    // PUT: update an existing request
    if ($method === "PUT") {

        $updated = array_merge($requests[$index], $input);

        validateRequest($updated);

        // Keep the original ID
        $updated["request_id"] = $requests[$index]["request_id"];

        $requests[$index] = $updated;

        saveRequests($file, $requests);

        answer(200, $updated);
    }

    // DELETE: remove a request
    if ($method === "DELETE") {

        array_splice($requests, $index, 1);

        saveRequests($file, $requests);

        answer(204);
    }

} catch (InvalidArgumentException $e) {

    answer(400, ["error" => $e->getMessage()]);

} catch (Exception $e) {

    answer(500, ["error" => $e->getMessage()]);
}

?>
