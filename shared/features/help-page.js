/* ============================================================
   ISHARA — Help & Support page
   Shared by every dashboard. Includes a working FAQ search, a
   support ticket form and a clearly labelled demo-data reset.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const C = ISHARA.features.common;

  ISHARA.features.helpPage = {};

  function esc(v) { return U.escapeHtml(v); }

  const COMMON_FAQ = [
    {
      q: "How do I update my profile?",
      a: "Open Profile from the sidebar. You can change your name, phone number, location, bio and profile picture. Descriptive information stays in Profile; service and notification preferences are in Settings.",
      tags: "profile account name picture"
    },
    {
      q: "Where are my notification preferences?",
      a: "Open Settings and scroll to Notification preferences. Choose which events reach you and whether email or push notifications are used.",
      tags: "notifications settings email push"
    },
    {
      q: "What data is stored in this prototype?",
      a: "This frontend prototype stores non-sensitive development data in your browser's localStorage. Passwords, identity documents and private certificates are never stored there. The data is seeded sample data, not production data.",
      tags: "data privacy localstorage security demo"
    },
    {
      q: "Why do some pages say 'authentication integration required'?",
      a: "Login, registration and password management belong to the separate authentication module. The dashboard exposes clean integration hooks but never implements authentication itself.",
      tags: "login authentication password email"
    },
    {
      q: "How do I contact the ISHARA team?",
      a: "Use the support form on this page. Tickets are stored in the prototype and the admin team is notified. For urgent account issues, email support@ishara.example.",
      tags: "support contact help ticket"
    }
  ];

  const ROLE_FAQ = {
    customer: [
      {
        q: "When can I cancel a request?",
        a: "You can cancel a pending or accepted request until the appointment or course start time. After that, cancellation is no longer available. Cancelled requests stay in your history.",
        tags: "cancel request appointment course"
      },
      {
        q: "What do request statuses mean?",
        a: "Pending means the interpreter, provider or instructor has not decided yet. Accepted means the appointment or place is confirmed. Rejected includes a reason. Cancelled and completed are final states that remain in your history.",
        tags: "status pending accepted rejected completed"
      },
      {
        q: "Why was my service request rejected?",
        a: "The organization may be fully booked or unable to support the requested method or time. The rejection reason appears on the request card and in the details view.",
        tags: "service rejected reason"
      }
    ],
    interpreter: [
      {
        q: "How do I accept or reject an interpretation request?",
        a: "Open Incoming Requests. Pending requests show Accept and Reject actions. The customer sees your decision immediately, including the rejection reason.",
        tags: "incoming accept reject"
      },
      {
        q: "When can I mark an appointment as completed?",
        a: "An accepted appointment can be marked as completed once its start time has passed. Open My Appointments and use the Past tab.",
        tags: "appointments completed"
      },
      {
        q: "How do I request the teaching role?",
        a: "Open Profile and find the Teaching role card. Submit your teaching qualification document reference. An admin reviews it and adds the teacher role to this same account — no second account is created.",
        tags: "teaching role upgrade qualification"
      }
    ],
    teacher: [
      {
        q: "Why is my course pending?",
        a: "Every new course is reviewed by the admin team. Only approved courses become visible in public course discovery. You can see the status in My Courses.",
        tags: "course verification pending approved"
      },
      {
        q: "What happens when a course is rejected?",
        a: "The rejection reason is shown on the course card. Edit the course and resubmit it for a new review. Rejected courses remain recorded.",
        tags: "course rejected resubmit"
      },
      {
        q: "Do I have to give a reason when rejecting enrollment?",
        a: "Yes. A rejection reason is required so the student understands the decision. Accepting or rejecting updates the student's request immediately.",
        tags: "enrollment reject reason"
      }
    ],
    service_provider: [
      {
        q: "How does availability validation work?",
        a: "Customer requests are checked against your working days, opening hours and slot capacity. A request outside availability cannot be accepted. Keep your Availability page up to date.",
        tags: "availability working hours validation"
      },
      {
        q: "How do supported service methods work?",
        a: "If your organization supports both remote and on-site services, customers can choose. If it supports only one, that method is used automatically. Unsupported methods are not allowed.",
        tags: "methods remote on-site"
      },
      {
        q: "What is the service catalogue for?",
        a: "My Services describes what your organization offers. It appears on your public profile after verification and helps customers understand your services.",
        tags: "services catalogue"
      }
    ],
    interpreter_teacher: [
      {
        q: "How do my two roles work together?",
        a: "This dashboard combines interpretation and teaching functions under one account. Identity details are shared, while interpretation and teaching profiles, preferences and workflows stay separate.",
        tags: "roles account interpreter teacher"
      },
      {
        q: "Can I use the interpreter dashboard instead?",
        a: "Your interpreter dashboard still works, but this combined dashboard is the complete workspace for both roles. The teaching role was added to your existing account after admin approval.",
        tags: "dashboard roles"
      }
    ],
    admin: [
      {
        q: "How do account and course verification relate?",
        a: "They are separate workflows. Account verification approves an interpreter, teacher or organization. Course verification approves an individual course created by a verified teacher or interpreter-teacher.",
        tags: "verification account course"
      },
      {
        q: "What happens when I approve a role upgrade?",
        a: "The teacher role is added to the existing interpreter account. A teacher profile is created under the same user_id. No second account is created.",
        tags: "role upgrade teacher account"
      },
      {
        q: "Where is the audit trail?",
        a: "Verification History records every administrative decision with its reason and date. Rejected and approved submissions are preserved.",
        tags: "history audit decisions"
      }
    ]
  };

  function faqFor(role) {
    return COMMON_FAQ.concat(ROLE_FAQ[role] || []);
  }

  function faqListHtml(faqs) {
    return faqs.map(function (item, index) {
      return '<details class="faq-item" data-faq="' + esc((item.q + " " + item.a + " " + item.tags).toLowerCase()) + '"' +
        (index === 0 ? " open" : "") + '>' +
        '<summary>' + icon("chevron-right", 16) + '<span>' + esc(item.q) + '</span></summary>' +
        '<div class="faq-answer">' + esc(item.a) + '</div>' +
      '</details>';
    }).join("");
  }

  function supportTickets(user) {
    return (ISHARA.store.get().supportTickets || [])
      .filter(function (t) { return t.user_id === user.user_id; })
      .sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
  }

  function page(ctx) {
    const faqs = faqFor(ctx.role);

    function render() {
      const tickets = supportTickets(ctx.user);
      return ui.pageHeader({
        eyebrow: "Support",
        title: "Help & Support",
        description: "Find answers, contact the team and review your support requests. This page is shared across all ISHARA dashboards.",
        actions: '<a class="btn btn-secondary" href="../../integration/integration-guide.md">' + icon("file-text", 16) + ' Integration guide</a>'
      }) +
      '<div class="toolbar"><div class="toolbar-group" style="width:100%">' +
        '<label class="search" style="width:100%">' + icon("search", 16) +
          '<input type="search" id="faq-search" placeholder="Search help topics…" aria-label="Search help topics">' +
        '</label>' +
        '<span class="filter-count" id="faq-count">' + faqs.length + ' topics</span>' +
      '</div></div>' +
      '<div class="two-col">' +
        '<div>' +
          '<div class="card">' +
            '<div class="card-header"><div><h2 class="card-title">Frequently asked questions</h2>' +
              '<p class="card-sub">Role-specific answers for ' + esc(U.roleLabel(ctx.role === "service-provider" ? "service_provider" : ctx.role)) + '.</p></div></div>' +
            '<div class="faq-list" id="faq-list">' + faqListHtml(faqs) + '</div>' +
          '</div>' +
          '<div class="card mt-4">' +
            '<div class="card-header"><div><h2 class="card-title">Your support requests</h2>' +
              '<p class="card-sub">Tickets you have sent from this browser.</p></div></div>' +
            (tickets.length
              ? '<div class="stack stack-2">' + tickets.map(function (ticket) {
                  return '<div class="info-tile"><div class="row between wrap row-2">' +
                    '<div><div class="small strong">' + esc(ticket.subject) + '</div>' +
                      '<div class="xs faint">' + esc(ticket.ticket_id.toUpperCase()) + ' · ' + esc(U.fmtDateTime(ticket.created_at)) + ' · ' + esc(ticket.category) + '</div></div>' +
                    '<span class="badge badge-pending">Open</span>' +
                  '</div></div>';
                }).join("") + '</div>'
              : '<p class="small muted">You have not sent a support request yet.</p>') +
          '</div>' +
        '</div>' +
        '<div class="stack stack-4">' +
          '<div class="card">' +
            '<div class="card-header"><div><h2 class="card-title">Contact support</h2>' +
              '<p class="card-sub">We usually reply within one business day.</p></div></div>' +
            '<form id="support-form" class="form" novalidate>' +
              '<div class="form-grid">' +
                ui.field({ label: "Subject", name: "subject", type: "text", required: true, full: true, placeholder: "How can we help?" }) +
                ui.field({
                  label: "Category", name: "category", type: "select", required: true, full: true,
                  options: [
                    { value: "Account", label: "Account" },
                    { value: "Requests", label: "Requests" },
                    { value: "Courses", label: "Courses" },
                    { value: "Verification", label: "Verification" },
                    { value: "Technical", label: "Technical" },
                    { value: "Other", label: "Other" }
                  ],
                  placeholder: "Choose a category"
                }) +
                ui.field({ label: "Message", name: "message", type: "textarea", required: true, full: true, rows: 5, placeholder: "Describe the problem or question. Include any request or course IDs if relevant." }) +
              '</div>' +
              '<div class="form-actions mt-3"><button type="submit" class="btn btn-primary">Send support request</button></div>' +
            '</form>' +
          '</div>' +
          '<div class="card">' +
            '<div class="card-header"><div><h2 class="card-title">Other ways to reach us</h2></div></div>' +
            ui.detailList([
              { label: "Email", value: "support@ishara.example" },
              { label: "Response time", value: "Within one business day" },
              { label: "Hours", value: "Monday–Friday, 09:00–17:00 (Africa/Algiers)" },
              { label: "Documentation", html: '<a href="../../integration/integration-guide.md" target="_blank" rel="noopener">Integration guide for developers</a>' }
            ]) +
          '</div>' +
          '<div class="card">' +
            '<div class="card-header"><div><h2 class="card-title">About this demo workspace</h2></div></div>' +
            '<div class="stack stack-3">' +
              '<p class="small muted">All records are seeded sample data for the frontend prototype. No live production data is used. The reset below restores the original sample records and clears local settings in this browser.</p>' +
              '<div class="row wrap row-2">' +
                '<button type="button" class="btn btn-danger btn-sm" data-reset-demo>' + icon("refresh", 14) + ' Reset demo data</button>' +
                '<a class="btn btn-outline btn-sm" href="../../launcher.html">' + icon("compass", 14) + ' Development launcher</a>' +
              '</div>' +
              '<p class="xs faint">Local page-view analytics are stored separately and are not part of the seeded demo dataset.</p>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function mount(root) {
      const search = root.querySelector("#faq-search");
      const list = root.querySelector("#faq-list");
      const count = root.querySelector("#faq-count");
      if (search && list) {
        search.addEventListener("input", U.debounce(function () {
          const query = search.value.toLowerCase().trim();
          let visible = 0;
          list.querySelectorAll("[data-faq]").forEach(function (item) {
            const match = !query || item.getAttribute("data-faq").indexOf(query) !== -1;
            item.hidden = !match;
            if (match) visible++;
          });
          if (count) count.textContent = visible + " of " + faqs.length + " topics";
        }, 80));
      }

      const form = root.querySelector("#support-form");
      if (form) {
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          const values = ui.serialize(form);
          const result = ISHARA.validate(values, {
            subject: [ISHARA.validators.required("Add a subject."), ISHARA.validators.minLength(4)],
            category: [ISHARA.validators.required("Choose a category.")],
            message: [ISHARA.validators.required("Describe your question."), ISHARA.validators.minLength(12)]
          });
          if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
          try {
            const ticketId = ISHARA.store.update(function (db) {
              const ticket = {
                ticket_id: ISHARA.store.nextId("t", db.supportTickets || (db.supportTickets = [])),
                user_id: ctx.user.user_id,
                role: ctx.role,
                subject: values.subject,
                category: values.category,
                message: values.message,
                status: "open",
                created_at: new Date().toISOString()
              };
              db.supportTickets.unshift(ticket);
              ISHARA.services.notification.pushAdmins(db, {
                type: "support",
                title: "New support request",
                message: ctx.user.full_name + " sent: " + values.subject,
                link: "#help",
                related_id: ticket.ticket_id
              });
              return ticket.ticket_id;
            }, "support-ticket-created");
            form.reset();
            ui.toast({ type: "success", title: "Support request sent", message: "Ticket " + ticketId.toUpperCase() + " was created. The admin team was notified." });
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not send request", message: error.message });
          }
        });
      }

      const reset = root.querySelector("[data-reset-demo]");
      if (reset) {
        reset.addEventListener("click", function () {
          ui.confirm({
            title: "Reset all demo data?",
            message: '<p>This restores the original seeded records and clears local settings and notifications in this browser. Support tickets are also removed.</p>',
            confirmLabel: "Reset demo data",
            cancelLabel: "Cancel",
            tone: "danger"
          }).then(function (ok) {
            if (!ok) return;
            ISHARA.store.reset();
            ui.toast({ type: "success", title: "Demo data reset", message: "Reloading the workspace…" });
            setTimeout(function () { window.location.reload(); }, 500);
          });
        });
      }
    }

    return { title: "Help & Support", render: render, mount: mount };
  }

  ISHARA.features.helpPage = { page: page };
})();
