# ISHARA — what was changed (restructure & linking pass)

Everything below was done **without touching any data file content**.
`data/*.js` records are byte-identical to what the teams wrote (see the one
exception in "Data layer" below — a file was *chosen*, not edited).

## 1. One website instead of four folders

The project used to be four separate folders that didn't know about each
other: `ishara-site/` (homepage + login), `ishara/` (dashboards app),
`WebDEV/` (search pages), `Web_dev_Project/webdev_FiveBits-/` (sign-up +
request forms). They are now merged into **one static site** served from a
single root:

| New page | Comes from |
|---|---|
| `index.html` | ishara-site/homepage (the public homepage now replaces the dev launcher) |
| `login.html` | ishara-site/loginpage |
| `forgot-password.html` | **new** (the login page linked to a page that never existed) |
| `sign-up.html` | webdev_FiveBits/Sign_up |
| `interpreters.html` | WebDEV interpreters |
| `providers.html` | WebDEV providers |
| `courses.html` | WebDEV courses |
| `request-interpreter.html` | webdev_FiveBits/request_interpreter — moved next to the data/services it needs |
| `request-provider.html` | webdev_FiveBits/request_provider — same |
| `launcher.html` | the old `ishara/index.html` dev launcher, kept for the team |
| `dashboards/ shared/ services/ data/ integration/` | the dashboard app, unchanged |
| `assets/` | all shared css/js/images/logo/fonts in one place |
| `docs/` | the old README notes (homepage design, demo login, dashboard app) |

## 2. Every page linked to where it should go

**Homepage**
- "Sign up" buttons → `sign-up.html` (before, they went to the login page — the
  site had no registration path at all).
- "Log in" → `login.html`; hero + footer "Join Us" → `sign-up.html`.
- Providers section "Join Us" → `sign-up.html#provider` (opens the form
  directly on the provider role).
- "Browse the interpreter directory" → `interpreters.html` (was a dead anchor).
- "Explore courses" + "See what's available" → `courses.html`.
- Footer: Interpreters / Providers / Courses → the real pages;
  "Create an account" → `sign-up.html`; removed dead `#privacy` / `#terms` anchors.
- FAQ answers now link to `interpreters.html`, `providers.html`, `sign-up.html#provider`.

**Sign-up page**
- "Sign in" (both steps) → `login.html` — the sign-in that lives next to the
  homepage, as requested.
- "Back to home" → the real homepage (the old path pointed nowhere).
- After creating an account you are redirected to `login.html?created=1`,
  which shows a green "Account created — sign in below" banner.
- Its data script tags now load the shared `data/` folder (the copies under
  `Sign_up/js/data/` were byte-identical, so nothing changes for the signup
  logic — one source of truth instead of duplicated copies).

**Login page**
- "Create an account" → `sign-up.html` (it pointed to a `register.html` that
  didn't exist anywhere).
- "Forgot password?" → new `forgot-password.html` (same design; demo
  behaviour only, since there is no backend yet).
- Demo accounts panel unchanged.

**Customer dashboard**
- Header quick links **"Find Interpreter" / "Courses" / "Service Providers"**
  now open the real pages `interpreters.html` / `courses.html` /
  `providers.html`. Before, they pointed to anchors on the development
  launcher (placeholder cards that said "not built here").

**Interpreter / provider directories**
- Header: Home → `index.html`; nav cross-links between the three pages.
- **"Send request"** on an interpreter card →
  `request-interpreter.html?interpreter=<id>`; on a provider card →
  `request-provider.html?provider=<id>`. The request form receives the id and
  shows the selected person in the side card (this feature existed but could
  never be reached before).
- "View profile" → the person's own profile page — see "Second pass" below
  (section 8) for the final behaviour.
- "Apply for course" → `login.html` (enrollment happens inside the dashboards).

**Request forms**
- Header nav → homepage sections + the directory pages; Log in / Sign up →
  the real pages; footer links added.
- "Choose another interpreter/provider" → the directory pages.

**Dashboard app**
- Sidebar logo → homepage (`index.html`, now the real homepage).
- "Development launcher" buttons (access-restricted screen + Help page) →
  `launcher.html`.
- Session guard (`integration/session.js`) and demo auth
  (`assets/js/demo-auth.js`) updated for the new layout.
- `launcher.html` updated: it now links to the live public pages and explains
  what is done vs. still to build.

## 3. Logo everywhere

- One canonical logo at `assets/brand/logo.png`.
- Homepage: already had it (header + footer) + favicon added.
- Login / Forgot password: header brand + favicon.
- **Sign-up: logo added** (the header had none — only a "back" link).
- **Interpreter / provider / course pages: logo image added** (they only had
  plain text before) + favicons.
- Request forms: header logo kept, favicon added.
- **All six dashboards: the sidebar brand icon is now the real Ishara logo**
  (was a generic inline icon).
- Launcher: favicon kept.

## 4. Bugs fixed along the way (things that were actually broken)

- `providers.html` loaded `js/data.js` — a file that doesn't exist — so the
  whole page rendered empty (ISHARA.seed was undefined). Now loads
  `data/_seed-utils.js`, `data/users-data.js`, `data/service-provider-data.js`.
- Both directories' filter functions used `siteData`, an object that exists
  nowhere → clicking "Find interpreter/provider" crashed and wiped the list.
  Filters now run against the loaded seed data.
- Provider cards printed `[object Object]` for "Category" (the code assigned
  the whole profile object) and for "Services" (array of objects). Both now
  render real values.
- Gender filter offered `F`/`M` but the data stores `female`/`male` → never
  matched. Mode filters offered `person`/`online` but data stores
  `on-site`/`remote` → never matched. Both selects now use the data's values.
- The "date" filter (Today/week/month) had no field behind it — interpreters
  have no availability dates in the data — so it was removed.
- Courses page filters referenced `level`, `mode` and `city` fields that don't
  exist in the course data; the intro also said "Find a qualified interpreter"
  on the courses page. Filters now reflect the real fields (type), the intro
  copy was fixed, and course cards show instructor **name** (was `teach-001`),
  start date, duration and price.
- Both request forms loaded their JS **twice** (once *before* the data files,
  so the selected interpreter/provider never appeared) and referenced several
  script paths that don't exist (`saved-requests.js`, `js/data/Saved-provider-data.js`,
  `../request_interpreter/request_provider.js`). The script list is now the
  same order the dashboards use, page JS runs once, last.
