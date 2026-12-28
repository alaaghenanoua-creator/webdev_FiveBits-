# User APIs

These PHP endpoints use the session created by `api/users.php?action=login`.
Sign in first and retain the PHP session cookie. All write requests require
`Content-Type: application/json` and a JSON object.

## Profile

- `GET api/profile.php` returns the signed-in user's identity and role profile.
- `GET api/profile.php?role=teacher` selects an owned role for multi-role accounts.
- `PATCH` or `PUT api/profile.php` updates the supplied fields. Both methods
  apply partial updates. Example body `{"full_name":"Amina Yusuf","bio":"Hello"}`.
- Editable profile fields are listed by role in `profile.php`. Email, roles,
  verification status and passwords cannot be changed here.
- Identity changes go to `data/users.json`. Role details go to
  `data/profiles.json` as an array of `{user_id, role, profile}` records.
  Registration profile data in users.json is used as a fallback until saved.
  Identity and role detail writes are separate operations.

## Settings

- `GET api/settings.php` returns the current role's notification defaults merged with saved settings.
- `PATCH` or `PUT api/settings.php` accepts partial settings, for example
  `{"notifications":{"email":false}}`.
- Only the notifications section is accepted. Preferences and security settings are excluded.
- Defaults and permitted fields are in `api/settings-defaults.php`.
- `data/settings.json` is an array of `{user_id, settings}` records.

## Notifications

- `GET api/notifications.php` returns the user's notifications and unread count.
- `GET api/notifications.php?unread=1` filters to unread notifications.
- `PATCH api/notifications.php?id=NOTIFICATION_ID` with body `{}` marks one read.
- `PATCH api/notifications.php?action=read-all` with body `{}` marks all read.
- Admins may `POST api/notifications.php` with
  `{"user_id":"cust-001","title":"Request update","message":"Your request was updated."}`.
- Trusted PHP event handlers can require `notification-functions.php` and call
  `uaCreateNotification($userId, $payload)` after validating the recipient.
- `data/notifications.json` is an array of notification records.

## XAMPP

Open the project through `http://localhost/webdev_FiveBits-test/` with Apache
running. PHP needs write access to the data directory. Keep
`data/.htaccess` protection enabled.

If the files are still in the old `user-data/` directory, stop Apache and run
the one-time migration from the project directory.

```bash
sudo bash docs/move-user-data.sh
```

The script stops if a destination file already exists. It preserves file
ownership and permissions. Restart Apache after the move. The PHP endpoints
can read the old location until the migration is completed.

For example, after signing in through the PHP login, open
`http://localhost/webdev_FiveBits-test/api/profile.php` in the same browser.
Dashboard profile and notification-settings forms now save through the PHP
APIs. The notification menu loads and marks server notifications read. The
dashboard keeps a browser copy for its existing rendering components.
Interpreter and service request endpoints create notifications after successful
request writes. Other event types still need server-side notification hooks.
