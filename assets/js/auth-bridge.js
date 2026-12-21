/* ISHARA — auth bridge.
   The dashboards still read users from localStorage. After a login or
   registration, this copies the account returned by api/users.php there
   so they can display it. No password is ever stored.
   Can be removed once the dashboards load users from the APIs. */
function cacheSignedInUser(user) {
  function read(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) || fallback; }
    catch (e) { return fallback; }
  }

  try {
    // 1. Accounts made with the sign-up form (read by registration-store.js)
    if (user.profile) {
      var types = { customer: 'customer', interpreter: 'interpreter', service_provider: 'provider', teacher: 'teacher' };
      var data = Object.assign({}, user.profile, {
        user_id: user.user_id, name: user.full_name, email: user.email, phone: user.phone,
        gender: user.gender, created_at: user.created_at,
        verification_status: user.verification_status
      });
      var list = read('newAccounts', []).filter(function (entry) {
        return entry && entry.data && entry.data.user_id !== user.user_id &&
          String(entry.data.email).toLowerCase() !== user.email;
      });
      list.push({ role: types[user.roles[0]], data: data });
      localStorage.setItem('newAccounts', JSON.stringify(list));
    }

    // 2. Refresh roles and status in the dashboard store, if it exists
    var db = read('ishara.db.v1', null);
    if (db && db.users) {
      db.users.forEach(function (item) {
        if (item.user_id !== user.user_id) return;
        item.roles = user.roles;
        item.account_status = user.account_status;
      });
      localStorage.setItem('ishara.db.v1', JSON.stringify(db));
    }
  } catch (e) { /* storage blocked: the session check will report it */ }
}
