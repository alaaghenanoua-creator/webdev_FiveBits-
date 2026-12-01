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
<<<<<<< HEAD
      organization_name: "Bridge Access Center",
      service_type: "Accessibility services",
      location: { city: "Tunis", country: "Tunisia", address: "12 Avenue Habib Bourguiba" },
      organization_certificate_reference: "DOC-ORG-2026-0088",
      operator_name: "Layla Trabelsi",
      supported_methods: ["remote", "on-site"],
      description: "Accessibility consultancy providing live captioning, sign language interpretation and workplace audits for organisations across Tunisia.",
      website: "https://bridgeaccess.example",
      verification_status: "approved",
      team_size: 8,
      categories: ["social services"],
      services: [
=======
      profile_picture: "assets/images/serv-001.jpg",
      organization_name: "Bridge Access Center",
      service_type: "Accessibility services",
      location: { city: "Oran", country: "Algeria", address: "12 Boulevard de la Soummam" },
      organization_certificate_reference: "DOC-ORG-2026-0088",
      operator_name: "Layla Trabelsi",
      supported_methods: ["remote", "on-site"],
      description: "Accessibility consultancy providing live captioning, sign language interpretation and workplace audits for organisations across Algeria.",
      website: "https://bridgeaccess.example",
      verification_status: "approved",
      team_size: 8,
      categories: ["social services"],
      services: [//
>>>>>>> origin/main
        {
          service_id: "psvc-001",
          name: "Live remote captioning",
          description: "Real-time captions and sign language support for webinars and online meetings.",
          methods: ["remote"],
          duration_minutes: 60,
<<<<<<< HEAD
          price: 120,
          currency: "TND"
=======
          price: 6000,
          currency: "DZD"
>>>>>>> origin/main
        },
        {
          service_id: "psvc-002",
          name: "On-site interpretation support",
          description: "A qualified team for conferences, appointments and internal events.",
          methods: ["on-site"],
          duration_minutes: 120,
<<<<<<< HEAD
          price: 220,
          currency: "TND"
=======
          price: 11000,
          currency: "DZD"
>>>>>>> origin/main
        },
        {
          service_id: "psvc-003",
          name: "Accessibility audit",
          description: "A practical review of physical and digital accessibility with clear next steps.",
          methods: ["on-site"],
          duration_minutes: 180,
<<<<<<< HEAD
          price: 480,
          currency: "TND"
=======
          price: 24000,
          currency: "DZD"
>>>>>>> origin/main
        }
      ]
    },
    {
      user_id: "serv-002",
<<<<<<< HEAD
      organization_name: "HandSpeak Studio",
      service_type: "Sign language training",
      location: { city: "Sfax", country: "Tunisia", address: "Rue Majida Boulila" },
=======
      profile_picture: "assets/images/serv-002.jpg",
      organization_name: "HandSpeak Studio",
      service_type: "Sign language training",
      location: { city: "Oran", country: "Algeria", address: "Rue Larbi Ben M'hidi" },
>>>>>>> origin/main
      organization_certificate_reference: "DOC-ORG-2026-0102",
      operator_name: "Nizar Ben Amor",
      supported_methods: ["on-site"],
      description: "A small studio offering on-site sign language workshops for teams and community groups.",
      website: "https://handspeak.example",
      verification_status: "pending",
      team_size: 3,
<<<<<<< HEAD
      categories: ["Education", "Workshops"],
=======
>>>>>>> origin/main
      services: [
        {
          service_id: "psvc-004",
          name: "Team sign language taster",
          description: "A two-hour introductory workshop for staff teams.",
          methods: ["on-site"],
          duration_minutes: 120,
<<<<<<< HEAD
          price: 60,
          currency: "TND"
=======
          price: 3000,
          currency: "DZD"
>>>>>>> origin/main
        }
      ]
    }
  ];
})();
