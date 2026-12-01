/* ============================================================
   ISHARA — Reusable weekly availability form
   Used by the provider Availability page and interpreter settings.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const AV = ISHARA.services.availability;

  ISHARA.features = ISHARA.features || {};

  function render(ownerId, ownerType, options) {
    const o = options || {};
    const availability = AV.getEffectiveAvailability(ownerId, ownerType);
    const rows = availability.weekly.map(function (row) {
      return '<div class="avail-row ' + (row.enabled ? "" : "is-off") + '" data-day-row="' + row.day + '">' +
        '<input class="avail-enabled" type="checkbox" name="enabled_' + row.day + '"' +
          (row.enabled ? " checked" : "") + ' aria-label="' + AV.DAY_LABELS[row.day] + ' available">' +
        '<span class="avail-day">' + AV.DAY_LABELS[row.day] + '</span>' +
        '<input class="input avail-input" type="time" name="start_' + row.day + '" value="' + row.start + '"' +
          (row.enabled ? "" : " disabled") + ' aria-label="' + AV.DAY_LABELS[row.day] + ' opening time">' +
        '<span class="avail-time-gap">to</span>' +
        '<input class="input avail-input" type="time" name="end_' + row.day + '" value="' + row.end + '"' +
          (row.enabled ? "" : " disabled") + ' aria-label="' + AV.DAY_LABELS[row.day] + ' closing time">' +
      '</div>';
    }).join("");
    return '<form id="availability-form" class="form" novalidate>' +
      '<div class="avail-grid" role="group" aria-label="Weekly availability">' + rows + '</div>' +
      '<div class="form-grid mt-4">' +
        '<div class="field field-full"><span class="field-label">Supported service methods<span class="req" aria-hidden="true">*</span></span>' +
          ui.checkboxGroup({
            name: "service_methods",
            values: availability.service_methods,
            options: [
              { value: "remote", label: "Remote (online)" },
              { value: "on-site", label: "On-site" }
            ]
          }) +
          '<p class="help-text">Customers can only choose from the methods you support.</p>' +
        '</div>' +
        ui.field({
          label: "Slot duration", name: "slot_duration", type: "select",
          options: [15, 30, 45, 60, 90, 120, 180].map(function (v) { return { value: v, label: U.durationLabel(v) }; }),
          value: availability.slot_duration,
          help: "Used to divide each working day into bookable slots."
        }) +
        ui.field({
          label: "Capacity per slot", name: "capacity_per_slot", type: "number", min: 1, max: 50,
          value: availability.capacity_per_slot,
          help: "How many requests can share one slot."
        }) +
        ui.field({
          label: "Time zone", name: "timezone", type: "select",
          options: [
            { value: "Africa/Tunis", label: "Africa/Tunis" },
            { value: "Africa/Algiers", label: "Africa/Algiers" },
            { value: "Europe/Paris", label: "Europe/Paris" },
            { value: "Europe/London", label: "Europe/London" },
            { value: "Asia/Dubai", label: "Asia/Dubai" }
          ],
          value: availability.timezone
        }) +
      '</div>' +
      '<div class="form-actions">' +
        '<button type="submit" class="btn btn-primary" id="availability-submit">' + icon("check", 16) + ' Save availability</button>' +
      '</div>' +
      '<p class="field-error mt-3" id="availability-error" hidden></p>' +
    '</form>';
  }

  function bind(form, ownerId, ownerType, options) {
    if (!form) return;
    const o = options || {};
    form.querySelectorAll(".avail-enabled").forEach(function (checkbox) {
      checkbox.addEventListener("change", function () {
        const row = checkbox.closest(".avail-row");
        row.classList.toggle("is-off", !checkbox.checked);
        row.querySelectorAll(".avail-input").forEach(function (input) {
          input.disabled = !checkbox.checked;
        });
      });
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const errorBox = form.querySelector("#availability-error");
      if (errorBox) errorBox.hidden = true;
      const weekly = [];
      let firstError = null;
      AV.DAYS.forEach(function (day) {
        const enabled = form.querySelector('[name="enabled_' + day + '"]').checked;
        const start = form.querySelector('[name="start_' + day + '"]').value;
        const end = form.querySelector('[name="end_' + day + '"]').value;
        if (enabled && (!start || !end)) {
          firstError = firstError || ("Add opening and closing times for " + AV.DAY_LABELS[day] + ".");
        }
        if (enabled && start && end && AV.timeToMinutes(end) <= AV.timeToMinutes(start)) {
          firstError = firstError || (AV.DAY_LABELS[day] + ": closing time must be after opening time.");
        }
        weekly.push({ day: day, enabled: enabled, start: start || "09:00", end: end || "17:00" });
      });
      const methods = Array.from(form.querySelectorAll('[name="service_methods"]:checked')).map(function (el) { return el.value; });
      if (!methods.length) firstError = firstError || "Select at least one supported service method.";
      if (firstError) {
        if (errorBox) { errorBox.hidden = false; errorBox.textContent = firstError; }
        return;
      }
      try {
        AV.updateAvailability(ownerId, ownerType, {
          weekly: weekly,
          service_methods: methods,
          slot_duration: Number(form.querySelector('[name="slot_duration"]').value),
          capacity_per_slot: Number(form.querySelector('[name="capacity_per_slot"]').value),
          timezone: form.querySelector('[name="timezone"]').value
        });
        ui.toast({ type: "success", title: "Availability saved", message: "New requests will be validated against this schedule." });
        if (o.onSaved) o.onSaved();
      } catch (error) {
        if (errorBox) { errorBox.hidden = false; errorBox.textContent = error.message; }
        ui.toast({ type: "error", title: "Could not save availability", message: error.message });
      }
    });
  }

  ISHARA.features.availabilityForm = { render: render, bind: bind };
})();
