# ISHARA — Dashboard Integration Guide

This guide is for the public-site, authentication and PHP backend teams. It explains how the dashboard and shared data layer are organized, which functions are safe to consume, and where to plug in real backend services without rebuilding the data model.

---

## 1. What is included

The frontend prototype contains six complete dashboards:

| Dashboard | Entry point | Default sample account |
| --- | --- | --- |
| Customer | `dashboards/customer/customer.html` | `cust-001` — Amina Yusuf |
| Interpreter | `dashboards/interpreter/interpreter.html` | `inter-001` — Daniel Mwangi |
| Teacher | `dashboards/teacher/teacher.html` | `teach-001` — Sara Haddad |
| Service Provider | `dashboards/service-provider/service-provider.html` | `serv-001` — Bridge Access Center / Layla Trabelsi |
| Interpreter-Teacher | `dashboards/interpreter-teacher/interpreter-teacher.html` | `inter-002` — Karim Nasser |
| Admin | `dashboards/admin/admin.html` | `admin-001` — Nadia Ferchichi |

`launcher.html` is a **development launcher**. The public homepage now lives at `index.html`, with `login.html`, `sign-up.html`, the search pages (`interpreters.html`, `providers.html`, `courses.html`) and the request forms (`request-interpreter.html`, `request-provider.html`) served from the site root. The launcher keeps linking every dashboard as a sample account for the team.

Every dashboard starts after sign-in. There are no login, registration, password-recovery or authentication pages in this scope.

---

## 2. Running the prototype

The app uses classic `<script>` tags, so it can be opened directly from disk, but `localStorage` sharing across `file://` pages is browser-dependent. For reliable cross-dashboard workflows, serve it over HTTP:

```bash
cd ishara
python3 -m http.server 8000
```

Then open `http://localhost:8000/`.

To preview a specific account, add `?as=<user_id>`:

```text
dashboards/customer/customer.html?as=cust-001
dashboards/interpreter/interpreter.html?as=inter-001
dashboards/admin/admin.html?as=admin-001
```

If the account does not have the role required by that dashboard, the page shows an access-restricted screen instead of hiding the problem.

To reset the seeded records, open any dashboard's Help & Support page and use **Reset demo data**, or run:

```js
localStorage.removeItem("ishara.db.v1")
```

---

## 3. Architecture

```text
ishara/
├── index.html                      Public homepage
├── login.html / sign-up.html / forgot-password.html
├── interpreters.html / providers.html / courses.html
├── request-interpreter.html / request-provider.html
├── launcher.html                   Development launcher
├── dashboards/
│   ├── customer/                    HTML, CSS and role entry point
│   ├── interpreter/
│   ├── teacher/
│   ├── service-provider/
│   ├── interpreter-teacher/
│   └── admin/
├── shared/
│   ├── components/                 icons.js, ui.js, layout.js
│   ├── styles/                     tokens.css, base.css, layout.css, components.css
│   ├── scripts/                    bus.js, store.js
│   ├── utilities/                  format.js, validate.js
│   └── features/                   shared page factories
├── data/                           seeded development records
├── services/                        business logic and data access
└── integration/                     current-user.js, data-contracts.js
```

Separation of concerns:

- **Data files** only hold seed records.
- **Services** are the only layer that reads or writes application data.
- **Shared features** render pages and call services. They are reused across roles.
- **Role entry points** only define navigation, header links, badges and access rules.
- **`store.js`** owns persistence. Replace its read/write implementation with PHP API calls later; the services should not need to change.

### Persistence

All non-sensitive development data is stored under `localStorage` key `ishara.db.v1`. The store seeds itself from the files in `data/` on first load. Records are versioned; changing `VERSION` in `store.js` triggers a reseed.

Cross-tab updates are handled with the `storage` event plus a `visibilitychange` refresh. A dashboard re-renders when another tab changes the data, unless the user is typing or a modal is open. This is why customer → interpreter → customer workflows update correctly.

### No sensitive data in localStorage

The prototype never stores passwords, identity documents or private certificate files. Document references are opaque strings such as `DOC-ID-2026-1042`. Public getters never return those references. Email and password forms call integration hooks and are cleared after submission; no secret is persisted.

---

## 4. Central data model

### Users and roles

One central identity per person:

```js
{
  user_id: "inter-002",
  full_name: "Karim Nasser",
  email: "karim.nasser@example.com",
  phone: "+216 22 555 027",
  created_at: "...",
  account_status: "active",
  roles: ["interpreter", "teacher"]
}
```

