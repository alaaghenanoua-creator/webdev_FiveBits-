/* ============================================================
   ISHARA — Profile pages
   Descriptive profiles per role. Preferences live in Settings.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const ui = ISHARA.ui;
  const icon = ISHARA.icons.icon;
  const C = ISHARA.features.common;
  const PROFILE = ISHARA.services.profile;
  const VER = ISHARA.services.verification;

  ISHARA.features.profilePages = {};

  function esc(v) { return U.escapeHtml(v); }

  function maskRef(ref) {
    if (!ref) return "—";
    if (String(ref).length <= 8) return ref;
    return String(ref).slice(0, 4) + "…" + String(ref).slice(-4);
  }

  function languageText(languages) {
    return (languages || []).join(", ");
  }

  function certificateList(certificates, canAdd, ctx) {
    const list = (certificates || []).map(function (cert) {
      return '<div class="cert-item">' +
        '<span class="cert-icon">' + icon("award", 17) + '</span>' +
        '<div class="grow"><div class="cert-title">' + esc(cert.title) + '</div>' +
          '<div class="cert-sub">' + esc(cert.issuer) + ' · ' + esc(cert.year) + ' · ref ' + esc(maskRef(cert.document_reference)) + '</div></div>' +
        '<span class="badge badge-verified">On file</span>' +
      '</div>';
    }).join("");
    return '<div class="cert-list">' + (list || '<p class="small muted">No certificates added yet. Certificates are optional during registration and can be added later.</p>') + '</div>' +
      (canAdd ? '<div class="mt-4"><button type="button" class="btn btn-secondary btn-sm" data-add-certificate>' + icon("plus", 15) + ' Add certificate</button></div>' : '');
  }

  function openCertificateModal(ctx) {
    ui.openModal({
      title: "Add a certificate",
      kicker: "Interpreter profile",
      size: "md",
      body: '<form id="certificate-form" class="form" novalidate>' +
        '<div class="form-grid">' +
          ui.field({ label: "Certificate title", name: "title", type: "text", required: true, full: true }) +
          ui.field({ label: "Issuer", name: "issuer", type: "text", required: true }) +
          ui.field({ label: "Year", name: "year", type: "number", min: 1980, max: new Date().getFullYear(), value: new Date().getFullYear(), required: true }) +
          ui.field({ label: "Document reference", name: "document_reference", type: "text", required: true, full: true, help: "Reference of a document already on file. Do not upload private documents in this prototype." }) +
        '</div>' +
      '</form>',
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Cancel</button>' +
        '<button type="submit" form="certificate-form" class="btn btn-primary">Add certificate</button>',
      onMount: function (root, close) {
        const form = root.querySelector("#certificate-form");
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          const values = ui.serialize(form);
          const result = ISHARA.validate(values, {
            title: [ISHARA.validators.required("Add the certificate title.")],
            issuer: [ISHARA.validators.required("Add the issuer.")],
            year: [ISHARA.validators.required("Add the year.")],
            document_reference: [ISHARA.validators.required("Add the document reference.")]
          });
          if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
          try {
            PROFILE.addCertificate(ctx.user.user_id, values);
            ui.toast({ type: "success", title: "Certificate added", message: "The certificate is now part of your interpreter profile." });
            close();
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not add certificate", message: error.message });
          }
        });
      }
    });
  }

  function openRoleUpgradeModal(ctx) {
    const pending = VER.getPendingRoleUpgradeForUser(ctx.user.user_id);
    if (pending) {
      ui.toast({ type: "info", title: "Request already pending", message: "Your teaching role request is waiting for admin review." });
      return;
    }
    ui.openModal({
      title: "Request the teaching role",
      kicker: "Interpreter-Teacher upgrade",
      size: "md",
      body: '<p class="small muted">Your existing interpreter account will receive an additional teaching role after admin approval. No second account is created.</p>' +
        '<form id="role-upgrade-form" class="form mt-4" novalidate>' +
          '<div class="form-grid">' +
            ui.field({ label: "Teaching qualification document reference", name: "qualification_document_reference", type: "text", required: true, full: true, help: "Reference of a document already on file." }) +
            ui.field({ label: "Teaching specialty", name: "specialty", type: "text", required: true, full: true, placeholder: "e.g. Medical interpreting" }) +
          '</div>' +
        '</form>',
      footer: '<button type="button" class="btn btn-outline" data-modal-close>Cancel</button>' +
        '<button type="submit" form="role-upgrade-form" class="btn btn-primary">Submit request</button>',
      onMount: function (root, close) {
        const form = root.querySelector("#role-upgrade-form");
        form.addEventListener("submit", function (event) {
          event.preventDefault();
          const values = ui.serialize(form);
          const result = ISHARA.validate(values, {
            qualification_document_reference: [ISHARA.validators.required("Add the qualification document reference.")],
            specialty: [ISHARA.validators.required("Add your teaching specialty.")]
          });
          if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
          try {
            VER.submitRoleUpgrade(ctx.user.user_id, {
              qualification_document_reference: values.qualification_document_reference,
              specialty: values.specialty
            });
            ui.toast({ type: "success", title: "Request submitted", message: "The admin team will review your teaching qualification." });
            close();
            ctx.refresh();
          } catch (error) {
            ui.toast({ type: "error", title: "Could not submit request", message: error.message });
          }
        });
      }
    });
  }

  function roleUpgradeCard(ctx) {
    const user = ctx.user;
    if (user.roles.indexOf("teacher") !== -1) {
      return ui.card({
        title: "Teaching role",
        subtitle: "Your interpreter and teacher roles share one account.",
        body: ui.banner({
          tone: "success",
          icon: "badge-check",
          title: "Teaching role active",
          message: "You can create courses and receive enrollment requests through the interpreter-teacher dashboard.",
          action: { label: "Open combined dashboard", href: "../interpreter-teacher/interpreter-teacher.html?as=" + user.user_id }
        })
      });
    }
    const requests = VER.getRoleUpgrades({ userId: user.user_id });
    const pending = requests.find(function (r) { return r.status === "pending"; });
    if (pending) {
      return ui.card({
        title: "Teaching role",
        body: ui.banner({
          tone: "warning",
          icon: "clock",
          title: "Request waiting for admin review",
          message: "Your teaching qualification was submitted on " + U.fmtDate(pending.submission_date) + ". The admin team will add the teacher role to this same account after approval.",
          dismissible: false
        })
      });
    }
    const rejected = requests.find(function (r) { return r.status === "rejected"; });
    if (rejected) {
      return ui.card({
        title: "Teaching role",
        actions: '<button type="button" class="btn btn-secondary btn-sm" data-request-teaching-role>Resubmit</button>',
        body: '<div class="request-card-reason"><strong>Previous request rejected:</strong> ' + esc(rejected.rejection_reason || "No reason was provided.") + '</div>' +
          '<p class="small muted mt-3">Submit an updated teaching qualification document reference to request the role again. Your existing interpreter account stays unchanged.</p>'
      });
    }
    return ui.card({
      title: "Teaching role",
      subtitle: "Add course creation to the same account.",
      body: '<p class="small muted">Existing interpreters can request an additional teaching role. An admin reviews your teaching qualification documents and adds the role to this account.</p>' +
        '<div class="mt-3"><button type="button" class="btn btn-secondary" data-request-teaching-role>Request teaching role</button></div>'
    });
  }

  function customer(ctx) {
    function csv(value) { return Array.isArray(value) ? value.join(", ") : (value || ""); }
    function render() {
      const profile = PROFILE.getCustomer(ctx.user.user_id);
      const user = ctx.user;
      return ui.pageHeader({
        eyebrow: "Customer dashboard",
        title: "Profile",
        description: "Keep your communication and accessibility details up to date for the people you request."
      }) +
      '<div class="customer-profile-layout">' +
      '<form id="customer-profile-form" class="form customer-profile-form" novalidate>' +
        '<input type="hidden" name="profile_picture" value="' + esc(profile.profile_picture || "") + '">' +
        '<section class="card customer-profile-section">' +
          '<div class="card-header"><div><h2 class="card-title">Personal information</h2><p class="card-sub">Basic details for your profile.</p></div></div>' +
          '<div class="card-body"><div class="form-grid">' +
            ui.field({ label: "Full name", name: "full_name", type: "text", required: true, value: user.full_name, autocomplete: "name" }) +
            ui.field({ label: "Phone number", name: "phone", type: "tel", required: true, value: user.phone, autocomplete: "tel" }) +
            ui.field({ label: "Address", name: "address", type: "text", full: true, value: profile.address || "", autocomplete: "street-address" }) +
            ui.field({ label: "Short bio", name: "bio", type: "textarea", full: true, rows: 3, value: profile.bio || "" }) +
          '</div></div>' +
        '</section>' +
        '<section class="card customer-profile-section">' +
          '<div class="card-header"><div><h2 class="card-title">Communication and accessibility</h2><p class="card-sub">These details are shared with approved providers handling your request.</p></div></div>' +
          '<div class="card-body"><div class="form-grid">' +
            ui.field({ label: "Primary sign language", name: "sign_language", type: "text", value: profile.sign_language || "", placeholder: "e.g. Tunisian Sign Language" }) +
            ui.field({ label: "Other languages (comma separated)", name: "other_languages", type: "text", value: csv(profile.other_languages), placeholder: "e.g. Arabic, French" }) +
            ui.field({ label: "Preferred communication", name: "communication", type: "text", value: profile.communication || profile.comm_pref || "", placeholder: "e.g. Sign language, written text" }) +
            ui.field({ label: "Reading and writing", name: "reading_writing", type: "text", value: profile.reading_writing || "", placeholder: "e.g. Comfortable with written Arabic" }) +
            ui.field({ label: "Accessibility needs (comma separated)", name: "accessibility_needs", type: "text", value: csv(profile.accessibility_needs), placeholder: "e.g. Live captions, clear lighting" }) +
            ui.field({ label: "Interpreter needs (comma separated)", name: "interpreter_needs", type: "text", value: csv(profile.interpreter_needs), placeholder: "e.g. Medical terminology, female interpreter" }) +
          '</div></div>' +
        '</section>' +
        '<section class="card customer-profile-section">' +
          '<div class="card-header"><div><h2 class="card-title">Emergency contact</h2><p class="card-sub">Visible only to verified interpreters and service providers handling your request.</p></div></div>' +
          '<div class="card-body"><div class="form-grid">' +
            ui.field({ label: "Contact name", name: "emergency_name", type: "text", value: profile.emergency_contact && profile.emergency_contact.name || "" }) +
            ui.field({ label: "Relationship", name: "emergency_relation", type: "text", value: profile.emergency_contact && profile.emergency_contact.relation || "" }) +
            ui.field({ label: "Contact phone", name: "emergency_phone", type: "tel", value: profile.emergency_contact && profile.emergency_contact.phone || "" }) +
          '</div></div>' +
        '</section>' +
        '<section class="card customer-profile-section">' +
          '<div class="card-header"><div><h2 class="card-title">Profile picture</h2><p class="card-sub">Choose a picture to display with your profile.</p></div></div>' +
          '<div class="card-body"><div class="field">' +
            '<label for="customer-picture-input">Choose an image</label>' +
            '<input type="file" id="customer-picture-input" accept="image/*" class="input">' +
            '<p class="help-text">Images are resized and stored only in this browser during the prototype.</p>' +
          '</div></div>' +
        '</section>' +
        '<div class="form-actions customer-profile-actions"><button type="submit" class="btn btn-primary">' + icon("check", 16) + ' Save profile</button></div>' +
      '</form>' +

      '<aside class="customer-profile-sidebar">' +
      '<section class="card customer-profile-overview">' +
        '<div class="customer-profile-kicker">Your profile</div>' +
        '<div class="customer-profile-summary-head">' +
          '<div id="profile-avatar-preview">' + ui.avatar(user, 56) + '</div>' +
          '<div class="customer-profile-summary-name"><h2>' + esc(user.full_name) + '</h2>' +
            '<p>Customer · Member since ' + esc(U.fmtDate(user.created_at)) + '</p>' +
          '</div>' +
        '</div>' +
        '<div class="customer-profile-summary-details">' +
          '<div class="customer-profile-detail-row"><span>Email address</span><strong>' + esc(user.email) + '</strong></div>' +
          '<div class="customer-profile-detail-row"><span>Phone number</span><strong>' + esc(user.phone || "Not provided") + '</strong></div>' +
        '</div>' +
      '</section>' +
      '</aside>' +
      '</div>';
    }

    function mount(root) {
      const form = root.querySelector("#customer-profile-form");
      C.bindImageUpload(root.querySelector("#customer-picture-input"), form.querySelector('[name="profile_picture"]'), root.querySelector("#profile-avatar-preview"));
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        const values = ui.serialize(form);
        const result = ISHARA.validate(values, {
          full_name: [ISHARA.validators.required("Add your full name."), ISHARA.validators.minLength(2)],
          phone: [ISHARA.validators.required("Add a phone number."), ISHARA.validators.phone()]
        });
        if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
        try {
          PROFILE.updateCustomer(ctx.user.user_id, {
            full_name: values.full_name,
            phone: values.phone,
            location: PROFILE.getCustomer(ctx.user.user_id).location || { city: "", country: "" },
            address: values.address,
            bio: values.bio,
            profile_picture: values.profile_picture || null,
            sign_language: values.sign_language,
            other_languages: values.other_languages,
            communication: values.communication,
            reading_writing: values.reading_writing,
            accessibility_needs: values.accessibility_needs,
            interpreter_needs: values.interpreter_needs,
            emergency_contact: {
              name: values.emergency_name,
              relation: values.emergency_relation,
              phone: values.emergency_phone
            }
          });
          ui.toast({ type: "success", title: "Profile saved", message: "Your customer profile is up to date." });
          ctx.refresh();
        } catch (error) {
          ui.toast({ type: "error", title: "Could not save profile", message: error.message });
        }
      });
    }

    return { title: "Profile", render: render, mount: mount };
  }

  function interpreter(ctx) {
    function render() {
      const profile = PROFILE.getInterpreter(ctx.user.user_id);
      const user = ctx.user;
      const verification = ISHARA.services.user.getVerificationForUser(user.user_id);
      return ui.pageHeader({
        eyebrow: "Interpreter dashboard",
        title: "Profile",
        description: "Your professional interpreter profile. Verification documents are private and are not exposed on public pages."
      }) +
      '<div class="interpreter-profile-layout">' +
        '<aside class="interpreter-profile-sidebar">' +
          '<section class="card interpreter-profile-summary">' +
            '<div class="interpreter-profile-kicker">Your profile</div>' +
            '<div class="interpreter-profile-summary-head">' +
              '<div id="profile-avatar-preview">' + ui.avatar(user, 56) + '</div>' +
              '<div class="interpreter-profile-summary-name"><h2>' + esc(user.full_name) + '</h2>' +
                '<p>Interpreter · ' + esc(profile.location.city || "Location not set") + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="interpreter-profile-detail-list">' +
              '<div class="interpreter-profile-detail-row"><span>Languages</span><strong>' + esc(languageText(profile.languages)) + '</strong></div>' +
              '<div class="interpreter-profile-detail-row"><span>Experience</span><strong>' + esc(profile.years_experience) + ' years</strong></div>' +
              '<div class="interpreter-profile-detail-row"><span>Works</span><strong>' + esc(profile.service_methods.map(C.methodLabel).join(", ")) + '</strong></div>' +
              '<div class="interpreter-profile-detail-row"><span>Hourly rate</span><strong>' + esc(U.money(profile.hourly_rate, profile.currency)) + '</strong></div>' +
              (profile.rating != null ? '<div class="interpreter-profile-detail-row"><span>Rating</span><strong>' + esc(profile.rating) + ' / 5</strong></div>' : '') +
              '<div class="interpreter-profile-verification">' + ui.badge(profile.verification_status) + '</div>' +
            '</div>' +
          '</section>' +
        '</aside>' +
        '<div class="interpreter-profile-workspace">' +
          '<form id="interpreter-profile-form" class="form interpreter-profile-form" novalidate>' +
            '<input type="hidden" name="profile_picture" value="' + esc(profile.profile_picture || "") + '">' +
            ui.card({
              title: "Profile details",
              subtitle: "Keep your contact and professional information up to date.",
              body: '<div class="form-grid">' +
                ui.field({ label: "Full name", name: "full_name", type: "text", required: true, value: user.full_name }) +
                ui.field({ label: "Phone number", name: "phone", type: "tel", required: true, value: user.phone }) +
                ui.field({ label: "City", name: "city", type: "text", required: true, value: profile.location.city }) +
                ui.field({ label: "Sign languages (comma separated)", name: "languages", type: "text", full: true, required: true, value: profile.languages.join(", ") }) +
                '<div class="field field-full"><span class="field-label">Service methods<span class="req" aria-hidden="true">*</span></span>' +
                  ui.checkboxGroup({
                    name: "service_methods",
                    values: profile.service_methods,
                    options: [
                      { value: "remote", label: "Remote (online)" },
                      { value: "on-site", label: "On-site" }
                    ]
                  }) + '</div>' +
                ui.field({ label: "Hourly rate (TND)", name: "hourly_rate", type: "number", min: 0, step: 1, required: true, value: profile.hourly_rate }) +
                ui.field({ label: "Years of experience", name: "years_experience", type: "number", min: 0, max: 60, value: profile.years_experience }) +
                ui.field({ label: "Professional bio", name: "bio", type: "textarea", full: true, rows: 4, value: profile.bio }) +
                '<div class="field field-full"><span class="field-label">Profile picture</span>' +
                  '<input type="file" id="interpreter-picture-input" accept="image/*" class="input">' +
                  '<p class="help-text">Images are resized and stored only in this browser during the prototype.</p>' +
                '</div>' +
              '</div>' +
              '<div class="form-actions mt-4"><button type="submit" class="btn btn-primary">' + icon("check", 16) + ' Save profile</button></div>'
            }) +
          '</form>' +
          '<div class="stack stack-4">' +
            ui.card({
              title: "Verification",
              actions: ui.badge(profile.verification_status),
              body: ui.detailList([
                { label: "Identity document", value: maskRef(profile.id_document_reference) + " (private)" },
                { label: "Verification", value: U.statusLabel(profile.verification_status) },
                { label: "Submitted", value: verification ? U.fmtDate(verification.submission_date) : "—" },
                { label: "Decision", value: verification && verification.decision_date ? U.fmtDate(verification.decision_date) : "—" }
              ])
            }) +
            ui.card({
              title: "Certificates",
              subtitle: "Optional during registration; add later at any time.",
              body: certificateList(profile.certificates, true, ctx)
            }) +
            roleUpgradeCard(ctx) +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function mount(root) {
      const form = root.querySelector("#interpreter-profile-form");
      C.bindImageUpload(root.querySelector("#interpreter-picture-input"), form.querySelector('[name="profile_picture"]'), root.querySelector("#profile-avatar-preview"));
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        const values = ui.serialize(form);
        const result = ISHARA.validate(values, {
          full_name: [ISHARA.validators.required("Add your full name."), ISHARA.validators.minLength(2)],
          phone: [ISHARA.validators.required("Add a phone number."), ISHARA.validators.phone()],
          city: [ISHARA.validators.required("Add your city.")],
          languages: [ISHARA.validators.required("Add at least one sign language.")],
          hourly_rate: [ISHARA.validators.required("Add your hourly rate."), ISHARA.validators.min(1)]
        });
        if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
        const methods = Array.from(form.querySelectorAll('[name="service_methods"]:checked')).map(function (el) { return el.value; });
        if (!methods.length) { ui.toast({ type: "error", title: "Choose a service method", message: "Select at least one service method." }); return; }
        try {
          PROFILE.updateInterpreter(ctx.user.user_id, {
            full_name: values.full_name,
            phone: values.phone,
            location: { city: values.city, country: PROFILE.getInterpreter(ctx.user.user_id).location.country },
            languages: values.languages.split(",").map(function (s) { return s.trim(); }).filter(Boolean),
            service_methods: methods,
            hourly_rate: Number(values.hourly_rate),
            years_experience: Number(values.years_experience),
            bio: values.bio,
            profile_picture: values.profile_picture || null
          });
          ui.toast({ type: "success", title: "Profile saved", message: "Your interpreter profile is up to date." });
          ctx.refresh();
        } catch (error) {
          ui.toast({ type: "error", title: "Could not save profile", message: error.message });
        }
      });
      root.addEventListener("click", function (event) {
        if (event.target.closest("[data-add-certificate]")) openCertificateModal(ctx);
        if (event.target.closest("[data-request-teaching-role]")) openRoleUpgradeModal(ctx);
      });
    }

    return { title: "Profile", render: render, mount: mount };
  }

  function teacher(ctx) {
    function render() {
      const profile = PROFILE.getTeacher(ctx.user.user_id);
      const user = ctx.user;
      const verification = ISHARA.services.user.getVerificationForUser(user.user_id);
      return ui.pageHeader({
        eyebrow: "Teacher dashboard",
        title: "Profile",
        description: "Your teaching profile. The qualification document reference is private and is only used for verification.",
        actions: '<a class="btn btn-secondary" href="#settings">' + icon("settings", 16) + ' Settings</a>'
      }) +
      '<div class="card mb-4">' +
        '<div class="profile-head">' +
          '<div id="profile-avatar-preview">' + ui.avatar(user, 56) + '</div>' +
          '<div class="profile-head-main"><h2>' + esc(user.full_name) + '</h2>' +
            '<div class="profile-head-sub">' + esc(profile.specialties.join(", ")) + ' · ' + esc(profile.years_experience) + ' years teaching</div>' +
            '<div class="profile-stats">' +
              '<span class="profile-stat"><strong>' + esc(user.email) + '</strong>email</span>' +
              '<span class="profile-stat"><strong>' + esc(user.phone) + '</strong>phone</span>' +
            '</div>' +
          '</div>' +
          ui.badge(profile.verification_status) +
        '</div>' +
      '</div>' +
      '<div class="two-col">' +
        '<form id="teacher-profile-form" class="form" novalidate>' +
          '<input type="hidden" name="profile_picture" value="' + esc(profile.profile_picture || "") + '">' +
          ui.card({
            title: "Teaching profile",
            body: '<div class="form-grid">' +
              ui.field({ label: "Full name", name: "full_name", type: "text", required: true, value: user.full_name }) +
              ui.field({ label: "Phone number", name: "phone", type: "tel", required: true, value: user.phone }) +
              ui.field({ label: "City", name: "city", type: "text", required: true, value: profile.location ? profile.location.city : "" }) +
              ui.field({ label: "Country", name: "country", type: "text", required: true, value: profile.location ? profile.location.country : "" }) +
              ui.field({ label: "Specialties (comma separated)", name: "specialties", type: "text", full: true, required: true, value: profile.specialties.join(", ") }) +
              ui.field({ label: "Years of experience", name: "years_experience", type: "number", min: 0, max: 60, value: profile.years_experience }) +
              ui.field({ label: "Teaching bio", name: "bio", type: "textarea", full: true, rows: 4, value: profile.bio }) +
              '<div class="field field-full"><span class="field-label">Profile picture</span>' +
                '<input type="file" id="teacher-picture-input" accept="image/*" class="input">' +
                '<p class="help-text">Images are resized and stored only in this browser during the prototype.</p>' +
              '</div>' +
            '</div>' +
            '<div class="form-actions mt-4"><button type="submit" class="btn btn-primary">' + icon("check", 16) + ' Save profile</button></div>'
          }) +
        '</form>' +
        '<div class="stack stack-4">' +
          ui.card({
            title: "Verification",
            actions: ui.badge(profile.verification_status),
            body: ui.detailList([
              { label: "Identity document", value: maskRef(profile.id_document_reference) + " (private)" },
              { label: "Teaching qualification", value: maskRef(profile.qualification_document_reference) + " (private)" },
              { label: "Submitted", value: verification ? U.fmtDate(verification.submission_date) : "—" },
              { label: "Decision", value: verification && verification.decision_date ? U.fmtDate(verification.decision_date) : "—" }
            ])
          }) +
          ui.card({
            title: "Courses",
            subtitle: "Course creation and student enrollment.",
            body: '<p class="small muted">Your approved courses appear in public course discovery. New courses are reviewed by the admin team before publication.</p>' +
              '<div class="mt-3"><a class="btn btn-secondary btn-sm" href="#courses">Manage courses</a></div>'
          }) +
        '</div>' +
      '</div>';
    }

    function mount(root) {
      const form = root.querySelector("#teacher-profile-form");
      C.bindImageUpload(root.querySelector("#teacher-picture-input"), form.querySelector('[name="profile_picture"]'), root.querySelector("#profile-avatar-preview"));
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        const values = ui.serialize(form);
        const result = ISHARA.validate(values, {
          full_name: [ISHARA.validators.required("Add your full name."), ISHARA.validators.minLength(2)],
          phone: [ISHARA.validators.required("Add a phone number."), ISHARA.validators.phone()],
          city: [ISHARA.validators.required("Add your city.")],
          country: [ISHARA.validators.required("Add your country.")],
          specialties: [ISHARA.validators.required("Add at least one specialty.")]
        });
        if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
        try {
          PROFILE.updateTeacher(ctx.user.user_id, {
            full_name: values.full_name,
            phone: values.phone,
            location: { city: values.city, country: values.country },
            specialties: values.specialties.split(",").map(function (s) { return s.trim(); }).filter(Boolean),
            years_experience: Number(values.years_experience),
            bio: values.bio,
            profile_picture: values.profile_picture || null
          });
          ui.toast({ type: "success", title: "Profile saved", message: "Your teaching profile is up to date." });
          ctx.refresh();
        } catch (error) {
          ui.toast({ type: "error", title: "Could not save profile", message: error.message });
        }
      });
    }

    return { title: "Profile", render: render, mount: mount };
  }

  function interpreterTeacher(ctx) {
    function render() {
      const user = ctx.user;
      const interpreterProfile = PROFILE.getInterpreter(user.user_id);
      const teacherProfile = PROFILE.getTeacher(user.user_id);
      return ui.pageHeader({
        eyebrow: "Interpreter-Teacher dashboard",
        title: "Profile",
        description: "One account with two professional roles. Identity details are shared; interpretation and teaching details stay separate.",
        actions: '<a class="btn btn-secondary" href="#settings">' + icon("settings", 16) + ' Settings</a>'
      }) +
      '<div class="card mb-4">' +
        '<div class="profile-head">' +
          '<div id="profile-avatar-preview">' + ui.avatar(user, 56) + '</div>' +
          '<div class="profile-head-main"><h2>' + esc(user.full_name) + '</h2>' +
            '<div class="profile-head-sub">' + esc(interpreterProfile.location.city + ", " + interpreterProfile.location.country) + ' · ' + esc(interpreterProfile.years_experience) + ' years interpreting</div>' +
            '<div class="profile-stats">' +
              '<span class="profile-stat"><strong>' + esc(languageText(interpreterProfile.languages)) + '</strong>languages</span>' +
              '<span class="profile-stat"><strong>' + esc(teacherProfile.specialties.join(", ")) + '</strong>teaching</span>' +
              '<span class="profile-stat"><strong>' + esc(U.money(interpreterProfile.hourly_rate, interpreterProfile.currency)) + '</strong>per hour</span>' +
            '</div>' +
          '</div>' +
          '<div class="row row-2"><span class="badge badge-verified">Interpreter</span><span class="badge badge-verified">Teacher</span></div>' +
        '</div>' +
      '</div>' +
      '<form id="it-common-form" class="form" novalidate>' +
        '<input type="hidden" name="profile_picture" value="' + esc(interpreterProfile.profile_picture || "") + '">' +
        ui.card({
          title: "Account details",
          subtitle: "Used by both roles.",
          body: '<div class="form-grid">' +
            ui.field({ label: "Full name", name: "full_name", type: "text", required: true, value: user.full_name }) +
            ui.field({ label: "Phone number", name: "phone", type: "tel", required: true, value: user.phone }) +
            ui.field({ label: "City", name: "city", type: "text", required: true, value: interpreterProfile.location.city }) +
            ui.field({ label: "Country", name: "country", type: "text", required: true, value: interpreterProfile.location.country }) +
            '<div class="field field-full"><span class="field-label">Profile picture</span>' +
              '<input type="file" id="it-picture-input" accept="image/*" class="input">' +
              '<p class="help-text">Images are resized and stored only in this browser during the prototype.</p>' +
            '</div>' +
          '</div>' +
          '<div class="form-actions mt-4"><button type="submit" class="btn btn-primary">' + icon("check", 16) + ' Save account details</button></div>'
        }) +
      '</form>' +
      '<div class="two-col mt-4">' +
        '<form id="it-interpreter-form" class="form" novalidate>' +
          ui.card({
            title: "Interpretation details",
            actions: ui.badge(interpreterProfile.verification_status),
            body: '<div class="form-grid">' +
              ui.field({ label: "Sign languages (comma separated)", name: "languages", type: "text", full: true, required: true, value: interpreterProfile.languages.join(", ") }) +
              '<div class="field field-full"><span class="field-label">Service methods<span class="req" aria-hidden="true">*</span></span>' +
                ui.checkboxGroup({ name: "service_methods", values: interpreterProfile.service_methods, options: [{ value: "remote", label: "Remote (online)" }, { value: "on-site", label: "On-site" }] }) + '</div>' +
              ui.field({ label: "Hourly rate (TND)", name: "hourly_rate", type: "number", min: 0, step: 1, required: true, value: interpreterProfile.hourly_rate }) +
              ui.field({ label: "Years of experience", name: "years_experience", type: "number", min: 0, max: 60, value: interpreterProfile.years_experience }) +
              ui.field({ label: "Interpretation bio", name: "bio", type: "textarea", full: true, rows: 3, value: interpreterProfile.bio }) +
            '</div>' +
            '<div class="form-actions mt-4"><button type="submit" class="btn btn-secondary">' + icon("check", 15) + ' Save interpretation</button></div>' +
            '<div class="divider"></div>' +
            '<h3 class="small">Certificates</h3>' +
            '<div class="mt-2">' + certificateList(interpreterProfile.certificates, true, ctx) + '</div>'
          }) +
        '</form>' +
        '<form id="it-teacher-form" class="form" novalidate>' +
          ui.card({
            title: "Teaching details",
            actions: ui.badge(teacherProfile.verification_status),
            body: '<div class="form-grid">' +
              ui.field({ label: "Specialties (comma separated)", name: "specialties", type: "text", full: true, required: true, value: teacherProfile.specialties.join(", ") }) +
              ui.field({ label: "Years of experience", name: "years_experience", type: "number", min: 0, max: 60, value: teacherProfile.years_experience }) +
              ui.field({ label: "Teaching bio", name: "bio", type: "textarea", full: true, rows: 3, value: teacherProfile.bio }) +
              '<div class="field field-full"><span class="field-label">Teaching qualification</span>' +
                '<div class="form-note">Document on file: <strong>' + esc(maskRef(teacherProfile.qualification_document_reference)) + '</strong> (private)</div>' +
              '</div>' +
            '</div>' +
            '<div class="form-actions mt-4"><button type="submit" class="btn btn-secondary">' + icon("check", 15) + ' Save teaching details</button></div>' +
            '<div class="divider"></div>' +
            '<div class="row between">' +
              '<div><div class="small strong">Courses</div><div class="xs faint">Approved courses are publicly visible.</div></div>' +
              '<a class="btn btn-secondary btn-sm" href="#courses">Manage</a>' +
            '</div>'
          }) +
        '</form>' +
      '</div>';
    }

    function mount(root) {
      const common = root.querySelector("#it-common-form");
      const interForm = root.querySelector("#it-interpreter-form");
      const teacherForm = root.querySelector("#it-teacher-form");
      C.bindImageUpload(root.querySelector("#it-picture-input"), common.querySelector('[name="profile_picture"]'), root.querySelector("#profile-avatar-preview"));

      common.addEventListener("submit", function (event) {
        event.preventDefault();
        const values = ui.serialize(common);
        const result = ISHARA.validate(values, {
          full_name: [ISHARA.validators.required("Add your full name."), ISHARA.validators.minLength(2)],
          phone: [ISHARA.validators.required("Add a phone number."), ISHARA.validators.phone()],
        });
        if (!result.valid) { ui.setFormErrors(common, result.errors); return; }
        try {
          ISHARA.store.update(function (db) {
            const userRecord = db.users.find(function (u) { return u.user_id === ctx.user.user_id; });
            userRecord.full_name = values.full_name;
            userRecord.phone = values.phone;
            const location = { city: values.city, country: values.country };
            const interpreter = db.interpreters.find(function (p) { return p.user_id === ctx.user.user_id; });
            if (interpreter) { interpreter.location = location; if (values.profile_picture) interpreter.profile_picture = values.profile_picture; }
            const teacher = db.teachers.find(function (p) { return p.user_id === ctx.user.user_id; });
            if (teacher) { teacher.location = location; if (values.profile_picture) teacher.profile_picture = values.profile_picture; }
          }, "profile-updated");
          ui.toast({ type: "success", title: "Account details saved", message: "Both roles now use the updated identity details." });
          ctx.refresh();
        } catch (error) {
          ui.toast({ type: "error", title: "Could not save profile", message: error.message });
        }
      });

      interForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const values = ui.serialize(interForm);
        const result = ISHARA.validate(values, {
          languages: [ISHARA.validators.required("Add at least one sign language.")],
          hourly_rate: [ISHARA.validators.required("Add your hourly rate."), ISHARA.validators.min(1)]
        });
        if (!result.valid) { ui.setFormErrors(interForm, result.errors); return; }
        const methods = Array.from(interForm.querySelectorAll('[name="service_methods"]:checked')).map(function (el) { return el.value; });
        if (!methods.length) { ui.toast({ type: "error", title: "Choose a service method", message: "Select at least one service method." }); return; }
        try {
          PROFILE.updateInterpreter(ctx.user.user_id, {
            languages: values.languages.split(",").map(function (s) { return s.trim(); }).filter(Boolean),
            service_methods: methods,
            hourly_rate: Number(values.hourly_rate),
            years_experience: Number(values.years_experience),
            bio: values.bio
          });
          ui.toast({ type: "success", title: "Interpretation details saved", message: "Your interpreter profile is up to date." });
          ctx.refresh();
        } catch (error) {
          ui.toast({ type: "error", title: "Could not save profile", message: error.message });
        }
      });

      teacherForm.addEventListener("submit", function (event) {
        event.preventDefault();
        const values = ui.serialize(teacherForm);
        const result = ISHARA.validate(values, {
          specialties: [ISHARA.validators.required("Add at least one specialty.")]
        });
        if (!result.valid) { ui.setFormErrors(teacherForm, result.errors); return; }
        try {
          PROFILE.updateTeacher(ctx.user.user_id, {
            specialties: values.specialties.split(",").map(function (s) { return s.trim(); }).filter(Boolean),
            years_experience: Number(values.years_experience),
            bio: values.bio
          });
          ui.toast({ type: "success", title: "Teaching details saved", message: "Your teacher profile is up to date." });
          ctx.refresh();
        } catch (error) {
          ui.toast({ type: "error", title: "Could not save profile", message: error.message });
        }
      });

      root.addEventListener("click", function (event) {
        if (event.target.closest("[data-add-certificate]")) openCertificateModal(ctx);
      });
    }

    return { title: "Profile", render: render, mount: mount };
  }


  function admin(ctx) {
    function render() {
      const user = ctx.user;
      return ui.pageHeader({
        eyebrow: "Admin dashboard",
        title: "Profile",
        description: "Keep your administrator contact details and profile photo up to date."
      }) +
      '<div class="admin-profile-layout">' +
        '<div class="admin-profile-workspace">' +
          '<form id="admin-profile-form" class="form" novalidate>' +
            '<input type="hidden" name="profile_picture" value="' + esc(user.profile_picture || "") + '">' +
            '<section class="card admin-profile-form-card">' +
              '<div class="card-header"><div><h2 class="card-title">Personal information</h2><p class="card-sub">Update your name, phone number, and profile photo.</p></div></div>' +
              '<div class="form-grid">' +
                ui.field({ label: "Full name", name: "full_name", type: "text", required: true, value: user.full_name, autocomplete: "name" }) +
                ui.field({ label: "Phone number", name: "phone", type: "tel", required: true, value: user.phone, autocomplete: "tel" }) +
                '<div class="field field-full"><span class="field-label">Profile photo</span>' +
                  '<input type="file" id="admin-picture-input" accept="image/*" class="input">' +
                  '<p class="help-text">Choose a PNG, JPG, or WebP image. It will be resized and stored in this browser.</p>' +
                '</div>' +
              '</div>' +
              '<div class="form-actions mt-4"><button type="submit" class="btn btn-primary">' + icon("check", 16) + ' Save profile</button></div>' +
            '</section>' +
          '</form>' +
        '</div>' +
        '<aside class="admin-profile-sidebar">' +
          '<section class="card admin-profile-summary">' +
            '<div class="admin-profile-kicker">Your profile</div>' +
            '<div class="admin-profile-summary-head">' +
              '<div id="admin-avatar-preview">' + ui.avatar(user, 56) + '</div>' +
              '<div class="admin-profile-summary-name"><h2>' + esc(user.full_name) + '</h2>' +
                '<p>Administrator · member since ' + esc(U.fmtDate(user.created_at)) + '</p>' +
              '</div>' +
            '</div>' +
            '<div class="admin-profile-detail-list">' +
              '<div class="admin-profile-detail-row"><span>Email</span><strong>' + esc(user.email) + '</strong></div>' +
              '<div class="admin-profile-detail-row"><span>Phone</span><strong>' + esc(user.phone || "—") + '</strong></div>' +
              '<div class="admin-profile-detail-row"><span>Role</span><strong>Administrator</strong></div>' +
              '<div class="admin-profile-detail-row"><span>Account status</span><strong>' + ui.badge(user.account_status) + '</strong></div>' +
            '</div>' +
          '</section>' +
        '</aside>' +
      '</div>';
    }

    function mount(root) {
      const form = root.querySelector("#admin-profile-form");
      const hidden = form.querySelector('[name="profile_picture"]');
      const preview = root.querySelector("#admin-avatar-preview");
      C.bindImageUpload(root.querySelector("#admin-picture-input"), hidden, preview);
      form.addEventListener("submit", function (event) {
        event.preventDefault();
        const values = ui.serialize(form);
        const result = ISHARA.validate(values, {
          full_name: [ISHARA.validators.required("Add your full name."), ISHARA.validators.minLength(2)],
          phone: [ISHARA.validators.required("Add a phone number."), ISHARA.validators.phone()]
        });
        if (!result.valid) { ui.setFormErrors(form, result.errors); return; }
        try {
          ISHARA.store.update(function (dbRef) {
            const account = dbRef.users.find(function (item) { return item.user_id === ctx.user.user_id; });
            if (!account) throw new Error("Administrator account not found.");
            account.full_name = String(values.full_name).trim();
            account.phone = String(values.phone).trim();
            account.profile_picture = values.profile_picture || null;
            return account;
          }, "profile-updated");
          ui.toast({ type: "success", title: "Profile saved", message: "Your administrator profile is up to date." });
          ctx.refresh();
        } catch (error) {
          ui.toast({ type: "error", title: "Could not save profile", message: error.message });
        }
      });
    }

    return { title: "Profile", render: render, mount: mount };
  }

  ISHARA.features.profilePages = {
    customer: customer,
    interpreter: interpreter,
    teacher: teacher,
    provider: function (ctx) { return ISHARA.features.providerPages.orgProfile(ctx); },
    interpreterTeacher: interpreterTeacher,
    admin: admin
  };
})();
