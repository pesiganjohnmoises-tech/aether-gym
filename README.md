# Aether Gym Tagudin — Website

Marketing site for Aether Gym (Tagudin, Ilocos Sur), built with Next.js 16 (App
Router) + Tailwind CSS v4 + PostgreSQL (postgres.js). Designed to be lightweight:
minimal client-side JS for navigation and scroll reveals, optimized local imagery,
and fully static marketing pages.

## Pages

- `/` — home: coach-led hero, amenities, rates, coaches, protein shakes, testimonials, map, hours, contact
- `/rates` — full membership and personal coaching rates (Student ₱800/mo, Regular ₱850/mo, Walk-in ₱70)
- `/about` — story, training values, and coach profiles
- `/join` — inquiry form → saves to the `leads` table in Postgres
- `/privacy`, `/terms`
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
   - `NEXT_PUBLIC_SITE_URL` — final site URL
   - `NEXT_PUBLIC_FACEBOOK_URL` — gym's Facebook page
4. Deploy, then run `npm run db:migrate` locally with the Neon `DATABASE_URL`
   to create the tables.
5. Every push to `main` auto-deploys.
