/* ============================================================
   ISHARA — Availability records
   Used for interpreter scheduling preferences and for validating
   service-provider appointment times.
   ============================================================ */
(function () {
  "use strict";

  function week(days, start, end) {
    return days.map(function (day) {
      return { day: day, enabled: true, start: start, end: end };
    });
  }

  function fullWeek() {
    return ["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map(function (day) {
      return { day: day, enabled: false, start: "09:00", end: "17:00" };
    });
  }

  function withDays(base, days, start, end) {
    return base.map(function (row) {
      if (days.indexOf(row.day) === -1) return row;
      return { day: row.day, enabled: true, start: start, end: end };
    });
  }

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.availability = [
    {
      availability_id: "av-001",
      owner_id: "inter-001",
      owner_type: "interpreter",
      weekly: withDays(fullWeek(), ["mon", "tue", "wed", "thu", "fri"], "09:00", "17:00"),
      service_methods: ["remote", "on-site"],
      slot_duration: 60,
      capacity_per_slot: 1,
      timezone: "Africa/Algiers"
    },
    {
      availability_id: "av-002",
      owner_id: "inter-002",
      owner_type: "interpreter",
      weekly: withDays(fullWeek(), ["mon", "wed", "fri"], "10:00", "18:00"),
      service_methods: ["remote", "on-site"],
      slot_duration: 60,
      capacity_per_slot: 1,
      timezone: "Africa/Algiers"
    },
    {
      availability_id: "av-003",
      owner_id: "inter-003",
      owner_type: "interpreter",
      weekly: withDays(fullWeek(), ["mon", "tue", "wed", "thu", "fri"], "10:00", "16:00"),
      service_methods: ["remote"],
      slot_duration: 60,
      capacity_per_slot: 1,
      timezone: "Africa/Algiers"
    },
    {
      availability_id: "av-004",
      owner_id: "serv-001",
      owner_type: "provider",
      weekly: withDays(fullWeek(), ["mon", "tue", "wed", "thu", "fri"], "08:30", "17:00"),
      service_methods: ["remote", "on-site"],
      slot_duration: 60,
      capacity_per_slot: 4,
      timezone: "Africa/Algiers"
    },
    {
      availability_id: "av-005",
      owner_id: "serv-002",
      owner_type: "provider",
      weekly: withDays(fullWeek(), ["mon", "tue", "wed", "thu", "fri", "sat"], "09:00", "16:00"),
      service_methods: ["on-site"],
      slot_duration: 90,
      capacity_per_slot: 2,
      timezone: "Africa/Algiers"
    }
  ];
})();
