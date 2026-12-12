/* ============================================================
   ISHARA — Request pages
   Customer requests, interpreter incoming requests and
   appointments. All lists are rendered from the shared data store.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const C = ISHARA.features.common;
  const REQ = ISHARA.services.request;

  ISHARA.features.requestPages = {};

  function esc(v) { return U.escapeHtml(v); }

  function customerProfileLink(request, name, type) {
    const href = "../../customer-profile.html?id=" + encodeURIComponent(request.cust_id) +
      "&type=" + encodeURIComponent(type) + "&request=" + encodeURIComponent(request.request_id);
    return '<a class="customer-profile-link" href="' + esc(href) + '">' + esc(name) + '</a>';
  }

  function metaItem(iconName, label, value) {
    return '<div class="meta-item">' + icon(iconName, 14) +
      '<span>' + esc(label) + ': <strong>' + esc(value == null ? "—" : value) + '</strong></span></div>';
  }

  function searchMatch(item, query) {
    if (!query) return true;
    const haystack = [
      item.title, item.subtitle, item.id, item.status,
      item.customer_name, item.other_name,
      item.record.purpose, item.record.additional_info, item.record.decision_reason
    ].join(" ").toLowerCase();
    return haystack.indexOf(query.toLowerCase()) !== -1;
  }

  function requestCard(item, ctx) {
    const meta = C.requestTypeMeta(item.type);
    const eligibility = REQ.canCancelUnified(item.type, item.record);
    const reason = C.decisionReason(item.type, item.record);
    const cancelledNote = !eligibility.allowed &&
      (item.status === "pending" || item.status === "accepted") &&
      new Date(item.datetime).getTime() <= Date.now();
    let metaHtml = "";
    if (item.type === "interpreter") {
      metaHtml = metaItem("calendar", "Appointment", U.fmtDateTime(item.datetime)) +
        metaItem("clock", "Duration", U.durationLabel(item.record.expected_duration)) +
        metaItem("video", "Method", C.methodLabel(item.record.service_method)) +
        metaItem("user", "Interpreter", item.other_name);
    } else if (item.type === "service") {
      metaHtml = metaItem("calendar", "Requested", U.fmtDateTime(item.datetime)) +
        metaItem("building", "Provider", item.other_name) +
        metaItem("video", "Method", C.methodLabel(item.record.service_method)) +
        metaItem("file-text", "Requested on", U.fmtDate(item.created_at));
    } else {
      const course = item.course;
      metaHtml = metaItem("calendar", "Course start", U.fmtDateTime(item.datetime)) +
        metaItem("user", "Instructor", item.other_name) +
        metaItem("book-open", "Price", course ? (course.course_type === "paid" ? U.money(course.price, course.currency) : "Free") : "—") +
        metaItem("file-text", "Requested on", U.fmtDate(item.created_at));
    }
    return '<article class="request-card">' +
      '<div class="request-card-head">' +
        '<span class="request-row-icon ' + meta.cls + '">' + icon(meta.icon, 18) + '</span>' +
        '<div class="grow"><div class="request-card-title">' + esc(item.title) + '</div>' +
          '<div class="request-card-sub">' + esc(item.subtitle) + ' · #' + esc(String(item.id).toUpperCase()) + '</div></div>' +
        ui.badge(item.status) +
      '</div>' +
      '<div class="request-card-meta">' + metaHtml + '</div>' +
      (reason ? '<div class="request-card-reason"><strong>' +
        (item.status === "rejected" ? "Reason: " : "Note: ") + '</strong>' + esc(reason) + '</div>' : "") +
      (cancelledNote ? '<div class="request-card-reason neutral">The appointment time has passed, so cancellation is no longer available.</div>' : "") +
      '<div class="request-card-footer">' +
        '<button type="button" class="btn btn-sm btn-outline" data-request-detail="' + item.type + '" data-request-id="' + esc(item.id) + '">View details</button>' +
        (eligibility.allowed
          ? '<button type="button" class="btn btn-sm btn-danger" data-cancel-request="' + item.type + '" data-request-id="' + esc(item.id) + '">Cancel request</button>'
          : '') +
      '</div>' +
    '</article>';
  }

  function requestListHtml(items, ctx, emptyTitle, emptyMessage) {
    if (!items.length) {
      return ui.emptyState({
        icon: "inbox",
        title: emptyTitle || "No requests found",
        message: emptyMessage || "Try a different filter or create a new request.",
        action: { label: "New request", attrs: 'data-new-request="interpreter"' }
      });
    }
    return '<div class="request-grid">' + items.map(function (item) {
      return requestCard(item, ctx);
    }).join("") + '</div>';
  }

  async function cancelFlow(ctx, type, id) {
    let record;
    if (type === "interpreter") record = REQ.getInterpreterRequest(id);
    else if (type === "service") record = REQ.getServiceRequest(id);
    else record = REQ.getCourseRequest(id);
    if (!record) return;
    const eligibility = REQ.canCancelUnified(type, record);
    if (!eligibility.allowed) {
      ui.toast({ type: "warning", title: "Cancellation unavailable", message: eligibility.reason });
      return;
    }
    const ok = await ui.confirm({
      title: "Cancel this request?",
      message: '<p>This request will be marked as <strong>cancelled</strong> and the other party will be notified. The record is kept in your history.</p>',
      confirmLabel: "Cancel request",
      cancelLabel: "Keep request",
      tone: "danger",
      kicker: "Customer request"
    });
    if (!ok) return;
    try {
      if (type === "interpreter") REQ.cancelInterpreterRequest(id, ctx.user.user_id);
      else if (type === "service") REQ.cancelServiceRequest(id, ctx.user.user_id);
      else REQ.cancelCourseRequest(id, ctx.user.user_id);
      ui.toast({ type: "success", title: "Request cancelled", message: "The request was updated and the other party was notified." });
      ctx.refresh();
    } catch (error) {
      ui.toast({ type: "error", title: "Could not cancel request", message: error.message });
    }
  }

  function customerRequests(ctx) {
    const state = { type: "all", status: "all", q: "" };

    function all() { return REQ.getAllForCustomer(ctx.user.user_id); }
    function filtered() {
      return all().filter(function (item) {
        if (state.type !== "all" && item.type !== state.type) return false;
        if (state.status !== "all" && item.status !== state.status) return false;
        return searchMatch(item, state.q);
      });
    }

    function listHtml() {
      const items = filtered();
      if (!all().length) {
        return ui.emptyState({
          icon: "inbox",
          title: "You have no requests yet",
          message: "Request an interpreter, book an accessibility service or ask to join a course.",
          action: { label: "Create your first request", attrs: 'data-new-request="interpreter"' }
        });
      }
      if (!items.length) {
        return ui.emptyState({
          icon: "search",
          title: "No requests match these filters",
          message: "Try another request type or status.",
          action: { label: "Clear filters", attrs: 'data-clear-filters' }
        });
      }
      return '<div class="request-grid">' + items.map(function (item) { return requestCard(item, ctx); }).join("") + '</div>';
    }

    function render() {
      const items = all();
      const count = function (type) {
        return type === "all" ? items.length : items.filter(function (i) { return i.type === type; }).length;
      };
      const statusOptions = [
        { value: "all", label: "All statuses" },
        { value: "pending", label: "Pending" },
        { value: "accepted", label: "Accepted" },
        { value: "rejected", label: "Rejected" },
        { value: "cancelled", label: "Cancelled" },
        { value: "completed", label: "Completed" }
      ];
      return ui.pageHeader({
        eyebrow: "Customer dashboard",
        title: "My Requests",
        description: "Track interpreter, service and course requests in one place. Cancellation is available until the appointment or course starts.",
        actions: '<button type="button" class="btn btn-primary" data-new-request="interpreter">' + icon("plus", 16) + ' New request</button>'
      }) +
      '<div class="tabs" role="tablist">' +
        [{ value: "all", label: "All", count: count("all") },
         { value: "interpreter", label: "Interpreter", count: count("interpreter") },
         { value: "service", label: "Service", count: count("service") },
         { value: "course", label: "Course", count: count("course") }].map(function (item) {
          const active = state.type === item.value;
          return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" aria-selected="' + active +
            '" data-request-type-filter="' + item.value + '">' + esc(item.label) +
            (item.count ? '<span class="tab-count">' + item.count + '</span>' : '') + '</button>';
        }).join("") +
      '</div>' +
      '<div class="toolbar">' +
        '<div class="toolbar-group">' +
          '<label class="search">' + icon("search", 16) +
            '<input type="search" id="request-search" value="' + esc(state.q) + '" placeholder="Search requests" aria-label="Search requests">' +
          '</label>' +
        '</div>' +
        '<div class="toolbar-group">' +
          ui.selectInline({ id: "request-status", name: "status", value: state.status, options: statusOptions, ariaLabel: "Filter by status" }) +
          '<span class="filter-count" id="request-count">' + filtered().length + ' of ' + items.length + '</span>' +
        '</div>' +
      '</div>' +
      '<div id="request-list">' + listHtml() + '</div>';
    }

    function mount(root) {
      root.querySelectorAll("[data-request-type-filter]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          state.type = tab.getAttribute("data-request-type-filter");
          ctx.refresh();
        });
      });
      const status = root.querySelector("#request-status");
      if (status) status.addEventListener("change", function () {
        state.status = status.value;
        ctx.refresh();
      });
      const search = root.querySelector("#request-search");
      if (search) {
        search.addEventListener("input", U.debounce(function () {
          state.q = search.value;
          const list = root.querySelector("#request-list");
          if (list) list.innerHTML = listHtml();
          const count = root.querySelector("#request-count");
          if (count) count.textContent = filtered().length + " of " + all().length;
        }, 120));
      }
      root.addEventListener("click", function (event) {
        const clear = event.target.closest("[data-clear-filters]");
        if (clear) {
          state.type = "all"; state.status = "all"; state.q = "";
          ctx.refresh();
          return;
        }
        const detail = event.target.closest("[data-request-detail]");
        if (detail) {
          const type = detail.getAttribute("data-request-detail");
          const id = detail.getAttribute("data-request-id");
          const record = type === "interpreter" ? REQ.getInterpreterRequest(id) : type === "service" ? REQ.getServiceRequest(id) : REQ.getCourseRequest(id);
          C.openRequestDetail(type, record);
          return;
        }
        const cancel = event.target.closest("[data-cancel-request]");
        if (cancel) {
          cancelFlow(ctx, cancel.getAttribute("data-cancel-request"), cancel.getAttribute("data-request-id"));
        }
        const create = event.target.closest("[data-new-request]");
        if (create) {
          openNewRequestModal(ctx, create.getAttribute("data-new-request"));
        }
      });
    }

    return { title: "My Requests", render: render, mount: mount };
  }

  function incoming(ctx) {
    const state = { status: "pending", q: "" };

    function all() { return REQ.getInterpreterRequests({ interId: ctx.user.user_id }); }
    function filtered() {
      return all().filter(function (r) {
        if (state.status !== "all" && r.status !== state.status) return false;
        if (state.q) {
          const customer = C.user(r.cust_id);
          const haystack = [r.purpose, r.additional_info, customer ? customer.full_name : "", r.request_id].join(" ").toLowerCase();
          if (haystack.indexOf(state.q.toLowerCase()) === -1) return false;
        }
        return true;
      });
    }

    function card(request) {
      const customer = C.user(request.cust_id);
      const accepted = request.status === "accepted";
      const pending = request.status === "pending";
      return '<article class="request-card">' +
        '<div class="request-card-head">' +
          '<span class="request-row-icon">' + icon("hand", 18) + '</span>' +
          '<div class="grow"><div class="request-card-title">' + customerProfileLink(request, customer ? customer.full_name : "Customer", "interpreter") + '</div>' +
            '<div class="request-card-sub">' + esc(request.purpose) + ' · #' + esc(String(request.request_id).toUpperCase()) + '</div></div>' +
          ui.badge(request.status) +
        '</div>' +
        '<div class="request-card-meta">' +
          metaItem("calendar", "Appointment", U.fmtDateTime(request.appointment_datetime)) +
          metaItem("clock", "Duration", U.durationLabel(request.expected_duration)) +
          metaItem("video", "Method", C.methodLabel(request.service_method)) +
          (request.service_method === "on-site"
            ? metaItem("map-pin", "Location", request.location || "—")
            : metaItem("globe", "Platform", request.online_platform || "—")) +
          metaItem("user", "Customer ID", request.cust_id) +
          metaItem("file-text", "Received", U.fmtDate(request.created_at)) +
        '</div>' +
        (request.additional_info ? '<div class="request-card-reason neutral"><strong>Additional information:</strong> ' + esc(request.additional_info) + '</div>' : "") +
        (request.preferences && request.preferences.gender_preference && request.preferences.gender_preference !== "no_preference"
          ? '<div class="request-card-reason neutral"><strong>Preference:</strong> ' + esc(C.genderLabel(request.preferences.gender_preference)) + '</div>' : "") +
        (request.decision && request.decision.reason ? '<div class="request-card-reason"><strong>Decision reason:</strong> ' + esc(request.decision.reason) + '</div>' : "") +
        '<div class="request-card-footer">' +
          '<button type="button" class="btn btn-sm btn-outline" data-incoming-detail="' + esc(request.request_id) + '">View details</button>' +
          (pending ? '<button type="button" class="btn btn-sm btn-success" data-accept-request="' + esc(request.request_id) + '">Accept</button>' +
            '<button type="button" class="btn btn-sm btn-danger" data-reject-request="' + esc(request.request_id) + '">Reject</button>' : "") +
          (accepted ? '<a class="btn btn-sm btn-secondary" href="#appointments">Appointments</a>' : "") +
        '</div>' +
      '</article>';
    }

    function listHtml() {
      const items = filtered();
      if (!items.length) {
        return ui.emptyState({
          icon: "inbox",
          title: state.status === "pending" ? "No pending requests" : "No requests here",
          message: state.status === "pending"
            ? "New interpretation requests addressed to you will appear here."
            : "Try another status filter.",
          action: state.status === "pending" ? null : { label: "Show all", attrs: 'data-status-all' }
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
        cancelled: items.filter(function (r) { return r.status === "cancelled"; }).length
      };
      return ui.pageHeader({
        eyebrow: "Interpretation work",
        title: "Incoming Requests",
        description: "Review requests addressed to you. Accepting or rejecting updates the customer's request immediately.",
        actions: '<a class="btn btn-secondary" href="#appointments">' + icon("calendar", 16) + ' My appointments</a>'
      }) +
      '<div class="tabs" role="tablist">' +
        [{ value: "pending", label: "Pending" }, { value: "accepted", label: "Accepted" },
         { value: "rejected", label: "Rejected" }, { value: "cancelled", label: "Cancelled" },
         { value: "all", label: "All" }].map(function (tab) {
          const active = state.status === tab.value;
          return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" aria-selected="' + active +
            '" data-incoming-status="' + tab.value + '">' + tab.label +
            '<span class="tab-count">' + counts[tab.value] + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="toolbar"><div class="toolbar-group">' +
        '<label class="search">' + icon("search", 16) +
          '<input type="search" id="incoming-search" value="' + esc(state.q) + '" placeholder="Search customer, purpose or request ID" aria-label="Search incoming requests">' +
        '</label>' +
      '</div></div>' +
      '<div id="incoming-list">' + listHtml() + '</div>';
    }

    function mount(root) {
      root.querySelectorAll("[data-incoming-status]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          state.status = tab.getAttribute("data-incoming-status");
          ctx.refresh();
        });
      });
      const search = root.querySelector("#incoming-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const list = root.querySelector("#incoming-list");
        if (list) list.innerHTML = listHtml();
      }, 120));

      root.addEventListener("click", async function (event) {
        const allBtn = event.target.closest("[data-status-all]");
        if (allBtn) { state.status = "all"; ctx.refresh(); return; }
        const detail = event.target.closest("[data-incoming-detail]");
        if (detail) {
          C.openRequestDetail("interpreter", REQ.getInterpreterRequest(detail.getAttribute("data-incoming-detail")));
          return;
        }
        const accept = event.target.closest("[data-accept-request]");
        if (accept) {
          const id = accept.getAttribute("data-accept-request");
          const record = REQ.getInterpreterRequest(id);
          const customer = C.user(record.cust_id);
          const ok = await ui.confirm({
            title: "Accept this interpretation request?",
            message: '<p>You will be booked for <strong>' + esc(record.purpose) + '</strong> with ' + esc(customer ? customer.full_name : "the customer") + '.</p>',
            details: ui.detailList([
              { label: "Appointment", value: U.fmtDateTime(record.appointment_datetime) },
              { label: "Duration", value: U.durationLabel(record.expected_duration) },
              { label: "Method", value: C.methodLabel(record.service_method) },
              { label: "Location", value: record.location || "—" },
              { label: "Platform", value: record.online_platform || "—" }
            ]),
            confirmLabel: "Accept request",
            cancelLabel: "Not now",
            tone: "success"
          });
          if (!ok) return;
          try {
            REQ.respondInterpreterRequest(id, "accepted", null, ctx.user.user_id);
            ui.toast({ type: "success", title: "Request accepted", message: "The customer can now see the confirmed appointment." });
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not accept request", message: error.message });
          }
          return;
        }
        const reject = event.target.closest("[data-reject-request]");
        if (reject) {
          const id = reject.getAttribute("data-reject-request");
          const record = REQ.getInterpreterRequest(id);
          const result = await ui.decision({
            title: "Reject this request?",
            message: '<p>The customer will see that the request was declined. A reason is required.</p>',
            requireReason: true,
            confirmLabel: "Reject request",
            cancelLabel: "Keep request",
            tone: "danger",
            kicker: "Interpretation request"
          });
          if (!result.confirmed) return;
          try {
            REQ.respondInterpreterRequest(id, "rejected", result.reason, ctx.user.user_id);
            ui.toast({ type: "success", title: "Request rejected", message: "The customer was notified with your reason." });
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not reject request", message: error.message });
          }
        }
      });
    }

    return { title: "Incoming Requests", render: render, mount: mount };
  }

  function appointments(ctx) {
    const state = { tab: "upcoming", q: "" };
    const now = Date.now();

    function all() {
      return REQ.getInterpreterRequests({ interId: ctx.user.user_id }).filter(function (r) {
        return r.status === "accepted" || r.status === "completed" || r.status === "cancelled";
      });
    }
    function filtered() {
      return all().filter(function (r) {
        if (state.tab === "upcoming") return r.status === "accepted" && new Date(r.appointment_datetime).getTime() > now;
        if (state.tab === "past") return r.status === "accepted" && new Date(r.appointment_datetime).getTime() <= now;
        if (state.tab === "completed") return r.status === "completed";
        if (state.tab === "cancelled") return r.status === "cancelled";
        return true;
      }).filter(function (r) {
        if (!state.q) return true;
        const customer = C.user(r.cust_id);
        return [r.purpose, customer ? customer.full_name : "", r.request_id].join(" ").toLowerCase().indexOf(state.q.toLowerCase()) !== -1;
      });
    }

    function card(request) {
      const customer = C.user(request.cust_id);
      const canComplete = request.status === "accepted" && new Date(request.appointment_datetime).getTime() <= Date.now();
      return '<article class="request-card">' +
        '<div class="request-card-head">' +
          '<span class="request-row-icon green">' + icon("calendar-check", 18) + '</span>' +
          '<div class="grow"><div class="request-card-title">' + customerProfileLink(request, customer ? customer.full_name : "Customer", "interpreter") + '</div>' +
            '<div class="request-card-sub">' + esc(request.purpose) + ' · #' + esc(String(request.request_id).toUpperCase()) + '</div></div>' +
          ui.badge(request.status) +
        '</div>' +
        '<div class="request-card-meta">' +
          metaItem("calendar", "Appointment", U.fmtDateTime(request.appointment_datetime)) +
          metaItem("clock", "Duration", U.durationLabel(request.expected_duration)) +
          metaItem("video", "Method", C.methodLabel(request.service_method)) +
          (request.service_method === "on-site"
            ? metaItem("map-pin", "Location", request.location || "—")
            : metaItem("globe", "Platform", request.online_platform || "—")) +
          metaItem("user", "Customer ID", request.cust_id) +
          metaItem("file-text", "Status", U.statusLabel(request.status)) +
        '</div>' +
        (request.decision && request.decision.reason ? '<div class="request-card-reason"><strong>Reason:</strong> ' + esc(request.decision.reason) + '</div>' : "") +
        (request.completed_at ? '<div class="request-card-reason neutral">Completed on ' + U.fmtDateTime(request.completed_at) + '.</div>' : "") +
        '<div class="request-card-footer">' +
          '<button type="button" class="btn btn-sm btn-outline" data-appointment-detail="' + esc(request.request_id) + '">View details</button>' +
          (canComplete ? '<button type="button" class="btn btn-sm btn-success" data-complete-appointment="' + esc(request.request_id) + '">Mark completed</button>' : '') +
        '</div>' +
      '</article>';
    }

    function listHtml() {
      const items = filtered();
      if (!items.length) {
        return ui.emptyState({
          icon: "calendar",
          title: "No appointments here",
          message: state.tab === "upcoming"
            ? "Accepted upcoming appointments will appear here."
            : "Try another tab or check incoming requests.",
          action: { label: "Review incoming", route: "incoming" }
        });
      }
      return '<div class="request-grid">' + items.map(card).join("") + '</div>';
    }

    function render() {
      const items = all();
      const counts = {
        upcoming: items.filter(function (r) { return r.status === "accepted" && new Date(r.appointment_datetime).getTime() > now; }).length,
        past: items.filter(function (r) { return r.status === "accepted" && new Date(r.appointment_datetime).getTime() <= now; }).length,
        completed: items.filter(function (r) { return r.status === "completed"; }).length,
        cancelled: items.filter(function (r) { return r.status === "cancelled"; }).length,
        all: items.length
      };
      return ui.pageHeader({
        eyebrow: "Interpretation work",
        title: "My Appointments",
        description: "Accepted and completed appointments. Past accepted appointments can be marked as completed once they have started.",
        actions: '<a class="btn btn-secondary" href="#incoming">' + icon("inbox", 16) + ' Incoming requests</a>'
      }) +
      '<div class="tabs" role="tablist">' +
        [{ value: "upcoming", label: "Upcoming" }, { value: "past", label: "Past" },
         { value: "completed", label: "Completed" }, { value: "cancelled", label: "Cancelled" },
         { value: "all", label: "All" }].map(function (tab) {
          const active = state.tab === tab.value;
          return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" aria-selected="' + active +
            '" data-appointment-tab="' + tab.value + '">' + tab.label + '<span class="tab-count">' + counts[tab.value] + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="toolbar"><div class="toolbar-group">' +
        '<label class="search">' + icon("search", 16) +
          '<input type="search" id="appointment-search" value="' + esc(state.q) + '" placeholder="Search customer or purpose" aria-label="Search appointments">' +
        '</label>' +
      '</div></div>' +
      '<div id="appointment-list">' + listHtml() + '</div>';
    }

    function mount(root) {
      root.querySelectorAll("[data-appointment-tab]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          state.tab = tab.getAttribute("data-appointment-tab");
          ctx.refresh();
        });
      });
      const search = root.querySelector("#appointment-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const list = root.querySelector("#appointment-list");
        if (list) list.innerHTML = listHtml();
      }, 120));

      root.addEventListener("click", async function (event) {
        const detail = event.target.closest("[data-appointment-detail]");
        if (detail) {
          C.openRequestDetail("interpreter", REQ.getInterpreterRequest(detail.getAttribute("data-appointment-detail")));
          return;
        }
        const complete = event.target.closest("[data-complete-appointment]");
        if (complete) {
          const id = complete.getAttribute("data-complete-appointment");
          const record = REQ.getInterpreterRequest(id);
          const customer = C.user(record.cust_id);
          const ok = await ui.confirm({
            title: "Mark this appointment as completed?",
            message: '<p>This will update the customer\'s request and your completed count for <strong>' + esc(customer ? customer.full_name : "this customer") + '</strong>.</p>',
            confirmLabel: "Mark completed",
            cancelLabel: "Cancel",
            tone: "success"
          });
          if (!ok) return;
          try {
            REQ.markInterpreterRequestCompleted(id, ctx.user.user_id);
            ui.toast({ type: "success", title: "Appointment completed", message: "The customer was notified." });
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not complete appointment", message: error.message });
          }
        }
      });
    }

    return { title: "My Appointments", render: render, mount: mount };
  }

  /* ------------------------------------------------------------
     New request modal (customer)
     ------------------------------------------------------------ */
  function defaultDateTime(days, hour) {
    const d = new Date();
    d.setDate(d.getDate() + (days || 1));
    d.setHours(hour || 10, 0, 0, 0);
    return U.toInputValue(d);
  }

  function platformOptions() {
    return [
      { value: "Zoom", label: "Zoom" },
      { value: "Google Meet", label: "Google Meet" },
      { value: "Microsoft Teams", label: "Microsoft Teams" },
      { value: "Other", label: "Other" }
    ];
  }

  function durationOptions() {
    return [30, 45, 60, 90, 120, 180].map(function (value) {
      return { value: value, label: U.durationLabel(value) };
    });
  }

  function openNewRequestModal(ctx, preselect) {
    const customer = ctx.user;
    const settings = ISHARA.services.settings.getForUser(customer);
    const interpreters = ISHARA.services.profile.getApprovedInterpreters();
    const providers = ISHARA.services.profile.getApprovedProviders();
    const courses = ISHARA.services.course.getApprovedCourses();
    let activeType = preselect || (interpreters.length ? "interpreter" : providers.length ? "service" : "course");
    if (!ISHARA.services.course.getApprovedCourses) activeType = "interpreter";

    const typeTabs = [
      { value: "interpreter", label: "Interpreter", count: interpreters.length, icon: "hand" },
      { value: "service", label: "Service", count: providers.length, icon: "building" },
      { value: "course", label: "Course", count: courses.length, icon: "book-open" }
    ];

    const body = '<div class="tabs" role="tablist" style="margin-bottom:16px">' + typeTabs.map(function (tab) {
      const active = tab.value === activeType;
      return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" data-request-type="' + tab.value + '" role="tab" aria-selected="' + active + '">' +
        icon(tab.icon, 15) + ' ' + tab.label + '<span class="tab-count">' + tab.count + '</span></button>';
    }).join("") + '</div>' +
    '<form id="new-request-form" class="form" novalidate></form>';

    const footer = '<button type="button" class="btn btn-outline" data-modal-close>Cancel</button>' +
      '<button type="submit" form="new-request-form" class="btn btn-primary" id="new-request-submit">Submit request</button>';

    ui.openModal({
      title: "Create a new request",
      kicker: "Customer dashboard",
      size: "lg",
      body: body,
      footer: footer,
      onMount: function (root, close) {
        const form = root.querySelector("#new-request-form");
        const submit = root.querySelector("#new-request-submit");

        function interpreterOptions() {
          return interpreters.map(function (item) {
            return {
              value: item.user_id,
              label: item.full_name + " — " + (item.location ? item.location.city : "") + " · " + U.money(item.hourly_rate, item.currency) + "/h"
            };
          });
        }

        function providerOptions() {
          return providers.map(function (item) {
            return {
              value: item.user_id,
              label: item.organization_name + " — " + (item.location ? item.location.city : "") + " · " + item.supported_methods.map(C.methodLabel).join(" / ")
            };
          });
        }

        function courseOptions() {
          return courses.map(function (item) {
            const teacher = C.user(item.creator_user_id);
            return {
              value: item.course_id,
              label: item.title + " — " + U.fmtDateTime(item.start_datetime) + " · " +
                (item.course_type === "paid" ? U.money(item.price, item.currency) : "Free") +
                (teacher ? " · " + teacher.full_name : "")
            };
          });
        }

        function interpreterForm() {
          const first = interpreters[0];
          const methods = first ? first.service_methods : ["remote", "on-site"];
          const preferred = settings.preferences && settings.preferences.preferred_service_method;
          const defaultMethod = methods.indexOf(preferred) !== -1 ? preferred : methods[0];
          const gender = settings.preferences && settings.preferences.preferred_interpreter_gender;
          return '<div class="form-grid">' +
            ui.field({
              label: "Interpreter", name: "inter_id", type: "select", required: true, full: true,
              options: interpreterOptions(), value: first ? first.user_id : "",
              help: "Only verified interpreters can receive requests."
            }) +
            ui.field({ label: "Appointment date & time", name: "appointment_datetime", type: "datetime-local", required: true, value: defaultDateTime(1, 10), min: U.toInputValue(new Date()) }) +
            ui.field({ label: "Expected duration", name: "expected_duration", type: "select", required: true, options: durationOptions(), value: 60 }) +
            '<div class="field field-full"><span class="field-label">Service method<span class="req" aria-hidden="true">*</span></span>' +
              '<div id="method-cards">' + ui.radioCards({
                name: "service_method",
                value: defaultMethod,
                options: methods.map(function (method) {
                  return { value: method, label: C.methodLabel(method), description: method === "remote" ? "Online meeting or call" : "Meet at a physical location" };
                })
              }) + '</div></div>' +
            ui.field({ label: "Location for on-site", name: "location", type: "text", placeholder: "e.g. Ariana, Tunisia", help: "Required for on-site appointments." }) +
            ui.field({ label: "Online platform", name: "online_platform", type: "select", options: platformOptions(), value: "Zoom", help: "Required for remote appointments." }) +
            ui.field({ label: "Purpose", name: "purpose", type: "text", required: true, full: true, placeholder: "e.g. Team meeting with a Deaf colleague" }) +
            ui.field({
              label: "Interpreter preference", name: "gender_preference", type: "select", full: true,
              options: [
                { value: "no_preference", label: "No preference" },
                { value: "female", label: "Female interpreter" },
                { value: "male", label: "Male interpreter" },
                { value: "non_binary", label: "Non-binary interpreter" }
              ],
              value: gender || "no_preference",
              help: "We share this preference with the interpreter."
            }) +
            ui.field({ label: "Additional information", name: "additional_info", type: "textarea", full: true, rows: 3, placeholder: "Anything the interpreter should know in advance." }) +
          '</div>';
        }

        function serviceForm() {
          const first = providers[0];
          const methods = first ? first.supported_methods : ["remote", "on-site"];
          const preferred = settings.preferences && settings.preferences.preferred_service_method;
          const defaultMethod = methods.indexOf(preferred) !== -1 ? preferred : methods[0];
          return '<div class="form-grid">' +
            ui.field({
              label: "Service provider", name: "serv_id", type: "select", required: true, full: true,
              options: providerOptions(), value: first ? first.user_id : "",
              help: "Choose an approved organization. Supported service methods are shown automatically."
            }) +
            ui.field({ label: "Requested date & time", name: "requested_datetime", type: "datetime-local", required: true, value: defaultDateTime(2, 9), min: U.toInputValue(new Date()) }) +
            '<div class="field field-full"><span class="field-label">Service method<span class="req" aria-hidden="true">*</span></span>' +
              '<div id="service-method-cards">' + ui.radioCards({
                name: "service_method",
                value: defaultMethod,
                options: methods.map(function (method) {
                  return { value: method, label: C.methodLabel(method), description: method === "remote" ? "Online session" : "At your location" };
                })
              }) + '</div>' +
              '<p class="help-text" id="provider-hours"></p></div>' +
            '<div class="field field-full"><span class="field-label">Suggested open times</span><div id="suggested-slots" class="chips"></div>' +
              '<p class="help-text">Times are generated from the organization\'s published availability.</p></div>' +
            ui.field({ label: "Additional information", name: "additional_info", type: "textarea", full: true, rows: 3, placeholder: "What should the organization know about this booking?" }) +
          '</div>';
        }

        function courseForm() {
          if (!courses.length) {
            return ui.emptyState({ icon: "book-open", title: "No approved courses available", message: "Course enrollment opens when an instructor's course is approved by the admin team.", compact: true });
          }
          return '<div class="form-grid">' +
            ui.field({ label: "Course", name: "course_id", type: "select", required: true, full: true, options: courseOptions(), value: courses[0].course_id }) +
            ui.field({ label: "Note for the instructor", name: "additional_info", type: "textarea", full: true, rows: 3, placeholder: "Optional: tell the instructor about your goals or access needs." }) +
            '<div class="form-note peach field-full">Enrollment requests are reviewed by the instructor. You will see the decision and any rejection reason in My Requests.</div>' +
          '</div>';
        }

        function syncInterpreter() {
          const select = form.querySelector('[name="inter_id"]');
          if (!select) return;
          const profile = ISHARA.services.profile.getInterpreter(select.value);
          const methods = profile ? profile.service_methods : ["remote", "on-site"];
          const cards = form.querySelector("#method-cards");
          if (!cards) return;
          const current = form.querySelector('[name="service_method"]:checked');
          const preferred = settings.preferences && settings.preferences.preferred_service_method;
          const chosen = current && methods.indexOf(current.value) !== -1 ? current.value : (methods.indexOf(preferred) !== -1 ? preferred : methods[0]);
          cards.innerHTML = ui.radioCards({
            name: "service_method", value: chosen,
            options: methods.map(function (method) {
              return { value: method, label: C.methodLabel(method), description: method === "remote" ? "Online meeting or call" : "Meet at a physical location" };
            })
          });
          syncMethodVisibility();
        }

        function syncMethodVisibility() {
          const method = form.querySelector('[name="service_method"]:checked');
          const value = method ? method.value : "remote";
          const location = form.querySelector('[name="location"]');
          const platform = form.querySelector('[name="online_platform"]');
          if (location) {
            const field = location.closest(".field");
            field.hidden = value !== "on-site";
            field.classList.toggle("field-full", value === "on-site");
          }
          if (platform) {
            const field = platform.closest(".field");
            field.hidden = value !== "remote";
            field.classList.toggle("field-full", value === "remote");
          }
        }

        function syncService() {
          const select = form.querySelector('[name="serv_id"]');
          if (!select) return;
          const provider = ISHARA.services.profile.getProvider(select.value);
          const methods = provider ? provider.supported_methods : ["remote", "on-site"];
          const cards = form.querySelector("#service-method-cards");
          if (cards) {
            const current = form.querySelector('[name="service_method"]:checked');
            const preferred = settings.preferences && settings.preferences.preferred_service_method;
            const chosen = current && methods.indexOf(current.value) !== -1 ? current.value : (methods.indexOf(preferred) !== -1 ? preferred : methods[0]);
            cards.innerHTML = ui.radioCards({
              name: "service_method", value: chosen,
              options: methods.map(function (method) {
                return { value: method, label: C.methodLabel(method), description: method === "remote" ? "Online session" : "At your location" };
              })
            });
          }
          const hours = form.querySelector("#provider-hours");
          if (hours) {
            const summary = ISHARA.services.availability.getWorkingSummary(select.value, "provider");
            hours.textContent = summary ? "Working hours: " + summary.hours : "This organization has not published availability yet.";
          }
          renderSlots();
        }

        function renderSlots() {
          const select = form.querySelector('[name="serv_id"]');
          const slotsBox = form.querySelector("#suggested-slots");
          if (!select || !slotsBox) return;
          const slots = ISHARA.services.availability.getOpenSlots(select.value, "provider", { days: 10, limit: 6 });
          if (!slots.length) {
            slotsBox.innerHTML = '<span class="xs faint">No open slots in the next 10 days.</span>';
            return;
          }
          slotsBox.innerHTML = slots.map(function (slot) {
            return '<button type="button" class="chip" data-slot="' + esc(slot) + '">' + esc(U.fmtDateTime(slot)) + '</button>';
          }).join("");
        }

        function renderForm() {
          submit.disabled = false;
          if (activeType === "interpreter") {
            form.innerHTML = interpreters.length ? interpreterForm() : ui.emptyState({ icon: "hand", title: "No verified interpreters yet", message: "Please try again later.", compact: true });
            submit.textContent = "Request interpreter";
            if (interpreters.length) {
              syncInterpreter();
              const select = form.querySelector('[name="inter_id"]');
              if (select) select.addEventListener("change", syncInterpreter);
              const cards = form.querySelector("#method-cards");
              if (cards) cards.addEventListener("change", syncMethodVisibility);
            }
          } else if (activeType === "service") {
            form.innerHTML = providers.length ? serviceForm() : ui.emptyState({ icon: "building", title: "No verified providers yet", message: "Please try again later.", compact: true });
            submit.textContent = "Request service";
            if (providers.length) {
              syncService();
              const select = form.querySelector('[name="serv_id"]');
              if (select) select.addEventListener("change", syncService);
              const slots = form.querySelector("#suggested-slots");
              if (slots) slots.addEventListener("click", function (event) {
                const slot = event.target.closest("[data-slot]");
                if (!slot) return;
                const input = form.querySelector('[name="requested_datetime"]');
                if (input) input.value = U.toInputValue(slot.getAttribute("data-slot"));
              });
            }
          } else {
            form.innerHTML = courseForm();
            submit.textContent = "Request enrollment";
            submit.disabled = !courses.length;
          }
        }

        root.querySelectorAll("[data-request-type]").forEach(function (tab) {
          tab.addEventListener("click", function () {
            activeType = tab.getAttribute("data-request-type");
            root.querySelectorAll("[data-request-type]").forEach(function (item) {
              const active = item === tab;
              item.classList.toggle("is-active", active);
              item.setAttribute("aria-selected", active ? "true" : "false");
            });
            renderForm();
          });
        });

        form.addEventListener("submit", async function (event) {
          event.preventDefault();
          const values = ui.serialize(form);
          let result;
          if (activeType === "interpreter") {
            result = ISHARA.validate(values, {
              inter_id: [ISHARA.validators.required("Choose an interpreter.")],
              appointment_datetime: [ISHARA.validators.required("Choose a date and time."), ISHARA.validators.future()],
              expected_duration: [ISHARA.validators.required("Choose a duration.")],
              service_method: [ISHARA.validators.required("Choose a service method.")],
              purpose: [ISHARA.validators.required("Describe the purpose.")],
              location: [function (value, all) { return all.service_method !== "on-site" || (value && value.trim()) ? true : "A location is required for on-site requests."; }],
              online_platform: [function (value, all) { return all.service_method !== "remote" || (value && value.trim()) ? true : "An online platform is required for remote requests."; }]
            });
          } else if (activeType === "service") {
            result = ISHARA.validate(values, {
              serv_id: [ISHARA.validators.required("Choose a service provider.")],
              requested_datetime: [ISHARA.validators.required("Choose a date and time."), ISHARA.validators.future()],
              service_method: [ISHARA.validators.required("Choose a service method.")]
            });
          } else {
            result = ISHARA.validate(values, {
              course_id: [ISHARA.validators.required("Choose a course.")]
            });
          }
          if (!result.valid) {
            ui.setFormErrors(form, result.errors);
            return;
          }
          submit.disabled = true;
          submit.classList.add("is-loading");
          try {
            if (activeType === "interpreter") {
              REQ.createInterpreterRequest({
                cust_id: customer.user_id,
                inter_id: values.inter_id,
                appointment_datetime: U.fromInputValue(values.appointment_datetime),
                expected_duration: Number(values.expected_duration),
                service_method: values.service_method,
                location: values.service_method === "on-site" ? values.location : null,
                online_platform: values.service_method === "remote" ? values.online_platform : null,
                purpose: values.purpose,
                preferences: { gender_preference: values.gender_preference || "no_preference" },
                additional_info: values.additional_info
              });
              ui.toast({ type: "success", title: "Interpreter request sent", message: "The interpreter has been notified and will respond soon." });
            } else if (activeType === "service") {
              REQ.createServiceRequest({
                cust_id: customer.user_id,
                serv_id: values.serv_id,
                requested_datetime: U.fromInputValue(values.requested_datetime),
                service_method: values.service_method,
                additional_info: values.additional_info
              });
              ui.toast({ type: "success", title: "Service request sent", message: "The organization has been notified." });
            } else {
              REQ.createCourseRequest({
                cust_id: customer.user_id,
                course_id: values.course_id,
                additional_info: values.additional_info
              });
              ui.toast({ type: "success", title: "Enrollment request sent", message: "The instructor will review your request." });
            }
            close();
            ctx.refresh();
          } catch (error) {
            submit.disabled = false;
            submit.classList.remove("is-loading");
            ui.toast({ type: "error", title: "Could not submit request", message: error.message });
          }
        });

        renderForm();
      }
    });
  }

  ISHARA.features.requestPages = {
    customer: customerRequests,
    incoming: incoming,
    appointments: appointments,
    openNewRequestModal: openNewRequestModal,
    requestCard: requestCard,
    requestListHtml: requestListHtml
  };
})();
