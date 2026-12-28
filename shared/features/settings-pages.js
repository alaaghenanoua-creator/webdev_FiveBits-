/* ============================================================
   ISHARA — Settings pages
   Account management and notification settings. Sensitive authentication actions are integration
   hooks only: no passwords are stored or changed here.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const C = ISHARA.features.common;
  const SETTINGS = ISHARA.services.settings;
  const PROFILE = ISHARA.services.profile;

  ISHARA.features.settingsPages = {};

  function esc(v) { return U.escapeHtml(v); }

  function roleKey(ctx) { return SETTINGS.roleKeyFor(ctx.user); }

  function accountCard(ctx, hideProfileButton) {
    const user = ctx.user;
    const verification = ISHARA.services.user.getVerificationForUser(user.user_id);
    return ui.card({
      title: "Account information",
      subtitle: "Identity and account status are managed centrally.",
      actions: hideProfileButton ? "" : '<a class="btn btn-outline btn-sm" href="#profile">Open profile</a>',
      body: ui.detailList([
        { label: "User ID", value: user.user_id },
        { label: "Full name", value: user.full_name },
        { label: "Email", value: user.email },
        { label: "Phone", value: user.phone },
        { label: "Roles", value: user.roles.map(U.roleLabel).join(", ") },
        { label: "Account status", html: ui.badge(user.account_status) },
        { label: "Verification", value: verification ? U.statusLabel(verification.status) : (ISHARA.services.user.getVerificationStatus(user.user_id) || "Not required") },
        { label: "Member since", value: U.fmtDate(user.created_at) }
      ])
    });
  }


  function emailCard() {
    return ui.card({
      title: "Email management",
      subtitle: "Interface ready for the authentication API.",
      body: '<form id="email-form" class="form" novalidate>' +
        '<div class="form-grid">' +
          ui.field({ label: "New email", name: "new_email", type: "email", required: true, placeholder: "you@example.com" }) +
          ui.field({ label: "Confirm new email", name: "confirm_email", type: "email", required: true, placeholder: "Repeat the new email" }) +
        '</div>' +
        '<div class="form-note mt-3">Email changes require verification by the authentication system. The email is not changed in this prototype.</div>' +
        '<div class="form-actions mt-3"><button type="submit" class="btn btn-primary btn-sm">Request email change</button></div>' +
      '</form>'
    });
  }

  function passwordCard() {
    return ui.card({
      title: "Password management",
      subtitle: "No password is stored or changed in this prototype.",
      body: '<form id="password-form" class="form" novalidate>' +
        '<div class="form-grid">' +
          ui.field({ label: "Current password", name: "current_password", type: "password", required: true, autocomplete: "current-password" }) +
          ui.field({ label: "New password", name: "new_password", type: "password", required: true, help: "Use at least 8 characters.", autocomplete: "new-password" }) +
          ui.field({ label: "Confirm new password", name: "confirm_password", type: "password", required: true, full: true, autocomplete: "new-password" }) +
        '</div>' +
        '<div class="form-note mt-3">This form is an integration surface for the future authentication API. Values are cleared after submission and never persisted.</div>' +
        '<div class="form-actions mt-3"><button type="submit" class="btn btn-primary btn-sm">Request password change</button></div>' +
      '</form>'
    });
  }

  function notificationsCard(settings, fields, title) {
    const switches = fields.map(function (field) {
      return ui.switchField({
        name: field.name,
        label: field.label,
        description: field.description,
        checked: !!settings.notifications[field.name]
      });
    }).join("");
    return ui.card({
      title: title || "Notification settings",
      subtitle: "Choose which events reach you.",
      body: '<form id="notifications-form" class="form" novalidate>' + switches +
        '<div class="form-actions mt-3"><button type="submit" class="btn btn-secondary btn-sm">Save notifications</button></div>' +
      '</form>'
    });
  }





  function bindNotifications(root, ctx, fields) {
    const form = root.querySelector("#notifications-form");
    if (!form) return;
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const values = ui.serialize(form);
      const notifications = {};
      fields.forEach(function (field) { notifications[field.name] = !!values[field.name]; });
      try {
        await saveDashboardSettings(ctx.user.user_id, { notifications: notifications });
        ui.toast({ type: "success", title: "Notification settings saved", message: "Your choices are stored for this account." });
      } catch (error) {
        ui.toast({ type: "error", title: "Could not save notifications", message: error.message });
      }
    });
  }

  function bindEmail(root) {
    const form = root.querySelector("#email-form");
    if (!form) return;
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const values = ui.serialize(form);
      const result = ISHARA.validate(values, {
        new_email: [ISHARA.validators.required("Add a new email address."), ISHARA.validators.email()],
        confirm_email: [ISHARA.validators.required("Repeat the new email address."), ISHARA.validators.match("new_email")]
      });
      if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
      const response = ISHARA.integration.requestEmailChange(values.new_email);
      form.reset();
      if (response && response.status === "ok") {
        ui.toast({ type: "success", title: "Email change requested", message: "The authentication system will verify the new address." });
      } else {
        ui.toast({ type: "info", title: "Authentication integration required", message: "The request was prepared but not applied." });
        C.openInfoModal({
          title: "Email change needs the auth API",
          icon: "mail",
          body: '<p>' + esc(response.message) + '</p>' +
            '<p class="small muted mt-3">This interface is ready for the future authentication module. The current email remains unchanged in the prototype.</p>'
        });
      }
    });
  }

  function bindPassword(root) {
    const form = root.querySelector("#password-form");
    if (!form) return;
    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const values = ui.serialize(form);
      const result = ISHARA.validate(values, {
        current_password: [ISHARA.validators.required("Enter the current password.")],
        new_password: [ISHARA.validators.required("Enter a new password."), ISHARA.validators.minLength(8, "Use at least 8 characters.")],
        confirm_password: [ISHARA.validators.required("Repeat the new password."), ISHARA.validators.match("new_password")]
      });
      if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
      const response = ISHARA.integration.requestPasswordChange();
      form.reset();
      if (response && response.status === "ok") {
        ui.toast({ type: "success", title: "Password change requested", message: "The authentication system will complete the change." });
      } else {
        ui.toast({ type: "info", title: "Authentication integration required", message: "No password was stored or changed." });
        C.openInfoModal({
          title: "Password change needs the auth API",
          icon: "lock",
          body: '<p>' + esc(response.message) + '</p>' +
            '<p class="small muted mt-3">This prototype never stores passwords. The form is an interface for the future authentication module.</p>'
        });
      }
    });
  }


  function pageShell(ctx, options) {
    const o = options || {};
    return {
      title: "Settings",
      render: function () {
        const settings = SETTINGS.get(ctx.user.user_id, roleKey(ctx));
        const header = ui.pageHeader({
          eyebrow: o.eyebrow || "Account",
          title: "Settings",
          description: o.description || "Manage your account and notifications.",
          actions: o.hideProfileButton ? "" : '<a class="btn btn-secondary" href="#profile">' + icon("user", 16) + ' Profile</a>'
        });
        if (o.customerLayout) {
          return header +
            '<div class="customer-settings-layout">' +
              '<div class="customer-settings-account">' + accountCard(ctx, true) + '</div>' +
              '<div class="customer-settings-access stack stack-4">' + emailCard() + passwordCard() + '</div>' +
            '</div>' +
            '<div class="mt-4">' + notificationsCard(settings, o.notificationFields) + '</div>';
        }
        if (o.interpreterLayout) {
          return header +
            '<div class="interpreter-settings-layout">' +
              '<div class="interpreter-settings-account">' + accountCard(ctx) + '</div>' +
              '<div class="interpreter-settings-access stack stack-4">' + emailCard() + passwordCard() + '</div>' +
            '</div>' +
            (o.availabilityHtml ? '<div class="mt-4">' + o.availabilityHtml() + '</div>' : '') +
            '<div class="mt-4">' + notificationsCard(settings, o.notificationFields) + '</div>';
        }
        if (o.providerLayout) {
          return header +
            '<div class="provider-settings-layout">' +
              '<div class="provider-settings-account">' + accountCard(ctx, true) + '</div>' +
              '<div class="provider-settings-access stack stack-4">' + emailCard() + passwordCard() + '</div>' +
            '</div>' +
            (o.availabilityHtml ? '<div class="mt-4">' + o.availabilityHtml() + '</div>' : '') +
            '<div class="mt-4">' + notificationsCard(settings, o.notificationFields) + '</div>';
        }
        if (o.adminLayout) {
          return header +
            '<div class="admin-settings-layout">' +
              '<div class="admin-settings-account">' + accountCard(ctx, true) + '</div>' +
              '<div class="admin-settings-access stack stack-4">' + emailCard() + passwordCard() + '</div>' +
            '</div>' +
            '<div class="mt-4">' + notificationsCard(settings, o.notificationFields) + '</div>';
        }
        return header +
          '<div class="two-col">' + accountCard(ctx) + '</div>' +
          (o.availabilityHtml ? '<div class="mt-4">' + o.availabilityHtml() + '</div>' : '') +
          '<div class="two-col mt-4">' + emailCard() + passwordCard() + '</div>' +
          '<div class="mt-4">' + notificationsCard(settings, o.notificationFields) + '</div>';
      },
      mount: function (root) {
        const settings = SETTINGS.get(ctx.user.user_id, roleKey(ctx));
        bindNotifications(root, ctx, o.notificationFields);
        bindEmail(root);
        bindPassword(root);
        if ((ctx.user.roles || []).some(function (role) {
          return ["interpreter", "teacher", "service_provider"].includes(role);
        })) {
          const panel = document.createElement("section");
          panel.className = "card mt-4";
          panel.setAttribute("data-verification-uploads", "");
          panel.hidden = true;
          const heading = document.createElement("h2");
          heading.className = "card-title";
          heading.textContent = "Verification documents";
          panel.appendChild(heading);
          root.querySelector(".page-content").appendChild(panel);
          mountVerificationUploads(root, ctx.user);
        }
        if (o.mountExtra) o.mountExtra(root, settings);
      }
    };
  }

  /* ------------------------------------------------------------
     Customer settings
     ------------------------------------------------------------ */
  function customer(ctx) {
    return pageShell(ctx, {
      eyebrow: "Customer account",
      description: "Review your account information and manage email and password requests.",
      customerLayout: true,
      hideProfileButton: true,
      notificationFields: [
        { name: "request_updates", label: "Request updates", description: "When a provider or interpreter responds to a request." },
        { name: "course_updates", label: "Course updates", description: "Enrollment decisions and course changes." },
        { name: "reminders", label: "Appointment reminders", description: "Reminders before upcoming appointments." },
        { name: "product_news", label: "Product news", description: "Occasional updates about new features." },
        { name: "email", label: "Email notifications", description: "Also send notifications to your email." },
        { name: "push", label: "Push notifications", description: "Browser or device push alerts." }
      ]
    });
  }

  /* ------------------------------------------------------------
     Interpreter settings
     ------------------------------------------------------------ */
  function interpreter(ctx) {
    return pageShell(ctx, {
      eyebrow: "Interpreter account",
      description: "Manage your account, availability and notifications.",
      interpreterLayout: true,
      hideProfileButton: true,
      availabilityHtml: function () {
        return ui.card({
          title: "Availability",
          subtitle: "Set your weekly working hours and supported service methods.",
          body: ISHARA.features.availabilityForm.render(ctx.user.user_id, "interpreter")
        });
      },
      notificationFields: [
        { name: "new_requests", label: "New requests", description: "When a customer sends you an interpretation request." },
        { name: "request_updates", label: "Request updates", description: "Cancellations and customer changes." },
        { name: "reminders", label: "Appointment reminders", description: "Before upcoming appointments." },
        { name: "product_news", label: "Product news", description: "Occasional platform updates." },
        { name: "email", label: "Email notifications", description: "Also send notifications to your email." },
        { name: "push", label: "Push notifications", description: "Browser or device push alerts." }
      ],
      mountExtra: function (root) {
        const availability = root.querySelector("#availability-form");
        if (availability) ISHARA.features.availabilityForm.bind(availability, ctx.user.user_id, "interpreter", {
          onSaved: function () { ui.toast({ type: "success", title: "Availability saved", message: "Your scheduling availability is up to date." }); }
        });
      }
    });
  }

  /* ------------------------------------------------------------
     Teacher settings
     ------------------------------------------------------------ */
  function teacher(ctx) {
    return pageShell(ctx, {
      eyebrow: "Teacher account",
      description: "Manage your account and enrollment notifications.",
      notificationFields: [
        { name: "new_enrollments", label: "New enrollment requests", description: "When a student asks to join your course." },
        { name: "course_updates", label: "Course updates", description: "Verification decisions and course changes." },
        { name: "reminders", label: "Course reminders", description: "Before an upcoming course starts." },
        { name: "product_news", label: "Product news", description: "Occasional platform updates." },
        { name: "email", label: "Email notifications", description: "Also send notifications to your email." },
        { name: "push", label: "Push notifications", description: "Browser or device push alerts." }
      ]
    });
  }

  /* ------------------------------------------------------------
     Provider settings
     ------------------------------------------------------------ */
  function provider(ctx) {
    return pageShell(ctx, {
      eyebrow: "Organization account",
      description: "Manage your organization account and notifications.",
      providerLayout: true,
      hideProfileButton: true,
      notificationFields: [
        { name: "new_requests", label: "New service requests", description: "When a customer requests a service." },
        { name: "request_updates", label: "Request updates", description: "Cancellations and customer changes." },
        { name: "reminders", label: "Appointment reminders", description: "Before upcoming service appointments." },
        { name: "product_news", label: "Product news", description: "Occasional platform updates." },
        { name: "email", label: "Email notifications", description: "Also send notifications to your email." },
        { name: "push", label: "Push notifications", description: "Browser or device push alerts." }
      ]
    });
  }

  /* ------------------------------------------------------------
     Interpreter-Teacher settings
     ------------------------------------------------------------ */
  function interpreterTeacher(ctx) {
    return pageShell(ctx, {
      eyebrow: "Interpreter-Teacher account",
      description: "Manage your account, availability and notifications.",
      availabilityHtml: function () {
        return ui.card({
          title: "Weekly availability",
          subtitle: "Used for interpretation scheduling.",
          body: ISHARA.features.availabilityForm.render(ctx.user.user_id, "interpreter")
        });
      },
      notificationFields: [
        { name: "new_requests", label: "New interpretation requests", description: "When a customer sends an interpretation request." },
        { name: "new_enrollments", label: "New enrollment requests", description: "When a student asks to join your course." },
        { name: "request_updates", label: "Request updates", description: "Cancellations and customer changes." },
        { name: "course_updates", label: "Course updates", description: "Verification decisions and course changes." },
        { name: "reminders", label: "Reminders", description: "Before appointments and courses." },
        { name: "product_news", label: "Product news", description: "Occasional platform updates." },
        { name: "email", label: "Email notifications", description: "Also send notifications to your email." },
        { name: "push", label: "Push notifications", description: "Browser or device push alerts." }
      ],
      mountExtra: function (root) {
        const availability = root.querySelector("#availability-form");
        if (availability) ISHARA.features.availabilityForm.bind(availability, ctx.user.user_id, "interpreter", {
          onSaved: function () { ui.toast({ type: "success", title: "Availability saved", message: "Your scheduling availability is up to date." }); }
        });

      }
    });
  }

  /* ------------------------------------------------------------
     Admin settings
     ------------------------------------------------------------ */
  function admin(ctx) {
    return pageShell(ctx, {
      eyebrow: "Administrator account",
      description: "Manage your account information, email, password and notifications.",
      adminLayout: true,
      hideProfileButton: true,
      notificationFields: [
        { name: "verification_queue", label: "Verification queue", description: "New account and course verification submissions." },
        { name: "role_requests", label: "Role upgrade requests", description: "Interpreter requests for the teaching role." },
        { name: "course_reviews", label: "Course review decisions", description: "When a course review is completed." },
        { name: "product_news", label: "Product news", description: "Platform updates for administrators." },
        { name: "email", label: "Email notifications", description: "Also send notifications to your email." }
      ]
    });
  }

  ISHARA.features.settingsPages = {
    customer: customer,
    interpreter: interpreter,
    teacher: teacher,
    provider: provider,
    interpreterTeacher: interpreterTeacher,
    admin: admin
  };
})();
