Demo only. Open index.html. Default admin: admin / DemoAdmin123! . Accounts and records are stored locally and are not secure. Use fictional data only. Public records display anonymous approved summaries. Production requires server-side authentication, authorization and a database.
Recovery: log in, open Manage Account, generate and privately save a recovery code. Codes are single-use. Admin Profiles lists usernames only. Local demo only; credentials and recovery codes are not securely stored.

Address dropdowns use https://psgc.cloud/api/v2 (internet required). Live API availability and browser CORS were not tested. No household data is sent to the address API.

Webcam: for reliable camera access, serve the extracted folder on localhost (python -m http.server 8000) and open http://localhost:8000/ in Chrome or Edge. Allow camera permission when prompted. Upload Photo remains available. Use sample or consented photos only.

Access mode is remembered in sessionStorage across reloads in the same tab. Logout switches to guest mode. This is demo-only, not secure authentication.

All administrators have equal permissions, including account creation and activity logs. Only the reserved admin username can remove other accounts, with password confirmation. Role management and backup/import are removed; recycle bin restoration remains. Existing saved role fields are ignored.
