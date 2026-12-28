# Verification document uploads

Professional registration uploads the actual documents after account creation.
Interpreters provide an ID image and a certificate. Teachers and providers
provide a certificate. Certificates and teaching qualifications accept PNG or
PDF up to 5 MB. Identity images accept PNG or JPEG up to 5 MB.

Applicants with pending reference-only requests can sign in and upload the
documents under **Settings → Verification documents**. The same panel supports
pending teaching-role requests. Rejected applicants can submit a new supporting
certificate from Settings.

Admins open **Account Verification → Review request** or **Role Upgrade Requests**
and select **View document**. Approval requires the stored files. Existing
approved records are unchanged.

XAMPP needs PHP fileinfo and file uploads enabled, a PHP upload limit of at
least 5 MB and a post limit above 5 MB. The Apache worker needs write access
to the data directory. The default private storage is
`data/verification-files/`, protected by the existing `data/.htaccess` and
a second deny rule. Verify Apache honors these rules. Uploaded files are
excluded from Git.

For production, set the server environment variable `ISHARA_VERIFICATION_DIR`
to an absolute, private directory outside the web root, writable only by the
PHP worker. Keep it consistent across workers and backups. The authenticated
viewer serves files by request ID and random document ID to admins only.
