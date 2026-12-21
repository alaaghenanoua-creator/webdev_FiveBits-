
<?php
header("Content-Type: application/json; charset=UTF-8");

$file = __DIR__ . "/../data/availability.json";

// Send a JSON response.
function answer($status, $data = null) {
    http_response_code($status);

    if ($data !== null) {
        echo json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
    }

    exit;
}

// Load availability records.
function loadAvailability($file) {
    if (!file_exists($file)) {
        file_put_contents($file, "[]", LOCK_EX);
    }

    $data = json_decode(file_get_contents($file), true);

    if (!is_array($data)) {
        answer(500, ["error" => "Invalid availability JSON file."]);
    }

    return $data;
}

// Save availability records.
function saveAvailability($file, $data) {
    $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

    if (file_put_contents($file, $json, LOCK_EX) === false) {
        answer(500, ["error" => "Could not save availability."]);
    }
}

// Validate availability information.
function validateAvailability($record) {
    $required = [
        "owner_id",
        "owner_type",
        "weekly",
        "service_methods",
        "slot_duration",
        "capacity_per_slot",
        "timezone"
    ];

    foreach ($required as $field) {
        if (!isset($record[$field]) || $record[$field] === "") {
            answer(400, ["error" => "Missing required field: " . $field]);
        }
    }

    if (!in_array($record["owner_type"], ["interpreter", "provider"], true)) {
        answer(400, ["error" => "Owner type must be interpreter or provider."]);
    }

    if (!is_array($record["weekly"]) || count($record["weekly"]) !== 7) {
        answer(400, ["error" => "Weekly availability must contain 7 days."]);
    }

    $validDays = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

    foreach ($record["weekly"] as $day) {
        if (
            !isset($day["day"], $day["enabled"], $day["start"], $day["end"]) ||
            !in_array($day["day"], $validDays, true) ||
            !is_bool($day["enabled"]) ||
            !preg_match('/^\d{2}:\d{2}$/', $day["start"]) ||
            !preg_match('/^\d{2}:\d{2}$/', $day["end"])
        ) {
            answer(400, ["error" => "Invalid weekly schedule."]);
        }

        if ($day["start"] >= $day["end"]) {
            answer(400, ["error" => "End time must be after start time."]);
        }
    }

    if (!is_array($record["service_methods"]) || count($record["service_methods"]) === 0) {
        answer(400, ["error" => "At least one service method is required."]);
    }

    foreach ($record["service_methods"] as $method) {
        if (!in_array($method, ["remote", "on-site"], true)) {
            answer(400, ["error" => "Invalid service method."]);
        }
    }

    if (!is_numeric($record["slot_duration"]) || $record["slot_duration"] <= 0) {
        answer(400, ["error" => "Slot duration must be positive."]);
    }

    if (!is_numeric($record["capacity_per_slot"]) || $record["capacity_per_slot"] <= 0) {
        answer(400, ["error" => "Capacity must be positive."]);
    }
}

// Get request information.
$method = $_SERVER["REQUEST_METHOD"];
$records = loadAvailability($file);
$id = $_GET["id"] ?? null;

switch ($method) {

    // GET: Retrieve all records or one record.
    case "GET":

        if ($id !== null) {
            foreach ($records as $record) {
                if ($record["availability_id"] === $id) {
                    answer(200, $record);
                }
            }

            answer(404, ["error" => "Availability record not found."]);
        }

        // Optional filter by owner.
        if (isset($_GET["owner_id"])) {
            $records = array_values(array_filter($records, function ($record) {
                return $record["owner_id"] === $_GET["owner_id"];
            }));
        }

        answer(200, $records);
        break;

    // POST: Create a new availability record.
    case "POST":

        $newRecord = json_decode(file_get_contents("php://input"), true);

        if (!is_array($newRecord)) {
            answer(400, ["error" => "Invalid JSON input."]);
        }

        validateAvailability($newRecord);

        $newRecord["availability_id"] = "av-" . uniqid();

        $records[] = $newRecord;

        saveAvailability($file, $records);

        answer(201, $newRecord);
        break;

    // PUT: Update an existing record.
    case "PUT":

        if ($id === null) {
            answer(400, ["error" => "Availability ID is required."]);
        }

        $updates = json_decode(file_get_contents("php://input"), true);

        if (!is_array($updates)) {
            answer(400, ["error" => "Invalid JSON input."]);
        }

        $found = false;

        foreach ($records as $index => $record) {
            if ($record["availability_id"] === $id) {

                $updatedRecord = array_merge($record, $updates);
                $updatedRecord["availability_id"] = $id;

                validateAvailability($updatedRecord);

                $records[$index] = $updatedRecord;
                $found = true;
                break;
            }
        }

        if (!$found) {
            answer(404, ["error" => "Availability record not found."]);
        }

        saveAvailability($file, $records);

        answer(200, $updatedRecord);
        break;

    // DELETE: Remove a record.
    case "DELETE":

        if ($id === null) {
            answer(400, ["error" => "Availability ID is required."]);
        }

        $found = false;

        foreach ($records as $index => $record) {
            if ($record["availability_id"] === $id) {
                array_splice($records, $index, 1);
                $found = true;
                break;
            }
        }

        if (!$found) {
            answer(404, ["error" => "Availability record not found."]);
        }

        saveAvailability($file, $records);

        answer(200, ["message" => "Availability deleted successfully."]);
        break;

    default:
        answer(405, ["error" => "Method not allowed."]);
}
?>
