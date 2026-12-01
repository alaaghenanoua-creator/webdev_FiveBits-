/* ============================================================
   ISHARA — Role upgrade requests
   Existing interpreters request an additional teaching role.
   Approval adds the role to the same central account.
   ============================================================ */
(function () {
  "use strict";
  const S = ISHARA.seedUtil;

  ISHARA.seed = ISHARA.seed || {};

  ISHARA.seed.roleUpgrades = [
    {
      request_id: "ru-001",
      user_id: "inter-002",
      requested_role: "teacher",
      qualification_documents: [
        { type: "qualification", name: "Teaching qualification", reference: "DOC-TEACH-2026-0342" }
      ],
      specialty: "Interpreter training and medical interpreting",
      submission_date: S.dateAgo(95),
      status: "approved",
      admin_decision: "approved",
      decision_date: S.dateAgo(90),
      rejection_reason: null,
      reviewed_by: "admin-001"
    },
    {
      request_id: "ru-002",
      user_id: "inter-003",
      requested_role: "teacher",
      qualification_documents: [
        { type: "qualification", name: "Teaching qualification", reference: "DOC-TEACH-2026-0370" }
      ],
      specialty: "Community sign language workshops",
      submission_date: S.dateAgo(3),
      status: "pending",
      admin_decision: "pending",
      decision_date: null,
      rejection_reason: null,
      reviewed_by: null
    },
    {
      request_id: "ru-003",
      user_id: "inter-001",
      requested_role: "teacher",
      qualification_documents: [
        { type: "qualification", name: "Teaching qualification", reference: "DOC-TEACH-2026-0299" }
      ],
      specialty: "Workplace sign language",
      submission_date: S.dateAgo(60),
      status: "rejected",
      admin_decision: "rejected",
      decision_date: S.dateAgo(58),
      rejection_reason: "The qualification document does not include a supervised teaching practicum. Please provide evidence of classroom practice and resubmit.",
      reviewed_by: "admin-001"
    }
  ];
})();
