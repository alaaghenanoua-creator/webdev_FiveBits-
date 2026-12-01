/* ============================================================
   ISHARA — Settings pages
   Account management, preferences, notifications and security
   interfaces. Sensitive authentication actions are integration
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

  function accountCard(ctx) {
    const user = ctx.user;
    const verification = ISHARA.services.user.getVerificationForUser(user.user_id);
    return ui.card({
      title: "Account information",
      subtitle: "Identity and account status are managed centrally.",
      actions: '<a class="btn btn-outline btn-sm" href="#profile">Open profile</a>',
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

  function securityCard() {
    return ui.card({
      title: "Security",
      subtitle: "Session and two-factor controls are provided by the authentication module.",
      body: '<div class="stack stack-3">' +
        '<div class="row between" style="gap:12px">' +
          '<div><div class="small strong">Two-factor authentication</div>' +
            '<div class="xs faint">Extra verification when signing in.</div></div>' +
          '<span class="badge badge-neutral badge-no-dot">Managed by auth</span>' +
        '</div>' +
        '<div class="row between" style="gap:12px">' +
          '<div><div class="small strong">Active sessions</div>' +
            '<div class="xs faint">This browser · active now · no other sessions in this prototype</div></div>' +
          '<span class="badge badge-verified badge-no-dot">Active</span>' +
        '</div>' +
        '<div class="form-note">Session management, password checks and 2FA enforcement require the authentication API. These controls are interface-ready only.</div>' +
        '<div class="row wrap row-2">' +
          '<button type="button" class="btn btn-secondary btn-sm" data-security-action="two_factor">Configure two-factor</button>' +
          '<button type="button" class="btn btn-outline btn-sm" data-security-action="sign_out_all">Sign out all sessions</button>' +
        '</div>' +
      '</div>'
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
      title: title || "Notification preferences",
      subtitle: "Choose which events reach you.",
      body: '<form id="notifications-form" class="form" novalidate>' + switches +
        '<div class="form-actions mt-3"><button type="submit" class="btn btn-secondary btn-sm">Save notifications</button></div>' +
      '</form>'
    });
  }

  function preferencesCard(options) {
    const o = options || {};
    return ui.card({
      title: o.title || "Preferences",
      subtitle: o.subtitle || "",
      body: '<form id="' + (o.formId || "preferences-form") + '" class="form" novalidate>' + o.body +
        '<div class="form-actions mt-4"><button type="submit" class="btn btn-primary">' + icon("check", 16) + ' Save preferences</button></div>' +
      '</form>'
    });
  }

  function bindPreferences(root, formId, ctx, mapFn) {
    const form = root.querySelector("#" + formId);
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const values = ui.serialize(form);
      try {
        const prefs = mapFn(values, form);
        SETTINGS.update(ctx.user.user_id, roleKey(ctx), { preferences: prefs });
        ui.toast({ type: "success", title: "Preferences saved", message: "Your settings are stored for this account." });
      } catch (error) {
        ui.toast({ type: "error", title: "Could not save preferences", message: error.message });
      }
    });
  }

  function bindNotifications(root, ctx, fields) {
    const form = root.querySelector("#notifications-form");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const values = ui.serialize(form);
      const notifications = {};
      fields.forEach(function (field) { notifications[field.name] = !!values[field.name]; });
      try {
        SETTINGS.update(ctx.user.user_id, roleKey(ctx), { notifications: notifications });
        ui.toast({ type: "success", title: "Notification settings saved", message: "Your choices are stored for this account." });
      } catch (error) {
        ui.toast({ type: "error", title: "Could not save notifications", message: error.message });
      }
    });
  }

  function bindEmail(root) {
    const form = root.querySelector("#email-form");
    if (!form) return;
    form.addEventListener("submit", function (event) {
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
    form.addEventListener("submit", function (event) {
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
            '<p class="small muted mt-3">For security, this prototype never stores passwords. The form is an interface for the future authentication module.</p>'
        });
      }
    });
  }

  function bindSecurity(root) {
    root.querySelectorAll("[data-security-action]").forEach(function (button) {
      button.addEventListener("click", function () {
        const action = button.getAttribute("data-security-action");
        const response = ISHARA.integration.requestSecurityChange(action);
        ui.toast({ type: "info", title: "Authentication integration required", message: "This control is not applied in the prototype." });
        C.openInfoModal({
          title: action === "two_factor" ? "Two-factor authentication" : "Session management",
          icon: "shield",
          body: '<p>' + esc(response.message) + '</p>' +
            '<p class="small muted mt-3">The dashboard interface is ready. Connect the authentication module to enable this feature.</p>'
        });
      });
    });
  }

  function pageShell(ctx, options) {
    const o = options || {};
    return {
      title: "Settings",
      render: function () {
        const settings = SETTINGS.get(ctx.user.user_id, roleKey(ctx));
        return ui.pageHeader({
          eyebrow: o.eyebrow || "Account",
          title: "Settings",
          description: o.description || "Manage account preferences, notifications and security interfaces.",
          actions: '<a class="btn btn-secondary" href="#profile">' + icon("user", 16) + ' Profile</a>'
        }) +
        '<div class="two-col">' + accountCard(ctx) + securityCard() + '</div>' +
        '<div class="mt-4">' + o.preferencesHtml(settings) + '</div>' +
        '<div class="two-col mt-4">' + emailCard() + passwordCard() + '</div>' +
        '<div class="mt-4">' + notificationsCard(settings, o.notificationFields) + '</div>';
      },
      mount: function (root) {
        const settings = SETTINGS.get(ctx.user.user_id, roleKey(ctx));
        bindPreferences(root, o.formId, ctx, o.mapPreferences);
        bindNotifications(root, ctx, o.notificationFields);
        bindEmail(root);
        bindPassword(root);
        bindSecurity(root);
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
      description: "Manage how you receive requests and which service method you prefer. Preferences are used to prefill new requests.",
      formId: "preferences-form",
      preferencesHtml: function (settings) {
        return preferencesCard({
          title: "Request preferences",
          subtitle: "Used as defaults when you create a new request.",
          formId: "preferences-form",
          body: '<div class="form-grid">' +
            ui.field({
              label: "Preferred interpreter gender", name: "preferred_interpreter_gender", type: "select",
              value: settings.preferences.preferred_interpreter_gender,
              options: [
                { value: "no_preference", label: "No preference" },
                { value: "female", label: "Female interpreter" },
                { value: "male", label: "Male interpreter" },
                { value: "non_binary", label: "Non-binary interpreter" }
              ]
            }) +
            '<div class="field"><span class="field-label">Preferred service method</span>' +
              ui.radioCards({
                name: "preferred_service_method",
                value: settings.preferences.preferred_service_method,
                options: [
                  { value: "remote", label: "Remote", description: "Online meetings and calls" },
                  { value: "on-site", label: "On-site", description: "Meet at a physical location" }
                ]
              }) + '</div>' +
          '</div>' +
          '<div class="form-note mt-3">These are defaults only. You can choose a different method for each request.</div>'
        });
      },
      mapPreferences: function (values) {
        return {
          preferred_interpreter_gender: values.preferred_interpreter_gender || "no_preference",
          preferred_service_method: values.preferred_service_method || "remote"
        };
      },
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
      description: "Manage scheduling defaults, weekly availability and notifications.",
      formId: "interpreter-preferences-form",
      preferencesHtml: function (settings) {
        return '<div class="stack stack-4">' +
          preferencesCard({
            title: "Scheduling preferences",
            subtitle: "Defaults for new appointment requests.",
            formId: "interpreter-preferences-form",
            body: '<div class="form-grid">' +
              ui.field({
                label: "Default session duration", name: "default_duration", type: "select",
                value: settings.preferences.default_duration,
                options: [30, 45, 60, 90, 120, 180].map(function (v) { return { value: v, label: U.durationLabel(v) }; })
              }) +
              ui.field({
                label: "Minimum notice (hours)", name: "minimum_notice_hours", type: "number", min: 0, max: 168,
                value: settings.preferences.minimum_notice_hours
              }) +
            '</div>'
          }) +
          ui.card({
            title: "Weekly availability",
            subtitle: "Used for scheduling preferences. Customers see your availability on your public profile later.",
            body: ISHARA.features.availabilityForm.render(ctx.user.user_id, "interpreter")
          }) +
        '</div>';
      },
      mapPreferences: function (values) {
        return {
          default_duration: Number(values.default_duration) || 60,
          minimum_notice_hours: Number(values.minimum_notice_hours) || 0
        };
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
      description: "Manage course defaults and enrollment notifications.",
      formId: "teacher-preferences-form",
      preferencesHtml: function (settings) {
        return preferencesCard({
          title: "Course preferences",
          subtitle: "Defaults for new courses.",
          formId: "teacher-preferences-form",
          body: '<div class="form-grid">' +
            ui.field({
              label: "Default course duration", name: "default_duration", type: "select",
              value: settings.preferences.default_duration,
              options: [30, 45, 60, 90, 120, 180, 240].map(function (v) { return { value: v, label: U.durationLabel(v) }; })
            }) +
            '<div class="field"><span class="field-label">Default course type</span>' +
              ui.radioCards({
                name: "default_course_type",
                value: settings.preferences.default_course_type,
                options: [
                  { value: "free", label: "Free", description: "No payment required" },
                  { value: "paid", label: "Paid", description: "Set a price per course" }
                ]
              }) + '</div>' +
          '</div>'
        });
      },
      mapPreferences: function (values) {
        return {
          default_duration: Number(values.default_duration) || 90,
          default_course_type: values.default_course_type || "free"
        };
      },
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
      description: "Manage organization defaults, booking rules and notifications.",
      formId: "provider-preferences-form",
      preferencesHtml: function (settings) {
        return preferencesCard({
          title: "Organization preferences",
          subtitle: "Defaults for bookings and access.",
          formId: "provider-preferences-form",
          body: '<div class="form-grid">' +
            ui.field({
              label: "Time zone", name: "timezone", type: "select", value: settings.preferences.timezone,
              options: [
                { value: "Africa/Tunis", label: "Africa/Tunis" },
                { value: "Africa/Algiers", label: "Africa/Algiers" },
                { value: "Europe/Paris", label: "Europe/Paris" },
                { value: "Europe/London", label: "Europe/London" },
                { value: "Asia/Dubai", label: "Asia/Dubai" }
              ]
            }) +
            ui.field({
              label: "Default slot duration", name: "default_slot_duration", type: "select",
              value: settings.preferences.default_slot_duration,
              options: [15, 30, 45, 60, 90, 120, 180].map(function (v) { return { value: v, label: U.durationLabel(v) }; })
            }) +
            ui.field({ label: "Capacity per slot", name: "capacity_per_slot", type: "number", min: 1, max: 50, value: settings.preferences.capacity_per_slot }) +
            ui.field({ label: "Booking notice (hours)", name: "booking_notice_hours", type: "number", min: 0, max: 336, value: settings.preferences.booking_notice_hours }) +
            ui.field({
              label: "Dashboard access", name: "access_mode", type: "select", value: settings.preferences.access_mode,
              options: [
                { value: "manager_only", label: "Managers only" },
                { value: "all_team", label: "All team members" },
                { value: "restricted", label: "Restricted roles" }
              ],
              help: "Interface preview for future team permissions."
            }) +
          '</div>' +
          '<div class="form-note mt-3">Weekly hours and supported methods are edited on the Availability page. <a href="#availability">Open availability</a>.</div>'
        });
      },
      mapPreferences: function (values) {
        return {
          timezone: values.timezone || "Africa/Tunis",
          default_slot_duration: Number(values.default_slot_duration) || 60,
          capacity_per_slot: Number(values.capacity_per_slot) || 1,
          booking_notice_hours: Number(values.booking_notice_hours) || 0,
          access_mode: values.access_mode || "manager_only"
        };
      },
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
      description: "One account, two roles. Interpretation and teaching preferences are separate; account details are shared.",
      formId: "it-preferences-form",
      preferencesHtml: function (settings) {
        return '<div class="stack stack-4">' +
          preferencesCard({
            title: "Interpretation preferences",
            subtitle: "Defaults for interpretation appointments.",
            formId: "it-preferences-form",
            body: '<div class="form-grid">' +
              ui.field({
                label: "Default session duration", name: "default_duration_interpretation", type: "select",
                value: settings.preferences.default_duration_interpretation,
                options: [30, 45, 60, 90, 120, 180].map(function (v) { return { value: v, label: U.durationLabel(v) }; })
              }) +
              ui.field({ label: "Minimum notice (hours)", name: "minimum_notice_hours", type: "number", min: 0, max: 168, value: settings.preferences.minimum_notice_hours }) +
            '</div>'
          }) +
          preferencesCard({
            title: "Teaching preferences",
            subtitle: "Defaults for new courses.",
            formId: "it-teaching-form",
            body: '<div class="form-grid">' +
              ui.field({
                label: "Default course duration", name: "default_duration_course", type: "select",
                value: settings.preferences.default_duration_course,
                options: [30, 45, 60, 90, 120, 180, 240].map(function (v) { return { value: v, label: U.durationLabel(v) }; })
              }) +
              '<div class="field"><span class="field-label">Default course type</span>' +
                ui.radioCards({
                  name: "default_course_type",
                  value: settings.preferences.default_course_type,
                  options: [
                    { value: "free", label: "Free" },
                    { value: "paid", label: "Paid" }
                  ]
                }) + '</div>' +
            '</div>'
          }) +
          ui.card({
            title: "Weekly availability",
            subtitle: "Used for interpretation scheduling.",
            body: ISHARA.features.availabilityForm.render(ctx.user.user_id, "interpreter")
          }) +
        '</div>';
      },
      mapPreferences: function (values) {
        return {
          default_duration_interpretation: Number(values.default_duration_interpretation) || 60,
          minimum_notice_hours: Number(values.minimum_notice_hours) || 0,
          default_duration_course: Number(values.default_duration_course) || 90,
          default_course_type: values.default_course_type || "free"
        };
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
        const teaching = root.querySelector("#it-teaching-form");
        if (teaching) {
          teaching.addEventListener("submit", function (event) {
            event.preventDefault();
            const values = ui.serialize(teaching);
            SETTINGS.update(ctx.user.user_id, roleKey(ctx), {
              preferences: {
                default_duration_course: Number(values.default_duration_course) || 90,
                default_course_type: values.default_course_type || "free"
              }
            });
            ui.toast({ type: "success", title: "Teaching preferences saved", message: "Your course defaults are stored." });
          });
        }
      }
    });
  }

  /* ------------------------------------------------------------
     Admin settings
     ------------------------------------------------------------ */
  function admin(ctx) {
    return pageShell(ctx, {
      eyebrow: "Administrator account",
      description: "Manage administrative preferences and review notifications.",
      formId: "admin-preferences-form",
      preferencesHtml: function (settings) {
        return preferencesCard({
          title: "Administrative preferences",
          subtitle: "How the admin workspace behaves.",
          formId: "admin-preferences-form",
          body: '<div class="form-grid">' +
            ui.field({
              label: "Rows per page", name: "items_per_page", type: "select",
              value: settings.preferences.items_per_page,
              options: [10, 25, 50, 100].map(function (v) { return { value: v, label: v + " rows" }; })
            }) +
            '<div class="field"><span class="field-label">Display</span>' +
              ui.switchField({ name: "compact_tables", label: "Compact tables", description: "Reduce row height in admin tables.", checked: !!settings.preferences.compact_tables }) +
              ui.switchField({ name: "email_digest", label: "Email digest", description: "Receive a daily summary of verification activity.", checked: !!settings.preferences.email_digest }) +
            '</div>' +
          '</div>'
        });
      },
      mapPreferences: function (values) {
        return {
          items_per_page: Number(values.items_per_page) || 10,
          compact_tables: !!values.compact_tables,
          email_digest: !!values.email_digest
        };
      },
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
