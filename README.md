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
- `/admin/leads` — password-protected inquiry inbox (uses `ADMIN_PASSWORD`)
- `/sitemap.xml`, `/robots.txt` — SEO

## Local development

```sh
npm install
cp .env.example .env   # fill in DATABASE_URL etc.
npm run dev
```

## Database

Any Postgres works (Neon free tier recommended for Vercel deploys). Apply
migrations with:

```sh
npm run db:migrate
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
   - `ADMIN_PASSWORD` — admin inbox password
   - `NEXT_PUBLIC_SITE_URL` — final site URL
   - `NEXT_PUBLIC_FACEBOOK_URL` — gym's Facebook page
4. Deploy, then run `npm run db:migrate` locally with the Neon `DATABASE_URL`
   to create the tables.
5. Every push to `main` auto-deploys.
