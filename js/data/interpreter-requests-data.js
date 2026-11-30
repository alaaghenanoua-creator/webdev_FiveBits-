/* ============================================================
   ISHARA — Interpreter request records
   Workflow: pending → accepted / rejected; accepted → completed.
   Customers may cancel only before the appointment starts.
   Cancelled records are preserved.
   ============================================================ */
(function () {
  "use strict";
  const S = ISHARA.seedUtil;

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.interpreterRequests = [
    {
      request_id: "ir-001",
      cust_id: "cust-001",
      inter_id: "inter-001",
      created_at: S.ago(4, 11, 10),
      appointment_datetime: S.at(3, 10, 0),
      expected_duration: 90,
      service_method: "remote",
      location: null,
      online_platform: "Zoom",
      purpose: "Team meeting with a Deaf colleague",
      preferences: { gender_preference: "no_preference" },
      additional_info: "The meeting includes a product demo. Please allow time for questions.",
      status: "accepted",
      decision: { decision: "accepted", date: S.ago(3, 15, 20), reason: null, by: "inter-001" },
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "ir-002",
      cust_id: "cust-002",
      inter_id: "inter-001",
      created_at: S.ago(1, 9, 35),
      appointment_datetime: S.atBiz(1, 14, 0),
      expected_duration: 120,
      service_method: "on-site",
      location: "Ariana, Tunisia",
      online_platform: null,
      purpose: "Hospital appointment",
      preferences: { gender_preference: "female" },
      additional_info: "Please meet at the main reception. The appointment is on the second floor.",
      status: "pending",
      decision: null,
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "ir-003",
      cust_id: "cust-003",
      inter_id: "inter-001",
      created_at: S.ago(1, 16, 5),
      appointment_datetime: S.at(6, 9, 0),
      expected_duration: 60,
      service_method: "remote",
      location: null,
      online_platform: "Google Meet",
      purpose: "University lecture",
      preferences: { gender_preference: "no_preference" },
      additional_info: "The lecture is recorded. Interpretation is needed for the live Q&A.",
      status: "pending",
      decision: null,
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "ir-004",
      cust_id: "cust-001",
      inter_id: "inter-002",
      created_at: S.ago(5, 13, 0),
      appointment_datetime: S.at(8, 16, 0),
      expected_duration: 60,
      service_method: "remote",
      location: null,
      online_platform: "Zoom",
      purpose: "Parent–teacher meeting",
      preferences: { gender_preference: "no_preference" },
      additional_info: "",
      status: "accepted",
      decision: { decision: "accepted", date: S.ago(4, 10, 40), reason: null, by: "inter-002" },
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "ir-005",
      cust_id: "cust-002",
      inter_id: "inter-002",
      created_at: S.ago(6, 10, 20),
      appointment_datetime: S.atBiz(10, 11, 0),
      expected_duration: 90,
      service_method: "on-site",
      location: "Sousse, Tunisia",
      online_platform: null,
      purpose: "Community workshop",
      preferences: { gender_preference: "female" },
      additional_info: "Around 20 participants expected.",
      status: "rejected",
      decision: {
        decision: "rejected",
        date: S.ago(5, 12, 30),
        reason: "I am not available in Sousse on that date. Please choose another interpreter or a remote session.",
        by: "inter-002"
      },
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "ir-006",
      cust_id: "cust-003",
      inter_id: "inter-002",
      created_at: S.ago(8, 14, 45),
      appointment_datetime: S.at(13, 10, 0),
      expected_duration: 120,
      service_method: "remote",
      location: null,
      online_platform: "Microsoft Teams",
      purpose: "Staff training session",
      preferences: { gender_preference: "no_preference" },
      additional_info: "Two-hour training with a short break.",
      status: "cancelled",
      decision: { decision: "accepted", date: S.ago(7, 9, 15), reason: null, by: "inter-002" },
      cancelled_at: S.ago(2, 8, 50),
      completed_at: null
    },
    {
      request_id: "ir-007",
      cust_id: "cust-001",
      inter_id: "inter-001",
      created_at: S.ago(12, 10, 0),
      appointment_datetime: S.ago(8, 9, 0),
      expected_duration: 60,
      service_method: "on-site",
      location: "Tunis city centre",
      online_platform: null,
      purpose: "Bank appointment",
      preferences: { gender_preference: "no_preference" },
      additional_info: "",
      status: "completed",
      decision: { decision: "accepted", date: S.ago(10, 11, 0), reason: null, by: "inter-001" },
      cancelled_at: null,
      completed_at: S.ago(8, 10, 5)
    },
    {
      request_id: "ir-008",
      cust_id: "cust-002",
      inter_id: "inter-001",
      created_at: S.ago(2, 17, 20),
      appointment_datetime: S.atBiz(15, 15, 0),
      expected_duration: 60,
      service_method: "remote",
      location: null,
      online_platform: "Zoom",
      purpose: "Design review meeting",
      preferences: { gender_preference: "no_preference" },
      additional_info: "Monthly design critique with six participants.",
      status: "pending",
      decision: null,
      cancelled_at: null,
      completed_at: null
    }
  ];
})();
