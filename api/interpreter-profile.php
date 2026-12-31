<?php
require __DIR__ . "/profile-helpers.php";

handleProfiles(__DIR__ . "/../data/interpreters.json", "id_document_reference",
    ["profile_picture", "location", "languages", "service_methods", "hourly_rate",
     "currency", "years_experience", "bio", "certificates"]);