An Interpreter-Teacher is the same `user_id` with both roles. The admin role-upgrade approval adds `"teacher"` to `roles` and creates a teacher profile under the same `user_id`; it never creates a second account.

Role keys used in code:

- `customer`
- `interpreter`
- `teacher`
- `service_provider`
- `admin`

### Profiles

- `customers`: `{ user_id, profile_picture, location: { city, country }, address, bio }`
- `interpreters`: `{ user_id, profile_picture, id_document_reference, location, languages, service_methods, hourly_rate, currency, years_experience, rating, bio, verification_status, certificates[] }`
- `teachers`: `{ user_id, profile_picture, id_document_reference, qualification_document_reference, specialties, bio, verification_status, years_experience }`
- `providers`: `{ user_id, organization_name, service_type, location, organization_certificate_reference, operator_name, supported_methods, description, website, verification_status, team_size, services[] }`

Preferences live in `db.settings[userId]`, not in the descriptive profile. Customer preferences include preferred interpreter gender and preferred service method.

### Requests

Three separate workflows:

```js
// inter_request
{
  request_id, cust_id, inter_id, created_at,
  appointment_datetime, expected_duration,
  service_method: "remote" | "on-site",
  location, online_platform,
  purpose, preferences, additional_info,
  status, decision, cancelled_at, completed_at
}

// serv_request
{
  request_id, cust_id, serv_id, created_at,
  requested_datetime, service_method,
  additional_info, status, decision,
  cancelled_at, completed_at
}

// course_request
{
  request_id, course_id, cust_id, creator_user_id,
  created_at, status, additional_info,
  decision_reason, decision_date, decided_by
}
```

Common statuses: `pending`, `accepted`, `rejected`, `cancelled`, `completed`.

Course schedules belong to the course, not to the enrollment request.

### Courses

```js
{
  course_id, creator_user_id, title, description,
  start_datetime, duration,
  course_type: "free" | "paid",
  price, currency,
  qualification_document_reference,
  verification_status: "pending" | "approved" | "rejected",
  created_at,
  admin_decision: { decision, decision_date, rejection_reason, reviewed_by }
}
```

Only `verification_status === "approved"` courses are returned by public course APIs.

### Verification and role upgrades

- `verifications.account`: account verification submissions.
- `verifications.course`: course verification submissions.
- `verifications.roleUpgrades`: interpreter → teacher role requests.
- `verifications.history`: immutable audit trail.

Approved and rejected submissions are never deleted.

### Availability

```js
{
  availability_id, owner_id, owner_type: "interpreter" | "provider",
  weekly: [{ day, enabled, start, end }],
  service_methods, slot_duration, capacity_per_slot, timezone
}
```

Customer service requests are validated against provider working days, opening hours and slot capacity both when created and when accepted.

---

## 5. Services

All services are exposed under `window.ISHARA.services`.

| Service | Responsibility |
| --- | --- |
| `user` | Central identity lookups, roles, account status, counts |
| `profile` | Read/write role profiles and safe public profile getters |
| `request` | All three request workflows, cancellation, completion, stats |
| `course` | Course creation, resubmission, admin review, public course data |
| `availability` | Weekly schedules, slot validation, open-slot generation |
| `verification` | Account/course verification, role upgrades, audit history |
| `notification` | Event-generated notifications and unread counts |
| `analytics` | Real local page views plus clearly labelled demo analytics |
| `settings` | Per-user settings with role-specific defaults |

### Example: reading data in a public page

```html
<script src="../../data/_seed-utils.js"></script>
<!-- all data files -->
<script src="../../shared/scripts/bus.js"></script>
<script src="../../shared/scripts/store.js"></script>
<!-- services and integration/data-contracts.js -->
<script>
  const interpreters = ISHARA.publicData.getAllApprovedInterpreters();
  const courses = ISHARA.publicData.getApprovedCourses();
</script>
```

---

## 6. Public data API

`integration/data-contracts.js` exposes `window.ISHARA.publicData`. These functions are the integration contract for the public-site team. They return sanitized records only.

### `getUserProfile(userId)`

Returns a safe object with the public user plus any approved role profiles.

```js
{
  user: { user_id, full_name, roles, account_status, member_since },
  interpreter: { ... } | null,
  teacher: { ... } | null,
  provider: { ... } | null
}
```

### `getInterpreterById(userId)`

Returns an approved, active interpreter or `null`.

```js
{
  user_id, full_name, roles, gender, profile_picture,
  location: { city, country },
  languages: ["Tunisian Sign Language", "International Sign"],
  service_methods: ["remote", "on-site"],
  hourly_rate: 45, currency: "TND", years_experience: 6,
  rating: 4.9, bio, verification_status: "approved",
  certificates: [{ title, issuer, year }]
}
```

