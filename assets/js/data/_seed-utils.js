/* ============================================================
   ISHARA — Development seed date helpers
   Relative dates keep the demo relevant whenever it is opened.
   ============================================================ */
(function () {
  "use strict";
   
  window.ISHARA = window.ISHARA || {};//chehd:added this cuz i cannot find the object ishara
  ISHARA.seed = ISHARA.seed || {};


  function pad(n) { return String(n).padStart(2, "0"); }

  function baseDate(offsetDays, hour, minute) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    d.setHours(hour == null ? 9 : hour, minute == null ? 0 : minute, 0, 0);
    return d;
  }

  function iso(d) { return d.toISOString(); }

  function at(offsetDays, hour, minute) {
    return iso(baseDate(offsetDays, hour, minute));
  }

  function ago(offsetDays, hour, minute) {
    return iso(baseDate(-Math.abs(offsetDays), hour, minute));
  }

  function atBiz(offsetDays, hour, minute) {
    const d = baseDate(offsetDays, hour, minute);
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    return iso(d);
  }

  function date(offsetDays) {
    const d = baseDate(offsetDays, 12, 0);
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function dateAgo(offsetDays) { return date(-Math.abs(offsetDays)); }

  ISHARA.seedUtil = {
    at: at,
    ago: ago,
    atBiz: atBiz,
    date: date,
    dateAgo: dateAgo,
    iso: iso
  };
})();
