# Ishara console debugging

Open the site through XAMPP (for example `http://localhost/ishara/`) and open the browser console after the page has finished loading.

The shared seed namespace is loaded on public pages and dashboards. These commands should work:

```js
ISHARA.seed.users
ISHARA.seed.customers
ISHARA.seed.interpreters
ISHARA.seed.providers
ISHARA.seed.teachers
ISHARA.seed.interpreterRequests
ISHARA.seed.serviceRequests
ISHARA.seed.requestinterpreters
ISHARA.seed.requestproviders
```

The `requestinterpreters` and `requestproviders` names are compatibility aliases for the corresponding request arrays.

New registrations are stored in this browser's local storage and merged into the in-memory seed when the registration bridge loads. This is a front-end prototype: local storage is per browser/device and is not a shared multi-user database.
