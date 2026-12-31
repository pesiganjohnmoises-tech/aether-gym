# Aether Gym Tagudin — Website

Marketing site for Aether Gym (Tagudin, Ilocos Sur), built with Next.js 16 (App
Router) + Tailwind CSS v4 + PostgreSQL (postgres.js). Designed to be lightweight:
minimal client-side JS for navigation and the Messenger shortcut, optimized local
imagery, and fully static marketing pages.

## Pages

- `/` — home: real-coach hero, ways to train, the floor, coaches, rate comparison, Fuel Bar shakes, member quotes, visit details, FAQ
- `/rates` — full membership and personal coaching rates (Student ₱800/mo, Regular ₱850/mo, Walk-in ₱70)
- `/about` — story, training values, and coach profiles
- `/join` — inquiry form → saves to the `leads` table and emails the gym
- `/privacy`, `/terms`, custom branded 404
- `/manifest.webmanifest`, `/apple-icon.png`, `/icons/*` — home-screen icons
- Health-club JSON-LD (`ExerciseGym`) on the home page + canonical URLs on all pages
- `/admin` — password-protected management panel (uses `ADMIN_PASSWORD`):
  **Site Content** editor (gym info & hours, rates, coaching, coaches, shakes,
  testimonials) and **Inquiries** inbox
- `/admin/login` — admin login; `/admin/content` and `/admin/leads` require the session cookie
- `/sitemap.xml`, `/robots.txt` — SEO

## Editing site content

1. Go to `/admin` and log in with `ADMIN_PASSWORD`.
2. Pick a section (Gym & Hours, Open Gym Rates, Coaching, Coaches, Protein Shakes,
   Testimonials), edit the fields, and click **Save changes**.
3. The public pages update immediately — no redeploy needed.

Edits are stored per section in the `site_content` table (JSONB) and validated on
save. Defaults live in `lib/content.ts` and are used for any section that hasn't
been edited yet (or if the database is unreachable). The public pages stay static
and cached; saving calls `updateTag("site-content")` to refresh them.

Not editable in the panel (still in code): homepage headlines and section copy,
about-page story, and the original rate poster images in `/public/images`.

## SEO, analytics & contact

- **Structured data:** the home page emits `ExerciseGym` JSON-LD built from the live
  content (address, hours, offers/rates, phone when set, Facebook page).
- **Canonical URLs** are set per page via `alternates.canonical`.
- **Vercel Web Analytics** is wired in (`@vercel/analytics`); enable Web Analytics in
  the Vercel project dashboard to start collecting page views and Messenger clicks.
- **Google Search Console:** add the property, copy the HTML-tag `content` value into
  `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` in Vercel, redeploy, then submit
  `/sitemap.xml`.
- **Phone / mobile** is optional in `/admin` → Gym & Hours; when filled it adds
  tap-to-call links in the contact section, footer, join page, and JSON-LD.

## Inquiry email notifications

Every `/join` submission is saved to the `leads` table and also emailed to the gym
through Gmail SMTP (nodemailer). The customer's email is set as `Reply-To`, so you
can reply to them straight from Gmail.

Set these in Vercel (Project → Settings → Environment Variables) and locally in
`.env.local` for testing:

- `GMAIL_USER` — the Gmail account that sends the notification (`the.aether.ph@gmail.com`)
- `GMAIL_APP_PASSWORD` — a 16-character Google **App Password**
  (Google Account → Security → 2-Step Verification → App passwords → create "Aether Gym Website")
- `INQUIRY_EMAIL` — optional override for the recipient; otherwise notifications go to
  the email set in `/admin` → Gym & Hours

If the mail variables are missing or Gmail is unreachable, the inquiry is still
saved and shown in `/admin/leads` — only the email is skipped and logged.

To check the setup: open `/admin` → **Gym & Hours** → **Inquiry email
notifications** shows whether Gmail is configured on the live deployment, and
**Send test email** sends a test message and reports the exact result (including
Gmail login errors).

## Staff ops app (`/ops`)

The gym operations app (front desk, coaching, owner management) runs inside this
project at `/ops` as an installable staff-only PWA. It replaces the Google Apps
Script + Google Sheets app in `GymApp-GoogleAppScript/`.

- **Login:** existing staff usernames/passwords were imported from the Sheet; new
  accounts are created by the owner in `/ops/staff`. Roles: `owner`, `attendant`,
  `coach`.
- **Roles:** attendants get the desk (start/end shift, walk-ins, product sales,
  memberships, staff expenses). Coaches get coaching sessions. Owners get
  everything plus dashboard, members, sales corrections, coaching packages,
  expenses, inventory, shifts, staff, reports, settings and activity log.
- **Data:** all `ops_*` tables live in the same Postgres database
  (`db/migrations/003_ops.sql`). The Google Sheet is no longer used at runtime.
- **Install as an app:** open `/ops` on a phone and choose "Add to Home Screen"
  (Android/Chrome) or Share → "Add to Home Screen" (iOS Safari). The app needs a
  connection to save changes.
- **RFID:** `ops_members.rfid_uid` is reserved (nullable, unique) for a future
  time-in reader endpoint.

Re-importing the Google Sheet (needs the Sheet shared read-only, or existing
snapshots in `aethergym-files/sheet-export/` with `--offline`):

```sh
npm run db:migrate
npm run db:import -- --replace
```

`--replace` truncates the `ops_*` tables before importing; the old Sheet is left
untouched. The raw CSV snapshots are gitignored (personal data).

On a brand-new/empty database (for example a preview branch) there are no staff
accounts yet. Create the first owner before logging in:

```sh
npm run ops:bootstrap -- "Owner Name" ownername "a-strong-password"
```

## Local development

```sh
npm install
cp .env.example .env   # fill in DATABASE_URL and ADMIN_PASSWORD
npm run db:migrate
npm run dev
```

## Database

Any Postgres works (Neon free tier recommended for Vercel deploys). Apply
migrations with:

```sh
npm run db:migrate
# or, if DATABASE_URL lives in .env.local:
node --env-file=.env.local scripts/migrate.mjs
```

## Deploy (GitHub → Vercel)

1. Create an empty repo `aether-gym` on GitHub, then:
   ```sh
   git remote add origin https://github.com/<you>/aether-gym.git
   git push -u origin main
   ```
2. Vercel → Add New Project → import the repo.
3. Add env vars in Vercel:
   - `DATABASE_URL` — Neon connection string
   - `ADMIN_PASSWORD` — admin panel password (`/admin`)
   - `GMAIL_USER` — Gmail account that sends inquiry notification emails
   - `GMAIL_APP_PASSWORD` — Google App Password for that Gmail account
   - `INQUIRY_EMAIL` — optional; where inquiry emails go (defaults to the gym email in `/admin`)
   - `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` — optional; Search Console HTML-tag verification value
   - `NEXT_PUBLIC_SITE_URL` — final site URL
   - `NEXT_PUBLIC_FACEBOOK_URL` — gym's Facebook page
4. Deploy, then run `npm run db:migrate` locally with the Neon `DATABASE_URL`
   to create the tables.
5. Every push to `main` auto-deploys.
