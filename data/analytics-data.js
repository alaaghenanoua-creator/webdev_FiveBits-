/* ============================================================
   ISHARA — Analytics records
   The traffic figures below are SEEDED DEMONSTRATION DATA, clearly
   marked as such. They are not real measured analytics.
   Real local page views are tracked separately by the analytics
   service and are never mixed with these numbers.
   ============================================================ */
(function () {
  "use strict";
  const S = ISHARA.seedUtil;

  const visits = [182, 164, 201, 178, 220, 196, 174, 168, 205, 238, 251, 227, 214, 246];
  const visitors = [92, 81, 104, 90, 118, 97, 85, 83, 107, 128, 139, 116, 108, 131];
  const requests = [6, 4, 7, 5, 9, 8, 5, 4, 7, 10, 11, 8, 7, 9];
  const courseActivity = [3, 2, 4, 3, 5, 4, 2, 2, 4, 6, 7, 5, 4, 6];
  const verificationActivity = [2, 1, 3, 2, 4, 3, 1, 1, 3, 5, 6, 4, 3, 5];

  const daily = visits.map(function (value, index) {
    return {
      date: S.date(index - (visits.length - 1)),
      page_visits: value,
      unique_visitors: visitors[index],
      requests: requests[index],
      course_activity: courseActivity[index],
      verification_activity: verificationActivity[index]
    };
  });

  ISHARA.seed = ISHARA.seed || {};
  ISHARA.seed.analytics = {
    demo: {
      generated_at: new Date().toISOString(),
      source: "seeded-demo",
      period_days: daily.length,
      note: "Sample analytics for the frontend prototype. These numbers are not production measurements.",
      daily: daily,
      totals: {
        page_visits: visits.reduce(function (a, b) { return a + b; }, 0),
        unique_visitors: visitors.reduce(function (a, b) { return a + b; }, 0),
        requests: requests.reduce(function (a, b) { return a + b; }, 0),
        course_activity: courseActivity.reduce(function (a, b) { return a + b; }, 0),
        verification_activity: verificationActivity.reduce(function (a, b) { return a + b; }, 0)
      }
    }
  };
})();
