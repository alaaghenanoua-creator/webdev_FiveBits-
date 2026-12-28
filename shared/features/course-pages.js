/* ============================================================
   ISHARA — Course pages
   Teachers and interpreter-teachers create courses, track admin
   verification and review student enrollment requests.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const C = ISHARA.features.common;
  const COURSE = ISHARA.services.course;
  const REQ = ISHARA.services.request;

  ISHARA.features.coursePages = {};

  function esc(v) { return U.escapeHtml(v); }

  function customerProfileLink(request, name) {
    const href = "../../customer-profile.html?id=" + encodeURIComponent(request.cust_id) +
      "&type=course&request=" + encodeURIComponent(request.request_id);
    return '<a class="customer-profile-link" href="' + esc(href) + '">' + esc(name) + '</a>';
  }

  function durationOptions() {
    return [30, 45, 60, 90, 120, 180, 240].map(function (value) {
      return { value: value, label: U.durationLabel(value) };
    });
  }

  function courseCard(course, ctx) {
    const verification = COURSE.getCourseVerification(course.course_id);
    const enrollments = COURSE.getEnrollments(course.course_id);
    const pending = course.verification_status === "pending";
    const rejected = course.verification_status === "rejected";
    const approved = course.verification_status === "approved";
    return '<article class="request-card">' +
      '<div class="request-card-head">' +
        '<span class="request-row-icon green">' + icon("book-open", 18) + '</span>' +
        '<div class="grow"><div class="request-card-title">' + esc(course.title) + '</div>' +
          '<div class="request-card-sub">Created ' + esc(U.fmtDate(course.created_at)) + ' · ' + esc(course.course_id.toUpperCase()) + '</div></div>' +
        ui.badge(course.verification_status, pending ? "Pending review" : undefined) +
      '</div>' +
      '<p class="small muted" style="line-height:1.55">' + esc(U.truncate(course.description, 170)) + '</p>' +
      '<div class="request-card-meta">' +
        '<div class="meta-item">' + icon("calendar", 14) + '<span>Start: <strong>' + esc(U.fmtDateTime(course.start_datetime)) + '</strong></span></div>' +
        '<div class="meta-item">' + icon("clock", 14) + '<span>Duration: <strong>' + esc(U.durationLabel(course.duration)) + '</strong></span></div>' +
        '<div class="meta-item">' + icon("wallet", 14) + '<span>Price: <strong>' + (course.course_type === "paid" ? esc(U.money(course.price, course.currency)) : "Free") + '</strong></span></div>' +
        '<div class="meta-item">' + icon("users", 14) + '<span>Enrollments: <strong>' + enrollments.length + '</strong></span></div>' +
      '</div>' +
      (rejected && course.admin_decision && course.admin_decision.rejection_reason
        ? '<div class="request-card-reason"><strong>Rejection reason:</strong> ' + esc(course.admin_decision.rejection_reason) + '</div>' : "") +
      (approved
        ? '<div class="request-card-reason neutral"><strong>Approved.</strong> This course is available to future public course discovery.</div>' : "") +
      (pending
        ? '<div class="request-card-reason neutral"><strong>Waiting for admin review.</strong> Submitted ' + (verification ? esc(U.fmtDate(verification.submission_date)) : "recently") + '.</div>' : "") +
      '<div class="request-card-footer">' +
        '<button type="button" class="btn btn-sm btn-outline" data-course-enrollments="' + esc(course.course_id) + '">View enrollments</button>' +
        (pending ? '<button type="button" class="btn btn-sm btn-secondary" data-edit-course="' + esc(course.course_id) + '">Edit</button>' : "") +
        (rejected ? '<button type="button" class="btn btn-sm btn-primary" data-resubmit-course="' + esc(course.course_id) + '">Edit &amp; resubmit</button>' : "") +
      '</div>' +
    '</article>';
  }

  function myCourses(ctx) {
    const state = { status: "all", q: "" };

    function all() { return COURSE.getCoursesByCreator(ctx.user.user_id); }
    function filtered() {
      return all().filter(function (course) {
        if (state.status !== "all" && course.verification_status !== state.status) return false;
        if (state.q) {
          const haystack = [course.title, course.description, course.course_id].join(" ").toLowerCase();
          if (haystack.indexOf(state.q.toLowerCase()) === -1) return false;
        }
        return true;
      });
    }

    function listHtml() {
      const items = filtered();
      if (!items.length) {
        if (state.q || state.status !== "all") {
          return ui.emptyState({
            icon: "search",
            title: "No courses match these filters",
            message: "Try another verification status or search term.",
            action: { label: "Clear filters", attrs: 'data-clear-course-filters' }
          });
        }
        return ui.emptyState({
          icon: "book-open",
          title: "You have not created a course yet",
          message: "Create a course, attach your teaching qualification reference and submit it for admin verification.",
          action: { label: "Create your first course", attrs: 'data-new-course' }
        });
      }
      return '<div class="request-grid">' + items.map(function (course) { return courseCard(course, ctx); }).join("") + '</div>';
    }

    function render() {
      const items = all();
      const counts = {
        all: items.length,
        pending: items.filter(function (c) { return c.verification_status === "pending"; }).length,
        approved: items.filter(function (c) { return c.verification_status === "approved"; }).length,
        rejected: items.filter(function (c) { return c.verification_status === "rejected"; }).length
      };
      return ui.pageHeader({
        eyebrow: "Teaching",
        title: "My Courses",
        description: "Create and manage your courses. Every new course is submitted for admin verification before it can appear in public course discovery.",
        actions: '<button type="button" class="btn btn-primary" data-new-course>' + icon("plus", 16) + ' New course</button>'
      }) +
      '<div class="tabs" role="tablist">' +
        [{ value: "all", label: "All" }, { value: "pending", label: "Pending" },
         { value: "approved", label: "Approved" }, { value: "rejected", label: "Rejected" }].map(function (tab) {
          const active = state.status === tab.value;
          return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" aria-selected="' + active +
            '" data-course-status="' + tab.value + '">' + tab.label + '<span class="tab-count">' + counts[tab.value] + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="toolbar"><div class="toolbar-group">' +
        '<label class="search">' + icon("search", 16) +
          '<input type="search" id="course-search" value="' + esc(state.q) + '" placeholder="Search courses" aria-label="Search courses">' +
        '</label>' +
      '</div></div>' +
      '<div id="course-list">' + listHtml() + '</div>';
    }

    function mount(root) {
      root.querySelectorAll("[data-course-status]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          state.status = tab.getAttribute("data-course-status");
          ctx.refresh();
        });
      });
      const search = root.querySelector("#course-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const list = root.querySelector("#course-list");
        if (list) list.innerHTML = listHtml();
      }, 120));

      root.addEventListener("click", function (event) {
        if (event.target.closest("[data-clear-course-filters]")) {
          state.status = "all"; state.q = "";
          ctx.refresh();
          return;
        }
        if (event.target.closest("[data-new-course]")) {
          const gate = COURSE.canCreateCourse(ctx.user.user_id);
          if (!gate.allowed) {
            C.openInfoModal({
              title: "Course creation unavailable",
              icon: "lock",
              body: '<p>' + esc(gate.reason) + '</p><p class="small muted mt-3">Account and qualification verification is handled by the admin team.</p>'
            });
            return;
          }
          openCourseForm(ctx, null);
          return;
        }
        const edit = event.target.closest("[data-edit-course]");
        if (edit) {
          openCourseForm(ctx, COURSE.getCourseById(edit.getAttribute("data-edit-course")));
          return;
        }
        const resubmit = event.target.closest("[data-resubmit-course]");
        if (resubmit) {
          openCourseForm(ctx, COURSE.getCourseById(resubmit.getAttribute("data-resubmit-course")), true);
          return;
        }
        const enrollments = event.target.closest("[data-course-enrollments]");
        if (enrollments) {
          openEnrollmentsModal(ctx, COURSE.getCourseById(enrollments.getAttribute("data-course-enrollments")));
        }
      });
    }

    return { title: "My Courses", render: render, mount: mount };
  }

  function openEnrollmentsModal(ctx, course) {
    if (!course) return;
    const list = COURSE.getEnrollments(course.course_id);
    const body = list.length
      ? '<div class="stack stack-3">' + list.map(function (request) {
          const student = C.user(request.cust_id);
          return '<div class="info-tile">' +
            '<div class="row between start wrap row-3">' +
              '<div class="row row-3">' + ui.avatar(student, 32) +
                '<div><div class="cell-title">' + customerProfileLink(request, student ? student.full_name : request.cust_id) + '</div>' +
                '<div class="cell-sub">Requested ' + esc(U.fmtDate(request.created_at)) + '</div></div>' +
              '</div>' +
              ui.badge(request.status) +
            '</div>' +
            (request.additional_info ? '<p class="small muted mt-2">' + esc(request.additional_info) + '</p>' : "") +
            (request.decision_reason ? '<p class="small text-error mt-2"><strong>Reason:</strong> ' + esc(request.decision_reason) + '</p>' : "") +
          '</div>';
        }).join("") + '</div>'
      : ui.emptyState({ icon: "users", title: "No enrollment requests yet", message: "Student requests for this course will appear here.", compact: true });
    ui.openModal({
      title: "Enrollment requests",
      kicker: course.title,
      size: "lg",
      body: body,
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Close</button>'
    });
  }

  function openCourseForm(ctx, course, resubmit) {
    const teacher = ISHARA.services.profile.getTeacher(ctx.user.user_id);
    const editing = !!course;
    const isRejected = course && course.verification_status === "rejected";
    const defaultStart = new Date();
    defaultStart.setDate(defaultStart.getDate() + 7);
    defaultStart.setHours(18, 0, 0, 0);

    const body = '<form id="course-form" class="form" novalidate>' +
      '<div class="form-grid">' +
        ui.field({
          label: "Course title", name: "title", type: "text", required: true, full: true,
          value: course ? course.title : "", placeholder: "e.g. Introduction to workplace sign language",
          maxlength: 90
        }) +
        ui.field({
          label: "Short description", name: "description", type: "textarea", required: true, full: true, rows: 4,
          value: course ? course.description : "", maxlength: 400,
          placeholder: "What will students learn, and who is the course for?",
          help: "At least 20 characters. This description will also be shown on public course pages after approval."
        }) +
        ui.field({
          label: "Start date & time", name: "start_datetime", type: "datetime-local", required: true,
          value: course ? U.toInputValue(course.start_datetime) : U.toInputValue(defaultStart),
          min: U.toInputValue(new Date())
        }) +
        ui.field({
          label: "Duration", name: "duration", type: "select", required: true,
          options: durationOptions(), value: course ? course.duration : 90
        }) +
        '<div class="field field-full"><span class="field-label">Course type<span class="req" aria-hidden="true">*</span></span>' +
          ui.radioCards({
            name: "course_type",
            value: course ? course.course_type : "free",
            options: [
              { value: "free", label: "Free", description: "No payment required from students" },
              { value: "paid", label: "Paid", description: "Set a price in DZD" }
            ]
          }) + '</div>' +
        '<div class="field field-full" id="price-field" ' + (course && course.course_type === "paid" ? "" : "hidden") + '>' +
          ui.field({
            label: "Price", name: "price", type: "number", min: 1, step: 1,
            value: course && course.price != null ? course.price : "",
            help: "Only for paid courses."
          }) +
        '</div>' +
        '<label class="field field-full"><span class="field-label">Teaching certificate</span>' +
          '<select name="qualification_document_reference"><option value="">Choose an uploaded certificate</option></select>' +
          '<span class="field-help" id="qualification-help">Loading available certificates…</span></label>' +
        '<label class="field field-full"><span class="field-label">Or upload a certificate</span>' +
          '<input type="file" name="qualification_file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg">' +
          '<span class="field-help">PDF, PNG or JPEG, up to 5 MB.</span></label>' +
        '<div class="form-note field-full">Every course is reviewed by the admin team. Only approved courses become visible in public course discovery. Your account verification and the course review are separate checks.</div>' +
      '</div>' +
    '</form>';

    const footer = '<button type="button" class="btn btn-outline" data-modal-close>Cancel</button>' +
      '<button type="submit" form="course-form" class="btn btn-primary" id="course-submit">' +
      (editing ? (isRejected || resubmit ? "Resubmit for review" : "Save changes") : "Submit for review") + '</button>';

    ui.openModal({
      title: editing ? (isRejected || resubmit ? "Edit and resubmit course" : "Edit course") : "Create a new course",
      kicker: editing ? course.course_id.toUpperCase() : "Teacher dashboard",
      size: "lg",
      body: body,
      footer: footer,
      onMount: function (root, close) {
        const form = root.querySelector("#course-form");
        const submit = root.querySelector("#course-submit");
        const priceField = root.querySelector("#price-field");

        const qualification = form.elements.qualification_document_reference;
        const help = root.querySelector("#qualification-help");
        getCourseQualifications(ctx.user.user_id).then(function (docs) {
          docs.forEach(function (doc) {
            qualification.add(new Option(doc.name + " · " + doc.reference, doc.key));
          });
          if (course) {
            const ref = course.qualification_document_reference;
            const match = docs.find(function (doc) { return doc.key === ref || doc.reference === ref; });
            if (match) qualification.value = match.key;
          }
          help.textContent = docs.length ? "Select a certificate already on file or upload a new one." :
            "No teaching certificate is on file. Upload one below.";
        }).catch(function () {
          help.textContent = "Could not load certificates. You can upload a new one.";
        });

        form.querySelectorAll('[name="course_type"]').forEach(function (input) {
          input.addEventListener("change", function () {
            if (priceField) priceField.hidden = input.value !== "paid" || !input.checked;
          });
        });

        form.addEventListener("submit", async function (event) {
          event.preventDefault();
          const values = ui.serialize(form);
          const file = form.elements.qualification_file.files[0];
          if (file) values.qualification_document_reference = "upload-pending";
          const result = ISHARA.validate(values, {
            title: [ISHARA.validators.required("Add a course title."), ISHARA.validators.minLength(4, "Use at least 4 characters.")],
            description: [ISHARA.validators.required("Add a short description."), ISHARA.validators.minLength(20, "Use at least 20 characters.")],
            start_datetime: [ISHARA.validators.required("Choose a start date and time."), ISHARA.validators.future("Choose a start date in the future.")],
            duration: [ISHARA.validators.required("Choose a duration.")],
            course_type: [ISHARA.validators.required("Choose free or paid.")],
            price: [function (value, all) { return all.course_type !== "paid" || (Number(value) > 0) ? true : "A paid course needs a price greater than zero."; }],
            qualification_document_reference: [ISHARA.validators.required("Add the qualification document reference.")]
          });
          if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
          submit.disabled = true;
          submit.classList.add("is-loading");
          try {
            if (file) {
              if (file.size > 5 * 1024 * 1024) throw new Error("Certificate must be at most 5 MB.");
              const uploaded = await uploadCourseQualification(file);
              values.qualification_document_reference = uploaded.key;
            }
            const payload = {
              title: values.title,
              description: values.description,
              start_datetime: U.fromInputValue(values.start_datetime),
              duration: Number(values.duration),
              course_type: values.course_type,
              price: values.course_type === "paid" ? Number(values.price) : null,
              currency: "DZD",
              qualification_document_reference: values.qualification_document_reference
            };
            if (editing) {
              await updateCourse(course.course_id, payload);
              await syncDashboardCourses();
              ui.toast({
                type: "success",
                title: isRejected ? "Course resubmitted" : "Course updated",
                message: isRejected ? "The admin team will review the updated course." : "Your changes were saved."
              });
            } else {
              await createCourse(payload);
              await syncDashboardCourses();
              ui.toast({ type: "success", title: "Course submitted", message: "Your course is now waiting for admin verification." });
            }
            close();
            ctx.refresh();
          } catch (error) {
            submit.disabled = false;
            submit.classList.remove("is-loading");
            ui.toast({ type: "error", title: "Could not save course", message: error.message });
          }
        });
      }
    });
  }

  function courseRequests(ctx) {
    const state = { status: "pending", q: "" };

    function all() { return REQ.getCourseRequests({ creatorUserId: ctx.user.user_id }); }
    function filtered() {
      return all().filter(function (request) {
        if (state.status !== "all" && request.status !== state.status) return false;
        if (state.q) {
          const student = C.user(request.cust_id);
          const course = COURSE.getCourseById(request.course_id);
          const haystack = [student ? student.full_name : "", course ? course.title : "", request.request_id].join(" ").toLowerCase();
          if (haystack.indexOf(state.q.toLowerCase()) === -1) return false;
        }
        return true;
      });
    }

    function card(request) {
      const student = C.user(request.cust_id);
      const course = COURSE.getCourseById(request.course_id);
      return '<article class="request-card">' +
        '<div class="request-card-head">' +
          ui.avatar(student, 36) +
          '<div class="grow"><div class="request-card-title">' + customerProfileLink(request, student ? student.full_name : request.cust_id) + '</div>' +
            '<div class="request-card-sub">' + esc(course ? course.title : "Course") + ' · #' + esc(String(request.request_id).toUpperCase()) + '</div></div>' +
          ui.badge(request.status) +
        '</div>' +
        '<div class="request-card-meta">' +
          '<div class="meta-item">' + icon("calendar", 14) + '<span>Requested: <strong>' + esc(U.fmtDate(request.created_at)) + '</strong></span></div>' +
          '<div class="meta-item">' + icon("book-open", 14) + '<span>Course start: <strong>' + (course ? esc(U.fmtDateTime(course.start_datetime)) : "—") + '</strong></span></div>' +
          '<div class="meta-item">' + icon("clock", 14) + '<span>Duration: <strong>' + (course ? esc(U.durationLabel(course.duration)) : "—") + '</strong></span></div>' +
          '<div class="meta-item">' + icon("wallet", 14) + '<span>Price: <strong>' + (course ? (course.course_type === "paid" ? esc(U.money(course.price, course.currency)) : "Free") : "—") + '</strong></span></div>' +
        '</div>' +
        (request.additional_info ? '<div class="request-card-reason neutral"><strong>Student note:</strong> ' + esc(request.additional_info) + '</div>' : "") +
        (request.decision_reason ? '<div class="request-card-reason"><strong>Reason:</strong> ' + esc(request.decision_reason) + '</div>' : "") +
        (request.decision_date ? '<div class="request-card-reason neutral">Decision recorded on ' + esc(U.fmtDate(request.decision_date)) + '.</div>' : "") +
        '<div class="request-card-footer">' +
          '<button type="button" class="btn btn-sm btn-outline" data-enrollment-detail="' + esc(request.request_id) + '">View details</button>' +
          (request.status === "pending"
            ? '<button type="button" class="btn btn-sm btn-success" data-accept-enrollment="' + esc(request.request_id) + '">Accept</button>' +
              '<button type="button" class="btn btn-sm btn-danger" data-reject-enrollment="' + esc(request.request_id) + '">Reject</button>' : "") +
        '</div>' +
      '</article>';
    }

    function listHtml() {
      const items = filtered();
      if (!items.length) {
        return ui.emptyState({
          icon: "users",
          title: state.status === "pending" ? "No pending enrollment requests" : "No requests here",
          message: state.status === "pending"
            ? "When students ask to join your approved courses, their requests will appear here."
            : "Try another status filter.",
          action: state.status === "pending" ? null : { label: "Show all", attrs: 'data-enrollment-all' }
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
        eyebrow: "Teaching",
        title: "Course Requests",
        description: "Review student enrollment requests for your courses. Accepting or rejecting updates the student's request immediately.",
        actions: '<a class="btn btn-secondary" href="#courses">' + icon("book-open", 16) + ' My courses</a>'
      }) +
      '<div class="tabs" role="tablist">' +
        [{ value: "pending", label: "Pending" }, { value: "accepted", label: "Accepted" },
         { value: "rejected", label: "Rejected" }, { value: "cancelled", label: "Cancelled" },
         { value: "all", label: "All" }].map(function (tab) {
          const active = state.status === tab.value;
          return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" aria-selected="' + active +
            '" data-enrollment-status="' + tab.value + '">' + tab.label + '<span class="tab-count">' + counts[tab.value] + '</span></button>';
        }).join("") +
      '</div>' +
      '<div class="toolbar"><div class="toolbar-group">' +
        '<label class="search">' + icon("search", 16) +
          '<input type="search" id="enrollment-search" value="' + esc(state.q) + '" placeholder="Search student or course" aria-label="Search enrollment requests">' +
        '</label>' +
      '</div></div>' +
      '<div id="enrollment-list">' + listHtml() + '</div>';
    }

    function mount(root) {
      root.querySelectorAll("[data-enrollment-status]").forEach(function (tab) {
        tab.addEventListener("click", function () {
          state.status = tab.getAttribute("data-enrollment-status");
          ctx.refresh();
        });
      });
      const search = root.querySelector("#enrollment-search");
      if (search) search.addEventListener("input", U.debounce(function () {
        state.q = search.value;
        const list = root.querySelector("#enrollment-list");
        if (list) list.innerHTML = listHtml();
      }, 120));

      root.addEventListener("click", async function (event) {
        if (event.target.closest("[data-enrollment-all]")) { state.status = "all"; ctx.refresh(); return; }
        const detail = event.target.closest("[data-enrollment-detail]");
        if (detail) {
          C.openRequestDetail("course", REQ.getCourseRequest(detail.getAttribute("data-enrollment-detail")));
          return;
        }
        const accept = event.target.closest("[data-accept-enrollment]");
        if (accept) {
          const id = accept.getAttribute("data-accept-enrollment");
          const request = REQ.getCourseRequest(id);
          const student = C.user(request.cust_id);
          const course = COURSE.getCourseById(request.course_id);
          const ok = await ui.confirm({
            title: "Accept this enrollment request?",
            message: '<p>Confirm a place for <strong>' + esc(student ? student.full_name : "the student") + '</strong> in <strong>' + esc(course ? course.title : "this course") + '</strong>.</p>',
            details: ui.detailList([
              { label: "Course start", value: course ? U.fmtDateTime(course.start_datetime) : "—" },
              { label: "Student note", value: request.additional_info || "—" }
            ]),
            confirmLabel: "Accept enrollment",
            cancelLabel: "Not now",
            tone: "success"
          });
          if (!ok) return;
          try {
            REQ.respondCourseRequest(id, "accepted", null, ctx.user.user_id);
            ui.toast({ type: "success", title: "Enrollment accepted", message: "The student can now see the confirmation." });
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not accept enrollment", message: error.message });
          }
          return;
        }
        const reject = event.target.closest("[data-reject-enrollment]");
        if (reject) {
          const id = reject.getAttribute("data-reject-enrollment");
          const request = REQ.getCourseRequest(id);
          const student = C.user(request.cust_id);
          const course = COURSE.getCourseById(request.course_id);
          const result = await ui.decision({
            title: "Reject this enrollment request?",
            message: '<p>Rejecting <strong>' + esc(student ? student.full_name : "this student") + '</strong> from <strong>' + esc(course ? course.title : "this course") + '</strong> requires a reason.</p>',
            requireReason: true,
            reasonLabel: "Rejection reason",
            confirmLabel: "Reject enrollment",
            cancelLabel: "Keep request",
            tone: "danger",
            kicker: "Course enrollment"
          });
          if (!result.confirmed) return;
          try {
            REQ.respondCourseRequest(id, "rejected", result.reason, ctx.user.user_id);
            ui.toast({ type: "success", title: "Enrollment rejected", message: "The student will see your reason in My Requests." });
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not reject enrollment", message: error.message });
          }
        }
      });
    }

    return { title: "Course Requests", render: render, mount: mount };
  }

  ISHARA.features.coursePages = {
    myCourses: myCourses,
    courseRequests: courseRequests,
    openCourseForm: openCourseForm,
    openEnrollmentsModal: openEnrollmentsModal
  };
})();
