/* ============================================================
   ISHARA — Course enrollment requests
   Course schedule belongs to the course, not to the enrollment.
   ============================================================ */
(function () {
  "use strict";
  const S = ISHARA.seedUtil;

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.courseRequests = [
    {
      request_id: "cr-001",
      course_id: "c-001",
      cust_id: "cust-001",
      creator_user_id: "teach-001",
      created_at: S.ago(2, 11, 0),
      status: "pending",
      decision_reason: null,
      decision_date: null,
      decided_by: null
    },
    {
      request_id: "cr-002",
      course_id: "c-002",
      cust_id: "cust-002",
      creator_user_id: "teach-001",
      created_at: S.ago(8, 10, 15),
      status: "accepted",
      decision_reason: null,
      decision_date: S.ago(7, 14, 30),
      decided_by: "teach-001"
    },
    {
      request_id: "cr-003",
      course_id: "c-001",
      cust_id: "cust-003",
      creator_user_id: "teach-001",
      created_at: S.ago(5, 16, 40),
      status: "rejected",
      decision_reason: "This cohort is full. Please join the waiting list for the next intake.",
      decision_date: S.ago(4, 9, 20),
      decided_by: "teach-001"
    },
    {
      request_id: "cr-004",
      course_id: "c-005",
      cust_id: "cust-001",
      creator_user_id: "inter-002",
      created_at: S.ago(12, 9, 10),
      status: "accepted",
      decision_reason: null,
      decision_date: S.ago(11, 13, 0),
      decided_by: "inter-002"
    },
    {
      request_id: "cr-005",
      course_id: "c-007",
      cust_id: "cust-002",
      creator_user_id: "inter-002",
      created_at: S.ago(1, 15, 25),
      status: "pending",
      decision_reason: null,
      decision_date: null,
      decided_by: null
    },
    {
      request_id: "cr-006",
      course_id: "c-002",
      cust_id: "cust-001",
      creator_user_id: "teach-001",
      created_at: S.ago(9, 10, 0),
      status: "cancelled",
      decision_reason: null,
      decision_date: null,
      decided_by: null
    }
  ];
})();