- `request_provider.html` also loaded the *interpreter* request script by a
  wrong relative path. Removed.
- Courses now show only **admin-approved** courses on the public page,
  matching the project's own public data contract (`getApprovedCourses()`).

## 5. Enhancements (new behaviour worth knowing)

- **The loop is closed**: requests sent from the public forms are stored in
  the browser and now appear in the customer dashboard ("My Requests",
  badge counts included) thanks to `assets/js/saved-requests.js`, which all
  six dashboards load after the seed data.
- **Signed-in customers own their requests**: the forms read the demo session
  (`ishara.session`) and attach the request to the signed-in user instead of
  always `cust-001`. Anonymous visitors still fall back to `cust-001`.
- City/category filter dropdowns are populated **from the actual data**
  instead of a hardcoded list of all 58 wilayas, so filters only offer
  meaningful values.
- Sign-up success now redirects to the sign-in page with a confirmation
  banner (previously: just an alert and a cleared form).
- `forgot-password.html` created (demo behaviour, no backend).
- Small footer with navigation added to the three directory pages.
- All files normalized to LF line endings (some team files had CRLF, which
  also broke exact-match edits).

## 6. Data layer — what was and wasn't touched

- `data/*.js` (users, interpreters, teachers, providers, courses, requests,
  availability, verifications, notifications, analytics): **copied verbatim,
  zero edits**.
- One file was **chosen** rather than edited: `data/service-provider-data.js`
  comes from the WebDEV copy, which is the same file plus two additive
  `categories: [...]` fields the provider page's category filter needs.
- `assets/js/saved-requests.js` is the FiveBits team's own
  `Saved_requests.js`, unchanged, just placed with the other assets.

## 7. Not done (honest list)

- No backend: signup accounts stay in the browser's `localStorage`
  (`newAccounts` key) and are not yet merged into the dashboard data — the
  next team step would be a `saved-accounts.js` mirroring `saved-requests.js`.
- "Teacher search" (`getAllApprovedTeachers()`) is still a placeholder in the
  launcher — no page was built for it in the original archive, so none was
  invented.
- Interpreter "View profile" was an inline panel — replaced by dedicated
  profile pages in the second pass (section 8).

## 8. Second pass — find pages restored + profile pages

Feedback was: keep the three find pages **exactly as the teams designed them**,
and show profiles on their own pages. Done:

**The three find pages are back to the original design**
- `interpreters.html`, `providers.html`, `courses.html` are byte-faithful to
  the WebDEV originals: text-only "Ishara" logo, lowercase nav, only the
  "Log in" button, the original filters (the date filter is back), the
  original headings and card template, no added footer.
- Their original stylesheets are used verbatim: `assets/css/directories.css` +
  `assets/css/theme.css` (copies of the WebDEV files, unedited).
- `assets/js/directory-filters.js` (the wilaya list that fills the city filter) is also a
  verbatim copy.
- `assets/js/interpreters.js` / `assets/js/providers.js` / `assets/js/courses.js` keep the teams'
  original structure and card markup. Only invisible fixes were kept so the
  pages actually work: the missing `js/data.js` load for providers, the
  `siteData` crashes, the `category: profile` bug that printed
  `[object Object]`, `roles.includes("provider")` (the data says
  `service_provider`, so the original matched nobody), and value mappings
  F/M ↔ female/male, person/online ↔ on-site/remote. The green line on each
  card now shows the person's real weekly availability from
  `data/availability-data.js`; "Speciality" shows "Sign language
  interpreting" because the data has no speciality field (the original
  printed `undefined`).
