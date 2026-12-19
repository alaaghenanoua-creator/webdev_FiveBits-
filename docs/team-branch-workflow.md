# Ishara team branch and merge workflow

The repository has one website root. Keep that root intact in every branch so links remain valid when branches are merged.

## Canonical structure

```text
ishara/
├── index.html, login.html, sign-up.html, ...   # page entry points
├── assets/
│   ├── css/                                    # all site stylesheets
│   ├── js/                                     # public-page and integration scripts
│   ├── images/, brand/, fonts/
├── dashboards/<role>/                          # one HTML/CSS/JS set per dashboard
├── data/                                       # seed records only
├── services/                                   # data/business operations
├── shared/                                     # reusable dashboard shell/components/features
├── integration/                                # session and cross-module contracts
└── docs/                                       # project and team documentation
```

## Branch ownership suggestion

- **Member A — public pages:** `index.html`, `interpreters.html`, `providers.html`, `courses.html`, `assets/css/directories.css`, and their page scripts in `assets/js/`.
- **Member B — authentication and forms:** `login.html`, `sign-up.html`, `forgot-password.html`, `request-*.html`, `assets/js/*auth*.js`, `assets/js/sign_up.js`, and request form scripts/styles.
- **Member C — dashboards:** only the assigned folder(s) under `dashboards/`; coordinate changes to `shared/` before editing it.
- **Member D — data/integration:** `data/`, `services/`, and `integration/`. Do not independently rename fields used by other modules.

These are ownership boundaries, not separate project roots. Every branch must contain the same repository root and relative paths.

## Safe Git workflow

1. Start from the latest `main`: `git switch main` then `git pull origin main`.
2. Create a focused branch: `git switch -c feature/member-topic`.
3. Edit only your owned files. Avoid formatting or renaming unrelated files.
4. Before committing, run the site through XAMPP and check the pages you changed.
5. Commit a focused change: `git add <your-files>` then `git commit -m "Describe the change"`.
6. Push the branch: `git push -u origin feature/member-topic`.
7. Merge through a pull request (or merge the branch into `main` after reviewing the diff).
8. Resolve conflicts in shared files (`README.md`, `shared/`, `data/`, `integration/`) together; never choose “ours” or “theirs” for an entire file without reviewing it.
9. After merge, pull `main` and test the complete site again.

## Shared-file rules that reduce conflicts

- Do not create another copy of a shared stylesheet or JavaScript utility. Extend the canonical file in `assets/` or `shared/`.
- Do not move or rename a page, data property, script, or stylesheet without updating every reference and telling the team.
- Keep seed records in `data/`; keep operations in `services/`; keep reusable UI in `shared/`.
- Keep passwords out of profile/data seed records. The current browser-only demo stores demo credentials separately in localStorage; this is not production authentication.
- Never commit real passwords, private documents, or user data.
- One person should own a shared integration file at a time. Other members should request a small, reviewed change rather than editing it in parallel.
