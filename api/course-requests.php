
<?php
header("Content-Type: application/json; charset=UTF-8");

$file = __DIR__ . "/../data/course-requests.json";

// Send a JSON response.
function answer($status, $data = null) {
    http_response_code($status);

    if ($data !== null) {
        echo json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    }

    exit;
}

// Load course requests.
function loadCourseRequests($file) {
    if (!file_exists($file)) {
        file_put_contents($file, "[]", LOCK_EX);
    }

    $data = json_decode(file_get_contents($file), true);

    if (!is_array($data)) {
        answer(500, ["error" => "Invalid course requests JSON file."]);
    }

    return $data;
}

// Save course requests.
function saveCourseRequests($file, $data) {
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

    if (file_put_contents($file, $json, LOCK_EX) === false) {
        answer(500, ["error" => "Could not save course requests."]);
    }
}

// Validate a course enrollment request.
function validateCourseRequest($request) {
    $required = [
        "course_id",
        "cust_id",
        "creator_user_id"
    ];

    foreach ($required as $field) {
        if (!isset($request[$field]) || $request[$field] === "") {
            answer(400, ["error" => "Missing required field: " . $field]);
        }
    }

    $validStatuses = ["pending", "accepted", "rejected", "cancelled"];

    if (
        isset($request["status"]) &&
        !in_array($request["status"], $validStatuses, true)
    ) {
        answer(400, ["error" => "Invalid request status."]);
    }
}

// Get request information.
$method = $_SERVER["REQUEST_METHOD"];
$requests = loadCourseRequests($file);
$id = $_GET["id"] ?? null;

switch ($method) {

    // GET: Retrieve all requests or one request.
    case "GET":

        if ($id !== null) {
            foreach ($requests as $request) {
                if ($request["request_id"] === $id) {
                    answer(200, $request);
                }
            }

            answer(404, ["error" => "Course request not found."]);
        }

        // Optional filters.
        if (isset($_GET["course_id"])) {
            $requests = array_values(array_filter($requests, function ($request) {
                return $request["course_id"] === $_GET["course_id"];
            }));
        }

        if (isset($_GET["cust_id"])) {
            $requests = array_values(array_filter($requests, function ($request) {
                return $request["cust_id"] === $_GET["cust_id"];
            }));
        }

        if (isset($_GET["creator_user_id"])) {
            $requests = array_values(array_filter($requests, function ($request) {
                return $request["creator_user_id"] === $_GET["creator_user_id"];
            }));
        }

        answer(200, $requests);
        break;

    // POST: Create a new enrollment request.
    case "POST":

        $newRequest = json_decode(file_get_contents("php://input"), true);

        if (!is_array($newRequest)) {
            answer(400, ["error" => "Invalid JSON input."]);
        }

        validateCourseRequest($newRequest);

        // Generate a unique request ID.
        $newRequest["request_id"] = "cr-" . uniqid();

        // Add default request information.
        $newRequest["created_at"] = date("c");
        $newRequest["status"] = "pending";
        $newRequest["decision_reason"] = null;
        $newRequest["decision_date"] = null;
        $newRequest["decided_by"] = null;

        $requests[] = $newRequest;

        saveCourseRequests($file, $requests);

        answer(201, $newRequest);
        break;

    // PUT: Update an existing enrollment request.
    case "PUT":

        if ($id === null) {
            answer(400, ["error" => "Request ID is required."]);
        }

        $updates = json_decode(file_get_contents("php://input"), true);

        if (!is_array($updates)) {
            answer(400, ["error" => "Invalid JSON input."]);
        }

        $found = false;

        foreach ($requests as $index => $request) {
            if ($request["request_id"] === $id) {

                // Preserve existing information.
                $updatedRequest = array_merge($request, $updates);

                // Keep the original ID and creation date.
                $updatedRequest["request_id"] = $id;
                $updatedRequest["created_at"] = $request["created_at"];

                validateCourseRequest($updatedRequest);

                // Record when a request is accepted or rejected.
                if (
                    isset($updates["status"]) &&
                    in_array($updates["status"], ["accepted", "rejected"], true)
                ) {
                    $updatedRequest["decision_date"] = date("c");
                }

                $requests[$index] = $updatedRequest;
                $found = true;
                break;
            }
        }

        if (!$found) {
            answer(404, ["error" => "Course request not found."]);
        }

        saveCourseRequests($file, $requests);

        answer(200, $updatedRequest);
        break;

    // DELETE: Remove a request.
    case "DELETE":

        if ($id === null) {
            answer(400, ["error" => "Request ID is required."]);
        }

        $found = false;

        foreach ($requests as $index => $request) {
            if ($request["request_id"] === $id) {
                array_splice($requests, $index, 1);
                $found = true;
                break;
            }
        }

        if (!$found) {
            answer(404, ["error" => "Course request not found."]);
        }

        saveCourseRequests($file, $requests);

        answer(200, ["message" => "Course request deleted successfully."]);
        break;

    default:
        answer(405, ["error" => "Method not allowed."]);
}
?>
