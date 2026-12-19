/* ============================================================
   ISHARA — Availability service
   Weekly schedules, provider slot validation and suggested slots.
   ============================================================ */
(function () {
  "use strict";

  ISHARA.services = ISHARA.services || {};

  const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const DAY_LABELS = {
    mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday",
    fri: "Friday", sat: "Saturday", sun: "Sunday"
  };

  function db() { return ISHARA.store.get(); }

  function timeToMinutes(value) {
    const parts = String(value || "00:00").split(":").map(Number);
    return (parts[0] || 0) * 60 + (parts[1] || 0);
  }

  function minutesToTime(total) {
    const h = Math.floor(total / 60) % 24;
    const m = total % 60;
    return String(h).padStart(2, "0") + ":" + String(m).padStart(2, "0");
  }

  function getAvailability(ownerId, ownerType) {
    return db().availability.find(function (a) {
      return a.owner_id === ownerId && (!ownerType || a.owner_type === ownerType);
    }) || null;
  }

  function defaultAvailability(ownerId, ownerType) {
    return {
      owner_id: ownerId,
      owner_type: ownerType,
      weekly: DAYS.map(function (day) {
        return { day: day, enabled: ["mon", "tue", "wed", "thu", "fri"].indexOf(day) !== -1, start: "09:00", end: "17:00" };
      }),
      service_methods: ownerType === "provider" ? ["remote", "on-site"] : ["remote", "on-site"],
      slot_duration: 60,
      capacity_per_slot: ownerType === "provider" ? 4 : 1,
      timezone: "Africa/Algiers"
    };
  }

  function validateWeekly(weekly) {
    if (!Array.isArray(weekly) || weekly.length !== 7) {
      throw new Error("The weekly schedule must contain all seven days.");
    }
    const seen = {};
    weekly.forEach(function (row) {
      if (!DAY_LABELS[row.day]) throw new Error("Unknown weekday in the schedule.");
      if (seen[row.day]) throw new Error("Each weekday may appear only once.");
      seen[row.day] = true;
      if (row.enabled) {
        if (!/^\d{2}:\d{2}$/.test(row.start) || !/^\d{2}:\d{2}$/.test(row.end)) {
          throw new Error("Opening and closing times must use HH:mm.");
        }
        if (timeToMinutes(row.end) <= timeToMinutes(row.start)) {
          throw new Error(DAY_LABELS[row.day] + ": closing time must be after opening time.");
        }
      }
    });
  }

  function updateAvailability(ownerId, ownerType, patch) {
    const weekly = patch.weekly;
    validateWeekly(weekly);
    if (!Array.isArray(patch.service_methods) || !patch.service_methods.length) {
      throw new Error("Select at least one supported service method.");
    }
    if (Number(patch.slot_duration) < 15 || Number(patch.slot_duration) > 480) {
      throw new Error("Slot duration must be between 15 minutes and 8 hours.");
    }
    if (Number(patch.capacity_per_slot) < 1 || Number(patch.capacity_per_slot) > 50) {
      throw new Error("Capacity must be between 1 and 50.");
    }
    return ISHARA.store.update(function (dbRef) {
      let record = dbRef.availability.find(function (a) {
        return a.owner_id === ownerId && a.owner_type === ownerType;
      });
      if (!record) {
        record = defaultAvailability(ownerId, ownerType);
        record.availability_id = ISHARA.store.nextId("av", dbRef.availability);
        dbRef.availability.push(record);
      }
      record.weekly = JSON.parse(JSON.stringify(weekly));
      record.service_methods = patch.service_methods.slice();
      if (ownerType === "provider") {
        const provider = dbRef.providers.find(function (p) { return p.user_id === ownerId; });
        if (provider) provider.supported_methods = patch.service_methods.slice();
      } else if (ownerType === "interpreter") {
        const interpreter = dbRef.interpreters.find(function (p) { return p.user_id === ownerId; });
        if (interpreter) interpreter.service_methods = patch.service_methods.slice();
      }
      record.slot_duration = Number(patch.slot_duration);
      record.capacity_per_slot = Number(patch.capacity_per_slot);
      record.timezone = patch.timezone || record.timezone || "Africa/Algiers";
      return record;
    }, "availability-updated");
  }

  function dayKey(date) {
    return DAYS[date.getDay()];
  }

  function countBooked(dbRef, ownerId, ownerType, slotStart, durationMinutes) {
    const slotEnd = new Date(slotStart.getTime() + durationMinutes * 60000);
    const collection = ownerType === "provider" ? dbRef.serviceRequests : dbRef.interpreterRequests;
    return collection.filter(function (request) {
      if (request.status !== "pending" && request.status !== "accepted") return false;
      const ownerField = ownerType === "provider" ? request.serv_id : request.inter_id;
      if (ownerField !== ownerId) return false;
      const when = new Date(request.requested_datetime || request.appointment_datetime);
      return when >= slotStart && when < slotEnd;
    }).length;
  }

  function validateProviderSlot(providerId, datetimeISO) {
    const availability = getAvailability(providerId, "provider");
    if (!availability) {
      throw new Error("This organization has not published its availability yet. Please choose another organization or contact support.");
    }
    const date = new Date(datetimeISO);
    if (Number.isNaN(date.getTime())) throw new Error("Invalid appointment date and time.");
    const key = dayKey(date);
    const row = availability.weekly.find(function (r) { return r.day === key; });
    const minutes = date.getHours() * 60 + date.getMinutes();
    if (!row || !row.enabled) {
      throw new Error("This organization is closed on " + DAY_LABELS[key] + "s. " + describeWorkingHours(availability));
    }
    if (minutes < timeToMinutes(row.start) || minutes >= timeToMinutes(row.end)) {
      throw new Error("This organization works " + row.start + "–" + row.end + " on " + DAY_LABELS[key] + "s. Please choose a time inside those hours.");
    }
    const booked = countBooked(db(), providerId, "provider", date, availability.slot_duration);
    if (booked >= availability.capacity_per_slot) {
      throw new Error("This time slot is fully booked. Please choose another time.");
    }
    return { ok: true, row: row, slot_start: date.toISOString(), booked: booked };
  }

  function describeWorkingHours(availability) {
    if (!availability) return "No availability published.";
    const enabled = availability.weekly.filter(function (r) { return r.enabled; });
    if (!enabled.length) return "No working days are currently published.";
    const grouped = {};
    enabled.forEach(function (row) {
      const key = row.start + "–" + row.end;
      (grouped[key] = grouped[key] || []).push(row.day.slice(0, 3));
    });
    return Object.keys(grouped).map(function (hours) {
      return grouped[hours].join(", ") + " " + hours;
    }).join(" · ");
  }

  function getWorkingSummary(ownerId, ownerType) {
    const availability = getAvailability(ownerId, ownerType);
    if (!availability) return null;
    return {
      weekly: availability.weekly,
      enabled_days: availability.weekly.filter(function (r) { return r.enabled; }).length,
      hours: describeWorkingHours(availability),
      methods: availability.service_methods.slice(),
      slot_duration: availability.slot_duration,
      capacity_per_slot: availability.capacity_per_slot,
      timezone: availability.timezone
    };
  }

  function getProviderMethods(providerId) {
    const provider = ISHARA.services.profile.getProvider(providerId);
    return provider ? (provider.supported_methods || []).slice() : [];
  }

  function getOpenSlots(ownerId, ownerType, options) {
    const opts = options || {};
    const availability = getAvailability(ownerId, ownerType);
    if (!availability) return [];
    const days = opts.days || 7;
    const limit = opts.limit || 8;
    const duration = Number(opts.duration) || availability.slot_duration;
    const out = [];
    const today = new Date();
    today.setSeconds(0, 0);
    for (let offset = 0; offset <= days && out.length < limit; offset++) {
      const day = new Date(today);
      day.setDate(day.getDate() + offset);
      day.setSeconds(0, 0);
      const key = dayKey(day);
      const row = availability.weekly.find(function (r) { return r.day === key; });
      if (!row || !row.enabled) continue;
      const start = timeToMinutes(row.start);
      const end = timeToMinutes(row.end);
      for (let m = start; m + duration <= end && out.length < limit; m += duration) {
        const slot = new Date(day);
        slot.setHours(Math.floor(m / 60), m % 60, 0, 0);
        if (slot.getTime() <= Date.now()) continue;
        if (countBooked(db(), ownerId, ownerType, slot, duration) >= availability.capacity_per_slot) continue;
        out.push(slot.toISOString());
      }
    }
    return out;
  }

  function getEffectiveAvailability(ownerId, ownerType) {
    return getAvailability(ownerId, ownerType) || defaultAvailability(ownerId, ownerType);
  }

  ISHARA.services.availability = {
    DAYS: DAYS,
    DAY_LABELS: DAY_LABELS,
    getAvailability: getAvailability,
    getEffectiveAvailability: getEffectiveAvailability,
    defaultAvailability: defaultAvailability,
    updateAvailability: updateAvailability,
    validateProviderSlot: validateProviderSlot,
    getWorkingSummary: getWorkingSummary,
    getProviderMethods: getProviderMethods,
    getOpenSlots: getOpenSlots,
    describeWorkingHours: describeWorkingHours,
    timeToMinutes: timeToMinutes,
    minutesToTime: minutesToTime
  };
})();
