/* ============================================================
   ISHARA — Course records
   Every course belongs to its creator's central user_id.
   Only admin-approved courses enter public course discovery.
   ============================================================ */
(function () {
  "use strict";
  const S = ISHARA.seedUtil;

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.courses = [
    {
      course_id: "c-001",
      creator_user_id: "teach-001",
      title: "Introduction to Tunisian Sign Language",
      description: "A practical eight-week introduction to everyday Tunisian Sign Language for colleagues, educators and community workers.",
      start_datetime: S.at(12, 18, 0),
      duration: 90,
      course_type: "paid",
      price: 60,
      currency: "TND",
      qualification_document_reference: "DOC-TEACH-2026-0311",
      verification_status: "approved",
      created_at: S.ago(30, 11, 20),
      admin_decision: {
        decision: "approved",
        decision_date: S.dateAgo(27),
        rejection_reason: null,
        reviewed_by: "admin-001"
      }
    },
    {
      course_id: "c-002",
      creator_user_id: "teach-001",
      title: "Deaf Culture and Inclusion at Work",
      description: "How Deaf culture shapes communication at work, and practical changes teams can make to be more inclusive.",
      start_datetime: S.at(18, 17, 0),
      duration: 120,
      course_type: "free",
      price: null,
      currency: "TND",
      qualification_document_reference: "DOC-TEACH-2026-0311",
      verification_status: "approved",
      created_at: S.ago(26, 10, 5),
      admin_decision: {
        decision: "approved",
        decision_date: S.dateAgo(24),
        rejection_reason: null,
        reviewed_by: "admin-001"
      }
    },
    {
      course_id: "c-003",
      creator_user_id: "inter-002",
      title: "Medical Interpreting Essentials",
      description: "A practical course on vocabulary, ethics and boundaries for interpreters working in clinics and hospitals.",
      start_datetime: S.at(21, 10, 0),
      duration: 120,
      course_type: "paid",
      price: 90,
      currency: "TND",
      qualification_document_reference: "DOC-TEACH-2026-0342",
      verification_status: "pending",
      created_at: S.ago(5, 9, 40),
      admin_decision: {
        decision: "pending",
        decision_date: null,
        rejection_reason: null,
        reviewed_by: null
      }
    },
    {
      course_id: "c-004",
      creator_user_id: "teach-001",
      title: "Advanced Sign Language Grammar",
      description: "A deep dive into non-manual features, classifiers and spatial grammar for experienced signers.",
      start_datetime: S.at(24, 18, 0),
      duration: 90,
      course_type: "paid",
      price: 75,
      currency: "TND",
      qualification_document_reference: "DOC-TEACH-2026-0311",
      verification_status: "pending",
      created_at: S.ago(3, 15, 15),
      admin_decision: {
        decision: "pending",
        decision_date: null,
        rejection_reason: null,
        reviewed_by: null
      }
    },
    {
      course_id: "c-005",
      creator_user_id: "inter-002",
      title: "Sign Language for Educators",
      description: "A hands-on workshop for teachers who want to use basic sign language and visual communication in the classroom.",
      start_datetime: S.at(7, 9, 0),
      duration: 180,
      course_type: "free",
      price: null,
      currency: "TND",
      qualification_document_reference: "DOC-TEACH-2026-0342",
      verification_status: "approved",
      created_at: S.ago(40, 12, 0),
      admin_decision: {
        decision: "approved",
        decision_date: S.dateAgo(36),
        rejection_reason: null,
        reviewed_by: "admin-001"
      }
    },
    {
      course_id: "c-006",
      creator_user_id: "teach-001",
      title: "Fingerspelling Bootcamp",
      description: "Fast-paced practice for fluent fingerspelling and number work in professional settings.",
      start_datetime: S.at(27, 18, 0),
      duration: 60,
      course_type: "free",
      price: null,
      currency: "TND",
      qualification_document_reference: "DOC-TEACH-2026-0311",
      verification_status: "rejected",
      created_at: S.ago(34, 10, 30),
      admin_decision: {
        decision: "rejected",
        decision_date: S.dateAgo(31),
        rejection_reason: "The qualification document does not cover the subject area of this course. Please attach a relevant teaching qualification and resubmit.",
        reviewed_by: "admin-001"
      }
    },
    {
      course_id: "c-007",
      creator_user_id: "inter-002",
      title: "Ethics in Interpretation",
      description: "Professional boundaries, confidentiality and decision-making for working interpreters.",
      start_datetime: S.at(16, 14, 0),
      duration: 90,
      course_type: "free",
      price: null,
      currency: "TND",
      qualification_document_reference: "DOC-TEACH-2026-0342",
      verification_status: "approved",
      created_at: S.ago(20, 11, 10),
      admin_decision: {
        decision: "approved",
        decision_date: S.dateAgo(18),
        rejection_reason: null,
        reviewed_by: "admin-001"
      }
    },
    {
      course_id: "c-008",
      creator_user_id: "teach-003",
      title: "Introduction to Deaf History",
      description: "Key moments in Deaf history and what they teach us about access, language and community.",
      start_datetime: S.at(30, 10, 0),
      duration: 90,
      course_type: "paid",
      price: 40,
      currency: "TND",
      qualification_document_reference: "DOC-TEACH-2026-0366",
      verification_status: "pending",
      created_at: S.ago(2, 9, 0),
      admin_decision: {
        decision: "pending",
        decision_date: null,
        rejection_reason: null,
        reviewed_by: null
      }
    }
  ];
})();
