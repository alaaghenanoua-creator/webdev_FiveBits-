/* ============================================================
   ISHARA — Shared feature helpers
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;

  ISHARA.features = ISHARA.features || {};
  ISHARA.features.common = {};

  function user(id) { return ISHARA.services.user.getById(id); }
  function customer(id) { return ISHARA.services.profile.getCustomer(id); }
  function provider(id) { return ISHARA.services.profile.getProvider(id); }
  function interpreter(id) { return ISHARA.services.profile.getInterpreter(id); }
  function course(id) { return ISHARA.services.course.getCourseById(id); }

  function userName(id) {
    const u = user(id);
    return u ? u.full_name : "Unknown";
  }

  function orgName(id) {
    const p = provider(id);
    return p ? p.organization_name : "Organization";
  }

  function methodLabel(method) {
    if (method === "remote") return "Remote (online)";
    if (method === "on-site") return "On-site";
    return method || "—";
  }

  function genderLabel(value) {
    return {
      no_preference: "No preference",
      female: "Female interpreter",
      male: "Male interpreter",
      non_binary: "Non-binary interpreter"
    }[value] || "No preference";
  }

  function requestTypeMeta(type) {
    return {
      interpreter: { label: "Interpreter request", icon: "hand", cls: "" },
      service: { label: "Service request", icon: "building", cls: "peach" },
      course: { label: "Course enrollment", icon: "book-open", cls: "green" }
    }[type] || { label: "Request", icon: "inbox", cls: "" };
  }

  function decisionReason(type, record) {
    if (!record) return null;
    if (record.cancellation_reason) return record.cancellation_reason;
    if (type === "course") return record.decision_reason;
    return record.decision && record.decision.reason ? record.decision.reason : null;
  }

  function requestDetailHtml(type, record) {
    if (!record) return "<p>Request not found.</p>";
    const rows = [];
    if (type === "interpreter") {
      const cust = user(record.cust_id);
      const inter = user(record.inter_id);
      rows.push({ label: "Request ID", value: "#" + record.request_id.toUpperCase() });
      rows.push({ label: "Status", html: ui.badge(record.status) });
      rows.push({ label: "Customer", value: cust ? cust.full_name + " (" + record.cust_id + ")" : record.cust_id });
      rows.push({ label: "Interpreter", value: inter ? inter.full_name + " (" + record.inter_id + ")" : record.inter_id });
      rows.push({ label: "Appointment", value: U.fmtDateTime(record.appointment_datetime) });
      rows.push({ label: "Expected duration", value: U.durationLabel(record.expected_duration) });
      rows.push({ label: "Service method", value: methodLabel(record.service_method) });
      if (record.service_method === "on-site") rows.push({ label: "Location", value: record.location || "—" });
      if (record.service_method === "remote") rows.push({ label: "Online platform", value: record.online_platform || "—" });
      rows.push({ label: "Purpose", value: record.purpose || "—" });
      rows.push({
        label: "Preferences",
        value: record.preferences ? genderLabel(record.preferences.gender_preference) : "—"
      });
      rows.push({ label: "Additional information", value: record.additional_info || "—" });
      rows.push({ label: "Created", value: U.fmtDateTime(record.created_at) });
      if (record.decision && record.decision.date) rows.push({ label: "Decision date", value: U.fmtDate(record.decision.date) });
      if (record.decision && record.decision.reason) rows.push({ label: "Decision reason", value: record.decision.reason });
      if (record.cancellation_reason) rows.push({ label: "Cancellation reason", value: record.cancellation_reason });
      if (record.cancelled_at) rows.push({ label: "Cancelled on", value: U.fmtDateTime(record.cancelled_at) });
      if (record.completed_at) rows.push({ label: "Completed on", value: U.fmtDateTime(record.completed_at) });
    } else if (type === "service") {
      const cust = user(record.cust_id);
      rows.push({ label: "Request ID", value: "#" + record.request_id.toUpperCase() });
      rows.push({ label: "Status", html: ui.badge(record.status) });
      rows.push({ label: "Customer", value: cust ? cust.full_name + " (" + record.cust_id + ")" : record.cust_id });
      rows.push({ label: "Service provider", value: orgName(record.serv_id) + " (" + record.serv_id + ")" });
      rows.push({ label: "Requested date & time", value: U.fmtDateTime(record.requested_datetime) });
      rows.push({ label: "Service method", value: methodLabel(record.service_method) });
      rows.push({ label: "Additional information", value: record.additional_info || "—" });
      rows.push({ label: "Created", value: U.fmtDateTime(record.created_at) });
      if (record.decision && record.decision.date) rows.push({ label: "Decision date", value: U.fmtDate(record.decision.date) });
      if (record.decision && record.decision.reason) rows.push({ label: "Decision reason", value: record.decision.reason });
      if (record.cancellation_reason) rows.push({ label: "Cancellation reason", value: record.cancellation_reason });
      if (record.cancelled_at) rows.push({ label: "Cancelled on", value: U.fmtDateTime(record.cancelled_at) });
      if (record.completed_at) rows.push({ label: "Completed on", value: U.fmtDateTime(record.completed_at) });
    } else if (type === "course") {
      const c = course(record.course_id);
      const cust = user(record.cust_id);
      const teacher = c ? user(c.creator_user_id) : null;
      rows.push({ label: "Request ID", value: "#" + record.request_id.toUpperCase() });
      rows.push({ label: "Status", html: ui.badge(record.status) });
      rows.push({ label: "Student", value: cust ? cust.full_name + " (" + record.cust_id + ")" : record.cust_id });
      if (c) {
        rows.push({ label: "Course", value: c.title });
        rows.push({ label: "Instructor", value: teacher ? teacher.full_name : c.creator_user_id });
        rows.push({ label: "Course start", value: U.fmtDateTime(c.start_datetime) });
        rows.push({ label: "Duration", value: U.durationLabel(c.duration) });
        rows.push({
          label: "Price",
          value: c.course_type === "paid" ? U.money(c.price, c.currency) : "Free"
        });
      }
      rows.push({ label: "Requested on", value: U.fmtDateTime(record.created_at) });
      if (record.additional_info) rows.push({ label: "Student note", value: record.additional_info });
      if (record.decision_date) rows.push({ label: "Decision date", value: U.fmtDate(record.decision_date) });
      if (record.decision_reason) rows.push({ label: "Decision reason", value: record.decision_reason });
      if (record.cancellation_reason) rows.push({ label: "Cancellation reason", value: record.cancellation_reason });
      if (record.cancelled_at) rows.push({ label: "Cancelled on", value: U.fmtDateTime(record.cancelled_at) });
    }
    return ui.detailList(rows);
  }

  function openRequestDetail(type, record) {
    const meta = requestTypeMeta(type);
    ui.openModal({
      title: meta.label + " details",
      kicker: "#" + String(record.request_id || "").toUpperCase(),
      size: "md",
      body: requestDetailHtml(type, record),
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Close</button>'
    });
  }

  function openInfoModal(options) {
    const o = options || {};
    ui.openModal({
      title: o.title || "Information",
      kicker: o.kicker,
      icon: o.icon,
      size: o.size || "md",
      body: o.body,
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Close</button>'
    });
  }

  function bindImageUpload(input, hiddenInput, previewEl) {
    if (!input) return;
    input.addEventListener("change", function () {
      const file = input.files && input.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) {
        ui.toast({ type: "error", title: "Invalid image", message: "Choose a PNG, JPG or WebP image." });
        input.value = "";
        return;
      }
      if (file.size > 4 * 1024 * 1024) {
        ui.toast({ type: "error", title: "Image too large", message: "Choose an image smaller than 4 MB." });
        input.value = "";
        return;
      }
      const reader = new FileReader();
      reader.onload = function () {
        const img = new Image();
        img.onload = function () {
          const canvas = document.createElement("canvas");
          const size = 320;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          const side = Math.min(img.width, img.height);
          ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.86);
          if (hiddenInput) hiddenInput.value = dataUrl;
          if (previewEl) previewEl.innerHTML = '<img class="avatar avatar-56" src="' + dataUrl + '" alt="Profile preview">';
          ui.toast({ type: "success", title: "Image ready", message: "Save the form to keep the new profile picture." });
        };
        img.onerror = function () {
          ui.toast({ type: "error", title: "Could not read image", message: "Try a different file." });
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  ISHARA.features.common = {
    user: user,
    customer: customer,
    provider: provider,
    interpreter: interpreter,
    course: course,
    userName: userName,
    orgName: orgName,
    methodLabel: methodLabel,
    genderLabel: genderLabel,
    requestTypeMeta: requestTypeMeta,
    decisionReason: decisionReason,
    requestDetailHtml: requestDetailHtml,
    openRequestDetail: openRequestDetail,
    openInfoModal: openInfoModal,
    bindImageUpload: bindImageUpload
  };
})();
