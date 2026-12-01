/* ============================================================
   ISHARA — Central user identity records
   ------------------------------------------------------------
   One identity per person. An Interpreter-Teacher is the same
   user with two roles, never a second account.
   Authentication credentials are intentionally absent.
   ============================================================ */
(function () {
  "use strict";
  const S = ISHARA.seedUtil;

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.users = [
    {
      user_id: "cust-001",
      full_name: "Amina Yusuf",
      email: "amina.yusuf@example.com",
      phone: "+213 550 10 20 30",
      created_at: S.ago(120, 10, 15),
      account_status: "active",
      roles: ["customer"],
      gender: "female"
    },
    {
      user_id: "cust-002",
      full_name: "Marc Lefèvre",
      email: "marc.lefevre@example.com",
      phone: "+33 6 12 555 019",
      created_at: S.ago(90, 14, 40),
      account_status: "active",
      roles: ["customer"],
      gender: "male"
    },
    {
      user_id: "cust-003",
      full_name: "Emna Trabelsi",
      email: "emna.trabelsi@example.com",
      phone: "+213 551 17 25 33",
      created_at: S.ago(64, 9, 5),
      account_status: "active",
      roles: ["customer"],
      gender: "female"
    },
    {
      user_id: "inter-001",
      full_name: "Daniel Mwangi",
      email: "daniel.mwangi@example.com",
      phone: "+254 7 555 011",
      created_at: S.ago(210, 11, 30),
      account_status: "active",
      roles: ["interpreter"],
      gender: "male"
    },
    {
      user_id: "inter-002",
      full_name: "Karim Nasser",
      email: "karim.nasser@example.com",
      phone: "+213 552 24 30 36",
      created_at: S.ago(265, 15, 10),
      account_status: "active",
      roles: ["interpreter", "teacher"],
      gender: "male"
    },
    {
      user_id: "inter-003",
      full_name: "Salma Bouazizi",
      email: "salma.bouazizi@example.com",
      phone: "+213 553 31 35 39",
      created_at: S.ago(21, 10, 20),
      account_status: "pending_verification",
      roles: ["interpreter"],
      gender: "female"
    },
    {
      user_id: "teach-001",
      full_name: "Sara Haddad",
      email: "sara.haddad@example.com",
      phone: "+213 554 38 40 42",
      created_at: S.ago(155, 9, 45),
      account_status: "active",
      roles: ["teacher"],
      gender: "female"
    },
    {
      user_id: "teach-003",
      full_name: "Omar Kacem",
      email: "omar.kacem@example.com",
      phone: "+213 555 45 45 45",
      created_at: S.ago(13, 16, 5),
      account_status: "pending_verification",
      roles: ["teacher"],
      gender: "male"
    },
    {
      user_id: "serv-001",
      full_name: "Layla Trabelsi",
      email: "layla.trabelsi@bridgeaccess.example",
      phone: "+213 556 52 50 48",
      created_at: S.ago(225, 8, 30),
      account_status: "active",
      roles: ["service_provider"],
      gender: "female"
    },
    {
      user_id: "serv-002",
      full_name: "Nizar Ben Amor",
      email: "nizar.benamor@handspeak.example",
      phone: "+213 557 59 55 51",
      created_at: S.ago(16, 13, 25),
      account_status: "pending_verification",
      roles: ["service_provider"],
      gender: "male"
    },
    {
      user_id: "admin-001",
      full_name: "Nadia Ferchichi",
      email: "nadia.ferchichi@ishara.example",
      phone: "+213 558 66 60 54",
      created_at: S.ago(310, 9, 0),
      account_status: "active",
      roles: ["admin"],
      gender: "female"
    }
  ];
})();
