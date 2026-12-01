/* ============================================================
   ISHARA — Service request records
   A service request targets one organization (serv_id) and
   must use one of its supported service methods.
   ============================================================ */
(function () {
  "use strict";
  const S = ISHARA.seedUtil;

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.serviceRequests = [
    {
      request_id: "sr-001",
      cust_id: "cust-001",
      serv_id: "serv-001",
      created_at: S.ago(1, 10, 5),
      requested_datetime: S.atBiz(2, 9, 30),
      service_method: "remote",
      additional_info: "Live captioning and sign language support for a 60-minute webinar.",
      status: "pending",
      decision: null,
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "sr-002",
      cust_id: "cust-002",
      serv_id: "serv-001",
      created_at: S.ago(6, 9, 20),
      requested_datetime: S.atBiz(4, 14, 0),
      service_method: "on-site",
      additional_info: "Accessibility audit of our Tunis office with a short staff briefing.",
      status: "accepted",
      decision: { decision: "accepted", date: S.ago(5, 11, 10), reason: null, by: "serv-001" },
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "sr-003",
      cust_id: "cust-003",
      serv_id: "serv-001",
      created_at: S.ago(2, 15, 0),
      requested_datetime: S.atBiz(7, 10, 0),
      service_method: "remote",
      additional_info: "Sign language workshop for 12 staff members. We need an interactive session.",
      status: "pending",
      decision: null,
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "sr-004",
      cust_id: "cust-001",
      serv_id: "serv-001",
      created_at: S.ago(10, 9, 0),
      requested_datetime: S.ago(6, 13, 0),
      service_method: "on-site",
      additional_info: "Sensitivity training session for the customer support team.",
      status: "completed",
      decision: { decision: "accepted", date: S.ago(9, 10, 0), reason: null, by: "serv-001" },
      cancelled_at: null,
      completed_at: S.ago(6, 15, 30)
    },
    {
      request_id: "sr-005",
      cust_id: "cust-003",
      serv_id: "serv-002",
      created_at: S.ago(1, 11, 45),
      requested_datetime: S.atBiz(9, 10, 0),
      service_method: "on-site",
      additional_info: "On-site interpretation support for a job interview.",
      status: "pending",
      decision: null,
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "sr-006",
      cust_id: "cust-002",
      serv_id: "serv-001",
      created_at: S.ago(4, 16, 30),
      requested_datetime: S.atBiz(11, 9, 0),
      service_method: "remote",
      additional_info: "Remote captioning for a team retrospective.",
      status: "rejected",
      decision: {
        decision: "rejected",
        date: S.ago(3, 9, 50),
        reason: "We have no remote captioning capacity at that time. Please choose another time or an on-site visit.",
        by: "serv-001"
      },
      cancelled_at: null,
      completed_at: null
    },
    {
      request_id: "sr-007",
      cust_id: "cust-001",
      serv_id: "serv-001",
      created_at: S.ago(9, 12, 0),
      requested_datetime: S.atBiz(14, 11, 0),
      service_method: "on-site",
      additional_info: "Workplace accessibility review.",
      status: "cancelled",
      decision: { decision: "accepted", date: S.ago(8, 9, 30), reason: null, by: "serv-001" },
      cancelled_at: S.ago(3, 10, 0),
      completed_at: null
    }
  ];
})();
