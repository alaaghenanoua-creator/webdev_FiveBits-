/* ============================================================
   ISHARA — Service provider pages
   Service requests, service catalogue, availability and the
   organization profile.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const C = ISHARA.features.common;
  const REQ = ISHARA.services.request;
  const AV = ISHARA.services.availability;
  const PROFILE = ISHARA.services.profile;

  ISHARA.features.providerPages = {};

  function esc(v) { return U.escapeHtml(v); }

  function customerProfileLink(request, name) {
    const href = "../../customer-profile.html?id=" + encodeURIComponent(request.cust_id) +
      "&type=service&request=" + encodeURIComponent(request.request_id);
    return '<a class="customer-profile-link" href="' + esc(href) + '">' + esc(name) + '</a>';
  }

  function metaItem(iconName, label, value) {
    return '<div class="meta-item">' + icon(iconName, 14) +
      '<span>' + esc(label) + ': <strong>' + esc(value == null ? "—" : value) + '</strong></span></div>';
  }

  function serviceRequests(ctx) {
    const state = { status: "pending", q: "" };

    function all() { return REQ.getServiceRequests({ servId: ctx.user.user_id }); }
    function filtered() {
      return all().filter(function (r) {
        if (state.status !== "all" && r.status !== state.status) return false;
        if (state.q) {
          const customer = C.user(r.cust_id);
          const haystack = [customer ? customer.full_name : "", r.cust_id, r.additional_info, r.request_id].join(" ").toLowerCase();
          if (haystack.indexOf(state.q.toLowerCase()) === -1) return false;
        }
        return true;
      });
    }

    function card(request) {
      const customer = C.user(request.cust_id);
      const canComplete = request.status === "accepted" && new Date(request.requested_datetime).getTime() <= Date.now();
      return '<article class="request-card">' +
        '<div class="request-card-head">' +
          ui.avatar(customer, 36) +
          '<div class="grow"><div class="request-card-title">' + customerProfileLink(request, customer ? customer.full_name : "Customer") + '</div>' +
            '<div class="request-card-sub">Customer ID ' + esc(request.cust_id) + ' · #' + esc(String(request.request_id).toUpperCase()) + '</div></div>' +
          ui.badge(request.status) +
        '</div>' +
        '<div class="request-card-meta">' +
          metaItem("calendar", "Requested", U.fmtDateTime(request.requested_datetime)) +
          metaItem("video", "Service method", C.methodLabel(request.service_method)) +
          metaItem("building", "Organization", C.orgName(request.serv_id)) +
          metaItem("file-text", "Received", U.fmtDate(request.created_at)) +
        '</div>' +
        (request.additional_info ? '<div class="request-card-reason neutral"><strong>Additional information:</strong> ' + esc(request.additional_info) + '</div>' : "") +
        (request.decision && request.decision.reason ? '<div class="request-card-reason"><strong>Decision reason:</strong> ' + esc(request.decision.reason) + '</div>' : "") +
        (request.completed_at ? '<div class="request-card-reason neutral">Completed on ' + U.fmtDateTime(request.completed_at) + '.</div>' : "") +
        '<div class="request-card-footer">' +
          '<button type="button" class="btn btn-sm btn-outline" data-service-detail="' + esc(request.request_id) + '">View details</button>' +
          (request.status === "pending"
            ? '<button type="button" class="btn btn-sm btn-success" data-accept-service="' + esc(request.request_id) + '">Accept</button>' +
              '<button type="button" class="btn btn-sm btn-danger" data-reject-service="' + esc(request.request_id) + '">Reject</button>' : "") +
          (canComplete ? '<button type="button" class="btn btn-sm btn-secondary" data-complete-service="' + esc(request.request_id) + '">Mark completed</button>' : "") +
        '</div>' +
      '</article>';
    }

    function listHtml() {
      const items = filtered();
      if (!items.length) {
        return ui.emptyState({
          icon: "inbox",
          title: state.status === "pending" ? "No pending service requests" : "No requests here",
          message: state.status === "pending"
            ? "New service requests addressed to your organization will appear here."
            : "Try another status filter.",
          action: state.status === "pending" ? null : { label: "Show all", attrs: 'data-service-all' }
        });
      }
      return '<div class="request-grid">' + items.map(card).join("") + '</div>';
    }

    function render() {
      const items = all();
      const counts = {
        all: items.length,
        pending: items.filter(function (r) { return r.status === "pending"; }).length,
        accepted: items.filter(function (r) { return r.status === "accepted"; }).length,
        rejected: items.filter(function (r) { return r.status === "rejected"; }).length,
        completed: items.filter(function (r) { return r.status === "completed"; }).length,
        cancelled: items.filter(function (r) { return r.status === "cancelled"; }).length
      };
      return ui.pageHeader({
        eyebrow: "Organization dashboard",
        title: "Service Requests",
        description: "Review customer service requests. Accepting checks the requested time against your published availability.",
        actions: '<a class="btn btn-secondary" href="#availability">' + icon("calendar", 16) + ' Availability</a>'
      }) +
      '<div class="tabs" role="tablist">' +
        [{ value: "pending", label: "Pending" }, { value: "accepted", label: "Accepted" },
         { value: "rejected", label: "Rejected" }, { value: "completed", label: "Completed" },
         { value: "cancelled", label: "Cancelled" }, { value: "all", label: "All" }].map(function (tab) {
          const active = state.status === tab.value;
          return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" aria-selected="' + active +
            '" data-service-status="' + tab.value + '">' + tab.label + '<span class="tab-count">' + counts[tab.value] + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="toolbar"><div class="toolbar-group">' +
        '<label class="search">' + icon("search", 16) +
          '<input type="search" id="service-search" value="' + esc(state.q) + '" placeholder="Search customer or request" aria-label="Search service requests">' +
        '</label>' +
      '</div></div>' +
      '<div id="service-list">' + listHtml() + '</div>';
    }

    function mount(root) {
      root.querySelectorAll("[data-service-status]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          state.status = tab.getAttribute("data-service-status");
          ctx.refresh();
        });
      });
      const search = root.querySelector("#service-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const list = root.querySelector("#service-list");
        if (list) list.innerHTML = listHtml();
      }, 120));

      root.addEventListener("click", async function (event) {
        if (event.target.closest("[data-service-all]")) { state.status = "all"; ctx.refresh(); return; }
        const detail = event.target.closest("[data-service-detail]");
        if (detail) {
          C.openRequestDetail("service", REQ.getServiceRequest(detail.getAttribute("data-service-detail")));
          return;
        }
        const accept = event.target.closest("[data-accept-service]");
        if (accept) {
          const id = accept.getAttribute("data-accept-service");
          const request = REQ.getServiceRequest(id);
          const customer = C.user(request.cust_id);
          const ok = await ui.confirm({
            title: "Accept this service request?",
            message: '<p>Confirm a service appointment for <strong>' + esc(customer ? customer.full_name : "the customer") + '</strong>.</p>',
            details: ui.detailList([
              { label: "Requested", value: U.fmtDateTime(request.requested_datetime) },
              { label: "Service method", value: C.methodLabel(request.service_method) },
              { label: "Additional information", value: request.additional_info || "—" }
            ]),
            confirmLabel: "Accept request",
            cancelLabel: "Not now",
            tone: "success"
          });
          if (!ok) return;
          try {
AV.validateProviderSlot(
    ctx.user.user_id,
    request.requested_datetime
);

await updateServiceRequest(id, {
    status: "accepted",
    decision: {
        decision: "accepted",
        date: new Date().toISOString(),
        reason: null,
        by: ctx.user.user_id
    }
});

REQ.respondServiceRequest(
    id,
    "accepted",
    null,
    ctx.user.user_id
);
            ui.toast({ type: "success", title: "Service request accepted", message: "The customer can see the confirmation." });
            ctx.refresh();
          } catch (error) {
            const summary = AV.getWorkingSummary(ctx.user.user_id, "provider");
            ui.toast({ type: "error", title: "Could not accept request", message: error.message });
            C.openInfoModal({
              title: "The requested time is outside your availability",
              icon: "clock",
              body: '<p>' + esc(error.message) + '</p>' +
                (summary ? '<div class="form-note mt-3">Current working hours: ' + esc(summary.hours) + '</div>' : "") +
                '<p class="small muted mt-3">Ask the customer to choose another time, or reject the request with a reason.</p>'
            });
          }
          return;
        }
        const reject = event.target.closest("[data-reject-service]");
        if (reject) {
          const id = reject.getAttribute("data-reject-service");
          const result = await ui.decision({
            title: "Reject this service request?",
            message: '<p>The customer will see that the request was declined. A reason is required.</p>',
            requireReason: true,
            confirmLabel: "Reject request",
            cancelLabel: "Keep request",
            tone: "danger",
            kicker: "Service request"
          });
          if (!result.confirmed) return;
          try {
          await updateServiceRequest(id, {
    status: "rejected",
    decision: {
        decision: "rejected",
        date: new Date().toISOString(),
        reason: result.reason,
        by: ctx.user.user_id
    }
});

REQ.respondServiceRequest(
    id,
    "rejected",
    result.reason,
    ctx.user.user_id
);
            ui.toast({ type: "success", title: "Request rejected", message: "The customer was notified with your reason." });
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not reject request", message: error.message });
          }
          return;
        }
        const complete = event.target.closest("[data-complete-service]");
        if (complete) {
          const id = complete.getAttribute("data-complete-service");
          const request = REQ.getServiceRequest(id);
          const customer = C.user(request.cust_id);
          const ok = await ui.confirm({
            title: "Mark this service appointment as completed?",
            message: '<p>This will update the customer\'s request and your completed count for <strong>' + esc(customer ? customer.full_name : "this customer") + '</strong>.</p>',
            confirmLabel: "Mark completed",
            cancelLabel: "Cancel",
            tone: "success"
          });
          if (!ok) return;
          try {
          await updateServiceRequest(id, {
    status: "completed",
    completed_at: new Date().toISOString()
});

REQ.markServiceRequestCompleted(id, ctx.user.user_id);
            ui.toast({ type: "success", title: "Service completed", message: "The customer was notified." });
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not complete service", message: error.message });
          }
        }
      });
    }

    return { title: "Service Requests", render: render, mount: mount };
  }

  function openServiceModal(ctx, service) {
    const editing = !!service;
    const body = '<form id="service-form" class="form" novalidate>' +
      '<div class="form-grid">' +
        ui.field({ label: "Service name", name: "name", type: "text", required: true, full: true, value: service ? service.name : "", placeholder: "e.g. On-site interpretation support" }) +
        ui.field({ label: "Description", name: "description", type: "textarea", required: true, full: true, rows: 3, value: service ? service.description : "", placeholder: "What does this service include?" }) +
        '<div class="field field-full"><span class="field-label">Service methods<span class="req" aria-hidden="true">*</span></span>' +
          ui.checkboxGroup({
            name: "methods",
            values: service ? service.methods : ["on-site"],
            options: [
              { value: "remote", label: "Remote (online)" },
              { value: "on-site", label: "On-site" }
            ]
          }) + '</div>' +
        ui.field({ label: "Duration", name: "duration_minutes", type: "select", required: true, options: [30, 45, 60, 90, 120, 180, 240].map(function (v) { return { value: v, label: U.durationLabel(v) }; }), value: service ? service.duration_minutes : 60 }) +
        ui.field({ label: "Price (optional)", name: "price", type: "number", min: 0, step: 1, value: service && service.price != null ? service.price : "", help: "Leave blank if the service has no fixed price." }) +
      '</div>' +
    '</form>';
    ui.openModal({
      title: editing ? "Edit service" : "Add a service",
      kicker: "Organization services",
      size: "md",
      body: body,
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Cancel</button>' +
        '<button type="submit" form="service-form" class="btn btn-primary" id="service-submit">' + (editing ? "Save service" : "Add service") + '</button>',
      onMount: function (root, close) {
        const form = root.querySelector("#service-form");
        const submit = root.querySelector("#service-submit");
        form.addEventListener("submit", async function (event) {
          event.preventDefault();
          const values = ui.serialize(form);
          const result = ISHARA.validate(values, {
            name: [ISHARA.validators.required("Add a service name."), ISHARA.validators.minLength(3)],
            description: [ISHARA.validators.required("Describe the service."), ISHARA.validators.minLength(10)]
          });
          if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
          const methods = Array.from(form.querySelectorAll('[name="methods"]:checked')).map(function (el) { return el.value; });
          if (!methods.length) {
            ui.toast({ type: "error", title: "Choose a service method", message: "Select at least one service method." });
            return;
          }
          submit.disabled = true;
          try {
            PROFILE.updateProviderService(ctx.user.user_id, service ? service.service_id : null, {
              name: values.name,
              description: values.description,
              methods: methods,
              duration_minutes: Number(values.duration_minutes),
              price: values.price === "" ? null : Number(values.price),
              currency: "DZD"
            });
            ui.toast({ type: "success", title: editing ? "Service updated" : "Service added", message: "Your public service catalogue is up to date." });
            close();
            ctx.refresh();
          } catch (error) {
            submit.disabled = false;
            ui.toast({ type: "error", title: "Could not save service", message: error.message });
          }
        });
      }
    });
  }

  function myServices(ctx) {
    function render() {
      const provider = PROFILE.getProvider(ctx.user.user_id);
      const services = (provider && provider.services) || [];
      const cards = services.map(function (service) {
        return '<article class="request-card">' +
          '<div class="request-card-head">' +
            '<span class="request-row-icon peach">' + icon("briefcase", 18) + '</span>' +
            '<div class="grow"><div class="request-card-title">' + esc(service.name) + '</div>' +
              '<div class="request-card-sub">' + esc(service.service_id.toUpperCase()) + '</div></div>' +
          '</div>' +
          '<p class="small muted" style="line-height:1.55">' + esc(service.description) + '</p>' +
          '<div class="request-card-meta">' +
            '<div class="meta-item">' + icon("clock", 14) + '<span>Duration: <strong>' + esc(U.durationLabel(service.duration_minutes)) + '</strong></span></div>' +
            '<div class="meta-item">' + icon("wallet", 14) + '<span>Price: <strong>' + (service.price != null ? esc(U.money(service.price, service.currency)) : "On request") + '</strong></span></div>' +
          '</div>' +
          '<div class="row wrap row-2">' + service.methods.map(function (method) { return '<span class="tag">' + esc(C.methodLabel(method)) + '</span>'; }).join("") + '</div>' +
          '<div class="request-card-footer">' +
            '<button type="button" class="btn btn-sm btn-outline" data-edit-service="' + esc(service.service_id) + '">Edit service</button>' +
          '</div>' +
        '</article>';
      }).join("");

      return ui.pageHeader({
        eyebrow: "Organization dashboard",
        title: "My Services",
        description: "Manage the services your organization offers. These appear on your public profile after verification.",
        actions: '<button type="button" class="btn btn-primary" data-add-service>' + icon("plus", 16) + ' Add service</button>'
      }) +
      (services.length
        ? '<div class="request-grid">' + cards + '</div>'
        : ui.emptyState({
            icon: "briefcase",
            title: "No services yet",
            message: "Add the services your organization provides so customers can understand what you offer.",
            action: { label: "Add your first service", attrs: 'data-add-service' }
          })) +
      '<div class="mt-4">' + ui.card({
        title: "How services are used",
        body: '<p class="small muted">Your service catalogue is descriptive. Customers choose a service method (remote or on-site) that your organization supports, and the actual appointment time is validated against your availability.</p>'
      }) + '</div>';
    }

    function mount(root) {
      root.addEventListener("click", function (event) {
        if (event.target.closest("[data-add-service]")) { openServiceModal(ctx, null); return; }
        const edit = event.target.closest("[data-edit-service]");
        if (edit) {
          const providerNow = PROFILE.getProvider(ctx.user.user_id);
          const service = (providerNow.services || []).find(function (s) { return s.service_id === edit.getAttribute("data-edit-service"); });
          if (service) openServiceModal(ctx, service);
        }
      });
    }

    return { title: "My Services", render: render, mount: mount };
  }

  function availability(ctx) {
    const ownerId = ctx.user.user_id;
    const ownerType = "provider";

    function render() {
      const summary = AV.getWorkingSummary(ownerId, ownerType);
      const slots = AV.getOpenSlots(ownerId, ownerType, { days: 10, limit: 6 });
      return ui.pageHeader({
        eyebrow: "Organization dashboard",
        title: "Availability",
        description: "Set working days, hours and supported service methods. Customer requests are validated against this schedule.",
        actions: '<a class="btn btn-secondary" href="#service-requests">' + icon("inbox", 16) + ' Service requests</a>'
      }) +
      '<div class="two-col">' +
        ui.card({
          title: "Weekly schedule",
          subtitle: "Customers can only request times inside these hours.",
          body: ISHARA.features.availabilityForm.render(ownerId, ownerType)
        }) +
        '<div class="stack stack-4">' +
          ui.card({
            title: "Current availability",
            actions: '<span class="badge badge-' + (summary ? "verified" : "neutral") + '">' + (summary ? "Published" : "Not published") + '</span>',
            body: summary
              ? '<div class="avail-summary">' +
                  '<div class="avail-summary-item"><strong>' + summary.enabled_days + '</strong>working days</div>' +
                  '<div class="avail-summary-item"><strong>' + esc(U.durationLabel(summary.slot_duration)) + '</strong>slot length</div>' +
                  '<div class="avail-summary-item"><strong>' + summary.capacity_per_slot + '</strong>per slot</div>' +
                  '<div class="avail-summary-item"><strong>' + esc(summary.timezone) + '</strong>time zone</div>' +
                '</div>' +
                '<div class="mt-4">' + ui.detailList([
                  { label: "Working hours", value: summary.hours },
                  { label: "Methods", value: summary.methods.map(C.methodLabel).join(", ") }
                ]) + '</div>'
              : '<p class="small muted">No availability published yet. Add your working days to start accepting requests.</p>'
          }) +
          ui.card({
            title: "Next open slots",
            subtitle: "Preview of the next bookable times.",
            body: slots.length
              ? '<div class="chips">' + slots.map(function (slot) { return '<span class="chip">' + esc(U.fmtDateTime(slot)) + '</span>'; }).join("") + '</div>'
              : '<p class="small muted">No open slots in the next 10 days. Adjust the schedule to create availability.</p>'
          }) +
          ui.banner({
            tone: "info",
            icon: "info",
            title: "How validation works",
            message: "When a customer submits or you accept a service request, the requested time is checked against working days, opening hours and slot capacity. Requests outside availability cannot be accepted.",
            dismissible: false
          }) +
        '</div>' +
      '</div>';
    }

    function mount(root) {
      const form = root.querySelector("#availability-form");
      ISHARA.features.availabilityForm.bind(form, ownerId, ownerType, { onSaved: function () { ctx.refresh(); } });
    }

    return { title: "Availability", render: render, mount: mount };
  }

  function orgProfile(ctx) {
    function render() {
      const provider = PROFILE.getProvider(ctx.user.user_id);
      const picture = provider.profile_picture;
      const summaryLocation = provider.location && provider.location.city || "";
      return ui.pageHeader({
        eyebrow: "Organization dashboard",
        title: "Organization Profile",
        description: "This information appears on your public service-provider profile after verification."
      }) +
      '<div class="org-profile-layout">' +
        '<div class="org-profile-workspace">' +
          '<form id="org-profile-form" class="form org-profile-form" novalidate>' +
            '<input type="hidden" name="profile_picture" value="' + esc(picture || "") + '">' +
            '<section class="card">' +
              '<div class="card-header"><div><h2 class="card-title">Organization information</h2><p class="card-sub">Update the details customers see on your profile.</p></div></div>' +
              '<div class="form-grid">' +
                ui.field({ label: "Organization name", name: "organization_name", type: "text", required: true, value: provider.organization_name }) +
                ui.field({
                  label: "Service type", name: "service_type", type: "select", required: true, value: provider.service_type,
                  options: [
                    { value: "Accessibility services", label: "Accessibility services" },
                    { value: "Sign language training", label: "Sign language training" },
                    { value: "Interpretation agency", label: "Interpretation agency" },
                    { value: "Community organization", label: "Community organization" },
                    { value: "Other", label: "Other" }
                  ]
                }) +
                ui.field({ label: "Dashboard operator", name: "operator_name", type: "text", required: true, value: provider.operator_name, help: "The person managing this dashboard." }) +
                ui.field({ label: "Website", name: "website", type: "url", value: provider.website || "", placeholder: "https://example.org" }) +
                ui.field({ label: "City", name: "city", type: "text", required: true, value: provider.location.city }) +
                ui.field({ label: "Address", name: "address", type: "text", full: true, value: provider.location.address || "" }) +
                ui.field({ label: "Description", name: "description", type: "textarea", full: true, rows: 4, value: provider.description }) +
                '<div class="field field-full"><span class="field-label">Profile picture</span>' +
                  '<input type="file" id="org-picture-input" accept="image/*" class="input">' +
                  '<p class="help-text">PNG, JPG or WebP. Images are resized to a square preview and stored only in this browser during the prototype.</p>' +
                '</div>' +
                '<div class="field field-full"><span class="field-label">Organization certificate</span>' +
                  '<div class="form-note">Certificate reference on file: <strong>' + esc(provider.organization_certificate_reference) + '</strong>. Private documents are not exposed on public pages.</div>' +
                '</div>' +
              '</div>' +
              '<div class="form-actions mt-4"><button type="submit" class="btn btn-primary">' + icon("check", 16) + ' Save organization profile</button></div>' +
            '</section>' +
          '</form>' +
        '</div>' +
        '<aside class="org-profile-sidebar">' +
          '<section class="card org-profile-summary">' +
            '<div class="org-profile-kicker">Your organization</div>' +
            '<div class="org-profile-summary-head">' +
              '<div id="org-avatar-preview">' + ui.avatar(provider, 56) + '</div>' +
              '<div class="org-profile-summary-name"><h2>' + esc(provider.organization_name) + '</h2>' +
                '<p>' + esc(provider.service_type) + (summaryLocation ? ' · ' + esc(summaryLocation) : '') + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="org-profile-detail-list">' +
              '<div class="org-profile-detail-row"><span>Services</span><strong>' + (provider.services || []).length + '</strong></div>' +
              '<div class="org-profile-detail-row"><span>Team size</span><strong>' + esc(provider.team_size || "—") + '</strong></div>' +
              '<div class="org-profile-detail-row"><span>Dashboard operator</span><strong>' + esc(provider.operator_name || "—") + '</strong></div>' +
              (provider.website ? '<div class="org-profile-detail-row"><span>Website</span><strong>' + esc(provider.website) + '</strong></div>' : '') +
            '</div>' +
            '<div class="org-profile-verification">' + ui.badge(provider.verification_status) + '</div>' +
            (provider.verification_status !== "approved"
              ? '<div class="mt-4">' + ui.banner({
                  tone: "warning",
                  icon: "shield",
                  title: "Public profile not visible yet",
                  message: provider.verification_status === "pending"
                    ? "Your organization documents are waiting for admin verification. The public service-provider profile stays hidden until approval."
                    : "Your organization verification was rejected. Contact support to resolve the issue.",
                  dismissible: false
                }) + '</div>' : '') +
          '</section>' +
        '</aside>' +
      '</div>';
    }

    function mount(root) {
      const form = root.querySelector("#org-profile-form");
      const hidden = form.querySelector('[name="profile_picture"]');
      const preview = root.querySelector("#org-avatar-preview");
      C.bindImageUpload(root.querySelector("#org-picture-input"), hidden, preview);

      form.addEventListener("submit", async function (event) {
        event.preventDefault();
        const values = ui.serialize(form);
        const result = ISHARA.validate(values, {
          organization_name: [ISHARA.validators.required("Add the organization name."), ISHARA.validators.minLength(2)],
          service_type: [ISHARA.validators.required("Choose a service type.")],
          operator_name: [ISHARA.validators.required("Add the operator name.")],
          city: [ISHARA.validators.required("Add the city.")],
          website: [ISHARA.validators.url()]
        });
        if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
        try {
          await saveDashboardProfile(ctx.user.user_id, "service_provider", {
            organization_name: values.organization_name,
            service_type: values.service_type,
            operator_name: values.operator_name,
            description: values.description,
            website: values.website,
            location: { city: values.city, country: provider.location.country, address: values.address },
            profile_picture: values.profile_picture || null
          });
          ui.toast({ type: "success", title: "Organization profile saved", message: "Your changes are stored." });
          ctx.refresh();
        } catch (error) {
          ui.toast({ type: "error", title: "Could not save profile", message: error.message });
        }
      });
    }

    return { title: "Organization Profile", render: render, mount: mount };
  }

  ISHARA.features.providerPages = {
    serviceRequests: serviceRequests,
    myServices: myServices,
    availability: availability,
    orgProfile: orgProfile
  };
})();
