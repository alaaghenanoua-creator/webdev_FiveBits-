/* ============================================================
   ISHARA — Formatting and small utilities
   ============================================================ */
(function () {
  "use strict";

  const DAY_MS = 86400000;

  function pad(n) { return String(n).padStart(2, "0"); }

  function toDate(value) {
    if (value instanceof Date) return value;
    if (typeof value === "string" || typeof value === "number") return new Date(value);
    return new Date();
  }

  function isValidDate(value) {
    return value instanceof Date ? !Number.isNaN(value.getTime()) : !Number.isNaN(new Date(value).getTime());
  }

  function fmtDate(value, opts) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-GB", Object.assign({
      day: "numeric", month: "short", year: "numeric"
    }, opts || {})).format(d);
  }

  function fmtShortDate(value) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short" }).format(d);
  }

  function fmtTime(value) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(d);
  }

  function fmtDateTime(value) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-GB", {
      weekday: "short", day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit"
    }).format(d);
  }

  function fmtDateTimeCompact(value) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-GB", {
      day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
    }).format(d);
  }

  function relativeTime(value) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "—";
    const diff = d.getTime() - Date.now();
    const future = diff > 0;
    const abs = Math.abs(diff);
    let text;
    if (abs < 45000) return "just now";
    if (abs < 3600000) text = Math.max(1, Math.round(abs / 60000)) + " min";
    else if (abs < DAY_MS) text = Math.round(abs / 3600000) + " h";
    else if (abs < 7 * DAY_MS) text = Math.round(abs / DAY_MS) + " days";
    else return fmtDate(d);
    return future ? "in " + text : text + " ago";
  }

  function toInputValue(value) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "";
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) +
      "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function fromInputValue(value) {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d.toISOString();
  }

  function addDays(value, days) {
    const d = toDate(value);
    d.setDate(d.getDate() + days);
    return d.toISOString();
  }

  function startOfDay(value) {
    const d = toDate(value);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }

  function isFuture(value) {
    const d = toDate(value);
    return !Number.isNaN(d.getTime()) && d.getTime() > Date.now();
  }

  function isPast(value) {
    const d = toDate(value);
    return !Number.isNaN(d.getTime()) && d.getTime() < Date.now();
  }

  function weekdayShort(value) {
    const d = toDate(value);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-GB", { weekday: "short" }).format(d);
  }

  function dateStamp(value) {
    const d = toDate(value);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function durationLabel(minutes) {
    const m = Number(minutes);
    if (!m || m <= 0) return "—";
    if (m < 60) return m + " min";
    const h = Math.floor(m / 60);
    const rest = m % 60;
    if (!rest) return h + (h === 1 ? " hour" : " hours");
    return h + (h === 1 ? " hour " : " hours ") + rest + " min";
  }

  function money(amount, currency) {
    const n = Number(amount);
    if (!Number.isFinite(n)) return "—";
    try {
      return new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: currency || "TND",
        maximumFractionDigits: 0
      }).format(n);
    } catch (e) {
      return (currency || "TND") + " " + n;
    }
  }

  function initials(name) {
    if (!name) return "I";
    const parts = String(name).trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "I";
    const first = parts[0].charAt(0);
    const last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
    return (first + last).toUpperCase();
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function hashString(str) {
    let h = 0;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h = ((h << 5) - h) + s.charCodeAt(i);
      h |= 0;
    }
    return Math.abs(h);
  }

  const AVATAR_TONES = ["brand", "peach", "sand", "green", "blue", "rose", "ink"];
  function avatarTone(name) {
    return AVATAR_TONES[hashString(name) % AVATAR_TONES.length];
  }

  const STATUS_LABELS = {
    pending: "Pending",
    accepted: "Accepted",
    rejected: "Rejected",
    declined: "Rejected",
    cancelled: "Cancelled",
    canceled: "Cancelled",
    completed: "Completed",
    approved: "Approved",
    verified: "Verified",
    active: "Active",
    suspended: "Suspended",
    pending_verification: "Verification pending",
    pending_review: "Under review"
  };

  function statusLabel(status) {
    return STATUS_LABELS[status] || (status ? status.charAt(0).toUpperCase() + status.slice(1) : "—");
  }

  function requestTypeLabel(type) {
    return {
      interpreter: "Interpreter request",
      service: "Service request",
      course: "Course enrollment"
    }[type] || type || "Request";
  }

  function roleLabel(role) {
    return {
      customer: "Customer",
      interpreter: "Interpreter",
      teacher: "Teacher",
      service_provider: "Service provider",
      admin: "Administrator",
      interpreter_teacher: "Interpreter-Teacher",
      "interpreter-teacher": "Interpreter-Teacher",
      "service-provider": "Service provider"
    }[role] || role || "—";
  }

  function sortBy(array, key, dir) {
    const sign = dir === "desc" ? -1 : 1;
    return array.slice().sort(function (a, b) {
      const av = typeof key === "function" ? key(a) : a[key];
      const bv = typeof key === "function" ? key(b) : b[key];
      if (av < bv) return -1 * sign;
      if (av > bv) return 1 * sign;
      return 0;
    });
  }

  function unique(array) { return Array.from(new Set(array)); }

  function groupBy(array, keyFn) {
    return array.reduce(function (acc, item) {
      const key = typeof keyFn === "function" ? keyFn(item) : item[keyFn];
      (acc[key] = acc[key] || []).push(item);
      return acc;
    }, {});
  }

  function debounce(fn, wait) {
    let timer = null;
    return function () {
      const args = arguments, ctx = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(ctx, args); }, wait);
    };
  }

  function truncate(text, length) {
    const s = String(text || "");
    return s.length > length ? s.slice(0, length - 1).trimEnd() + "…" : s;
  }

  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

  function percent(part, total) {
    if (!total) return 0;
    return Math.round((part / total) * 100);
  }

  function sum(array, fn) {
    return array.reduce(function (total, item) {
      return total + (fn ? Number(fn(item)) || 0 : Number(item) || 0);
    }, 0);
  }

  function pad2(n) { return String(n).padStart(2, "0"); }

  ISHARA.util = {
    DAY_MS: DAY_MS,
    toDate: toDate,
    isValidDate: isValidDate,
    fmtDate: fmtDate,
    fmtShortDate: fmtShortDate,
    fmtTime: fmtTime,
    fmtDateTime: fmtDateTime,
    fmtDateTimeCompact: fmtDateTimeCompact,
    relativeTime: relativeTime,
    toInputValue: toInputValue,
    fromInputValue: fromInputValue,
    addDays: addDays,
    startOfDay: startOfDay,
    isFuture: isFuture,
    isPast: isPast,
    weekdayShort: weekdayShort,
    dateStamp: dateStamp,
    durationLabel: durationLabel,
    money: money,
    initials: initials,
    escapeHtml: escapeHtml,
    hashString: hashString,
    avatarTone: avatarTone,
    statusLabel: statusLabel,
    requestTypeLabel: requestTypeLabel,
    roleLabel: roleLabel,
    sortBy: sortBy,
    unique: unique,
    groupBy: groupBy,
    debounce: debounce,
    truncate: truncate,
    clamp: clamp,
    percent: percent,
    sum: sum,
    pad2: pad2
  };
})();
