# EventSnap
Guests scan a QR code, upload photos and videos to your Google Drive, and react to them.

## Setup
1. `npm install`, then `cp .env.example .env.local`.
2. Supabase: run `supabase/schema.sql` in the SQL Editor. Then add `eventsnap` to the Data API's
   **Exposed schemas**. Copy the URL and service role key.
3. At script.google.com, create a project. In Project Settings, show `appsscript.json`, then paste
   in both files from `apps-script/`. Add a long random `SECRET` under Script Properties.
4. Run `authorize` once, then Deploy > New deployment > Web app. Put the `/exec` URL in
   `APPS_SCRIPT_URL` and the same secret in `APPS_SCRIPT_SECRET`.
5. Set `ADMIN_KEY` and `COOKIE_SECRET` to two different long random values.
6. `npm run dev`, open `/admin`, create an event.

## Deploy (Vercel)
Import the GitHub repo, add the same variables, and set `APP_URL` to the live URL
(no trailing slash). Print the QR code from the live `/admin` page.

## Limits
- 200 MB per file, 50 uploads per guest (`lib/server.ts`). Cookie-based, so add a firewall rate limit.
- Full-size viewing streams through your host, so it uses bandwidth; long videos can time out.
- HEIC photos may not preview outside Safari.
- Thumbnails are in a public bucket: hiding removes them from the gallery, not from a saved thumbnail URL.
