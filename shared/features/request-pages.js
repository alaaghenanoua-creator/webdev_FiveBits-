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
    const reason = item.record.cancellation_reason || C.decisionReason(item.type, item.record);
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
    return '<article class="request-card customer-request-card">' +
      '<div class="request-card-head">' +
        '<span class="request-row-icon ' + meta.cls + '">' + icon(meta.icon, 18) + '</span>' +
        '<div class="grow"><div class="request-card-title">' + esc(item.title) + '</div>' +
          '<div class="request-card-sub">' + esc(item.subtitle) + ' · #' + esc(String(item.id).toUpperCase()) + '</div></div>' +
        ui.badge(item.status) +
      '</div>' +
      '<div class="request-card-meta">' + metaHtml + '</div>' +
      (reason ? '<div class="request-card-reason"><strong>' +
        (item.status === "rejected" || item.status === "cancelled" ? "Reason: " : "Note: ") + '</strong>' + esc(reason) + '</div>' : "") +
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
      });
    }
    return '<div class="request-grid customer-request-grid">' + items.map(function (item) {
      return requestCard(item, ctx);
    }).join("") + '</div>';
  }

async function cancelFlow(ctx, type, id, item) {

    if (!item || !item.record) return;

    const record = item.record;

    const eligibility = REQ.canCancelUnified(
        type,
        record
    );

    if (!eligibility.allowed) {

        ui.toast({
            type: "warning",
            title: "Cancellation unavailable",
            message: eligibility.reason
        });

        return;
    }

    const ok = await ui.confirm({
        title: "Cancel this request?",
        message: "<p>This request will be marked as <strong>cancelled</strong>.</p>",
        confirmLabel: "Cancel request",
        cancelLabel: "Keep request",
        tone: "danger",
        kicker: "Customer request"
    });

    if (!ok) return;

    try {

        const updateData = {
            status: "cancelled",
            cancelled_at: new Date().toISOString(),
            decision: null
        };

        let updated;

        if (type === "interpreter") {

            updated = await window.updateInterpreterRequest(
                id,
                updateData
            );

        } else if (type === "service") {

            updated = await window.updateServiceRequest(
                id,
                updateData
            );

        } else if (type === "course") {

            updated = REQ.cancelCourseRequest(
                id,
                ctx.user.user_id
            );
        }

        if (!updated) {
            throw new Error("The request could not be updated.");
        }

        item.record = updated;
        item.status = updated.status;

        ui.toast({
            type: "success",
            title: "Request cancelled",
            message: "Your request has been successfully updated."
        });

        ctx.refresh();

    } catch (error) {

        console.error("Cancellation error:", error);

        ui.toast({
            type: "error",
            title: "Could not cancel request",
            message: error.message
        });
    }
}

  function customerRequests(ctx) {
    const state = {
        type: "all",
        status: "all",
        q: "",
        items: [],
        loading: true,
        loadingStarted: false,
        loadError: null
    };
    function all() {
    return state.items;
}
    

    function filtered() {
      return all().filter(function (item) {
        if (state.type !== "all" && item.type !== state.type) return false;
        if (state.status !== "all" && item.status !== state.status) return false;
        return searchMatch(item, state.q);
      });
    }

    function listHtml() {
      if (state.loading) {
    return '<div class="empty-state">' +
        '<p>Loading your requests...</p>' +
    '</div>';
}

if (state.loadError) {
    return ui.emptyState({
        icon: "alert",
        title: "Could not load requests",
        message: "Please check your connection and reload the page."
    });
}
      const items = filtered();
      if (!all().length) {
        return ui.emptyState({
          icon: "inbox",
          title: "You have no requests yet",
          message: "Request an interpreter, book an accessibility service or ask to join a course."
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
      return '<div class="request-grid customer-request-grid">' + items.map(function (item) { return requestCard(item, ctx); }).join("") + '</div>';
    }
    async function loadRequests() {

    if (state.loadingStarted) return;

    state.loadingStarted = true;
    state.loading = true;
    state.loadError = null;

    try {

        state.items = await REQ.getAllForCustomerFromAPI(
            ctx.user.user_id
        );

        state.loading = false;

    } catch (error) {

        console.error(
            "Could not load customer requests:",
            error
        );

        state.loadError = error.message;
        state.loading = false;
    }

    ctx.refresh();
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
       loadRequests();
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
const item = all().find(function (request) {
    return request.type === type &&
           request.id === id;
});

if (item) {
    C.openRequestDetail(type, item.record);
}
          return;
        }
        const cancel = event.target.closest("[data-cancel-request]");
        if (cancel) {

    const type = cancel.getAttribute("data-cancel-request");
    const id = cancel.getAttribute("data-request-id");

    const item = all().find(function (request) {
        return request.type === type &&
               request.id === id;
    });

    if (item) {
        cancelFlow(ctx, type, id, item);
    }

    return;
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
          ui.avatar(customer || { full_name: "Customer" }, 40, "interpreter-incoming-avatar") +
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
        description: "Review requests addressed to you. Accepting or rejecting updates the customer's request immediately."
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
          console.log("ID sent to PHP:", id);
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
    await updateInterpreterRequest(id, {
        status: "accepted",
        decision: {
            decision: "accepted",
            date: new Date().toISOString(),
            reason: null,
            by: ctx.user.user_id
        }
    });

    REQ.respondInterpreterRequest(
        id,
        "accepted",
        null,
        ctx.user.user_id
    );
            state.status = "accepted";
            ui.toast({ type: "success", title: "Request accepted", message: "The request is now in Accepted and My Appointments." });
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
           await updateInterpreterRequest(id, {
    status: "rejected",
    decision: {
        decision: "rejected",
        date: new Date().toISOString(),
        reason: result.reason,
        by: ctx.user.user_id
    }
});

REQ.respondInterpreterRequest(
    id,
    "rejected",
    result.reason,
    ctx.user.user_id
);
            state.status = "rejected";
            ui.toast({ type: "success", title: "Request rejected", message: "The request is now in Rejected. The customer was notified." });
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

    function all() {
      return REQ.getInterpreterRequests({ interId: ctx.user.user_id }).filter(function (r) {
        return r.status === "accepted" || r.status === "completed" || r.status === "cancelled";
      });
    }
    function filtered() {
      const now = Date.now();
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
      const now = Date.now();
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
        description: "Accepted and completed appointments. Past accepted appointments can be marked as completed once they have started."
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
            await updateInterpreterRequest(id, {
    status: "completed",
    completed_at: new Date().toISOString()
});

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

  ISHARA.features.requestPages = {
    customer: customerRequests,
    incoming: incoming,
    appointments: appointments,
    requestCard: requestCard,
    requestListHtml: requestListHtml
  };
})();
