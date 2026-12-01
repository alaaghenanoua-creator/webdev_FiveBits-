/* ============================================================
   ISHARA — Tiny event bus
   ============================================================ */
(function () {
  "use strict";

  const listeners = new Map();

  function on(event, callback) {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event).add(callback);
    return function off() {
      const set = listeners.get(event);
      if (set) set.delete(callback);
    };
  }

  function off(event, callback) {
    const set = listeners.get(event);
    if (set) set.delete(callback);
  }

  function emit(event, payload) {
    const set = listeners.get(event);
    if (!set) return;
    Array.from(set).forEach(function (callback) {
      try { callback(payload); }
      catch (error) { console.error("[ISHARA] listener error for " + event, error); }
    });
  }

  ISHARA.bus = { on: on, off: off, emit: emit };
})();
