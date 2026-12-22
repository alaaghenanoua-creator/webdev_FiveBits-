<?php
require __DIR__ . "/profile-helpers.php";

handleProfiles(__DIR__ . "/../data/providers.json", "organization_certificate_reference",
    ["profile_picture", "organization_name", "service_type", "location", "operator_name",
     "supported_methods", "description", "website", "team_size", "categories", "services"]);