- The courses page keeps the teams' original filter logic untouched — note
  the level/mode filters select fields the course data doesn't have, so
  choosing them empties the list (same as the original code).

**Profiles are the team's own pages (khaoula branch)**
- The custom-built profile pages were removed. The profiles the team designed
  are used instead, byte-for-byte as sent: `interpreter-profile.html` +
  `assets/css/interpreter-profile.css` and `provider-profile.html` + `assets/css/provider-profile.css`,
  driven by `assets/js/profile-common.js`, `assets/js/interpreter-profile.js` and `assets/js/provider-profile.js`
  (default avatar `profile.png` included).
- "View profile" on an interpreter card opens
  `interpreter-profile.html?id=<user_id>`; on a provider card it opens
  `provider-profile.html?id=<user_id>`. Only the link target changed in the
  find-page scripts — no design change on those pages.
- The team pages read the same immutable `data/` files through
  `integration/data-contracts.js` and `services/`, so they fill with live
  data: bio, languages, services, certificates, weekly working hours, rate &
  rating (providers: service cards with prices, methods, address, operator,
  website).
- Two one-line link fixes so the buttons work from the site root (no visual
  change): `assets/js/interpreter-profile.js` "Request an interpreter" now points to
  `dashboards/customer/customer.html` (the `../` prefix was broken), and
  `assets/js/provider-profile.js` already pointed there correctly.
- Unknown or missing `?id=` shows the team's own "Profile not found" card.

**Request forms follow the pages**
- The request forms now accept **any** interpreter/provider who is visible on
  the directory cards (the seed data), not only admin-approved ones — a
  pending person's card used to lead to a "No provider selected" form.
- Courses keep the original "all courses" listing (the approved-only filter
  from the first pass was removed with the rest of the redesign).

**Data files: still untouched.** Every `data/*.js` is byte-identical to the
originals (verified file by file). One copy was *chosen*, not edited:
`data/_seed-utils.js` now uses the WebDEV team's version, which is the same
file plus two guard lines (`window.ISHARA = …`) their own pages rely on.

## 11. Authentication, registration sharing, and final structure pass

- Added `assets/js/public-auth.js`: public-page navigation replaces Log in / Sign up with the signed-in member's profile link (photo when available, otherwise initials). The link opens that member's own dashboard.
- Protected both request forms. A visitor without a session is sent to `login.html` with a return target; after signing in as a customer, they return to the exact request form. Non-customer roles are routed back to their own dashboard.
- Removed the request forms' fallback to demo customer `cust-001`. Requests now require the real signed-in customer ID and the submit handler has a second defensive check.
- Added `assets/js/registration-store.js` to hydrate locally registered accounts into `ISHARA.seed.users` and the appropriate role-specific profile collection on signup, directories, request pages and dashboards.
- Updated the demo sign-in flow to authenticate newly registered accounts using a separate browser-local credential list. Passwords are not added to public profile objects or seed data. Existing registrations from the earlier ZIP can attach a password by completing signup again with the same email and role. This remains a front-end-only demo, not production authentication.
- Updated the dashboard store to merge new seed records into an existing local database. Previously, a browser with an already-created `ishara.db.v1` could keep showing stale demo records after registration.
- Added console aliases `ISHARA.seed.requestinterpreters` and `ISHARA.seed.requestproviders`, while retaining the canonical `interpreterRequests` and `serviceRequests` properties.
- Course application now requires sign-in and returns signed-in users to the course section of their dashboard.
- Fixed profile-page request/book buttons so they open the correct request form (with the selected professional prefilled), allowing the shared login guard to protect them.
- Public interpreter/provider directories now show approved profiles only, matching the public profile-page verification rules.
- Consolidated the legacy root `css/` and `js/` folders under `assets/css/` and `assets/js/`, removed two byte-identical duplicate stylesheets, and renamed the two profile pages to lowercase filenames for case-sensitive hosting.
- Added `docs/team-branch-workflow.md` and updated the README for the XAMPP root, canonical structure, and team branch/merge workflow.
- Dashboard shell audit: there is one sidebar navigation element. The topbar's quick links are a separate navigation group; no duplicate bottom navigation bar is generated by the shared dashboard shell, so the functional sidebar was retained.

## Console seed initialization fix

- Added the complete shared seed-data initialization sequence to pages that previously did not load it (including the homepage and login page).
- Filled missing seed-data collections on public pages so `ISHARA.seed.interpreters`, `providers`, `users`, and request collections are available consistently.
- Ensured seed scripts and the registration bridge execute in dependency order before page scripts that consume them.
- Verified JavaScript syntax, local script paths, and seed initialization in a Node VM smoke test.
