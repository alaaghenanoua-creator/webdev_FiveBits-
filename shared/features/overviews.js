/* ============================================================
   ISHARA — Dashboard overviews
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const C = ISHARA.features.common;
  const REQ = ISHARA.services.request;
  const COURSE = ISHARA.services.course;
  const AV = ISHARA.services.availability;

  ISHARA.features.overviews = {};

  function esc(v) { return U.escapeHtml(v); }
  function firstName(name) { return String(name || "").split(" ")[0] || "there"; }
  function studentsLabel(count) { return count + (count === 1 ? " student enrolled" : " students enrolled"); }

  function statRow(cards) {
    return '<div class="stat-grid">' + cards.map(ui.statCard).join("") + '</div>';
  }

  function nextCard(options) {
    const o = options || {};
    return '<div class="card">' +
      '<div class="card-header"><div><div class="caps faint">' + esc(o.eyebrow || "NEXT APPOINTMENT") + '</div></div>' +
        (o.badge ? ui.badge(o.badge) : '') + '</div>' +
      (o.empty
        ? '<div class="next-empty">' + icon(o.emptyIcon || "calendar", 24) +
            '<p class="mt-2">' + esc(o.emptyText || "No upcoming appointment.") + '</p>' +
            (o.emptyAction ? '<div class="mt-3">' + o.emptyAction + '</div>' : '') +
          '</div>'
        : '<div class="appointment-panel">' +
            '<div class="appointment-person">' + (o.avatar || "") +
              '<div class="grow"><div class="appointment-name">' + esc(o.title || "") + '</div>' +
                '<div class="appointment-role">' + esc(o.subtitle || "") + '</div></div>' +
            '</div>' +
            '<div class="appointment-meta">' + (o.meta || "") + '</div>' +
            (o.action ? o.action : "") +
          '</div>') +
    '</div>';
  }

  function metaLine(iconName, text) {
    return '<div class="meta-line">' + icon(iconName, 15) + '<span>' + text + '</span></div>';
  }

  function recentCard(options) {
    const o = options || {};
    return '<div class="card">' +
      '<div class="card-header"><div><h2 class="card-title">' + esc(o.title || "Recent requests") + '</h2>' +
        (o.subtitle ? '<p class="card-sub">' + esc(o.subtitle) + '</p>' : '') + '</div>' +
        (o.viewAllRoute ? '<a class="btn btn-secondary btn-sm" href="#' + esc(o.viewAllRoute) + '">View all</a>' : '') +
      '</div>' +
      (o.rows || ui.emptyState({ icon: "inbox", title: o.emptyTitle || "No recent activity", message: o.emptyMessage || "New activity will appear here.", compact: true })) +
    '</div>';
  }

  function requestRow(item, ctx) {
    const meta = C.requestTypeMeta(item.type);
    return '<button type="button" class="request-row" data-overview-detail="' + item.type + '" data-request-id="' + esc(item.id) + '">' +
      '<span class="request-row-icon ' + meta.cls + '">' + icon(meta.icon, 18) + '</span>' +
      '<span class="request-row-main"><span class="request-row-title">' + esc(item.title) + '</span>' +
        '<span class="request-row-meta">' + esc(U.fmtDateTime(item.datetime)) + ' · ' + esc(item.subtitle) + '</span></span>' +
      ui.badge(item.status) +
      '<span class="request-row-chevron">' + icon("chevron-right", 16) + '</span>' +
    '</button>';
  }

  function courseRow(course, ctx) {
    return '<button type="button" class="request-row" data-overview-course="' + esc(course.course_id) + '">' +
      '<span class="request-row-icon green">' + icon("book-open", 18) + '</span>' +
      '<span class="request-row-main"><span class="request-row-title">' + esc(course.title) + '</span>' +
        '<span class="request-row-meta">' + esc(U.fmtDateTime(course.start_datetime)) + ' · ' +
          (course.course_type === "paid" ? esc(U.money(course.price, course.currency)) : "Free") + '</span></span>' +
      ui.badge(course.verification_status) +
      '<span class="request-row-chevron">' + icon("chevron-right", 16) + '</span>' +
    '</button>';
  }

  function serviceRow(request, ctx) {
    const customer = C.user(request.cust_id);
    return '<button type="button" class="request-row" data-overview-detail="service" data-request-id="' + esc(request.request_id) + '">' +
      '<span class="request-row-icon peach">' + icon("building", 18) + '</span>' +
      '<span class="request-row-main"><span class="request-row-title">' + esc(customer ? customer.full_name : "Customer") + '</span>' +
        '<span class="request-row-meta">' + esc(U.fmtDateTime(request.requested_datetime)) + ' · ' + esc(C.methodLabel(request.service_method)) + '</span></span>' +
      ui.badge(request.status) +
      '<span class="request-row-chevron">' + icon("chevron-right", 16) + '</span>' +
    '</button>';
  }

  function bindOverview(ctx, root) {
    root.addEventListener("click", function (event) {
      const detail = event.target.closest("[data-overview-detail]");
      if (detail) {
        const type = detail.getAttribute("data-overview-detail");
        const id = detail.getAttribute("data-request-id");
        const record = type === "interpreter" ? REQ.getInterpreterRequest(id) : type === "service" ? REQ.getServiceRequest(id) : REQ.getCourseRequest(id);
        C.openRequestDetail(type, record);
        return;
      }
      const course = event.target.closest("[data-overview-course]");
      if (course) {
        const record = COURSE.getCourseById(course.getAttribute("data-overview-course"));
        if (!record) return;
        const teacher = C.user(record.creator_user_id);
        ui.openModal({
          title: record.title,
          kicker: "Course preview",
          size: "md",
          body: ui.detailList([
            { label: "Instructor", value: teacher ? teacher.full_name : "—" },
            { label: "Start", value: U.fmtDateTime(record.start_datetime) },
            { label: "Duration", value: U.durationLabel(record.duration) },
            { label: "Price", value: record.course_type === "paid" ? U.money(record.price, record.currency) : "Free" },
            { label: "Status", html: ui.badge(record.verification_status) },
            { label: "Description", value: record.description }
          ]),
          footer: '<button type="button" class="btn btn-outline" data-modal-close>Close</button>'
        });
        return;
      }
      const create = event.target.closest("[data-overview-new-request]");
      if (create) {
        ISHARA.features.requestPages.openNewRequestModal(ctx, create.getAttribute("data-overview-new-request"));
        return;
      }
      const newCourse = event.target.closest("[data-overview-new-course]");
      if (newCourse) {
        const gate = COURSE.canCreateCourse(ctx.user.user_id);
        if (!gate.allowed) {
          C.openInfoModal({ title: "Course creation unavailable", icon: "lock", body: '<p>' + esc(gate.reason) + '</p>' });
          return;
        }
        ISHARA.features.coursePages.openCourseForm(ctx, null);
      }
    });
  }

  /* ------------------------------------------------------------
     Customer overview
     ------------------------------------------------------------ */
  function customer(ctx) {
    function render() {
      const stats = REQ.getCustomerStats(ctx.user.user_id);
      const upcoming = REQ.getUpcomingForCustomer(ctx.user.user_id);
      const recent = REQ.getRecentForCustomer(ctx.user.user_id, 4);

      let next = "";
      if (!upcoming) {
        next = nextCard({
          empty: true,
          emptyText: "No upcoming appointment. Create a request to get started.",
          emptyAction: '<button type="button" class="btn btn-secondary btn-sm" data-overview-new-request="interpreter">New request</button>'
        });
      } else {
        let person = null;
        if (upcoming.type === "interpreter") person = C.user(upcoming.record.inter_id);
        else if (upcoming.type === "service") person = C.provider(upcoming.record.serv_id);
        else if (upcoming.course) person = C.user(upcoming.course.creator_user_id);
        const meta = metaLine("calendar", U.fmtDateTime(upcoming.datetime)) +
          metaLine(upcoming.type === "service" || (upcoming.record && upcoming.record.service_method === "on-site") ? "map-pin" : "video",
            upcoming.type === "course"
              ? "Course session"
              : C.methodLabel(upcoming.record.service_method) +
                (upcoming.record.location ? " · " + upcoming.record.location : "") +
                (upcoming.record.online_platform ? " · " + upcoming.record.online_platform : "")) +
          metaLine("user", upcoming.other_name);
        next = nextCard({
          badge: upcoming.status,
          avatar: ui.avatar(person, 44),
          title: upcoming.title,
          subtitle: upcoming.subtitle,
          meta: meta,
          action: '<button type="button" class="btn btn-secondary btn-block" data-overview-detail="' + upcoming.type + '" data-request-id="' + esc(upcoming.id) + '">View details</button>'
        });
      }

      const rows = recent.length
        ? '<div class="request-list">' + recent.map(function (item) { return requestRow(item, ctx); }).join("") + '</div>'
        : null;

      return ui.pageHeader({
        eyebrow: "Customer dashboard",
        title: "Welcome back, " + firstName(ctx.user.full_name),
        description: "Here is a quick look at your requests and upcoming appointments. Ishara connects you with sign-language interpreters, service providers and course instructors — all in one place."
      }) +
      statRow([
        { label: "Total requests", value: stats.total, hint: "All time", icon: "requests", tone: "brand" },
        { label: "Pending requests", value: stats.pending, hint: "Awaiting response", icon: "clock", tone: "amber" },
        { label: "Confirmed requests", value: stats.upcoming, hint: "Upcoming sessions", icon: "calendar-check", tone: "green" },
        { label: "Completed requests", value: stats.completed, hint: "Nice going", icon: "check-circle", tone: "teal" }
      ]) +
      '<div class="two-col mt-4">' +
        next +
        recentCard({
          title: "Recent requests",
          rows: rows,
          emptyTitle: "No requests yet",
          emptyMessage: "Your interpreter, service and course requests will appear here.",
          viewAllRoute: "requests"
        }) +
      '</div>' +
      '<div class="mt-4">' + ui.card({
        title: "Service shortcuts",
        subtitle: "Start a new request or explore approved courses.",
        body: '<div class="row wrap row-3">' +
          '<button type="button" class="btn btn-secondary" data-overview-new-request="interpreter">' + icon("hand", 16) + ' Request an interpreter</button>' +
          '<button type="button" class="btn btn-secondary" data-overview-new-request="service">' + icon("building", 16) + ' Request a service</button>' +
          '<button type="button" class="btn btn-secondary" data-overview-new-request="course">' + icon("book-open", 16) + ' Join a course</button>' +
        '</div>'
      }) + '</div>';
    }

    return {
      title: "Overview",
      render: render,
      mount: function (root) { bindOverview(ctx, root); }
    };
  }

  /* ------------------------------------------------------------
     Interpreter overview
     ------------------------------------------------------------ */
  function interpreter(ctx) {
    function render() {
      const stats = REQ.getInterpreterStats(ctx.user.user_id);
      const all = REQ.getInterpreterRequests({ interId: ctx.user.user_id });
      const now = Date.now();
      const upcoming = all.filter(function (r) {
        return r.status === "accepted" && new Date(r.appointment_datetime).getTime() > now;
      }).sort(function (a, b) { return new Date(a.appointment_datetime) - new Date(b.appointment_datetime); })[0] || null;
      const recent = all.slice().sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); }).slice(0, 5);
      const availability = AV.getWorkingSummary(ctx.user.user_id, "interpreter");

      let next = nextCard({
        empty: !upcoming,
        emptyText: "No upcoming appointments. Accept a request to fill your schedule.",
        emptyAction: '<a class="btn btn-secondary btn-sm" href="#incoming">Review requests</a>',
        badge: upcoming ? upcoming.status : null,
        avatar: upcoming ? ui.avatar(C.user(upcoming.cust_id), 44) : "",
        title: upcoming ? (C.user(upcoming.cust_id) || {}).full_name : "",
        subtitle: upcoming ? upcoming.purpose : "",
        meta: upcoming
          ? metaLine("calendar", U.fmtDateTime(upcoming.appointment_datetime)) +
            metaLine("clock", U.durationLabel(upcoming.expected_duration)) +
            metaLine(upcoming.service_method === "on-site" ? "map-pin" : "video",
              C.methodLabel(upcoming.service_method) + (upcoming.location ? " · " + upcoming.location : "") + (upcoming.online_platform ? " · " + upcoming.online_platform : ""))
          : "",
        action: upcoming ? '<button type="button" class="btn btn-secondary btn-block" data-overview-detail="interpreter" data-request-id="' + esc(upcoming.request_id) + '">View details</button>' : ""
      });

      return ui.pageHeader({
        eyebrow: "Interpreter dashboard",
        title: "Overview",
        description: "A quick view of incoming work, confirmed appointments and your availability."
      }) +
      statRow([
        { label: "Pending requests", value: stats.pending, hint: "Awaiting response", icon: "inbox", tone: "amber" },
        { label: "Accepted requests", value: stats.accepted, hint: "Confirmed with you", icon: "check-circle", tone: "green" },
        { label: "Upcoming appointments", value: stats.upcoming, hint: "Next in your calendar", icon: "calendar", tone: "brand" },
        { label: "Completed appointments", value: stats.completed, hint: "All time", icon: "badge-check", tone: "teal" }
      ]) +
      '<div class="two-col mt-4">' +
        next +
        recentCard({
          title: "Recent activity",
          rows: recent.length ? '<div class="request-list">' + recent.map(function (r) {
            return '<button type="button" class="request-row" data-overview-detail="interpreter" data-request-id="' + esc(r.request_id) + '">' +
              '<span class="request-row-icon">' + icon("hand", 18) + '</span>' +
              '<span class="request-row-main"><span class="request-row-title">' + esc(C.user(r.cust_id) ? C.user(r.cust_id).full_name : "Customer") + '</span>' +
                '<span class="request-row-meta">' + esc(U.fmtDateTime(r.appointment_datetime)) + ' · ' + esc(r.purpose) + '</span></span>' +
              ui.badge(r.status) + '<span class="request-row-chevron">' + icon("chevron-right", 16) + '</span></button>';
          }).join("") + '</div>' : null,
          emptyTitle: "No activity yet",
          emptyMessage: "Interpretation requests will appear here.",
          viewAllRoute: "incoming"
        }) +
      '</div>' +
      '<div class="two-col mt-4">' +
        ui.card({
          title: "Availability",
          subtitle: "Your current scheduling window.",
          body: availability
            ? ui.detailList([
                { label: "Working days", value: availability.enabled_days },
                { label: "Hours", value: availability.hours },
                { label: "Methods", value: availability.methods.map(C.methodLabel).join(", ") }
              ]) + '<div class="mt-3"><a class="btn btn-secondary btn-sm" href="#settings">Edit availability</a></div>'
            : '<p class="small muted">No availability published yet.</p><div class="mt-3"><a class="btn btn-secondary btn-sm" href="#settings">Set availability</a></div>'
        }) +
        ui.card({
          title: "Quick actions",
          body: '<div class="row wrap row-3">' +
            '<a class="btn btn-secondary btn-sm" href="#incoming">Review incoming</a>' +
            '<a class="btn btn-secondary btn-sm" href="#appointments">My appointments</a>' +
            '<a class="btn btn-secondary btn-sm" href="#profile">Teaching role</a>' +
          '</div>'
        }) +
      '</div>';
    }

    return { title: "Overview", render: render, mount: function (root) { bindOverview(ctx, root); } };
  }

  /* ------------------------------------------------------------
     Teacher overview
     ------------------------------------------------------------ */
  function teacher(ctx) {
    function render() {
      const stats = COURSE.getCourseStats(ctx.user.user_id);
      const upcoming = COURSE.getUpcomingCourse(ctx.user.user_id);
      const enrollments = REQ.getCourseRequests({ creatorUserId: ctx.user.user_id })
        .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); })
        .slice(0, 5);

      let next = nextCard({
        empty: !upcoming,
        eyebrow: "NEXT COURSE",
        emptyText: "No upcoming approved course. Create a course to get started.",
        emptyAction: '<button type="button" class="btn btn-secondary btn-sm" data-overview-new-course>Create a course</button>',
        badge: upcoming ? upcoming.verification_status : null,
        avatar: upcoming ? ui.avatar(ctx.user, 44) : "",
        title: upcoming ? upcoming.title : "",
        subtitle: upcoming ? U.durationLabel(upcoming.duration) + " · " + (upcoming.course_type === "paid" ? U.money(upcoming.price, upcoming.currency) : "Free") : "",
        meta: upcoming
          ? metaLine("calendar", U.fmtDateTime(upcoming.start_datetime)) +
            metaLine("users", studentsLabel(stats.students)) +
            metaLine("award", upcoming.verification_status === "approved" ? "Approved and publicly visible" : "Waiting for review")
          : "",
        action: upcoming ? '<button type="button" class="btn btn-secondary btn-block" data-overview-course="' + esc(upcoming.course_id) + '">View course</button>' : ""
      });

      return ui.pageHeader({
        eyebrow: "Teacher dashboard",
        title: "Overview",
        description: "Your courses, student enrollment requests and upcoming sessions."
      }) +
      statRow([
        { label: "Total courses", value: stats.total, hint: "All courses", icon: "book-open", tone: "brand" },
        { label: "Pending review", value: stats.pending, hint: "Waiting for admin", icon: "clock", tone: "amber" },
        { label: "Approved courses", value: stats.approved, hint: "Publicly visible", icon: "badge-check", tone: "green" },
        { label: "Enrollment requests", value: stats.enrollments_pending, hint: "Awaiting your decision", icon: "users", tone: "peach" }
      ]) +
      '<div class="two-col mt-4">' +
        next +
        recentCard({
          title: "Enrollment requests",
          rows: enrollments.length ? '<div class="request-list">' + enrollments.map(function (request) {
            const student = C.user(request.cust_id);
            const course = COURSE.getCourseById(request.course_id);
            return '<button type="button" class="request-row" data-overview-detail="course" data-request-id="' + esc(request.request_id) + '">' +
              '<span class="request-row-icon green">' + icon("book-open", 18) + '</span>' +
              '<span class="request-row-main"><span class="request-row-title">' + esc(student ? student.full_name : "Student") + '</span>' +
                '<span class="request-row-meta">' + esc(course ? course.title : "Course") + ' · ' + esc(U.fmtDate(request.created_at)) + '</span></span>' +
              ui.badge(request.status) + '<span class="request-row-chevron">' + icon("chevron-right", 16) + '</span></button>';
          }).join("") + '</div>' : null,
          emptyTitle: "No enrollment requests yet",
          emptyMessage: "When students ask to join your courses, their requests appear here.",
          viewAllRoute: "course-requests"
        }) +
      '</div>' +
      '<div class="mt-4">' + ui.card({
        title: "Quick actions",
        body: '<div class="row wrap row-3">' +
          '<button type="button" class="btn btn-primary btn-sm" data-overview-new-course>' + icon("plus", 15) + ' Create course</button>' +
          '<a class="btn btn-secondary btn-sm" href="#course-requests">Review enrollments</a>' +
          '<a class="btn btn-secondary btn-sm" href="#courses">My courses</a>' +
        '</div>'
      }) + '</div>';
    }

    return { title: "Overview", render: render, mount: function (root) { bindOverview(ctx, root); } };
  }

  /* ------------------------------------------------------------
     Provider overview
     ------------------------------------------------------------ */
  function provider(ctx) {
    function render() {
      const stats = REQ.getProviderStats(ctx.user.user_id);
      const all = REQ.getServiceRequests({ servId: ctx.user.user_id });
      const now = Date.now();
      const upcoming = all.filter(function (r) {
        return r.status === "accepted" && new Date(r.requested_datetime).getTime() > now;
      }).sort(function (a, b) { return new Date(a.requested_datetime) - new Date(b.requested_datetime); })[0] || null;
      const recent = all.slice().sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); }).slice(0, 5);
      const availability = AV.getWorkingSummary(ctx.user.user_id, "provider");
      const providerProfile = C.provider(ctx.user.user_id);
      const services = providerProfile ? (providerProfile.services || []).length : 0;

      let next = nextCard({
        empty: !upcoming,
        emptyText: "No upcoming service appointments. Accept a request to fill your schedule.",
        emptyAction: '<a class="btn btn-secondary btn-sm" href="#service-requests">Review requests</a>',
        badge: upcoming ? upcoming.status : null,
        avatar: upcoming ? ui.avatar(C.user(upcoming.cust_id), 44) : "",
        title: upcoming ? (C.user(upcoming.cust_id) || {}).full_name : "",
        subtitle: upcoming ? C.methodLabel(upcoming.service_method) + " service" : "",
        meta: upcoming
          ? metaLine("calendar", U.fmtDateTime(upcoming.requested_datetime)) +
            metaLine("building", C.orgName(upcoming.serv_id)) +
            metaLine("file-text", "Requested " + U.fmtDate(upcoming.created_at))
          : "",
        action: upcoming ? '<button type="button" class="btn btn-secondary btn-block" data-overview-detail="service" data-request-id="' + esc(upcoming.request_id) + '">View details</button>' : ""
      });

      return ui.pageHeader({
        eyebrow: "Organization dashboard",
        title: "Overview",
        description: "Service requests, appointments and your organization's availability."
      }) +
      statRow([
        { label: "Pending requests", value: stats.pending, hint: "Awaiting response", icon: "inbox", tone: "amber" },
        { label: "Accepted requests", value: stats.accepted, hint: "Confirmed", icon: "check-circle", tone: "green" },
        { label: "Upcoming appointments", value: stats.upcoming, hint: "Next in your calendar", icon: "calendar", tone: "brand" },
        { label: "Completed appointments", value: stats.completed, hint: "All time", icon: "badge-check", tone: "teal" }
      ]) +
      '<div class="two-col mt-4">' +
        next +
        recentCard({
          title: "Recent requests",
          rows: recent.length ? '<div class="request-list">' + recent.map(function (r) { return serviceRow(r, ctx); }).join("") + '</div>' : null,
          emptyTitle: "No requests yet",
          emptyMessage: "Customer service requests will appear here.",
          viewAllRoute: "service-requests"
        }) +
      '</div>' +
      '<div class="two-col mt-4">' +
        ui.card({
          title: "Availability",
          subtitle: "Your current scheduling window.",
          body: availability
            ? ui.detailList([
                { label: "Working days", value: availability.enabled_days },
                { label: "Hours", value: availability.hours },
                { label: "Methods", value: availability.methods.map(C.methodLabel).join(", ") }
              ]) + '<div class="mt-3"><a class="btn btn-secondary btn-sm" href="#availability">Edit availability</a></div>'
            : '<p class="small muted">No availability published yet.</p><div class="mt-3"><a class="btn btn-secondary btn-sm" href="#availability">Set availability</a></div>'
        }) +
        ui.card({
          title: "Quick actions",
          body: ui.detailList([
            { label: "Services", value: services + " published" },
            { label: "Organization", value: providerProfile ? providerProfile.organization_name : "—" }
          ]) + '<div class="mt-3 row wrap row-2">' +
            '<a class="btn btn-secondary btn-sm" href="#my-services">Manage services</a>' +
            '<a class="btn btn-secondary btn-sm" href="#profile">Organization profile</a>' +
          '</div>'
        }) +
      '</div>';
    }

    return { title: "Overview", render: render, mount: function (root) { bindOverview(ctx, root); } };
  }

  /* ------------------------------------------------------------
     Interpreter-Teacher overview
     ------------------------------------------------------------ */
  function interpreterTeacher(ctx) {
    function render() {
      const stats = REQ.getInterpreterStats(ctx.user.user_id);
      const courseStats = COURSE.getCourseStats(ctx.user.user_id);
      const all = REQ.getInterpreterRequests({ interId: ctx.user.user_id });
      const now = Date.now();
      const upcoming = all.filter(function (r) {
        return r.status === "accepted" && new Date(r.appointment_datetime).getTime() > now;
      }).sort(function (a, b) { return new Date(a.appointment_datetime) - new Date(b.appointment_datetime); })[0] || null;
      const upcomingCourse = COURSE.getUpcomingCourse(ctx.user.user_id);
      const requests = REQ.getInterpreterRequests({ interId: ctx.user.user_id }).map(function (r) {
        return { type: "interpreter", record: r, created_at: r.created_at, title: r.purpose, subtitle: U.fmtDateTime(r.appointment_datetime), status: r.status, id: r.request_id };
      });
      const enrollments = REQ.getCourseRequests({ creatorUserId: ctx.user.user_id }).map(function (r) {
        const course = COURSE.getCourseById(r.course_id);
        return { type: "course", record: r, created_at: r.created_at, title: course ? course.title : "Course", subtitle: "Enrollment request", status: r.status, id: r.request_id };
      });
      const activity = requests.concat(enrollments).sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); }).slice(0, 5);

      let nextInterpretation = nextCard({
        empty: !upcoming,
        eyebrow: "NEXT INTERPRETATION",
        emptyText: "No upcoming interpretation appointments.",
        emptyAction: '<a class="btn btn-secondary btn-sm" href="#incoming">Review requests</a>',
        badge: upcoming ? upcoming.status : null,
        avatar: upcoming ? ui.avatar(C.user(upcoming.cust_id), 44) : "",
        title: upcoming ? (C.user(upcoming.cust_id) || {}).full_name : "",
        subtitle: upcoming ? upcoming.purpose : "",
        meta: upcoming
          ? metaLine("calendar", U.fmtDateTime(upcoming.appointment_datetime)) +
            metaLine("clock", U.durationLabel(upcoming.expected_duration)) +
            metaLine(upcoming.service_method === "on-site" ? "map-pin" : "video",
              C.methodLabel(upcoming.service_method) + (upcoming.location ? " · " + upcoming.location : "") + (upcoming.online_platform ? " · " + upcoming.online_platform : ""))
          : "",
        action: upcoming ? '<button type="button" class="btn btn-secondary btn-block" data-overview-detail="interpreter" data-request-id="' + esc(upcoming.request_id) + '">View details</button>' : ""
      });

      let nextCourse = nextCard({
        empty: !upcomingCourse,
        eyebrow: "NEXT COURSE",
        emptyText: "No upcoming approved course.",
        emptyAction: '<button type="button" class="btn btn-secondary btn-sm" data-overview-new-course>Create a course</button>',
        badge: upcomingCourse ? upcomingCourse.verification_status : null,
        avatar: upcomingCourse ? ui.avatar(ctx.user, 44) : "",
        title: upcomingCourse ? upcomingCourse.title : "",
        subtitle: upcomingCourse ? U.durationLabel(upcomingCourse.duration) : "",
        meta: upcomingCourse
          ? metaLine("calendar", U.fmtDateTime(upcomingCourse.start_datetime)) +
            metaLine("users", studentsLabel(courseStats.students))
          : "",
        action: upcomingCourse ? '<button type="button" class="btn btn-secondary btn-block" data-overview-course="' + esc(upcomingCourse.course_id) + '">View course</button>' : ""
      });

      return ui.pageHeader({
        eyebrow: "Interpreter-Teacher dashboard",
        title: "Overview",
        description: "Interpretation work and teaching, together in one account."
      }) +
      statRow([
        { label: "Pending interpretation", value: stats.pending, hint: "Awaiting response", icon: "inbox", tone: "amber" },
        { label: "Upcoming appointments", value: stats.upcoming, hint: "Interpretation calendar", icon: "calendar", tone: "brand" },
        { label: "Pending enrollments", value: courseStats.enrollments_pending, hint: "Awaiting your decision", icon: "users", tone: "peach" },
        { label: "Approved courses", value: courseStats.approved, hint: "Publicly visible", icon: "book-open", tone: "green" }
      ]) +
      '<div class="two-col mt-4">' + nextInterpretation + nextCourse + '</div>' +
      '<div class="mt-4">' + recentCard({
        title: "Recent activity",
        subtitle: "Interpretation requests and course enrollments.",
        rows: activity.length ? '<div class="request-list">' + activity.map(function (item) {
          const meta = C.requestTypeMeta(item.type);
          return '<button type="button" class="request-row" data-overview-detail="' + item.type + '" data-request-id="' + esc(item.id) + '">' +
            '<span class="request-row-icon ' + meta.cls + '">' + icon(meta.icon, 18) + '</span>' +
            '<span class="request-row-main"><span class="request-row-title">' + esc(item.title) + '</span>' +
              '<span class="request-row-meta">' + esc(item.subtitle) + '</span></span>' +
            ui.badge(item.status) + '<span class="request-row-chevron">' + icon("chevron-right", 16) + '</span></button>';
        }).join("") + '</div>' : null,
        emptyTitle: "No activity yet",
        emptyMessage: "Interpretation and teaching activity will appear here."
      }) + '</div>' +
      '<div class="mt-4">' + ui.card({
        title: "Quick actions",
        body: '<div class="row wrap row-3">' +
          '<a class="btn btn-secondary btn-sm" href="#incoming">Incoming requests</a>' +
          '<a class="btn btn-secondary btn-sm" href="#course-requests">Enrollment requests</a>' +
          '<button type="button" class="btn btn-primary btn-sm" data-overview-new-course>' + icon("plus", 15) + ' Create course</button>' +
        '</div>'
      }) + '</div>';
    }

    return { title: "Overview", render: render, mount: function (root) { bindOverview(ctx, root); } };
  }

  /* ------------------------------------------------------------
     Admin overview
     ------------------------------------------------------------ */
  function chartHtml(demo) {
    if (!demo) return "<p class='small muted'>No analytics data available.</p>";
    const max = Math.max.apply(null, demo.daily.map(function (d) { return d.page_visits; }).concat([1]));
    return '<div class="chart">' + demo.daily.map(function (day) {
      const visits = Math.round((day.page_visits / max) * 100);
      const visitors = Math.round((day.unique_visitors / max) * 100);
      return '<div class="chart-col" title="' + esc(day.date) + ': ' + day.page_visits + ' visits">' +
        '<div class="chart-pair">' +
          '<div class="chart-bar" style="height:' + Math.max(visits, 3) + '%"></div>' +
          '<div class="chart-bar is-secondary" style="height:' + Math.max(visitors, 3) + '%"></div>' +
        '</div>' +
        '<span class="chart-label">' + esc(day.date.slice(8, 10)) + '</span>' +
      '</div>';
    }).join("") + '</div>' +
    '<div class="chart-legend"><span><i class="legend-dot"></i>Page visits</span>' +
      '<span><i class="legend-dot peach"></i>Unique visitors</span></div>';
  }

  function admin(ctx) {
    function render() {
      const users = ISHARA.services.user.getSummary();
      const pending = ISHARA.services.verification.getPendingCounts();
      const courses = {
        total: COURSE.getAllCourses().length,
        approved: COURSE.getAllCourses().filter(function (c) { return c.verification_status === "approved"; }).length,
        rejected: COURSE.getAllCourses().filter(function (c) { return c.verification_status === "rejected"; }).length
      };
      const demo = ISHARA.services.analytics.getDemoAnalytics();
      const local = ISHARA.services.analytics.getLocalStats();
      const platform = ISHARA.services.analytics.getPlatformStats();
      const history = ISHARA.services.verification.getHistory({}).slice(0, 5);

      return ui.pageHeader({
        eyebrow: "Admin dashboard",
        title: "Overview",
        description: "Platform health, verification queues and recent administrative activity. Traffic figures below are clearly marked sample analytics.",
        actions: '<a class="btn btn-secondary" href="#account-verification">' + icon("shield-check", 16) + ' Review queues</a>'
      }) +
      statRow([
        { label: "Total accounts", value: users.total, hint: "Registered identities", icon: "users", tone: "brand" },
        { label: "Pending verifications", value: pending.account, hint: "Account documents", icon: "shield", tone: "amber" },
        { label: "Pending course reviews", value: pending.course, hint: "Waiting for admin", icon: "book-open", tone: "peach" },
        { label: "Total courses", value: courses.total, hint: courses.approved + " approved · " + courses.rejected + " rejected", icon: "graduation-cap", tone: "green" }
      ]) +
      '<div class="stat-grid mt-4">' +
        '<div class="stat-card tone-brand"><div class="stat-label">Customers</div><div class="stat-value">' + users.customers + '</div><div class="stat-hint">Customer accounts</div></div>' +
        '<div class="stat-card tone-peach"><div class="stat-label">Interpreters</div><div class="stat-value">' + users.interpreters + '</div><div class="stat-hint">Including interpreter-teachers</div></div>' +
        '<div class="stat-card tone-green"><div class="stat-label">Teachers</div><div class="stat-value">' + users.teachers + '</div><div class="stat-hint">Teacher role holders</div></div>' +
        '<div class="stat-card tone-teal"><div class="stat-label">Service providers</div><div class="stat-value">' + users.providers + '</div><div class="stat-hint">Organizations</div></div>' +
      '</div>' +
      '<div class="two-col mt-4">' +
        ui.card({
          title: "Platform activity",
          subtitle: "Requests and verification work across ISHARA.",
          actions: '<span class="badge badge-peach badge-no-dot">Live records</span>',
          body: '<div class="stat-split">' +
            '<div class="mini-stat"><div class="mini-stat-label">Requests total</div><div class="mini-stat-value">' + platform.requests.total + '</div></div>' +
            '<div class="mini-stat"><div class="mini-stat-label">Pending requests</div><div class="mini-stat-value">' + platform.requests.by_status.pending + '</div></div>' +
            '<div class="mini-stat"><div class="mini-stat-label">Approved decisions</div><div class="mini-stat-value">' + platform.verification.approved + '</div></div>' +
            '<div class="mini-stat"><div class="mini-stat-label">Rejected decisions</div><div class="mini-stat-value">' + platform.verification.rejected + '</div></div>' +
          '</div>' +
          '<div class="mt-4">' + ui.detailList([
            { label: "Interpreter requests", value: platform.requests.by_type.interpreter },
            { label: "Service requests", value: platform.requests.by_type.service },
            { label: "Course enrollments", value: platform.requests.by_type.course },
            { label: "Role upgrades pending", value: pending.roleUpgrades }
          ]) + '</div>'
        }) +
        ui.card({
          title: "Website activity",
          subtitle: "Sample analytics for the frontend prototype.",
          actions: '<span class="badge badge-pending badge-no-dot">Sample data</span>',
          body: '<div class="row between mb-2">' +
              '<div><div class="kpi-line"><strong>' + (demo ? demo.totals.page_visits : "—") + '</strong><span>page visits</span></div>' +
                '<div class="xs faint">' + (demo ? demo.period_days + "-day sample" : "") + '</div></div>' +
              '<div><div class="kpi-line"><strong>' + (demo ? demo.totals.unique_visitors : "—") + '</strong><span>visitors</span></div>' +
                '<div class="xs faint">sample dataset</div></div>' +
            '</div>' +
            chartHtml(demo) +
            '<div class="form-note mt-3">These numbers are seeded demonstration data, not real measurements. <strong>' + local.total + '</strong> page views have been measured locally in this browser.</div>' +
            '<div class="row between mt-3">' +
              '<span class="xs faint">Local page views (this browser)</span>' +
              '<strong class="small">' + local.total + ' · today ' + local.today + '</strong>' +
            '</div>'
        }) +
      '</div>' +
      '<div class="two-col mt-4">' +
        ui.card({
          title: "Recent verification decisions",
          subtitle: "Audit trail across accounts, courses and role upgrades.",
          actions: '<a class="btn btn-secondary btn-sm" href="#verification-history">Full history</a>',
          body: history.length
            ? '<div class="table-wrap"><table class="table"><thead><tr><th>Date</th><th>Decision</th><th>Target</th></tr></thead><tbody>' +
                history.map(function (item) {
                  const target = C.user(item.target_user_id);
                  return '<tr><td>' + esc(U.fmtDate(item.created_at)) + '</td>' +
                    '<td>' + ui.badge(item.decision) + '</td>' +
                    '<td><strong>' + esc(target ? target.full_name : item.target_user_id) + '</strong>' +
                    '<div class="cell-sub">' + esc(item.title) + '</div></td></tr>';
                }).join("") + '</tbody></table></div>'
            : '<p class="small muted">No decisions recorded yet.</p>'
        }) +
        ui.card({
          title: "Review queues",
          subtitle: "Work waiting for an administrator.",
          body: '<div class="stack stack-3">' +
            '<a class="info-tile" href="#account-verification"><div class="row between"><span class="small strong">Account verification</span><span class="badge badge-pending">' + pending.account + ' pending</span></div></a>' +
            '<a class="info-tile" href="#course-verification"><div class="row between"><span class="small strong">Course verification</span><span class="badge badge-pending">' + pending.course + ' pending</span></div></a>' +
            '<a class="info-tile" href="#role-upgrades"><div class="row between"><span class="small strong">Role upgrade requests</span><span class="badge badge-pending">' + pending.roleUpgrades + ' pending</span></div></a>' +
          '</div>'
        }) +
      '</div>';
    }

    return { title: "Overview", render: render, mount: function () {} };
  }

  ISHARA.features.overviews = {
    customer: customer,
    interpreter: interpreter,
    teacher: teacher,
    provider: provider,
    interpreterTeacher: interpreterTeacher,
    admin: admin
  };
})();
