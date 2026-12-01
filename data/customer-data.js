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
      profile_picture: "assets/images/customers/cust-001.jpg",
      location: { city: "Oran", country: "Algeria" },
      address: "Rue de Marseille, Lafayette",
      sign_language: "Algerian Sign Language",
      other_languages: "Arabic, French",
      communication: "Sign language",
      reading_writing: "Comfortable reading and writing in Arabic and French",
      accessibility_needs: ["Well-lit room", "Captions & subtitles", "Visual alerts", "Video calls"],
      interpreter_needs: ["Medical appointments", "Work meetings", "Government services"],
      emergency_contact: {"name": "Yacine Yusuf", "relation": "Brother", "phone": "+213 555 01 02 03"},
      bio: "Ishara member since 2026. I usually book remote interpretation for team meetings."
    },
    {
      user_id: "cust-002",
      profile_picture: "assets/images/customers/cust-002.jpg",
      location: { city: "Paris", country: "France" },
      address: "18 Rue de Rivoli",
      sign_language: "French Sign Language",
      other_languages: "French, English",
      communication: "Written text and sign language",
      reading_writing: "Fluent in French and English",
      accessibility_needs: ["Captions & subtitles", "Written information", "Video calls"],
      interpreter_needs: ["Work meetings", "Education"],
      emergency_contact: {"name": "Claire Lefèvre", "relation": "Partner", "phone": "+33 6 12 555 020"},
      bio: "Accessibility lead at a small design studio."
    },
    {
      user_id: "cust-003",
      profile_picture: "assets/images/customers/cust-003.jpg",
      location: { city: "Oran", country: "Algeria" },
      address: "Avenue Hédi Chaker",
      sign_language: "Algerian Sign Language",
      other_languages: "Arabic",
      communication: "Sign language",
      reading_writing: "Basic reading and writing in Arabic",
      accessibility_needs: ["Well-lit room", "Visual alerts", "Written information"],
      interpreter_needs: ["Medical appointments", "Legal & court", "Education"],
      emergency_contact: {"name": "Hind Trabelsi", "relation": "Mother", "phone": "+213 555 04 05 06"},
      bio: "Looking for inclusive training for my team."
    }
  ];
})();
