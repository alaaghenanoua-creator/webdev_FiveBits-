/* ============================================================
   ISHARA — Teacher profile records
   An interpreter-teacher has both an interpreter record and a
   teacher record under the same central user_id.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.teachers = [
    {
      user_id: "teach-001",
            location: { city: "Oran", country: "Algeria" },
      profile_picture: "assets/images/teach-001.jpg",
      id_document_reference: "DOC-ID-2026-1031",
      qualification_document_reference: "DOC-TEACH-2026-0311",
      specialties: ["Deaf education", "Sign linguistics", "Inclusive workplaces"],
      bio: "Deaf education specialist and curriculum designer. I teach courses that make workplaces and classrooms more accessible.",
      verification_status: "approved",
      years_experience: 9
    },
    {
      user_id: "inter-002",
      profile_picture: "assets/images/inter-002.jpg",
      id_document_reference: "DOC-ID-2026-1088",
      qualification_document_reference: "DOC-TEACH-2026-0342",
      specialties: ["Interpreter training", "Medical interpreting", "Ethics"],
      bio: "I train working interpreters and teach practical sign language for professional settings.",
      verification_status: "approved",
      years_experience: 7
    },
    {
      user_id: "teach-003",
      profile_picture: "assets/images/teach-003.jpg",
      id_document_reference: "DOC-ID-2026-1160",
      qualification_document_reference: "DOC-TEACH-2026-0366",
      specialties: ["Deaf history", "Community education"],
      bio: "Teacher and community historian developing short courses on Deaf culture and history.",
      verification_status: "pending",
      years_experience: 4
    }
  ];
})();
