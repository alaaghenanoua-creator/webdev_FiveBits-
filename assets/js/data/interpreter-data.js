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
      profile_picture: null,
      id_document_reference: "DOC-ID-2026-1042",
      location: { city: "Tunis", country: "Tunisia" },
      languages: ["Tunisian Sign Language", "International Sign"],
      service_methods: ["remote", "on-site"],
      hourly_rate: 45,
      currency: "TND",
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
          issuer: "Tunis Institute of Interpreting",
          year: 2023,
          document_reference: "DOC-CERT-2026-2211"
        }
      ]
    },
    {
      user_id: "inter-002",
      profile_picture: null,
      id_document_reference: "DOC-ID-2026-1088",
      location: { city: "Ariana", country: "Tunisia" },
      languages: ["Tunisian Sign Language", "French Sign Language"],
      service_methods: ["remote", "on-site"],
      hourly_rate: 40,
      currency: "TND",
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
      profile_picture: null,
      id_document_reference: "DOC-ID-2026-1155",
      location: { city: "Sousse", country: "Tunisia" },
      languages: ["Tunisian Sign Language"],
      service_methods: ["remote"],
      hourly_rate: 35,
      currency: "TND",
      years_experience: 2,
      total_sessions: 41,
      rating: null,
      bio: "Emerging interpreter focused on remote community appointments.",
      verification_status: "pending",
      certificates: [
        {
          certificate_id: "cert-004",
          title: "Community Interpreter Foundations",
          issuer: "Sousse Sign Language Centre",
          year: 2025,
          document_reference: "DOC-CERT-2026-2299"
        }
      ]
    }
  ];
})();
