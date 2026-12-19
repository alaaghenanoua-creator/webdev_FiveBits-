# ISHARA — accessibility services platform

A single static website prototype built with HTML, CSS and vanilla JavaScript. It includes public discovery pages, sign-up/sign-in, interpreter and provider request forms, and six role-based dashboards.

## Run with XAMPP

1. Extract the `ishara` folder into `C:\xampp\htdocs\`.
2. Start **Apache** from the XAMPP Control Panel.
3. Open `http://localhost/ishara/`.
4. Do not open HTML files directly with `file://`; the application relies on one same-origin site and browser storage.

You can also use another local HTTP server, but the XAMPP path above matches the expected classroom setup.

## Main user journey

- Homepage → sign up / sign in.
- Directories → interpreter or provider profile → request form.
- A request form requires a signed-in customer account. A guest is redirected to sign-in and returned to the requested form after successful sign-in.
- Course applications require sign-in and route the member to the course area in their dashboard.
- Successful sign-in replaces public-page Log in / Sign up actions with the member's profile link.
- Requests and newly registered demo accounts are shared between pages in the same browser through localStorage.

## Project structure

```text
ishara/
├── index.html, login.html, sign-up.html, ...
├── assets/                 # shared styles, scripts, images, logo and fonts
├── dashboards/             # customer, interpreter, teacher, provider, admin
├── data/                   # seed/demo records
├── services/               # data and business operations
├── shared/                 # dashboard shell, components, reusable features
├── integration/            # session guard and data contracts
└── docs/                   # implementation and team notes
```

See [docs/team-branch-workflow.md](docs/team-branch-workflow.md) for suggested file ownership, branch naming and merge rules.

## Demo accounts

| Dashboard | Email | Password |
|---|---|---|
| Customer | `amina.yusuf@example.com` | `Customer@123` |
| Interpreter | `daniel.mwangi@example.com` | `Interpreter@123` |
| Teacher | `sara.haddad@example.com` | `Teacher@123` |
| Interpreter-Teacher | `karim.nasser@example.com` | `InterTeach@123` |
| Service Provider | `layla.trabelsi@bridgeaccess.example` | `Provider@123` |
| Admin | `nadia.ferchichi@ishara.example` | `Admin@123` |

More demo accounts are listed in `docs/demo-login.md`.

## Important prototype limitation

Authentication and persistence are browser-only demonstrations using localStorage/sessionStorage. They are suitable for a front-end coursework demo, not for real accounts or sensitive information. A production deployment needs a server-side authentication API, password hashing, authorization checks, and a database.
