/* ============================================================
   ISHARA — Admin pages
   Verification queues, role upgrades, account management and
   the audit history.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const C = ISHARA.features.common;
  const VER = ISHARA.services.verification;
  const COURSE = ISHARA.services.course;
  const USER = ISHARA.services.user;

  ISHARA.features.adminPages = {};

  function esc(v) { return U.escapeHtml(v); }

  function maskRef(ref) {
    if (!ref) return "—";
    if (String(ref).length <= 8) return ref;
    return String(ref).slice(0, 4) + "…" + String(ref).slice(-4);
  }

  function documentsHtml(docs, recordId, kind) {
    return '<div class="stack stack-2">' + (docs || []).map(function (doc) {
      const link = doc.document_id && recordId
        ? '<a class="btn btn-secondary btn-sm" target="_blank" rel="noopener" href="' +
          esc(verificationDocumentUrl(kind, recordId, doc.document_id)) + '">View document</a>'
        : '<span class="badge badge-pending">Upload required</span>';
      return '<div class="info-tile row between">' +
        '<span class="row row-3">' + icon("file-text", 17) +
          '<span><span class="small strong">' + esc(doc.name || doc.type) + '</span>' +
          '<span class="xs faint" style="display:block">' + esc(doc.reference || "") + '</span></span>' +
        '</span>' + link + '</div>';
    }).join("") + '</div>';
  }

  function reviewFooter(canReview, approveLabel, rejectLabel) {
    return '<button type="button" class="btn btn-outline" data-modal-close>Close</button>' +
      (canReview
        ? '<button type="button" class="btn btn-danger" data-review-reject>' + esc(rejectLabel || "Reject") + '</button>' +
          '<button type="button" class="btn btn-success" data-review-approve>' + esc(approveLabel || "Approve") + '</button>'
        : '');
  }

  /* ------------------------------------------------------------
     Account verification
     ------------------------------------------------------------ */
  async function openAccountReview(ctx, record) {
    let user;
    try {
      user = await getUser(record.user_id);
    } catch (error) {
      ui.toast({ type: "error", title: "Could not load account information", message: error.message });
      return;
    }
    const pending = record.status === "pending";
    const currentProfile = record.submission_type === "interpreter"
      ? ISHARA.services.profile.getInterpreter(record.user_id)
      : record.submission_type === "teacher"
        ? ISHARA.services.profile.getTeacher(record.user_id)
        : ISHARA.services.profile.getProvider(record.user_id);
    // Registration fields live on the account returned by the admin API.
    // Older sample accounts may only have a profile in the dashboard data.
    const registration = user.profile || {};
    const fallback = currentProfile || {};
    const location = Object.assign({}, fallback.location || {}, registration.location || {});
    function firstValue() {
      for (let i = 0; i < arguments.length; i++) {
        if (arguments[i] !== undefined && arguments[i] !== null) return arguments[i];
      }
      return null;
    }
    function display(value) { return value === null || value === undefined || value === "" ? "Not provided" : value; }
    const accountRows = [
      { label: "Full name", value: display(user.full_name) },
      { label: "Email", value: display(user.email) },
      { label: "Phone number", value: display(user.phone) },
      { label: "Account roles", value: (user.roles || []).map(U.roleLabel).join(", ") || "Not provided" },
      { label: "Account status", value: display(user.account_status) }
    ];
    if (record.submission_type !== "service_provider" || user.gender) {
      accountRows.push({ label: "Gender", value: display(user.gender) });
    }
    if (record.submission_type !== "teacher" || location.city) {
      accountRows.push({ label: "City", value: display(location.city) });
    }
    if (record.submission_type === "interpreter" || record.submission_type === "teacher") {
      accountRows.push({ label: "Years of experience",
        value: display(firstValue(registration.experience, registration.years_experience, fallback.years_experience)) });
    }
    if (record.submission_type === "interpreter" || record.submission_type === "service_provider") {
      accountRows.push({ label: record.submission_type === "service_provider" ? "Main domain" : "Main service",
        value: display(firstValue(registration.service, registration.service_type, fallback.service_type, fallback.main_service)) });
    }
    if (record.submission_type === "service_provider") {
      accountRows.push({ label: "Organization name",
        value: display(firstValue(registration.org, registration.organization_name, fallback.organization_name)) });
      accountRows.push({ label: "Street address",
        value: display(firstValue(registration.address, location.address, fallback.address)) });
    }
    if (location.country) accountRows.push({ label: "Country", value: location.country });
    if (user.created_at) accountRows.push({ label: "Account created", value: U.fmtDateTime(user.created_at) });
    const rows = [
      { label: "Submission type", value: record.submission_type.replace("_", " ") },
      { label: "Submitted", value: U.fmtDate(record.submission_date) },
      { label: "Status", html: ui.badge(record.status) }
    ];
    if (record.decision_date) rows.push({ label: "Decision date", value: U.fmtDate(record.decision_date) });
    if (record.reviewed_by) rows.push({ label: "Reviewed by", value: record.reviewed_by });
    if (record.rejection_reason) rows.push({ label: "Rejection reason", value: record.rejection_reason });

    const body = '<div class="row row-3 mb-4">' + ui.avatar(user, 48) +
      '<div><div class="small strong">' + esc(user.full_name || record.user_id) + '</div>' +
        '<div class="xs faint">' + esc(record.user_id) + '</div></div>' +
      ui.badge(record.status) +
    '</div>' +
    '<div class="divider-label">Account information</div>' + ui.detailList(accountRows) +
    '<div class="divider-label">Verification details</div>' + ui.detailList(rows) +
    '<div class="divider-label">Submitted documents</div>' +
    documentsHtml(record.submitted_documents, record.verification_id, "verification");

    ui.openModal({
      title: "Account verification review",
      kicker: record.verification_id.toUpperCase(),
      size: "lg",
      body: body,
      footer: reviewFooter(pending, "Approve verification", "Reject verification"),
      onMount: function (root) {
        const approve = root.querySelector("[data-review-approve]");
        if (approve && (!(record.submitted_documents || []).some(function (doc) {
          return doc.document_id && (doc.type === "certificate" ||
            (record.submission_type === "teacher" && doc.type === "qualification") ||
            (record.submission_type === "service_provider" && doc.type === "organization"));
        }) || !record.submitted_documents.every(function (doc) { return !!doc.document_id; }))) {
          approve.disabled = true;
          approve.title = "The applicant must upload all documents first.";
        }
        if (approve) {
          approve.addEventListener("click", async function () {
            const ok = await ui.confirm({
              title: "Approve this account?",
              message: '<p>The ' + esc(record.submission_type.replace("_", " ")) + ' account for <strong>' + esc(user ? user.full_name : record.user_id) + '</strong> will be marked as verified. Public profile data becomes available.</p>',
              confirmLabel: "Approve verification",
              cancelLabel: "Cancel",
              tone: "success"
            });
            if (!ok) return;
            try {
              await reviewVerificationRequest(record.verification_id, "approved", null);  // server first
              VER.reviewAccountVerification(record.verification_id, "approved", null, ctx.user.user_id);
              ui.toast({ type: "success", title: "Account approved", message: "The account is now verified and visible in public data." });
              ctx.refresh();
            } catch (error) {
              ui.toast({ type: "error", title: "Could not approve account", message: error.message });
            }
          });
        }
        const reject = root.querySelector("[data-review-reject]");
        if (reject) {
          reject.addEventListener("click", async function () {
            const result = await ui.decision({
              title: "Reject this verification?",
              message: '<p>The applicant will see the rejection reason. A reason is required.</p>',
              requireReason: true,
              confirmLabel: "Reject verification",
              cancelLabel: "Keep pending",
              tone: "danger",
              kicker: "Account verification"
            });
            if (!result.confirmed) return;
            try {
              await reviewVerificationRequest(record.verification_id, "rejected", result.reason);  // server first
              VER.reviewAccountVerification(record.verification_id, "rejected", result.reason, ctx.user.user_id);
              ui.toast({ type: "success", title: "Verification rejected", message: "The applicant was notified with your reason." });
              ctx.refresh();
            } catch (error) {
              ui.toast({ type: "error", title: "Could not reject account", message: error.message });
            }
          });
        }
      }
    });
  }

  function accountVerification(ctx) {
    const state = { status: "pending", q: "" };

    function all() { return VER.getAccountVerifications({}); }
    function filtered() {
      return all().filter(function (record) {
        if (state.status !== "all" && record.status !== state.status) return false;
        if (state.q) {
          const user = C.user(record.user_id);
          const haystack = [user ? user.full_name : "", record.user_id, record.submission_type, record.verification_id].join(" ").toLowerCase();
          if (haystack.indexOf(state.q.toLowerCase()) === -1) return false;
        }
        return true;
      });
    }

    function card(record) {
      const user = C.user(record.user_id);
      return '<article class="request-card">' +
        '<div class="request-card-head">' +
          ui.avatar(user, 40) +
          '<div class="grow"><div class="request-card-title">' + esc(user ? user.full_name : record.user_id) + '</div>' +
            '<div class="request-card-sub">' + esc(record.submission_type.replace("_", " ")) + ' · ' + esc(record.user_id) + ' · ' + esc(record.verification_id.toUpperCase()) + '</div></div>' +
          ui.badge(record.status) +
        '</div>' +
        '<div class="request-card-meta">' +
          '<div class="meta-item">' + icon("calendar", 14) + '<span>Submitted: <strong>' + esc(U.fmtDate(record.submission_date)) + '</strong></span></div>' +
          '<div class="meta-item">' + icon("file-text", 14) + '<span>Documents: <strong>' + (record.submitted_documents || []).length + '</strong></span></div>' +
          (record.decision_date ? '<div class="meta-item">' + icon("check-circle", 14) + '<span>Decided: <strong>' + esc(U.fmtDate(record.decision_date)) + '</strong></span></div>' : '') +
        '</div>' +
        (record.rejection_reason ? '<div class="request-card-reason"><strong>Reason:</strong> ' + esc(record.rejection_reason) + '</div>' : "") +
        '<div class="request-card-footer">' +
          '<button type="button" class="btn btn-sm ' + (record.status === "pending" ? "btn-primary" : "btn-outline") + '" data-review-account="' + esc(record.verification_id) + '">' +
            (record.status === "pending" ? "Review submission" : "View decision") + '</button>' +
        '</div>' +
      '</article>';
    }

    function listHtml() {
      const items = filtered();
      if (!items.length) {
        return ui.emptyState({
          icon: "shield-check",
          title: "No verification records here",
          message: state.status === "pending" ? "The account verification queue is clear." : "Try another status or search term.",
          action: state.status === "pending" ? null : { label: "Show all", attrs: 'data-account-ver-all' }
        });
      }
      return '<div class="request-grid">' + items.map(card).join("") + '</div>';
    }

    function render() {
      const items = all();
      const counts = {
        all: items.length,
        pending: items.filter(function (v) { return v.status === "pending"; }).length,
        approved: items.filter(function (v) { return v.status === "approved"; }).length,
        rejected: items.filter(function (v) { return v.status === "rejected"; }).length
      };
      return ui.pageHeader({
        eyebrow: "Admin dashboard",
        title: "Account Verification",
        description: "Review interpreter, teacher and service-provider submissions. Approval makes public profile data available; rejection requires a reason.",
        actions: '<a class="btn btn-secondary" href="#verification-history">' + icon("list", 16) + ' Verification history</a>'
      }) +
      '<div class="tabs" role="tablist">' +
        [{ value: "pending", label: "Pending" }, { value: "approved", label: "Approved" },
         { value: "rejected", label: "Rejected" }, { value: "all", label: "All" }].map(function (tab) {
          const active = state.status === tab.value;
          return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" aria-selected="' + active +
            '" data-account-ver-status="' + tab.value + '">' + tab.label + '<span class="tab-count">' + counts[tab.value] + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="toolbar"><div class="toolbar-group">' +
        '<label class="search">' + icon("search", 16) +
          '<input type="search" id="account-ver-search" value="' + esc(state.q) + '" placeholder="Search verifications" aria-label="Search account verifications">' +
        '</label>' +
      '</div></div>' +
      '<div id="account-ver-list">' + listHtml() + '</div>';
    }

    function mount(root) {
      root.querySelectorAll("[data-account-ver-status]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          state.status = tab.getAttribute("data-account-ver-status");
          ctx.refresh();
        });
      });
      const search = root.querySelector("#account-ver-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const list = root.querySelector("#account-ver-list");
        if (list) list.innerHTML = listHtml();
      }, 120));

      root.addEventListener("click", function (event) {
        if (event.target.closest("[data-account-ver-all]")) { state.status = "all"; ctx.refresh(); return; }
        const review = event.target.closest("[data-review-account]");
        if (review) {
          const record = VER.getAccountVerificationById(review.getAttribute("data-review-account"));
          if (record && !review.disabled) {
            review.disabled = true;
            openAccountReview(ctx, record).finally(function () { review.disabled = false; });
          }
        }
      });
    }

    return { title: "Account Verification", render: render, mount: mount };
  }

  /* ------------------------------------------------------------
     Course verification
     ------------------------------------------------------------ */
  async function openCourseReview(ctx, record) {
    const course = COURSE.getCourseById(record.course_id);
    const creator = C.user(record.creator_user_id);
    const pending = record.status === "pending";
    let qualification = null;
    if (course && course.qualification_document_reference) {
      try {
        qualification = await resolveCourseQualification(record.creator_user_id, course.qualification_document_reference);
      } catch (error) {
        // Older submissions may have a filename without an uploaded file.
      }
    }
    const url = qualification ? courseQualificationUrl(record.creator_user_id, qualification.key) : "";
    const certificate = qualification
      ? '<div class="mt-4"><h3 class="small strong">Teaching certificate</h3>' +
        (qualification.mime_type === "application/pdf"
          ? '<iframe title="Teaching certificate" src="' + esc(url) + '" style="width:90px;max-width:100%;height:64px;border:1px solid var(--border,#ddd);border-radius:8px"></iframe>'
          : '<img alt="Teaching certificate" src="' + esc(url) + '" style="display:block;width:auto;height:auto;max-width:min(72px,100%);max-height:48px;object-fit:contain">') +
        '<a class="btn btn-secondary btn-sm mt-2" href="' + esc(url) + '" target="_blank" rel="noopener">Open full certificate</a></div>'
      : '<div class="form-note mt-3">No uploaded certificate is available. Ask the instructor to upload the certificate before approval.</div>';
    const body = '<div class="row row-3 mb-4">' + ui.avatar(creator, 40) +
      '<div><div class="small strong">' + esc(course ? course.title : "Course") + '</div>' +
        '<div class="xs faint">' + esc(course ? course.course_id.toUpperCase() : "") + ' · by ' + esc(creator ? creator.full_name : record.creator_user_id) + '</div></div>' +
      ui.badge(record.status) +
    '</div>' +
    (course ? '<p class="small muted" style="line-height:1.55">' + esc(course.description) + '</p>' : "") +
    '<div class="mt-3">' + ui.detailList([
      { label: "Creator", value: creator ? creator.full_name + " (" + creator.user_id + ")" : record.creator_user_id },
      { label: "Submitted", value: U.fmtDate(record.submission_date) },
      { label: "Course start", value: course ? U.fmtDateTime(course.start_datetime) : "—" },
      { label: "Duration", value: course ? U.durationLabel(course.duration) : "—" },
      { label: "Price", value: course ? (course.course_type === "paid" ? U.money(course.price, course.currency) : "Free") : "—" },
      { label: "Status", html: ui.badge(record.status) },
      ...(record.decision_date ? [{ label: "Decision date", value: U.fmtDate(record.decision_date) }] : []),
      ...(record.rejection_reason ? [{ label: "Rejection reason", value: record.rejection_reason }] : [])
    ]) + '</div>';

    ui.openModal({
      title: "Course verification review",
      kicker: record.verification_id.toUpperCase(),
      size: "lg",
      body: body + certificate,
      footer: reviewFooter(pending, "Approve course", "Reject course"),
      onMount: function (root) {
        const approve = root.querySelector("[data-review-approve]");
        if (approve && !qualification) {
          approve.disabled = true;
          approve.title = "An uploaded certificate is required.";
        }
        if (approve && qualification) {
          approve.addEventListener("click", async function () {
            const ok = await ui.confirm({
              title: "Approve this course?",
              message: '<p><strong>' + esc(course ? course.title : "This course") + '</strong> will become visible in public course discovery.</p>',
              confirmLabel: "Approve course",
              cancelLabel: "Cancel",
              tone: "success"
            });
            if (!ok) return;
            try {
              await reviewCourseOnServer(record.verification_id, "approved", null);
              await syncDashboardCourses();
              ui.toast({ type: "success", title: "Course approved", message: "The course is now available through the shared public course data." });
              ctx.refresh();
            } catch (error) {
              ui.toast({ type: "error", title: "Could not approve course", message: error.message });
            }
          });
        }
        const reject = root.querySelector("[data-review-reject]");
        if (reject) {
          reject.addEventListener("click", async function () {
            const result = await ui.decision({
              title: "Reject this course?",
              message: '<p>The instructor will see the rejection reason and can edit and resubmit the course.</p>',
              requireReason: true,
              confirmLabel: "Reject course",
              cancelLabel: "Keep pending",
              tone: "danger",
              kicker: "Course verification"
            });
            if (!result.confirmed) return;
            try {
              await reviewCourseOnServer(record.verification_id, "rejected", result.reason);
              await syncDashboardCourses();
              ui.toast({ type: "success", title: "Course rejected", message: "The instructor was notified with your reason." });
              ctx.refresh();
            } catch (error) {
              ui.toast({ type: "error", title: "Could not reject course", message: error.message });
            }
          });
        }
      }
    });
  }

  function courseVerification(ctx) {
    const state = { status: "pending", q: "" };

    function all() { return COURSE.getCourseVerifications({}); }
    function filtered() {
      return all().filter(function (record) {
        if (state.status !== "all" && record.status !== state.status) return false;
        if (state.q) {
          const course = COURSE.getCourseById(record.course_id);
          const creator = C.user(record.creator_user_id);
          const haystack = [course ? course.title : "", creator ? creator.full_name : "", record.course_id, record.verification_id].join(" ").toLowerCase();
          if (haystack.indexOf(state.q.toLowerCase()) === -1) return false;
        }
        return true;
      });
    }

    function card(record) {
      const course = COURSE.getCourseById(record.course_id);
      const creator = C.user(record.creator_user_id);
      return '<article class="request-card">' +
        '<div class="request-card-head">' +
          '<span class="request-row-icon green">' + icon("book-open", 18) + '</span>' +
          '<div class="grow"><div class="request-card-title">' + esc(course ? course.title : "Course") + '</div>' +
            '<div class="request-card-sub">' + esc(creator ? creator.full_name : "") + ' · ' + esc(record.course_id.toUpperCase()) + '</div></div>' +
          ui.badge(record.status) +
        '</div>' +
        '<div class="request-card-meta">' +
          '<div class="meta-item">' + icon("calendar", 14) + '<span>Submitted: <strong>' + esc(U.fmtDate(record.submission_date)) + '</strong></span></div>' +
          '<div class="meta-item">' + icon("calendar-check", 14) + '<span>Course start: <strong>' + (course ? esc(U.fmtDate(course.start_datetime)) : "—") + '</strong></span></div>' +
          '<div class="meta-item">' + icon("wallet", 14) + '<span>Price: <strong>' + (course ? (course.course_type === "paid" ? esc(U.money(course.price, course.currency)) : "Free") : "—") + '</strong></span></div>' +
        '</div>' +
        (record.rejection_reason ? '<div class="request-card-reason"><strong>Reason:</strong> ' + esc(record.rejection_reason) + '</div>' : "") +
        '<div class="request-card-footer">' +
          '<button type="button" class="btn btn-sm ' + (record.status === "pending" ? "btn-primary" : "btn-outline") + '" data-review-course-ver="' + esc(record.verification_id) + '">' +
            (record.status === "pending" ? "Review course" : "View decision") + '</button>' +
        '</div>' +
      '</article>';
    }

    function listHtml() {
      const items = filtered();
      if (!items.length) {
        return ui.emptyState({
          icon: "book-open",
          title: "No course reviews here",
          message: state.status === "pending" ? "The course verification queue is clear." : "Try another status or search term.",
          action: state.status === "pending" ? null : { label: "Show all", attrs: 'data-course-ver-all' }
        });
      }
      return '<div class="request-grid">' + items.map(card).join("") + '</div>';
    }

    function render() {
      const items = all();
      const counts = {
        all: items.length,
        pending: items.filter(function (v) { return v.status === "pending"; }).length,
        approved: items.filter(function (v) { return v.status === "approved"; }).length,
        rejected: items.filter(function (v) { return v.status === "rejected"; }).length
      };
      return ui.pageHeader({
        eyebrow: "Admin dashboard",
        title: "Course Verification",
        description: "Review course content, creator identity and the teaching qualification document. Only approved courses enter public course discovery."
      }) +
      '<div class="tabs" role="tablist">' +
        [{ value: "pending", label: "Pending" }, { value: "approved", label: "Approved" },
         { value: "rejected", label: "Rejected" }, { value: "all", label: "All" }].map(function (tab) {
          const active = state.status === tab.value;
          return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" aria-selected="' + active +
            '" data-course-ver-status="' + tab.value + '">' + tab.label + '<span class="tab-count">' + counts[tab.value] + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="toolbar"><div class="toolbar-group">' +
        '<label class="search">' + icon("search", 16) +
          '<input type="search" id="course-ver-search" value="' + esc(state.q) + '" placeholder="Search course reviews" aria-label="Search course verifications">' +
        '</label>' +
      '</div></div>' +
      '<div id="course-ver-list">' + listHtml() + '</div>';
    }

    function mount(root) {
      root.querySelectorAll("[data-course-ver-status]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          state.status = tab.getAttribute("data-course-ver-status");
          ctx.refresh();
        });
      });
      const search = root.querySelector("#course-ver-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const list = root.querySelector("#course-ver-list");
        if (list) list.innerHTML = listHtml();
      }, 120));

      root.addEventListener("click", function (event) {
        if (event.target.closest("[data-course-ver-all]")) { state.status = "all"; ctx.refresh(); return; }
        const review = event.target.closest("[data-review-course-ver]");
        if (review) {
          const record = ISHARA.store.get().verifications.course.find(function (v) {
            return v.verification_id === review.getAttribute("data-review-course-ver");
          });
          if (record) openCourseReview(ctx, record);
        }
      });
    }

    return { title: "Course Verification", render: render, mount: mount };
  }

  /* ------------------------------------------------------------
     Role upgrade requests
     ------------------------------------------------------------ */
  function openRoleUpgradeReview(ctx, record) {
    const user = C.user(record.user_id);
    const pending = record.status === "pending";
    const body = '<div class="row row-3 mb-4">' + ui.avatar(user, 40) +
      '<div><div class="small strong">' + esc(user ? user.full_name : record.user_id) + '</div>' +
        '<div class="xs faint">' + esc(record.user_id) + ' · requested role: teacher</div></div>' +
      ui.badge(record.status) +
    '</div>' +
    ui.detailList([
      { label: "Requested role", value: "Teacher (added to existing account)" },
      { label: "Specialty", value: record.specialty || "—" },
      { label: "Submitted", value: U.fmtDate(record.submission_date) },
      { label: "Status", html: ui.badge(record.status) },
      ...(record.decision_date ? [{ label: "Decision date", value: U.fmtDate(record.decision_date) }] : []),
      ...(record.rejection_reason ? [{ label: "Rejection reason", value: record.rejection_reason }] : [])
    ]) +
    '<div class="divider-label">Submitted qualification documents</div>' +
    documentsHtml(record.qualification_documents, record.request_id, "role-upgrade");

    ui.openModal({
      title: "Teaching role request",
      kicker: record.request_id.toUpperCase(),
      size: "lg",
      body: body,
      footer: reviewFooter(pending, "Approve and add role", "Reject request"),
      onMount: function (root) {
        const approve = root.querySelector("[data-review-approve]");
        if (approve && (!(record.qualification_documents || []).some(function (doc) { return doc.type === "qualification" && doc.document_id; }) ||
          !record.qualification_documents.every(function (doc) { return !!doc.document_id; }))) {
          approve.disabled = true;
          approve.title = "The applicant must upload all documents first.";
        }
        if (approve) {
          approve.addEventListener("click", async function () {
            const ok = await ui.confirm({
              title: "Add the teacher role?",
              message: '<p>The teacher role will be added to <strong>' + esc(user ? user.full_name : record.user_id) + '</strong>\'s existing account. No second account is created.</p>',
              confirmLabel: "Add teacher role",
              cancelLabel: "Cancel",
              tone: "success"
            });
            if (!ok) return;
            try {
              await reviewRoleUpgradeRequest(record.request_id, "approved", null);  // server first
              VER.reviewRoleUpgrade(record.request_id, "approved", null, ctx.user.user_id);
              ui.toast({ type: "success", title: "Teacher role added", message: "The interpreter can now use the interpreter-teacher dashboard." });
              ctx.refresh();
            } catch (error) {
              ui.toast({ type: "error", title: "Could not approve request", message: error.message });
            }
          });
        }
        const reject = root.querySelector("[data-review-reject]");
        if (reject) {
          reject.addEventListener("click", async function () {
            const result = await ui.decision({
              title: "Reject this teaching role request?",
              message: '<p>The interpreter will see the rejection reason. A reason is required.</p>',
              requireReason: true,
              confirmLabel: "Reject request",
              cancelLabel: "Keep pending",
              tone: "danger",
              kicker: "Role upgrade"
            });
            if (!result.confirmed) return;
            try {
              await reviewRoleUpgradeRequest(record.request_id, "rejected", result.reason);  // server first
              VER.reviewRoleUpgrade(record.request_id, "rejected", result.reason, ctx.user.user_id);
              ui.toast({ type: "success", title: "Request rejected", message: "The interpreter was notified with your reason." });
              ctx.refresh();
            } catch (error) {
              ui.toast({ type: "error", title: "Could not reject request", message: error.message });
            }
          });
        }
      }
    });
  }

  function roleUpgrades(ctx) {
    const state = { status: "pending", q: "" };

    function all() { return VER.getRoleUpgrades({}); }
    function filtered() {
      return all().filter(function (record) {
        if (state.status !== "all" && record.status !== state.status) return false;
        if (state.q) {
          const user = C.user(record.user_id);
          const haystack = [user ? user.full_name : "", record.user_id, record.specialty, record.request_id].join(" ").toLowerCase();
          if (haystack.indexOf(state.q.toLowerCase()) === -1) return false;
        }
        return true;
      });
    }

    function card(record) {
      const user = C.user(record.user_id);
      return '<article class="request-card">' +
        '<div class="request-card-head">' +
          ui.avatar(user, 40) +
          '<div class="grow"><div class="request-card-title">' + esc(user ? user.full_name : record.user_id) + '</div>' +
            '<div class="request-card-sub">Requested teacher role · ' + esc(record.request_id.toUpperCase()) + '</div></div>' +
          ui.badge(record.status) +
        '</div>' +
        '<div class="request-card-meta">' +
          '<div class="meta-item">' + icon("calendar", 14) + '<span>Submitted: <strong>' + esc(U.fmtDate(record.submission_date)) + '</strong></span></div>' +
          '<div class="meta-item">' + icon("award", 14) + '<span>Specialty: <strong>' + esc(record.specialty || "—") + '</strong></span></div>' +
          '<div class="meta-item">' + icon("file-text", 14) + '<span>Documents: <strong>' + (record.qualification_documents || []).length + '</strong></span></div>' +
        '</div>' +
        (record.rejection_reason ? '<div class="request-card-reason"><strong>Reason:</strong> ' + esc(record.rejection_reason) + '</div>' : "") +
        '<div class="request-card-footer">' +
          '<button type="button" class="btn btn-sm ' + (record.status === "pending" ? "btn-primary" : "btn-outline") + '" data-review-role="' + esc(record.request_id) + '">' +
            (record.status === "pending" ? "Review request" : "View decision") + '</button>' +
          (record.status === "approved"
            ? '<a class="btn btn-secondary btn-sm" href="../interpreter-teacher/interpreter-teacher.html?as=' + esc(record.user_id) + '">Open dashboard</a>' : '') +
        '</div>' +
      '</article>';
    }

    function listHtml() {
      const items = filtered();
      if (!items.length) {
        return ui.emptyState({
          icon: "award",
          title: "No role upgrade requests here",
          message: state.status === "pending" ? "The teaching role queue is clear." : "Try another status or search term.",
          action: state.status === "pending" ? null : { label: "Show all", attrs: 'data-role-all' }
        });
      }
      return '<div class="request-grid">' + items.map(card).join("") + '</div>';
    }

    function render() {
      const items = all();
      const counts = {
        all: items.length,
        pending: items.filter(function (r) { return r.status === "pending"; }).length,
        approved: items.filter(function (r) { return r.status === "approved"; }).length,
        rejected: items.filter(function (r) { return r.status === "rejected"; }).length
      };
      return ui.pageHeader({
        eyebrow: "Admin dashboard",
        title: "Role Upgrade Requests",
        description: "Review teaching qualification documents from existing interpreters. Approval adds the teacher role to the same account.",
        actions: '<a class="btn btn-secondary" href="#verification-history">' + icon("list", 16) + ' Verification history</a>'
      }) +
      '<div class="tabs" role="tablist">' +
        [{ value: "pending", label: "Pending" }, { value: "approved", label: "Approved" },
         { value: "rejected", label: "Rejected" }, { value: "all", label: "All" }].map(function (tab) {
          const active = state.status === tab.value;
          return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" aria-selected="' + active +
            '" data-role-status="' + tab.value + '">' + tab.label + '<span class="tab-count">' + counts[tab.value] + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="toolbar"><div class="toolbar-group">' +
        '<label class="search">' + icon("search", 16) +
          '<input type="search" id="role-search" value="' + esc(state.q) + '" placeholder="Search interpreter or request" aria-label="Search role upgrade requests">' +
        '</label>' +
      '</div></div>' +
      '<div id="role-list">' + listHtml() + '</div>';
    }

    function mount(root) {
      root.querySelectorAll("[data-role-status]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          state.status = tab.getAttribute("data-role-status");
          ctx.refresh();
        });
      });
      const search = root.querySelector("#role-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const list = root.querySelector("#role-list");
        if (list) list.innerHTML = listHtml();
      }, 120));

      root.addEventListener("click", function (event) {
        if (event.target.closest("[data-role-all]")) { state.status = "all"; ctx.refresh(); return; }
        const review = event.target.closest("[data-review-role]");
        if (review) {
          const record = VER.getRoleUpgradeById(review.getAttribute("data-review-role"));
          if (record) openRoleUpgradeReview(ctx, record);
        }
      });
    }

    return { title: "Role Upgrade Requests", render: render, mount: mount };
  }

  /* ------------------------------------------------------------
     Account management
     ------------------------------------------------------------ */
  function openUserModal(ctx, user) {
    const verification = USER.getVerificationStatus(user.user_id);
    const customer = ISHARA.services.profile.getCustomer(user.user_id);
    const interpreter = ISHARA.services.profile.getInterpreter(user.user_id);
    const teacher = ISHARA.services.profile.getTeacher(user.user_id);
    const provider = ISHARA.services.profile.getProvider(user.user_id);
    const body = '<div class="row row-3 mb-4">' + ui.avatar(user, 52) +
      '<div><div class="small strong">' + esc(user.full_name) + '</div>' +
        '<div class="xs faint">' + esc(user.user_id) + ' · joined ' + esc(U.fmtDate(user.created_at)) + '</div></div>' +
      ui.badge(user.account_status) +
    '</div>' +
    ui.detailList([
      { label: "Email", value: user.email },
      { label: "Phone", value: user.phone },
      { label: "Roles", value: user.roles.map(U.roleLabel).join(", ") },
      { label: "Verification", value: verification ? U.statusLabel(verification) : "Not required" },
      ...(customer ? [{ label: "Customer location", value: (customer.location.city || "") + (customer.location.country ? ", " + customer.location.country : "") }] : []),
      ...(interpreter ? [{ label: "Interpreter languages", value: (interpreter.languages || []).join(", ") }] : []),
      ...(teacher ? [{ label: "Teaching specialties", value: (teacher.specialties || []).join(", ") }] : []),
      ...(provider ? [{ label: "Organization", value: provider.organization_name }] : [])
    ]) +
    '<div class="form-note mt-3">Admins can suspend or reactivate accounts but cannot delete them. Public profile data is hidden while an account is suspended.</div>';

    ui.openModal({
      title: "Account details",
      kicker: "Admin · Account management",
      size: "md",
      body: body,
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Close</button>' +
        (user.user_id !== ctx.user.user_id
          ? '<button type="button" class="btn ' + (user.account_status === "suspended" ? "btn-success" : "btn-danger") + '" data-admin-status="' + esc(user.user_id) + '">' +
            (user.account_status === "suspended" ? "Reactivate account" : "Suspend account") + '</button>'
          : ''),
      onMount: function (root) {
        const statusBtn = root.querySelector("[data-admin-status]");
        if (!statusBtn) return;
        statusBtn.addEventListener("click", async function () {
          const suspend = user.account_status !== "suspended";
          if (suspend) {
            const result = await ui.decision({
              title: "Suspend this account?",
              message: '<p><strong>' + esc(user.full_name) + '</strong> will lose access to the dashboards and the public profile will be hidden. A reason is required for the audit trail.</p>',
              requireReason: true,
              confirmLabel: "Suspend account",
              cancelLabel: "Cancel",
              tone: "danger",
              kicker: "Account management"
            });
            if (!result.confirmed) return;
            try {
              ISHARA.store.update(function (db) {
                USER.setStatusIn(db, user.user_id, "suspended");
                VER.pushHistory(db, {
                  verification_type: "account_status",
                  reference_id: user.user_id,
                  target_user_id: user.user_id,
                  admin_id: ctx.user.user_id,
                  decision: "suspended",
                  reason: result.reason,
                  created_at: new Date().toISOString(),
                  title: "Account suspended — " + user.full_name
                });
                ISHARA.services.notification.push(db, user.user_id, {
                  type: "system",
                  title: "Account suspended",
                  message: "Your ISHARA account was suspended. Reason: " + result.reason,
                  link: "#help"
                });
              }, "account-suspended");
              ui.toast({ type: "success", title: "Account suspended", message: "The account is hidden from public data." });
              ctx.refresh();
            } catch (error) {
              ui.toast({ type: "error", title: "Could not suspend account", message: error.message });
            }
          } else {
            const ok = await ui.confirm({
              title: "Reactivate this account?",
              message: '<p><strong>' + esc(user.full_name) + '</strong> will regain dashboard access and public profile visibility.</p>',
              confirmLabel: "Reactivate account",
              cancelLabel: "Cancel",
              tone: "success"
            });
            if (!ok) return;
            try {
              ISHARA.store.update(function (db) {
                USER.setStatusIn(db, user.user_id, "active");
                VER.pushHistory(db, {
                  verification_type: "account_status",
                  reference_id: user.user_id,
                  target_user_id: user.user_id,
                  admin_id: ctx.user.user_id,
                  decision: "reactivated",
                  reason: null,
                  created_at: new Date().toISOString(),
                  title: "Account reactivated — " + user.full_name
                });
                ISHARA.services.notification.push(db, user.user_id, {
                  type: "system",
                  title: "Account reactivated",
                  message: "Your ISHARA account is active again.",
                  link: "#help"
                });
              }, "account-reactivated");
              ui.toast({ type: "success", title: "Account reactivated", message: "The account is active again." });
              ctx.refresh();
            } catch (error) {
              ui.toast({ type: "error", title: "Could not reactivate account", message: error.message });
            }
          }
        });
      }
    });
  }

  function accountManagement(ctx) {
    const state = { role: "all", status: "all", q: "" };

    function filtered() {
      return USER.getAll().filter(function (user) {
        if (state.role !== "all" && user.roles.indexOf(state.role) === -1) return false;
        if (state.status !== "all" && user.account_status !== state.status) return false;
        if (state.q) {
          const haystack = [user.full_name, user.email, user.user_id, user.roles.join(" ")].join(" ").toLowerCase();
          if (haystack.indexOf(state.q.toLowerCase()) === -1) return false;
        }
        return true;
      });
    }

    function tableHtml() {
      const users = filtered();
      if (!users.length) return ui.emptyState({ icon: "users", title: "No accounts match", message: "Try another role or status filter.", compact: true });
      return '<div class="table-wrap"><table class="table"><thead><tr>' +
        '<th>User</th><th>Roles</th><th>Account status</th><th>Verification</th><th>Joined</th><th></th>' +
      '</tr></thead><tbody>' + users.map(function (user) {
        const verification = USER.getVerificationStatus(user.user_id);
        return '<tr>' +
          '<td><div class="cell-main">' + ui.avatar(user, 32) + '<div><div class="cell-title">' + esc(user.full_name) + '</div>' +
            '<div class="cell-sub">' + esc(user.user_id) + ' · ' + esc(user.email) + '</div></div></div></td>' +
          '<td>' + user.roles.map(function (role) { return '<span class="tag">' + esc(U.roleLabel(role)) + '</span>'; }).join(" ") + '</td>' +
          '<td>' + ui.badge(user.account_status) + '</td>' +
          '<td>' + (verification ? ui.badge(verification) : '<span class="faint small">Not required</span>') + '</td>' +
          '<td class="nowrap">' + esc(U.fmtDate(user.created_at)) + '</td>' +
          '<td><div class="actions"><button type="button" class="btn btn-outline btn-sm" data-admin-user="' + esc(user.user_id) + '">View</button></div></td>' +
        '</tr>';
      }).join("") + '</tbody></table></div>';
    }

    function render() {
      return ui.pageHeader({
        eyebrow: "Admin dashboard",
        title: "Account Management",
        description: "Search and inspect every central account. Admins can suspend or reactivate accounts; deletion is intentionally not available.",
        actions: '<a class="btn btn-secondary" href="#verification-history">' + icon("list", 16) + ' Audit history</a>'
      }) +
      '<div class="toolbar">' +
        '<div class="toolbar-group">' +
          '<label class="search">' + icon("search", 16) +
            '<input type="search" id="admin-user-search" value="' + esc(state.q) + '" placeholder="Search name, email or user ID" aria-label="Search accounts">' +
          '</label>' +
        '</div>' +
        '<div class="toolbar-group">' +
          ui.selectInline({
            id: "admin-role-filter", value: state.role, ariaLabel: "Filter by role",
            options: [
              { value: "all", label: "All roles" },
              { value: "customer", label: "Customers" },
              { value: "interpreter", label: "Interpreters" },
              { value: "teacher", label: "Teachers" },
              { value: "service_provider", label: "Service providers" },
              { value: "admin", label: "Administrators" }
            ]
          }) +
          ui.selectInline({
            id: "admin-status-filter", value: state.status, ariaLabel: "Filter by account status",
            options: [
              { value: "all", label: "All statuses" },
              { value: "active", label: "Active" },
              { value: "pending_verification", label: "Pending verification" },
              { value: "suspended", label: "Suspended" }
            ]
          }) +
        '</div>' +
      '</div>' +
      ui.card({
        title: "All accounts",
        subtitle: "Central identities across ISHARA.",
        body: '<div id="admin-user-table">' + tableHtml() + '</div>'
      });
    }

    function mount(root) {
      const search = root.querySelector("#admin-user-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const table = root.querySelector("#admin-user-table");
        if (table) table.innerHTML = tableHtml();
      }, 120));
      const role = root.querySelector("#admin-role-filter");
      if (role) role.addEventListener("change", function () {
        state.role = role.value;
        const table = root.querySelector("#admin-user-table");
        if (table) table.innerHTML = tableHtml();
      });
      const status = root.querySelector("#admin-status-filter");
      if (status) status.addEventListener("change", function () {
        state.status = status.value;
        const table = root.querySelector("#admin-user-table");
        if (table) table.innerHTML = tableHtml();
      });

      root.addEventListener("click", function (event) {
        const btn = event.target.closest("[data-admin-user]");
        if (!btn) return;
        const user = USER.getById(btn.getAttribute("data-admin-user"));
        if (user) openUserModal(ctx, user);
      });
    }

    return { title: "Account Management", render: render, mount: mount };
  }

  /* ------------------------------------------------------------
     Verification history
     ------------------------------------------------------------ */
  function verificationHistory(ctx) {
    const state = { type: "all", decision: "all", q: "" };

    function filtered() {
      return VER.getHistory({ type: state.type, decision: state.decision, search: state.q });
    }

    function tableHtml() {
      const items = filtered();
      if (!items.length) return ui.emptyState({ icon: "list", title: "No history records", message: "Administrative decisions will appear here.", compact: true });
      return '<div class="table-wrap"><table class="table"><thead><tr>' +
        '<th>Date</th><th>Type</th><th>Target</th><th>Decision</th><th>Reason</th><th>Admin</th>' +
      '</tr></thead><tbody>' + items.map(function (item) {
        const target = C.user(item.target_user_id);
        const admin = C.user(item.admin_id);
        return '<tr>' +
          '<td class="nowrap">' + esc(U.fmtDate(item.created_at)) + '</td>' +
          '<td><span class="tag">' + esc(item.verification_type.replace("_", " ")) + '</span></td>' +
          '<td><div class="cell-title">' + esc(target ? target.full_name : item.target_user_id) + '</div>' +
            '<div class="cell-sub">' + esc(item.title) + '</div></td>' +
          '<td>' + ui.badge(item.decision) + '</td>' +
          '<td style="max-width:260px"><span class="small muted" title="' + esc(item.reason || "") + '">' +
            esc(item.reason ? U.truncate(item.reason, 70) : "—") + '</span></td>' +
          '<td>' + esc(admin ? admin.full_name : item.admin_id) + '</td>' +
        '</tr>';
      }).join("") + '</tbody></table></div>';
    }

    function render() {
      return ui.pageHeader({
        eyebrow: "Admin dashboard",
        title: "Verification History",
        description: "A permanent audit trail of account, course and role-upgrade decisions. Approved and rejected submissions are never deleted.",
        actions: '<a class="btn btn-secondary" href="#account-verification">' + icon("shield-check", 16) + ' Verification queues</a>'
      }) +
      '<div class="toolbar">' +
        '<div class="toolbar-group">' +
          '<label class="search">' + icon("search", 16) +
            '<input type="search" id="history-search" value="' + esc(state.q) + '" placeholder="Search history" aria-label="Search verification history">' +
          '</label>' +
        '</div>' +
        '<div class="toolbar-group">' +
          ui.selectInline({
            id: "history-type", value: state.type, ariaLabel: "Filter by verification type",
            options: [
              { value: "all", label: "All types" },
              { value: "account", label: "Account" },
              { value: "course", label: "Course" },
              { value: "role_upgrade", label: "Role upgrade" },
              { value: "account_status", label: "Account status" }
            ]
          }) +
          ui.selectInline({
            id: "history-decision", value: state.decision, ariaLabel: "Filter by decision",
            options: [
              { value: "all", label: "All decisions" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
              { value: "suspended", label: "Suspended" },
              { value: "reactivated", label: "Reactivated" }
            ]
          }) +
        '</div>' +
      '</div>' +
      ui.card({
        title: "Audit trail",
        subtitle: "Newest decisions first.",
        body: '<div id="history-table">' + tableHtml() + '</div>'
      });
    }

    function mount(root) {
      const search = root.querySelector("#history-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const table = root.querySelector("#history-table");
        if (table) table.innerHTML = tableHtml();
      }, 120));
      const type = root.querySelector("#history-type");
      if (type) type.addEventListener("change", function () {
        state.type = type.value;
        const table = root.querySelector("#history-table");
        if (table) table.innerHTML = tableHtml();
      });
      const decision = root.querySelector("#history-decision");
      if (decision) decision.addEventListener("change", function () {
        state.decision = decision.value;
        const table = root.querySelector("#history-table");
        if (table) table.innerHTML = tableHtml();
      });
    }

    return { title: "Verification History", render: render, mount: mount };
  }

  ISHARA.features.adminPages = {
    accountVerification: accountVerification,
    courseVerification: courseVerification,
    roleUpgrades: roleUpgrades,
    accountManagement: accountManagement,
    verificationHistory: verificationHistory
  };
})();
