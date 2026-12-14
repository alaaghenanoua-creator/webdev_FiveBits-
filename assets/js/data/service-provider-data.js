
/* ============================================================
   ISHARA — Service provider (organization) records
   One central operator account per organization.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.providers = [
    {
      user_id: "serv-001",
      profile_picture: "assets/images/serv-001.jpg",
      organization_name: "Bridge Access Center",
      service_type: "Accessibility services",
      location: {
        city: "Oran",
        country: "Algeria",
        address: "12 Boulevard de la Soummam"
      },
      organization_certificate_reference: "DOC-ORG-2026-0088",
      operator_name: "Layla Trabelsi",
      supported_methods: ["remote", "on-site"],
      description: "Accessibility consultancy providing live captioning, sign language interpretation and workplace audits for organisations across Algeria.",
      website: "https://bridge-access.example",
      verification_status: "approved",
      team_size: 8,
      categories: ["social services"],
      services: [
        {
          service_id: "psvc-001",
          name: "Live remote captioning",
          description: "Real-time captions and sign language support for webinars and online meetings.",
          methods: ["remote"],
          duration_minutes: 60,
          price: 6000,
          currency: "DZD"
        },
        {
          service_id: "psvc-002",
          name: "On-site interpretation support",
          description: "A qualified team for conferences, appointments and internal events.",
          methods: ["on-site"],
          duration_minutes: 120,
          price: 11000,
          currency: "DZD"
        },
        {
          service_id: "psvc-003",
          name: "Accessibility audit",
          description: "A practical review of physical and digital accessibility with clear next steps.",
          methods: ["on-site"],
          duration_minutes: 180,
          price: 24000,
          currency: "DZD"
        }
      ]
    },
    {
      user_id: "serv-002",
      profile_picture: "assets/images/serv-002.jpg",
      organization_name: "HandSpeak Studio",
      service_type: "Sign language training",
      location: {
        city: "Oran",
        country: "Algeria",
        address: "Rue Larbi Ben M'hidi"
      },
      organization_certificate_reference: "DOC-ORG-2026-0102",
      operator_name: "Nizar Ben Amor",
      supported_methods: ["on-site"],
      description: "A small studio offering on-site sign language workshops for teams and community groups.",
      website: "https://handspeak.example",
      verification_status: "pending",
      team_size: 3,
      categories: ["Education", "Workshops"],
      services: [
        {
          service_id: "psvc-004",
          name: "Team sign language taster",
          description: "A two-hour introductory workshop for staff teams.",
          methods: ["on-site"],
          duration_minutes: 120,
          price: 3000,
          currency: "DZD"
        }
      ]
    }
  ];
})();
