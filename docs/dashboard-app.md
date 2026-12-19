# ISHARA — Dashboard and Data System

A complete, dynamic frontend implementation of the ISHARA dashboard layer: six role dashboards, shared components, centralized data, request workflows, course verification, role upgrades, notifications, settings and integration contracts for the rest of the team.

Built with **HTML, CSS and vanilla JavaScript**. No frameworks, no build step, no backend required for the prototype.

## Quick start

```bash
cd ishara
python3 -m http.server 8000
```

Open `http://localhost:8000/launcher.html` and choose a dashboard from the development launcher (or sign in from `login.html`).

To preview a specific account, add `?as=<user_id>`:

```text
dashboards/customer/customer.html?as=cust-001
dashboards/interpreter/interpreter.html?as=inter-001
dashboards/teacher/teacher.html?as=teach-001
dashboards/service-provider/service-provider.html?as=serv-001
dashboards/interpreter-teacher/interpreter-teacher.html?as=inter-002
dashboards/admin/admin.html?as=admin-001
```

The data is seeded sample data stored in `localStorage` under `ishara.db.v1`. Use **Help & Support → Reset demo data** to restore the seed.

## What is implemented

- Customer, Interpreter, Teacher, Service Provider, Interpreter-Teacher and Admin dashboards.
- Shared sidebar, header, routing, notifications, modal, toast, form and table components.
- Central user identity with roles; Interpreter-Teacher is one account with two roles.
- Interpreter, service and course-enrollment request workflows, including cancellation and completion.
- Course creation, admin verification, rejection reasons, resubmission and public course visibility.
- Account verification, course verification, role upgrades and a permanent audit history.
- Provider weekly availability with slot validation and open-slot suggestions.
- Per-role settings, preferences and notification toggles that persist.
- Event-generated notifications with unread counts.
- Shared public data API for the public-site team.
- Integration hooks for the future authentication system.
- Responsive layout, keyboard-accessible dialogs, focus management and visible status text.

## Architecture

```text
dashboards/          Six role entry points (HTML, CSS, JS)
shared/components/   Icons, UI components and app shell
shared/styles/       Design tokens, base, layout and components
shared/features/     Reusable page factories (requests, courses, provider, profiles, settings, admin)
shared/scripts/      Event bus and localStorage store
data/                Seeded demo records
services/            Business logic and data access
integration/         Current-user seam, public data contracts, integration guide
```

See [integration/integration-guide.md](integration/integration-guide.md) for the data model, public API, auth integration, PHP migration path, completed workflows and known limitations.

## Important notes

- Login and registration are connected to the public pages through a browser-only demo authentication layer. The dashboards remain role-guarded.
- Public search, profiles, course discovery and request forms are connected to the shared data collections.
- Seed/profile data does not contain passwords. Newly registered demo credentials are stored separately in browser `localStorage` solely to simulate sign-in; do not use real passwords or private documents.
- The admin traffic chart is labelled **sample data**; real local page views are tracked separately.
- The app uses classic scripts so it can run from a static server. A local HTTP server is recommended for reliable cross-tab `localStorage` behavior.

## Testing

The required workflows were tested in a browser: interpreter request accept/reject/cancel, service request with availability validation, course creation and admin approval, course enrollment accept/reject with reason, role upgrade approval, cancellation visibility, settings persistence, sidebar collapse persistence, notifications and cross-tab synchronization. See [integration/workflow-test-report.md](integration/workflow-test-report.md) for the detailed results.

## Credits

Design tokens and visual reference supplied by the ISHARA project brief. Bundled font: Nunito Sans (SIL Open Font License).
