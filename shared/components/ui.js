/* ============================================================
   ISHARA — Shared UI components
   Pure HTML-string renderers plus accessible modal/toast helpers.
   ============================================================ */
(function () {
  "use strict";

  const U = ISHARA.util;
  const icon = ISHARA.icons.icon;
  let fieldSeq = 0;
  let modalSeq = 0;
  let activeModal = null;

  function esc(value) { return U.escapeHtml(value); }

  const STATUS_TONE = {
    pending: "pending",
    accepted: "accepted",
    approved: "accepted",
    active: "accepted",
    rejected: "declined",
    declined: "declined",
    suspended: "declined",
    cancelled: "cancelled",
    canceled: "cancelled",
    completed: "completed",
    verified: "verified",
    pending_verification: "pending",
    not_required: "neutral"
  };

  function statusTone(status) {
    return STATUS_TONE[status] || "neutral";
  }

  function badge(status, label) {
    return '<span class="badge badge-' + statusTone(status) + '">' +
      esc(label || U.statusLabel(status)) + '</span>';
  }

  function pickPicture(user) {
    if (!user) return null;
    if (typeof user.profile_picture === "string" && user.profile_picture) return user.profile_picture;
    if (typeof user.profilePicture === "string" && user.profilePicture) return user.profilePicture;
    const profiles = [user.customer, user.interpreter, user.teacher, user.provider];
    for (let i = 0; i < profiles.length; i++) {
      if (profiles[i] && profiles[i].profile_picture) return profiles[i].profile_picture;
    }
    if (user.user_id && ISHARA.services && ISHARA.services.profile &&
        typeof ISHARA.services.profile.getProfileFor === "function") {
      const linked = ISHARA.services.profile.getProfileFor(user);
      const linkedProfiles = linked && [linked.customer, linked.interpreter, linked.teacher, linked.provider];
      if (linkedProfiles) {
        for (let i = 0; i < linkedProfiles.length; i++) {
          if (linkedProfiles[i] && linkedProfiles[i].profile_picture) return linkedProfiles[i].profile_picture;
        }
      }
    }
    return null;
  }

  function resolvePictureUrl(value) {
    if (typeof value !== "string" || !value) return value;
    if (/^(?:data:|https?:|blob:|\/)/i.test(value)) return value;
    if (window.location.pathname.indexOf("/dashboards/") !== -1 && value.indexOf("assets/") === 0) {
      return "../../" + value;
    }
    return value;
  }

  function avatar(user, size, className) {
    const s = Number(size) || 40;
    const cls = "avatar avatar-" + s + " " + (className || "");
    const picture = resolvePictureUrl(pickPicture(user));
    if (picture) {
      return '<img class="' + cls + '" src="' + esc(picture) + '" alt="' +
        esc(user.full_name || user.organization_name || "Profile") + '">';
    }
    const name = user.full_name || user.organization_name || user.name || "Ishara";
    const tone = U.avatarTone(name);
    return '<span class="' + cls + ' tone-' + tone + '" aria-hidden="true">' +
      esc(U.initials(name)) + '</span>';
  }

  function pageHeader(options) {
    const o = options || {};
    return '<header class="page-header">' +
      '<div class="page-heading">' +
        (o.eyebrow ? '<div class="eyebrow">' + esc(o.eyebrow) + '</div>' : '') +
        '<h1>' + (o.titleHtml || esc(o.title || "")) + '</h1>' +
        (o.description ? '<p>' + o.description + '</p>' : '') +
      '</div>' +
      (o.actions ? '<div class="page-actions">' + o.actions + '</div>' : '') +
    '</header>';
  }

  function card(options) {
    const o = options || {};
    const header = (o.title || o.actions)
      ? '<div class="card-header">' +
          '<div>' +
            (o.title ? '<h2 class="card-title">' + o.title + '</h2>' : '') +
            (o.subtitle ? '<p class="card-sub">' + o.subtitle + '</p>' : '') +
          '</div>' +
          (o.actions ? '<div class="card-actions">' + o.actions + '</div>' : '') +
        '</div>'
      : '';
    return '<section class="card ' + (o.className || "") + '"' + (o.id ? ' id="' + esc(o.id) + '"' : '') + '>' +
      header + '<div class="card-body">' + (o.body || "") + '</div></section>';
  }

  function statCard(options) {
    const o = options || {};
    return '<article class="stat-card tone-' + (o.tone || "brand") + '">' +
      '<div class="stat-label">' + esc(o.label || "") + '</div>' +
      '<div class="stat-value">' + esc(o.value == null ? "0" : o.value) + '</div>' +
      (o.hint ? '<div class="stat-hint">' + esc(o.hint) + '</div>' : '') +
      (o.icon ? '<span class="stat-icon">' + icon(o.icon, 18) + '</span>' : '') +
    '</article>';
  }

  function emptyState(options) {
    const o = options || {};
    let action = "";
    if (o.action) {
      const attrs = o.action.attrs || "";
      if (o.action.href) {
        action = '<a class="btn ' + (o.action.className || "btn-primary") + '" href="' + esc(o.action.href) + '" ' + attrs + '>' +
          esc(o.action.label) + '</a>';
      } else {
        action = '<button type="button" class="btn ' + (o.action.className || "btn-primary") + '" ' +
          (o.action.route ? 'data-route="' + esc(o.action.route) + '" ' : '') + attrs + '>' +
          esc(o.action.label) + '</button>';
      }
    }
    return '<div class="empty ' + (o.compact ? "compact" : "") + '">' +
      '<div class="empty-icon">' + icon(o.icon || "inbox", 24) + '</div>' +
      '<div class="empty-title">' + esc(o.title || "Nothing here yet") + '</div>' +
      (o.message ? '<p class="empty-msg">' + o.message + '</p>' : '') +
      (o.action ? action : '') +
    '</div>';
  }

  function tabs(items, value) {
    return '<div class="tabs" role="tablist">' + items.map(function (item) {
      const active = String(item.value) === String(value);
      return '<button type="button" class="tab ' + (active ? "is-active" : "") + '" role="tab" ' +
        'aria-selected="' + (active ? "true" : "false") + '" data-tab="' + esc(item.value) + '">' +
        esc(item.label) +
        (item.count != null ? '<span class="tab-count">' + esc(item.count) + '</span>' : '') +
      '</button>';
    }).join("") + '</div>';
  }

  function search(options) {
    const o = options || {};
    return '<label class="search">' +
      icon("search", 16) +
      '<input type="search" id="' + esc(o.id || "search-input") + '" name="' + esc(o.name || "q") + '" ' +
      'value="' + esc(o.value || "") + '" placeholder="' + esc(o.placeholder || "Search") + '" ' +
      'aria-label="' + esc(o.label || o.placeholder || "Search") + '">' +
    '</label>';
  }

  function selectInline(options) {
    const o = options || {};
    return '<select class="select-inline" id="' + esc(o.id || "") + '" name="' + esc(o.name || "") + '" ' +
      (o.ariaLabel ? 'aria-label="' + esc(o.ariaLabel) + '"' : '') + '>' +
      (o.options || []).map(function (option) {
        const value = option.value != null ? option.value : option;
        const label = option.label != null ? option.label : option;
        return '<option value="' + esc(value) + '"' + (String(value) === String(o.value) ? " selected" : "") + '>' +
          esc(label) + '</option>';
      }).join("") + '</select>';
  }

  function renderOptions(options, value) {
    return (options || []).map(function (option) {
      const optValue = option.value != null ? option.value : option;
      const optLabel = option.label != null ? option.label : option;
      return '<option value="' + esc(optValue) + '"' +
        (String(optValue) === String(value) ? " selected" : "") + '>' + esc(optLabel) + '</option>';
    }).join("");
  }

  function field(options) {
    const o = options || {};
    fieldSeq++;
    const id = o.id || "field-" + o.name + "-" + fieldSeq;
    const helpId = id + "-help";
    const errorId = id + "-error";
    const describedBy = [];
    if (o.help) describedBy.push(helpId);
    if (o.error) describedBy.push(errorId);
    let control = "";
    if (o.type === "select") {
      control = '<select class="select ' + (o.className || "") + '" id="' + id + '" name="' + esc(o.name) + '" ' +
        (o.required ? 'aria-required="true" ' : '') +
        (describedBy.length ? 'aria-describedby="' + describedBy.join(" ") + '"' : '') +
        (o.disabled ? "disabled" : "") + '>' +
        (o.placeholder ? '<option value="">' + esc(o.placeholder) + '</option>' : "") +
        renderOptions(o.options, o.value) + '</select>';
    } else if (o.type === "textarea") {
      control = '<textarea class="textarea" id="' + id + '" name="' + esc(o.name) + '" rows="' + (o.rows || 4) + '" ' +
        'placeholder="' + esc(o.placeholder || "") + '" ' +
        (o.required ? 'aria-required="true" ' : '') +
        (describedBy.length ? 'aria-describedby="' + describedBy.join(" ") + '"' : '') +
        (o.disabled ? "disabled" : "") + '>' + esc(o.value || "") + '</textarea>';
    } else if (o.type === "checkbox") {
      control = '<input class="input" type="checkbox" id="' + id + '" name="' + esc(o.name) + '" ' +
        (o.checked ? "checked" : "") + '>';
    } else {
      control = '<input class="input ' + (o.className || "") + '" id="' + id + '" name="' + esc(o.name) + '" ' +
        'type="' + esc(o.type || "text") + '" value="' + esc(o.value != null ? o.value : "") + '" ' +
        'placeholder="' + esc(o.placeholder || "") + '" ' +
        (o.required ? 'aria-required="true" ' : '') +
        (describedBy.length ? 'aria-describedby="' + describedBy.join(" ") + '"' : '') +
        (o.min != null ? 'min="' + esc(o.min) + '" ' : '') +
        (o.max != null ? 'max="' + esc(o.max) + '" ' : '') +
        (o.step != null ? 'step="' + esc(o.step) + '" ' : '') +
        (o.maxlength != null ? 'maxlength="' + esc(o.maxlength) + '" ' : '') +
        (o.autocomplete ? 'autocomplete="' + esc(o.autocomplete) + '" ' : '') +
        (o.attrs ? o.attrs + " " : "") +
        (o.disabled ? "disabled" : "") + '>';
    }
    return '<div class="field ' + (o.full ? "field-full" : "") + '" ' + (o.hidden ? "hidden" : "") + '>' +
      (o.label ? '<label for="' + id + '">' + esc(o.label) +
        (o.required ? '<span class="req" aria-hidden="true">*</span>' : '') + '</label>' : '') +
      control +
      (o.help ? '<p class="help-text" id="' + helpId + '">' + o.help + '</p>' : '') +
      (o.error ? '<p class="field-error" id="' + errorId + '">' + esc(o.error) + '</p>' : '') +
    '</div>';
  }

  function radioCards(options) {
    const o = options || {};
    return '<div class="radio-cards">' + (o.options || []).map(function (option) {
      return '<label class="radio-card">' +
        '<input type="radio" name="' + esc(o.name) + '" value="' + esc(option.value) + '"' +
        (String(option.value) === String(o.value) ? " checked" : "") + '>' +
        '<span class="radio-dot" aria-hidden="true"></span>' +
        '<span><span class="radio-card-title">' + esc(option.label) + '</span>' +
        (option.description ? '<span class="radio-card-desc">' + esc(option.description) + '</span>' : '') +
        '</span></label>';
    }).join("") + '</div>';
  }

  function checkboxGroup(options) {
    const o = options || {};
    return '<div class="stack stack-2">' + (o.options || []).map(function (option) {
      const value = option.value != null ? option.value : option;
      const label = option.label != null ? option.label : option;
      return '<label class="check-row"><input type="checkbox" name="' + esc(o.name) + '" value="' + esc(value) + '"' +
        ((o.values || []).indexOf(value) !== -1 ? " checked" : "") + '>' +
        '<span>' + esc(label) + '</span></label>';
    }).join("") + '</div>';
  }

  function switchField(options) {
    const o = options || {};
    return '<label class="switch-row">' +
      '<span><span class="switch-label">' + esc(o.label || "") + '</span>' +
      (o.description ? '<span class="switch-desc">' + esc(o.description) + '</span>' : '') + '</span>' +
      '<input class="switch-input" type="checkbox" name="' + esc(o.name) + '"' +
      (o.checked ? " checked" : "") + (o.disabled ? " disabled" : "") + '>' +
      '<span class="switch" aria-hidden="true"></span>' +
    '</label>';
  }

  function detailList(items) {
    return '<dl class="detail-list">' + (items || []).map(function (item) {
      if (!item) return "";
      const isHtml = item.html === true || typeof item.html === "string";
      const raw = item.html === true ? item.value : (typeof item.html === "string" ? item.html : item.value);
      const value = isHtml ? (raw == null ? "" : raw) : esc(raw == null ? "—" : raw);
      return '<dt>' + esc(item.label) + '</dt><dd>' + value + '</dd>';
    }).join("") + '</dl>';
  }

  function banner(options) {
    const o = options || {};
    const tone = o.tone || "info";
    const iconName = o.icon || ({ success: "check-circle", warning: "alert", error: "alert", info: "info" }[tone] || "info");
    let action = "";
    if (o.action) {
      if (o.action.href) {
        action = '<a class="btn btn-sm ' + (o.action.className || "btn-secondary") + ' banner-action" href="' + esc(o.action.href) + '">' + esc(o.action.label) + '</a>';
      } else {
        action = '<button type="button" class="btn btn-sm ' + (o.action.className || "btn-secondary") + ' banner-action" ' +
          (o.action.route ? 'data-route="' + esc(o.action.route) + '"' : '') + '>' + esc(o.action.label) + '</button>';
      }
    }
    return '<div class="banner banner-' + tone + '" ' + (o.id ? 'id="' + esc(o.id) + '"' : "") + '>' +
      '<span class="banner-icon">' + icon(iconName, 18) + '</span>' +
      '<div class="banner-content">' +
        (o.title ? '<div class="banner-title">' + esc(o.title) + '</div>' : '') +
        (o.message ? '<div class="banner-msg">' + o.message + '</div>' : '') +
      '</div>' + action +
      (o.dismissible ? '<button type="button" class="banner-close" data-banner-dismiss aria-label="Dismiss">' + icon("x", 15) + '</button>' : '') +
    '</div>';
  }

  function skeleton(rows) {
    let html = '<div class="skeleton-stack">';
    for (let i = 0; i < (rows || 4); i++) {
      html += '<div class="skeleton skeleton-line" style="width:' + (i % 2 ? "62%" : "88%") + '"></div>';
    }
    return html + '</div>';
  }

  function requestTypeIcon(type) {
    return { interpreter: "hand", service: "building", course: "book-open" }[type] || "inbox";
  }

  function notificationIcon(type) {
    return {
      request: "inbox",
      course: "book-open",
      verification: "shield-check",
      role: "award",
      support: "life-buoy",
      system: "info"
    }[type] || "bell";
  }

  function iconCircle(name, tone) {
    return '<span class="icon-circle ' + (tone || "") + '">' + icon(name, 18) + '</span>';
  }

  function infoTile(label, value) {
    return '<div class="info-tile"><div class="info-tile-label">' + esc(label) + '</div>' +
      '<div class="info-tile-value">' + esc(value == null ? "—" : value) + '</div></div>';
  }

  function openModal(options) {
    const o = options || {};
    closeModal(true);
    modalSeq++;
    const root = document.getElementById("modal-root");
    if (!root) return null;
    const titleId = "modal-title-" + modalSeq;
    const overlay = document.createElement("div");
    overlay.className = "modal-overlay";
    overlay.innerHTML =
      '<div class="modal modal-' + (o.size || "md") + '" role="dialog" aria-modal="true" aria-labelledby="' + titleId + '" tabindex="-1">' +
        '<div class="modal-header">' +
          '<div style="flex:1;min-width:0">' +
            (o.kicker ? '<div class="modal-kicker">' + esc(o.kicker) + '</div>' : '') +
            '<h2 id="' + titleId + '">' + (o.titleHtml || esc(o.title || "")) + '</h2>' +
          '</div>' +
          '<button type="button" class="icon-btn modal-close" data-modal-close aria-label="Close dialog">' +
            icon("x", 18) + '</button>' +
        '</div>' +
        '<div class="modal-body">' + (o.body || "") + '</div>' +
        (o.footer ? '<div class="modal-footer">' + o.footer + '</div>' : '') +
      '</div>';
    const modal = overlay.querySelector(".modal");
    const previouslyFocused = document.activeElement;
    root.appendChild(overlay);
    document.body.classList.add("modal-open");

    function onKeydown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = modal.querySelectorAll('a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])');
      if (!focusable.length) { event.preventDefault(); modal.focus(); return; }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus();
      }
    }

    function close(restoreFocus) {
      if (!overlay.parentNode) return;
      overlay.remove();
      document.removeEventListener("keydown", onKeydown);
      document.body.classList.remove("modal-open");
      if (activeModal && activeModal.overlay === overlay) activeModal = null;
      if (restoreFocus !== false && previouslyFocused && previouslyFocused.focus) {
        try { previouslyFocused.focus(); } catch (error) { /* noop */ }
      }
      if (o.onClose) o.onClose();
      ISHARA.bus.emit("modal:closed");
    }

    overlay.addEventListener("click", function (event) {
      if (event.target === overlay) close();
    });
    overlay.querySelectorAll("[data-modal-close]").forEach(function (btn) {
      btn.addEventListener("click", function () { close(); });
    });
    document.addEventListener("keydown", onKeydown);
    activeModal = { overlay: overlay, el: modal, close: close };
    setTimeout(function () {
      const focusable = modal.querySelector("input, select, textarea, button:not([data-modal-close]), [tabindex]");
      (focusable || modal).focus();
    }, 20);
    if (o.onMount) o.onMount(modal, close);
    return activeModal;
  }

  function closeModal(keepFocus) {
    if (activeModal) {
      const close = activeModal.close;
      close(keepFocus ? false : true);
    }
  }

  function isModalOpen() { return !!activeModal; }

  function confirm(options) {
    return decision(Object.assign({}, options || {}, { requireReason: false })).then(function (result) {
      return !!(result && result.confirmed);
    });
  }

  function decision(options) {
    const o = options || {};
    return new Promise(function (resolve) {
      let settled = false;
      const tone = o.tone || "danger";
      const body =
        (o.message ? '<div class="stack stack-3">' + o.message + '</div>' : '') +
        (o.details ? '<div class="mt-4">' + o.details + '</div>' : '') +
        (o.requireReason
          ? '<div class="mt-4"><label class="field-label" for="decision-reason">' +
            esc(o.reasonLabel || "Reason") + '<span class="req" aria-hidden="true">*</span></label>' +
            '<textarea class="textarea" id="decision-reason" rows="3" placeholder="' +
            esc(o.reasonPlaceholder || "Explain the decision for the recipient.") + '"></textarea>' +
            '<p class="field-error" id="decision-reason-error" hidden></p></div>'
          : '');
      const footer =
        '<button type="button" class="btn btn-outline" data-decision-cancel>' + esc(o.cancelLabel || "Cancel") + '</button>' +
        '<button type="button" class="btn ' + (o.requireReason || tone === "danger" ? "btn-danger" : "btn-brand") +
        '" data-decision-confirm>' + esc(o.confirmLabel || "Confirm") + '</button>';
      const modal = openModal({
        title: o.title || "Are you sure?",
        kicker: o.kicker,
        body: body,
        footer: footer,
        size: o.size || "sm",
        onMount: function (root) {
          const reason = root.querySelector("#decision-reason");
          root.querySelector("[data-decision-cancel]").addEventListener("click", function () {
            closeModal();
          });
          root.querySelector("[data-decision-confirm]").addEventListener("click", function () {
            if (o.requireReason && reason && !reason.value.trim()) {
              const err = root.querySelector("#decision-reason-error");
              if (err) { err.hidden = false; err.textContent = "A reason is required."; }
              reason.focus();
              return;
            }
            settled = true;
            closeModal();
            resolve({ confirmed: true, reason: reason ? reason.value.trim() : "" });
          });
          if (reason) {
            reason.addEventListener("input", function () {
              const err = root.querySelector("#decision-reason-error");
              if (err) err.hidden = true;
            });
          }
        },
        onClose: function () {
          if (!settled) resolve({ confirmed: false, reason: "" });
        }
      });
      return modal;
    });
  }

  function toast(options) {
    const o = options || {};
    const root = document.getElementById("toast-root");
    if (!root) return;
    const type = o.type || "info";
    const iconName = { success: "check-circle", error: "x-circle", info: "info", warning: "alert" }[type] || "info";
    while (root.children.length >= 4) root.removeChild(root.firstElementChild);
    const el = document.createElement("div");
    el.className = "toast toast-" + type;
    el.setAttribute("role", type === "error" ? "alert" : "status");
    el.innerHTML =
      '<span class="toast-icon">' + icon(iconName, 17) + '</span>' +
      '<div class="toast-body">' +
        (o.title ? '<div class="toast-title">' + esc(o.title) + '</div>' : '') +
        (o.message ? '<div class="toast-msg">' + esc(o.message) + '</div>' : '') +
      '</div>' +
      '<button type="button" class="toast-close" aria-label="Dismiss notification">' + icon("x", 14) + '</button>';
    const remove = function () {
      if (!el.parentNode) return;
      el.classList.add("is-leaving");
      setTimeout(function () { if (el.parentNode) el.remove(); }, 170);
    };
    el.querySelector(".toast-close").addEventListener("click", remove);
    root.appendChild(el);
    if (o.duration !== 0) setTimeout(remove, o.duration || 4200);
    return el;
  }

  function setFormErrors(form, errors) {
    clearFormErrors(form);
    const keys = Object.keys(errors || {});
    keys.forEach(function (name) {
      const input = form.querySelector('[name="' + name + '"]');
      if (!input) return;
      const wrapper = input.closest(".field") || input.closest(".switch-row");
      if (wrapper) {
        wrapper.classList.add("is-invalid");
        const err = document.createElement("p");
        err.className = "field-error";
        err.textContent = errors[name];
        wrapper.appendChild(err);
      }
      input.classList.add("is-invalid");
      input.setAttribute("aria-invalid", "true");
    });
    if (keys.length) {
      const first = form.querySelector('[name="' + keys[0] + '"]');
      if (first) first.focus();
    }
    return keys.length === 0;
  }

  function clearFormErrors(form) {
    form.querySelectorAll(".field-error").forEach(function (el) {
      if (el.closest(".modal") && el.id === "decision-reason-error") return;
      el.remove();
    });
    form.querySelectorAll(".is-invalid").forEach(function (el) { el.classList.remove("is-invalid"); });
    form.querySelectorAll("[aria-invalid]").forEach(function (el) { el.removeAttribute("aria-invalid"); });
  }

  function serialize(form) { return ISHARA.serialize(form); }

  ISHARA.ui = {
    icon: icon,
    esc: esc,
    statusTone: statusTone,
    badge: badge,
    avatar: avatar,
    pageHeader: pageHeader,
    card: card,
    statCard: statCard,
    emptyState: emptyState,
    tabs: tabs,
    search: search,
    selectInline: selectInline,
    field: field,
    radioCards: radioCards,
    checkboxGroup: checkboxGroup,
    switchField: switchField,
    detailList: detailList,
    banner: banner,
    skeleton: skeleton,
    requestTypeIcon: requestTypeIcon,
    notificationIcon: notificationIcon,
    iconCircle: iconCircle,
    infoTile: infoTile,
    openModal: openModal,
    closeModal: closeModal,
    isModalOpen: isModalOpen,
    confirm: confirm,
    decision: decision,
    toast: toast,
    setFormErrors: setFormErrors,
    clearFormErrors: clearFormErrors,
    serialize: serialize
  };
})();
