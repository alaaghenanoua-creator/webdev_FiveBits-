# ISHARA — practical team branch plan

## Keep the current project layout (don't move files just for aesthetics)

The project already has a clean shared root. Moving every HTML file into a new `html/` folder would break relative paths and create avoidable merge conflicts. Keep page entry HTML at the project root and use the existing folders:

```text
ishara/
├── *.html                     # public pages and request forms
├── assets/
│   ├── css/                  # page-specific/public-page CSS
│   ├── js/                   # page-specific/public-page JS
│   ├── images/ brand/ fonts/
├── dashboards/<role>/         # each dashboard's HTML, CSS, JS together
├── data/                     # seed/mock data only
├── services/                  # CRUD/business operations over data
├── shared/
│   ├── components/            # reusable UI pieces
│   ├── features/              # shared role/page features
│   ├── scripts/               # shared state/event mechanisms
│   ├── styles/                # tokens, base, layout, components
│   └── utilities/              # validation/formatting helpers
├── integration/                # auth/session and cross-module contracts
└── docs/
```

**Avoid duplicate files:** if a component, helper, style, or data record already exists, extend the canonical one rather than copying it. Use `assets/js/` for scripts used by public pages/forms, `dashboards/<role>/` for dashboard entry scripts, and `shared/` for code used by several roles. Keep mock data in `data/`, not mixed into UI scripts or inside `assets/js/data/`.

## Suggested team branches and file ownership

Use branches from the same latest `main`; each branch contains the whole project, not a separate mini-project.

### Member A — public discovery pages

Branch: `feature/public-pages`

- `index.html` (coordinate before touching shared homepage sections)
- `interpreters.html`, `providers.html`, `courses.html`
- `assets/css/directories.css` and page-specific public styles
- `assets/js/interpreters.js`, `providers.js`, `courses.js`, `directory-filters.js`
- Only touch `shared/` if a reusable change is agreed with the team first.

### Member B — authentication and registration

Branch: `feature/auth-registration`

- `login.html`, `sign-up.html`, `forgot-password.html`
- `assets/css/login.css`, `sign_up.css`, `public-auth.css`
- `assets/js/login.js`, `sign_up.js`, `public-auth.js`, `demo-auth.js`, `registration-store.js`
- Coordinate any `integration/session.js`, `integration/current-user.js`, or `data/users-data.js` edits; those are shared contracts.

### Member C — customer request forms (your branch)

Branch: `feature/customer-requests`

- `request-interpreter.html` + `assets/js/request-interpreter.js` + `assets/css/request.css`
- `request-provider.html` + `assets/js/request-provider.js` + shared request CSS as needed
- If you also build signup, keep it on the auth branch or make a separate focused branch (`feature/signup`) to avoid overlapping files.
- Request-form changes should consume existing `services/request-service.js`, request data files, shared validation, and session APIs. Don't create another request storage system or copy request-related functions into each page.

### Member D — dashboards and shared dashboard UI

Branch: `feature/dashboards-role-X` (one dashboard folder per branch when possible)

- Assigned `dashboards/<role>/` folder only.
- `shared/` edits must be discussed and reviewed because all dashboard roles use it.
- If the dashboard needs a new shared component, propose it in one message and assign one person to implement it in a separate commit.

### Member E (or integration lead) — data/services/integration

Branch: `feature/data-integration`

- `data/`, `services/`, `integration/`
- Preserve field names and event/API contracts; announce contract changes and coordinate with all affected branches.
- Keep shared demo data/seed utilities here to prevent multiple branches changing the same records.

## Your branch: organize work so it merges cleanly

For signup + request interpreter + request provider, don't make a single giant commit. Keep files grouped in commits, for example:

1. `feat: add signup form markup and styling` — signup HTML/CSS only
2. `feat: connect signup to registration store` — signup JS and its agreed auth integration
3. `feat: add interpreter request form` — interpreter request page, script, form styles
4. `feat: add provider request form` — provider request page and script
5. `fix: validate request submission and preserve return navigation` — focused fixes

If your teammates own overlapping auth/data/integration files, agree on the interface first, then either let that owner edit the shared file or request a small commit. Before merging, fetch the latest `main`, merge/rebase it into your feature branch, test your pages, and review the changed-file list.


## Recommended merge order

1. **Data/contracts/services** — land the agreed data shape and service methods first.
2. **Auth/session** — merge signup/login/session integration next.
3. **Request forms and public pages** — merge pages using the stable auth/data contracts.
4. **Dashboard role branches** — merge dashboards after shared features/contracts are settled.
5. Test all routes from `main` using the same XAMPP project root. Do not move the root folder or use a different folder name on different branches.

## Basic Git flow for each member

```bash
git switch main
git pull origin main
git switch -c feature/your-topic
# edit only your owned files

git status
git add path/to/your/files
git commit -m "feat: short description"
git push -u origin feature/your-topic
```

Then open a PR into `main`, inspect the changed files, resolve conflicts carefully, and test the merged `main` again.
