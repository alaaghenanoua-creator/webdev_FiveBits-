# Final Ishara smoke-test checklist

Run the site from XAMPP at `http://localhost/ishara/` (not by opening HTML files directly).

## Authentication and navigation

- [ ] Open the homepage while signed out: Log in and Sign up are visible.
- [ ] Sign in with a demo account: public pages show the profile avatar/name instead of Log in / Sign up.
- [ ] Select the profile avatar: the correct role dashboard opens on its Profile section.
- [ ] Sign out from the dashboard, then use browser Back: the public page should no longer show the stale signed-in avatar.
- [ ] While signed out, open either request form directly: it redirects to login and retains the selected interpreter/provider in the return URL.
- [ ] Sign in as a customer: the browser returns to the selected request form.
- [ ] Sign in as a non-customer and try a request form: the user is routed to their own dashboard.

## New account and shared data

- [ ] Register a new customer, interpreter, provider, and teacher with unique email addresses.
- [ ] Sign in with each new account and confirm the matching dashboard opens.
- [ ] On a page that loads the matching data collection, inspect `ISHARA.seed.users`, `ISHARA.seed.customers`, `ISHARA.seed.interpreters`, `ISHARA.seed.providers`, and `ISHARA.seed.teachers` in the console.
- [ ] On a request form, submit a customer request and inspect `ISHARA.seed.interpreterRequests` / `ISHARA.seed.serviceRequests` (also available as `ISHARA.seed.requestinterpreters` / `ISHARA.seed.requestproviders`).
- [ ] Open the customer dashboard and confirm the newly submitted request appears in My Requests.

## Layout and responsive behaviour

- [ ] Open each public page and each role dashboard at desktop width.
- [ ] Repeat at tablet and phone widths using Chrome DevTools device emulation.
- [ ] Confirm no horizontal page overflow, clipped buttons, overlapping cards, or unreadable text.
- [ ] Confirm the dashboard has one sidebar menu; its topbar quick links are a separate shortcut group, not a duplicate bottom menu.

## Important notes

- Browser registrations, credentials and requests are stored in that browser's localStorage/sessionStorage. They do not automatically synchronize between different team members' computers.
- If an account was registered with the older ZIP before credentials were saved, register again with the same email and same role once to attach a demo password to that existing local profile.
- Demo credentials are stored locally only to simulate sign-in for front-end coursework. Do not use real passwords or private personal information.
- A production deployment requires server-side authentication, authorization, password hashing and a database.