No identity document reference or certificate document reference is included.

### `getAllApprovedInterpreters()`

Array of the same records. Unapproved or suspended interpreters are omitted.

### `getTeacherById(userId)` / `getAllApprovedTeachers()`

Approved teacher profiles with specialties, bio and verification status.

### `getServiceProviderById(userId)` / `getAllApprovedServiceProviders()`

Approved organization profiles with service type, location, supported methods and public service catalogue. The organization certificate reference is never exposed.

### `getCourseById(courseId)`

Approved course or `null`. Rejected, pending and unapproved courses always return `null`.

```js
{
  course_id, creator_user_id, creator_name,
  title, description, start_datetime, duration,
  course_type, price, currency, verification_status
}
```

### `getApprovedCourses(options)`

Array of approved courses. By default only future courses are returned. Pass `{ futureOnly: false }` to include already-started approved courses.

### `getProviderAvailability(providerId)`

Working days, hours, methods and slot settings for an approved provider.

### `getVerificationStatus(userId)`

`"approved" | "pending" | "rejected" | "not_required" | null`.

### `searchInterpreters(filters)`

```js
ISHARA.publicData.searchInterpreters({
  query: "Tunis",
  method: "remote",
  location: "Tunis",
  language: "Tunisian Sign Language",
  gender: "female"
});
```

### `searchCourses(filters)`

```js
ISHARA.publicData.searchCourses({ query: "sign language", type: "free" });
```

### `getPublicStats()`

Safe counts of approved interpreters, teachers, providers and courses.

---

## 7. Authentication integration

The dashboards start after sign-in. They never implement authentication.

### Current-user contract

The future auth system must provide:

```js
{
  user_id: "cust-001",
  full_name: "Amina Yusuf",
  email: "amina.yusuf@example.com",
  phone: "+216 21 555 014",
  created_at: "...",
  account_status: "active",
  roles: ["customer"],
  gender: "female"
}
```

Profile records are hydrated automatically from the shared data store.

### Development preview

Use `?as=<user_id>` or call:

```js
ISHARA.integration.provideCurrentUser({
  user_id: "cust-001",
  full_name: "Amina Yusuf",
  email: "amina.yusuf@example.com",
  roles: ["customer"]
});
```

`provideCurrentUser` is the clean replacement for the development lookup. Call it before dashboard initialization.

### Auth hooks

```js
ISHARA.integration.registerAuthHooks({
  currentUser: currentUserObject,
  logout: () => { /* real session teardown */ },
  emailChange: (newEmail) => { /* auth API call */ },
  passwordChange: () => { /* auth API call */ }
});
```

The dashboard's Log out button calls the logout hook. Email and password forms call the email/password hooks. If no hook is registered, the dashboard shows an integration-required explanation instead of pretending the action succeeded.

### Access control

Each dashboard checks the current user's roles before rendering. The admin dashboard requires `admin`; the interpreter-teacher dashboard requires both `interpreter` and `teacher`; the provider dashboard requires `service_provider`. A wrong-role user sees an access-restricted page with a link to the development launcher.

---

## 8. PHP / backend migration path

The frontend persistence layer is isolated in `shared/scripts/store.js`. To connect a real backend:

1. Replace `load()`, `save()` and `refreshFromStorage()` with API calls.
2. Keep the same `db` shape (users, profiles, requests, courses, availability, verifications, notifications, settings).
3. Keep the service API signatures unchanged so pages do not need rewriting.
4. Replace the seed files with API responses; remove the demo banner and demo analytics.
5. Move authentication into the auth module and provide the current user through `ISHARA.integration.provideCurrentUser`.
6. Keep private document references on the server. Do not send identity documents or private certificates to the browser.

The UI is already prepared for asynchronous loading: pages re-render on `db:changed`, and forms show loading and error states.

---

## 9. Completed workflows

These workflows were implemented and tested end-to-end:

