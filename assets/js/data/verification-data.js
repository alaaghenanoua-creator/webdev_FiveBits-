/* ============================================================
   ISHARA — Verification, role upgrade and audit records
   No submission is deleted after a decision. The history array is
   the auditable trail of administrative decisions.
   ============================================================ */
(function () {
  "use strict";
  const S = ISHARA.seedUtil;

  ISHARA.seed = ISHARA.seed || {};

  ISHARA.seed.accountVerifications = [
    {
      verification_id: "v-acc-001",
      user_id: "inter-001",
      submission_type: "interpreter",
      submitted_documents: [
        { type: "identity", name: "National identity document", reference: "DOC-ID-2026-1042" },
        { type: "certificate", name: "National interpreter certificate", reference: "DOC-CERT-2026-2210" }
      ],
      submission_date: S.dateAgo(200),
      status: "approved",
      admin_decision: "approved",
      decision_date: S.dateAgo(198),
      rejection_reason: null,
      reviewed_by: "admin-001"
    },
    {
      verification_id: "v-acc-002",
      user_id: "inter-002",
      submission_type: "interpreter",
      submitted_documents: [
        { type: "identity", name: "National identity document", reference: "DOC-ID-2026-1088" },
        { type: "certificate", name: "Advanced interpreter certificate", reference: "DOC-CERT-2026-2230" }
      ],
      submission_date: S.dateAgo(260),
      status: "approved",
      admin_decision: "approved",
      decision_date: S.dateAgo(258),
      rejection_reason: null,
      reviewed_by: "admin-001"
    },
    {
      verification_id: "v-acc-003",
      user_id: "teach-001",
      submission_type: "teacher",
      submitted_documents: [
        { type: "identity", name: "National identity document", reference: "DOC-ID-2026-1031" },
        { type: "qualification", name: "Teaching qualification", reference: "DOC-TEACH-2026-0311" }
      ],
      submission_date: S.dateAgo(150),
      status: "approved",
      admin_decision: "approved",
      decision_date: S.dateAgo(148),
      rejection_reason: null,
      reviewed_by: "admin-001"
    },
    {
      verification_id: "v-acc-004",
      user_id: "serv-001",
      submission_type: "service_provider",
      submitted_documents: [
        { type: "identity", name: "Operator identity document", reference: "DOC-ID-2026-1102" },
        { type: "organization", name: "Organization registration certificate", reference: "DOC-ORG-2026-0088" }
      ],
      submission_date: S.dateAgo(220),
      status: "approved",
      admin_decision: "approved",
      decision_date: S.dateAgo(218),
      rejection_reason: null,
      reviewed_by: "admin-001"
    },
    {
      verification_id: "v-acc-005",
      user_id: "inter-003",
      submission_type: "interpreter",
      submitted_documents: [
        { type: "identity", name: "National identity document", reference: "DOC-ID-2026-1155" },
        { type: "certificate", name: "Community interpreter certificate", reference: "DOC-CERT-2026-2299" }
      ],
      submission_date: S.dateAgo(4),
      status: "pending",
      admin_decision: "pending",
      decision_date: null,
      rejection_reason: null,
      reviewed_by: null
    },
    {
      verification_id: "v-acc-006",
      user_id: "teach-003",
      submission_type: "teacher",
      submitted_documents: [
        { type: "identity", name: "National identity document", reference: "DOC-ID-2026-1160" },
        { type: "qualification", name: "Teaching qualification", reference: "DOC-TEACH-2026-0366" }
      ],
      submission_date: S.dateAgo(2),
      status: "pending",
      admin_decision: "pending",
      decision_date: null,
      rejection_reason: null,
      reviewed_by: null
    },
    {
      verification_id: "v-acc-007",
      user_id: "serv-002",
      submission_type: "service_provider",
      submitted_documents: [
        { type: "identity", name: "Operator identity document", reference: "DOC-ID-2026-1171" },
        { type: "organization", name: "Organization registration certificate", reference: "DOC-ORG-2026-0102" }
      ],
      submission_date: S.dateAgo(1),
      status: "pending",
      admin_decision: "pending",
      decision_date: null,
      rejection_reason: null,
      reviewed_by: null
    }
  ];

  ISHARA.seed.courseVerifications = [
    {
      verification_id: "cv-001",
      course_id: "c-001",
      creator_user_id: "teach-001",
      submission_date: S.dateAgo(29),
      status: "approved",
      admin_decision: "approved",
      decision_date: S.dateAgo(27),
      rejection_reason: null,
      reviewed_by: "admin-001"
    },
    {
      verification_id: "cv-002",
      course_id: "c-002",
      creator_user_id: "teach-001",
      submission_date: S.dateAgo(25),
      status: "approved",
      admin_decision: "approved",
      decision_date: S.dateAgo(24),
      rejection_reason: null,
      reviewed_by: "admin-001"
    },
    {
      verification_id: "cv-003",
      course_id: "c-003",
      creator_user_id: "inter-002",
      submission_date: S.dateAgo(4),
      status: "pending",
      admin_decision: "pending",
      decision_date: null,
      rejection_reason: null,
      reviewed_by: null
    },
    {
      verification_id: "cv-004",
      course_id: "c-004",
      creator_user_id: "teach-001",
      submission_date: S.dateAgo(2),
      status: "pending",
      admin_decision: "pending",
      decision_date: null,
      rejection_reason: null,
      reviewed_by: null
    },
    {
      verification_id: "cv-005",
      course_id: "c-005",
      creator_user_id: "inter-002",
      submission_date: S.dateAgo(39),
      status: "approved",
      admin_decision: "approved",
      decision_date: S.dateAgo(36),
      rejection_reason: null,
      reviewed_by: "admin-001"
    },
    {
      verification_id: "cv-006",
      course_id: "c-006",
      creator_user_id: "teach-001",
      submission_date: S.dateAgo(33),
      status: "rejected",
      admin_decision: "rejected",
      decision_date: S.dateAgo(31),
      rejection_reason: "The qualification document does not cover the subject area of this course. Please attach a relevant teaching qualification and resubmit.",
      reviewed_by: "admin-001"
    },
    {
      verification_id: "cv-007",
      course_id: "c-007",
      creator_user_id: "inter-002",
      submission_date: S.dateAgo(19),
      status: "approved",
      admin_decision: "approved",
      decision_date: S.dateAgo(18),
      rejection_reason: null,
      reviewed_by: "admin-001"
    },
    {
      verification_id: "cv-008",
      course_id: "c-008",
      creator_user_id: "teach-003",
      submission_date: S.dateAgo(1),
      status: "pending",
      admin_decision: "pending",
      decision_date: null,
      rejection_reason: null,
      reviewed_by: null
    }
  ];

  ISHARA.seed.verificationHistory = [
    {
      history_id: "vh-001",
      verification_type: "account",
      reference_id: "v-acc-001",
      target_user_id: "inter-001",
      admin_id: "admin-001",
      decision: "approved",
      reason: null,
      created_at: S.ago(198, 10, 0),
      title: "Interpreter account approved — Daniel Mwangi"
    },
    {
      history_id: "vh-002",
      verification_type: "account",
      reference_id: "v-acc-002",
      target_user_id: "inter-002",
      admin_id: "admin-001",
      decision: "approved",
      reason: null,
      created_at: S.ago(258, 11, 30),
      title: "Interpreter account approved — Karim Nasser"
    },
    {
      history_id: "vh-003",
      verification_type: "account",
      reference_id: "v-acc-003",
      target_user_id: "teach-001",
      admin_id: "admin-001",
      decision: "approved",
      reason: null,
      created_at: S.ago(148, 9, 45),
      title: "Teacher account approved — Sara Haddad"
    },
    {
      history_id: "vh-004",
      verification_type: "account",
      reference_id: "v-acc-004",
      target_user_id: "serv-001",
      admin_id: "admin-001",
      decision: "approved",
      reason: null,
      created_at: S.ago(218, 14, 10),
      title: "Service provider account approved — Bridge Access Center"
    },
    {
      history_id: "vh-005",
      verification_type: "course",
      reference_id: "cv-001",
      target_user_id: "teach-001",
      admin_id: "admin-001",
      decision: "approved",
      reason: null,
      created_at: S.ago(27, 10, 5),
<<<<<<< HEAD
      title: "Course approved — Introduction to Tunisian Sign Language"
=======
      title: "Course approved — Introduction to Algerian Sign Language"
>>>>>>> 4e5d1d172af3c2417dbabefc04d728998341a10f
    },
    {
      history_id: "vh-006",
      verification_type: "course",
      reference_id: "cv-002",
      target_user_id: "teach-001",
      admin_id: "admin-001",
      decision: "approved",
      reason: null,
      created_at: S.ago(24, 15, 20),
      title: "Course approved — Deaf Culture and Inclusion at Work"
    },
    {
      history_id: "vh-007",
      verification_type: "course",
      reference_id: "cv-005",
      target_user_id: "inter-002",
      admin_id: "admin-001",
      decision: "approved",
      reason: null,
      created_at: S.ago(36, 9, 50),
      title: "Course approved — Sign Language for Educators"
    },
    {
      history_id: "vh-008",
      verification_type: "course",
      reference_id: "cv-006",
      target_user_id: "teach-001",
      admin_id: "admin-001",
      decision: "rejected",
      reason: "The qualification document does not cover the subject area of this course.",
      created_at: S.ago(31, 13, 30),
      title: "Course rejected — Fingerspelling Bootcamp"
    },
    {
      history_id: "vh-009",
      verification_type: "course",
      reference_id: "cv-007",
      target_user_id: "inter-002",
      admin_id: "admin-001",
      decision: "approved",
      reason: null,
      created_at: S.ago(18, 11, 10),
      title: "Course approved — Ethics in Interpretation"
    },
    {
      history_id: "vh-010",
      verification_type: "role_upgrade",
      reference_id: "ru-001",
      target_user_id: "inter-002",
      admin_id: "admin-001",
      decision: "approved",
      reason: null,
      created_at: S.ago(90, 10, 40),
      title: "Teaching role granted — Karim Nasser"
    },
    {
      history_id: "vh-011",
      verification_type: "role_upgrade",
      reference_id: "ru-003",
      target_user_id: "inter-001",
      admin_id: "admin-001",
      decision: "rejected",
      reason: "The qualification document does not include a supervised teaching practicum.",
      created_at: S.ago(58, 9, 25),
      title: "Teaching role request rejected — Daniel Mwangi"
    }
  ];
})();
