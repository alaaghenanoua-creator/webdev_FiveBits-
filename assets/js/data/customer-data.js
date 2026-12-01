/* ============================================================
   ISHARA — Customer profile records
   Descriptive profile only. Preferences live in Settings.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.customers = [
    {
      user_id: "cust-001",
      profile_picture: null,
      location: { city: "Tunis", country: "Tunisia" },
      address: "Rue de Marseille, Lafayette",
      bio: "Ishara member since 2026. I usually book remote interpretation for team meetings."
    },
    {
      user_id: "cust-002",
      profile_picture: null,
      location: { city: "Paris", country: "France" },
      address: "18 Rue de Rivoli",
      bio: "Accessibility lead at a small design studio."
    },
    {
      user_id: "cust-003",
      profile_picture: null,
      location: { city: "Sousse", country: "Tunisia" },
      address: "Avenue Hédi Chaker",
      bio: "Looking for inclusive training for my team."
    }
  ];
})();