1. **Interpreter request** — customer submits → interpreter sees → accepts or rejects → customer sees status and reason.
2. **Service request** — customer submits with a supported method → availability is validated → provider sees → accepts or rejects → customer sees result.
3. **Course creation** — teacher creates → pending → admin reviews → approves → course appears in `getApprovedCourses()`.
4. **Course resubmission** — rejected course can be edited and resubmitted; the rejected verification record is preserved.
5. **Course enrollment** — customer requests → teacher accepts or rejects (reason required) → customer sees decision and reason.
6. **Role upgrade** — interpreter requests teaching role → admin reviews documents → approves → teacher role added to the same account, teacher profile created, interpreter-teacher access works.
7. **Account verification** — admin approves/rejects interpreter, teacher or provider documents → profile and public data update.
8. **Cancellation** — customer cancels eligible interpreter/service/course request before start → status becomes cancelled → other dashboard sees it → cancellation button disappears.
9. **Completed appointments** — interpreter/provider can mark past accepted appointments as completed; customer sees completed.
10. **Settings** — preferences and notification toggles persist across reloads.
11. **Sidebar** — collapse state persists across navigation and reload.
12. **Notifications** — request, course, verification and role events generate notifications; unread count and mark-all-read work.
13. **Cross-dashboard sync** — a change in one tab updates the other role's dashboard via the storage event.
14. **Admin account management** — suspend/reactivate accounts with an audit-history entry; no deletion.
15. **Help & Support** — FAQ search, support tickets and demo reset.
16. **Public data contracts** — approved profiles and courses are available to public pages; private references are stripped.

---

## 10. Awaiting backend / authentication

- Real login, registration, password recovery and session management.
- Real email change and password change (forms and hooks are ready).
- Two-factor authentication and active-session management (interface only).
- Server-side document storage and verification (only opaque references are used in the prototype).
- Real analytics measurement (seeded traffic numbers are clearly labelled sample data; local page views are measured separately).
- Email/push delivery (notification preferences are stored, but no provider is connected).
- Multi-employee provider permissions beyond the interface preview.
- Real payment processing for paid courses (prices are recorded only).
- Public search, public profiles, course discovery and homepage (owned by the public-site team; shared data contracts are ready).

---

## 11. Known limitations

- The prototype is frontend-only. There is no server-side authorization; access control is a UI guard.
- `localStorage` is per browser and is not a production database.
- Uploaded profile pictures are resized and stored as data URLs in `localStorage`; this is suitable for the prototype only.
- Course enrollment has no capacity or waiting-list system; a rejection reason is the only way to communicate a full cohort.
- Interpreter availability is used for scheduling preferences and profile display; provider availability is strictly validated. Interpreter requests are not blocked by interpreter availability.
- The seeded analytics are sample data. The admin overview labels them explicitly and shows real local page views separately.
- Public pages are not included in this scope; the launcher links to integration placeholders.
- The date/time picker and formatting depend on the browser locale.

---

## 12. File map

```text
index.html (homepage), login.html, sign-up.html, forgot-password.html,
interpreters.html, providers.html, courses.html,
request-interpreter.html, request-provider.html, launcher.html
dashboards/
  customer/          customer.html, customer.css, customer.js
  interpreter/       interpreter.html, interpreter.css, interpreter.js
  teacher/           teacher.html, teacher.css, teacher.js
  service-provider/  service-provider.html, service-provider.css, service-provider.js
  interpreter-teacher/ interpreter-teacher.html, interpreter-teacher.css, interpreter-teacher.js
  admin/             admin.html, admin.css, admin.js
shared/
  components/        icons.js, ui.js, layout.js
  styles/            tokens.css, base.css, layout.css, components.css
  scripts/           bus.js, store.js
  utilities/         format.js, validate.js
  features/          common.js, availability-form.js, request-pages.js,
                     course-pages.js, provider-pages.js, profile-pages.js,
                     settings-pages.js, help-page.js, overviews.js, admin-pages.js
data/
  _seed-utils.js, users-data.js, customer-data.js, interpreter-data.js,
  teacher-data.js, service-provider-data.js, courses-data.js,
  interpreter-requests-data.js, service-requests-data.js,
  course-requests-data.js, availability-data.js, verification-data.js,
  role-upgrade-data.js, notifications-data.js, analytics-data.js
services/
  user-service.js, profile-service.js, request-service.js, course-service.js,
  availability-service.js, verification-service.js, notification-service.js,
  analytics-service.js, settings-service.js
integration/
  current-user.js, data-contracts.js, integration-guide.md, workflow-test-report.md
assets/
  brand/ishara-mark.svg
  fonts/ (Nunito Sans woff2, bundled locally)
```

---

## 13. Design tokens

The exact supplied tokens are in `shared/styles/tokens.css`. The palette is warm ivory, brand blue and salmon/peach, with separate status colors. Status is always communicated with text, never color alone. The bundled Nunito Sans font is loaded locally so the interface does not depend on a third-party CDN.

---

## 14. Support

For questions about the dashboard or data layer, open the Help & Support page in any dashboard and send a support request. The prototype stores tickets locally and notifies the admin account. For integration questions, contact the dashboard team directly.
