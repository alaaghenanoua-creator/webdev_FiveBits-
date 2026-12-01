/* ============================================================
   ISHARA — Interpreter profile records
   Document references are opaque development placeholders, never
   private documents. Certificates can be added after registration.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.interpreters = [
    {
      user_id: "inter-001",
      profile_picture: "assets/images/inter-001.jpg",
      id_document_reference: "DOC-ID-2026-1042",
      location: { city: "Oran", country: "Algeria" },
      languages: ["Algerian Sign Language", "International Sign"],
      service_methods: ["remote", "on-site"],
      hourly_rate: 2200,
      currency: "DZD",
      years_experience: 6,
      total_sessions: 248,
      rating: 4.9,
      bio: "Community and conference interpreter with six years of experience across healthcare, education and workplace settings.",
      verification_status: "approved",
      certificates: [
        {
          certificate_id: "cert-001",
          title: "National Sign Language Interpreter Certificate",
          issuer: "Ministry of Social Affairs",
          year: 2021,
          document_reference: "DOC-CERT-2026-2210"
        },
        {
          certificate_id: "cert-002",
          title: "Healthcare Interpreting Specialisation",
          issuer: "Oran Institute of Interpreting",
          year: 2023,
          document_reference: "DOC-CERT-2026-2211"
        }
      ]
    },
    {
      user_id: "inter-002",
      profile_picture: "assets/images/inter-002.jpg",
      id_document_reference: "DOC-ID-2026-1088",
      location: { city: "Oran", country: "Algeria" },
      languages: ["Algerian Sign Language", "French Sign Language"],
      service_methods: ["remote", "on-site"],
      hourly_rate: 2000,
      currency: "DZD",
      years_experience: 8,
      total_sessions: 312,
      rating: 4.8,
      bio: "Interpreter and trainer. I support organisations with inclusive meetings and teach sign language for professional settings.",
      verification_status: "approved",
      certificates: [
        {
          certificate_id: "cert-003",
          title: "Advanced Interpreter Certification",
          issuer: "Arab League Interpreter Board",
          year: 2020,
          document_reference: "DOC-CERT-2026-2230"
        }
      ]
    },
    {
      user_id: "inter-003",
      profile_picture: "assets/images/inter-003.jpg",
      id_document_reference: "DOC-ID-2026-1155",
      location: { city: "Oran", country: "Algeria" },
      languages: ["Algerian Sign Language"],
      service_methods: ["remote"],
      hourly_rate: 1800,
      currency: "DZD",
      years_experience: 2,
      total_sessions: 41,
      rating: null,
      bio: "Emerging interpreter focused on remote community appointments.",
      verification_status: "pending",
      certificates: [
        {
          certificate_id: "cert-004",
          title: "Community Interpreter Foundations",
          issuer: "Oran Sign Language Centre",
          year: 2025,
          document_reference: "DOC-CERT-2026-2299"
        }
      ]
    }
  ];
})();
