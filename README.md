# Cascades School website

The website of Cascades School, live at [www.cascades.ph](https://www.cascades.ph).

## About the school

Cascades School is a Reggio Emilia–inspired preschool and elementary school in the Philippines. Its founder and directress, Irene Theresa M. Mawo, built it to bring a house, a school and a home together: a place where children feel safe to explore and feel accepted, acknowledged and validated. It welcomes all types of learners, including children with special needs.

The school sees every child as a capable learner and an active citizen of their community. Its approach rests on a few ideas:

- **The environment is the third teacher.** Classrooms are laid out to encourage independent learning, interaction and relationships.
- **The hundred languages of children.** Children learn and express themselves in many different ways, so lessons aren't prepackaged.
- **Teachers and children learn together.** Teachers use an inquiry-based approach, co-teach, and document each child's work in albums, exhibits and portfolios.
- **A curriculum built around sustainable development.** Hands-on, real-world projects teach the value of work, resources, money and time, and involve the local community.

### Programs

| Program       | Age                 | Level        |
| ------------- | ------------------- | ------------ |
| Wanderers     | 16 months – 3 years | Preschool    |
| Explorers     | 3 – 4 years         | Preschool    |
| Sr. Explorers | 5 years             | Preschool    |
| Navigators    | 6 – 8 years         | Grades 1 – 3 |
| Discoverers   | 9 – 11 years        | Grades 4 – 6 |

Special programs add skill-building on top of the primary programs.

### Branches

| Branch                      | Level      | Location                       |
| --------------------------- | ---------- | ------------------------------ |
| Cascades Sibol Mandaluyong  | Preschool  | Mandaluyong City               |
| Cascades Hiraya Mandaluyong | Elementary | Mandaluyong City               |
| Cascades Sibol Quezon City  | Preschool  | Tomas Morato Ave., Quezon City |
| Cascades Sibol Cavite       | Preschool  | Silang, Cavite                 |

## What the site does

- **Public pages** about the school: philosophy, approach, programs, tuition, calendar, branches, enrollment, FAQs, careers and more. Each page has its own folder in `app/`.
- **Contact form** (`/contact`): saves each inquiry to the database, emails the parent a confirmation, and emails the branch's admissions inbox.
- **Admin** (`/admin`): staff sign in with a passkey to view, search and export inquiries to Excel.

## Tech stack

- Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, shadcn/ui (Radix)
- Prisma with Neon Postgres
- Resend for email
- Cloudflare Turnstile for spam protection on the contact form
- ImageKit for images, Google Maps on the contact page
- Hosted on Vercel; domain and DNS at HostGator

## Running locally

Requires Node.js 22 (the same version Vercel uses).

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. `npm install` also generates the Prisma client.

> **Careful:** if your `.env` points at the production database and Resend key, submitting the contact form locally saves a real inquiry and emails a real branch inbox. Use a separate database and the Turnstile test keys below when testing.

## Environment variables

Set these in `.env` locally, and in Vercel under Project → Settings → Environment Variables.

| Variable                         | What it's for                                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `POSTGRES_PRISMA_URL`            | Pooled database connection (Neon). Used by the app.                                                             |
| `POSTGRES_URL_NON_POOLING`       | Direct database connection. Used by Prisma for schema changes.                                                  |
| `RESEND_API_KEY`                 | Sends the contact form emails.                                                                                  |
| `EMAIL_USER`                     | The "from" address on those emails. Must be on a domain verified in Resend.                                     |
| `ADMIN_PASSKEY`                  | The passkey staff type to open `/admin`.                                                                        |
| `ADMIN_SESSION_SECRET`           | Signs the admin login cookie. Use a long random string (`openssl rand -hex 32`). Changing it logs everyone out. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key (public).                                                                         |
| `TURNSTILE_SECRET_KEY`           | Cloudflare Turnstile secret. If it's missing, every inquiry is rejected.                                        |
| `NEXT_PUBLIC_GOOGLE_API_KEY`     | Google Maps on the contact page (public, so restrict it to the site's domains in Google Cloud).                 |

For local testing, use Cloudflare's always-pass test keys: site key `1x00000000000000000000AA` and secret `1x0000000000000000000000000000000AA`.

Only variables that start with `NEXT_PUBLIC_` reach the browser, so never put a secret in one. Older variables you may find in old `.env` files (SendGrid, EmailJS, `NEXT_PUBLIC_SECRET_KEY`, `NEXT_PUBLIC_HASHED_PASSKEY`, `EMAIL_PASS` and so on) are no longer used.

## Database

The schema is in `prisma/schema.prisma`. The Prisma client is generated automatically on `npm install` and on every build.

To apply a schema change:

```bash
npx prisma db push
```

This changes whichever database `POSTGRES_URL_NON_POOLING` points to, so check it before running it against production.

## Common changes

- **Branch inboxes:** inquiries are routed by `BRANCH_EMAIL_MAP` in `app/api/form/route.ts`. When you add or rename a branch, update that map and the branch dropdown in `app/contact/_components/inquiryForm.tsx` together. The server rejects any branch that isn't in the map.
- **Inquiry categories:** `CATEGORIES` in the same route file must match the category dropdown in the form.
- **Images:** hosted on ImageKit (`ik.imagekit.io`).

## Deployment

Vercel deploys automatically when you push to `master`. The Node.js version is set to 22.x in the Vercel project settings. Husky runs Prettier on staged files before each commit.

## Security notes

- Inquiry data (`GET /api/form`) and the Excel export (`/api/excel`) require an admin session: an httpOnly cookie set by `/api/admin`.
- The contact form is checked on the server: field validation (`lib/inquiry.ts`), an allow-list for branches and categories, a hidden honeypot field, and Turnstile.
- Inquiries are saved before emails are sent, so an email outage never loses one. Search Vercel's logs for `saved but email failed` to find any that didn't get an email.
