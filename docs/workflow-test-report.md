# ISHARA — Workflow Test Report

This report records the browser tests performed on the frontend prototype. Tests used a local static server, the bundled seed data and Chromium. The packaged seed files are pristine; localStorage changes made during testing are not part of the deliverable.

## Environment

- Server: `python3 -m http.server` with no-cache headers during testing.
- Browser: Chromium via agent-browser, desktop viewport 1440 × 1000 and mobile viewport 390 × 844.
- Data: fresh `ishara.db.v1` seeded from `data/*.js`.
- Result: all 40 dashboard routes rendered with no console or page errors.

## Workflow results

| # | Workflow | Steps tested | Result |
| --- | --- | --- | --- |
| 1 | Interpreter request — accept | Customer created IR-009; interpreter saw it in Incoming Requests; accepted; customer saw `Accepted`. | Pass |
| 2 | Interpreter request — reject | Interpreter rejected IR-002 with a reason; customer saw `Rejected` and the reason. | Pass |
| 3 | Interpreter request — cancel | Customer cancelled IR-009; status became `Cancelled`; cancel action disappeared; interpreter was notified. | Pass |
| 4 | Service request — invalid time | Customer chose a Sunday outside provider availability; submission was blocked with the working hours. | Pass |
| 5 | Service request — valid + accept | Customer chose a suggested Monday slot; provider accepted; customer saw `Accepted`. | Pass |
| 6 | Service request — cancel | Customer cancelled SR-008; provider saw it in the Cancelled tab. | Pass |
| 7 | Course creation + approval | Teacher created C-009; status `Pending`; admin approved; `getApprovedCourses()` included it. | Pass |
| 8 | Course resubmission | Rejected C-006 was edited and resubmitted; status returned to `Pending`; old rejected verification record preserved. | Pass |
| 9 | Course enrollment — accept | Customer requested C-009; teacher accepted CR-007; customer saw `Accepted`. | Pass |
| 10 | Course enrollment — reject | Interpreter-teacher rejected CR-005 with a reason; customer saw `Rejected` and the reason. | Pass |
| 11 | Role upgrade — approve | Admin approved RU-002; `teacher` role added to the same `user_id`; teacher profile created; interpreter-teacher dashboard access worked. | Pass |
| 12 | Role upgrade — submit | Interpreter submitted RU-004 from Profile; admin saw it pending. | Pass |
| 13 | Account verification — approve | Admin approved V-ACC-005; account became `active`; public interpreter profile became available. | Pass |
| 14 | Account verification — reject | Admin rejected V-ACC-007 with a reason; profile status `rejected`; public provider profile remained hidden. | Pass |
| 15 | Account suspend / reactivate | Admin suspended a customer with a reason; audit-history entry created; account reactivated successfully. | Pass |
| 16 | Settings persistence | Customer changed preferred interpreter gender and service method; saved; reloaded; values persisted. | Pass |
| 17 | Sidebar collapse | Collapsed sidebar; navigated to another route; reloaded; collapsed state persisted. | Pass |
| 18 | Notifications | Bell showed unread count; panel listed event notifications; mark-all-read set count to 0. | Pass |
| 19 | Cross-tab sync | Customer created a request in one tab; interpreter tab re-rendered with the new pending request. | Pass |
| 20 | Access control | Interpreter opening the customer dashboard saw an access-restricted page with a working launcher link. | Pass |
| 21 | Public data sanitization | Public interpreter/course/provider getters omitted private document references; rejected course and pending provider returned `null`. | Pass |
| 22 | Help & Support | FAQ search filtered topics; support ticket T-001 created and admin notified. | Pass |
| 23 | Auth integration hooks | Email/password forms showed integration-required explanations; password was not present in localStorage. | Pass |
| 24 | Responsive layout | Mobile viewport showed off-canvas sidebar, hamburger menu, stacked stat cards and usable overlay. | Pass |

## Notes

- The tests exercised both the UI and the underlying service/data layer.
- All lists, cards, statistics and queues were rendered from the shared data store; no dashboard statistic was hardcoded.
- The test browser's localStorage was modified during testing. The packaged project contains only the original seed files and reseeds itself on first load.
