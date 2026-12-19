# ISHARA — Demo login

Front-end only. `assets/js/demo-auth.js` simulates the sign-in API.

## Run it with XAMPP

1. Put the `ishara` folder in `C:\xampp\htdocs\`.
2. Start Apache in the XAMPP Control Panel.
3. Open http://localhost/ishara/login.html.

Do not open the HTML files by double-click; use the local server.

## Demo accounts
| Dashboard           | Email                                  | Password        |
|---------------------|----------------------------------------|-----------------|
| Customer            | amina.yusuf@example.com                | Customer@123    |
| Interpreter         | daniel.mwangi@example.com              | Interpreter@123 |
| Teacher             | sara.haddad@example.com                | Teacher@123     |
| Interpreter-Teacher | karim.nasser@example.com               | InterTeach@123  |
| Service Provider    | layla.trabelsi@bridgeaccess.example    | Provider@123    |
| Admin               | nadia.ferchichi@ishara.example         | Admin@123       |

More (some pending verification): marc.lefevre / emna.trabelsi (Customer@123),
salma.bouazizi (Interpreter@123), omar.kacem (Teacher@123),
nizar.benamor@handspeak.example (Provider@123).

## Files
- `assets/js/demo-auth.js` — seeded demo credentials
- `assets/js/sign_up.js` — stores newly registered demo credentials separately from profile data
- `assets/js/login.js` — form, Remember me, redirect to the right dashboard
- `integration/session.js` — guard on every dashboard + Log out
- Session saved as `ishara.session` = `{ user_id, dashboard, full_name, signed_in_at }` (no password)
  - Remember me ticked -> localStorage; unticked -> sessionStorage

## Behaviour
- Not signed in -> any dashboard redirects to the login page
- Signed in, opens another role's dashboard -> sent back to their own
- Log out clears the session
- Public navigation replaces Log in / Sign up with the member's profile link
- A guest opening a request form is sent to login and returned to the form after customer sign-in
- `?as=<user_id>` on a dashboard URL skips the guard (dev preview)

## Replacing with a real backend
1. Replace `DemoAuth.signIn()` with a server authentication API.
2. Replace browser storage sessions with server-managed sessions/tokens and server-side authorization.
3. Remove the demo credential list and localStorage credential bridge before deployment.
