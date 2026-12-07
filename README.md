# Staylane: hotel booking

Next.js 16 app for searching and booking hotels in India. It uses LiteAPI for
hotels and rates, Supabase for accounts and bookings, and Razorpay for payments.

## Run it locally

Requirements: Node.js 20.9 or newer and npm.

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/ABITHYA/online-hotel-reservation
   cd online-hotel-reservation
   npm ci
   ```

2. Create the env file. Copy `.env.example` to `.env.local` and fill in the
   values (ask a teammate for the shared ones). `.env.local` is gitignored.
   Never commit it.

3. Start the dev server:

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

Other commands: `npm run build` then `npm start` for a production build,
`npm run lint`, and `node --test "tests/*.test.mjs"` for the tests.

### Database

Use the team's existing Supabase project (the URL and keys in `.env.local`).
Its tables are already set up. The repository only holds the later migrations
in `docs/sql/`, not the base schema, so a brand-new Supabase project cannot be
built from it. When a new `docs/sql/phaseN_*.sql` file is added, run it once
in that project's SQL Editor.

### Test payments

With Razorpay test keys, pay with any test method in the Razorpay window, such
as Netbanking then "Success". LiteAPI sandbox bookings are not real
reservations. Razorpay webhooks cannot reach `localhost`; payments are
confirmed by the checkout page itself.

## Customer enquiries and admin access

Apply [`docs/sql/phase15_enquiries.sql`](docs/sql/phase15_enquiries.sql) once in the SQL Editor for the Supabase project configured by this app. The migration creates the private `public.enquiries` table and indexes, enables row-level security, and grants table access only to the server-side `service_role`. Customers submit enquiries through `/api/contact`; all reads and updates go through `/api/admin/enquiries*` after the server verifies `profiles.role = 'admin'`.

The app must have `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY` configured. Keep the service-role key out of `NEXT_PUBLIC_*` variables. The admin account must already exist in Supabase Auth with its corresponding `profiles.role` set to `admin`; there is no public admin registration. Open `/admin/login` by clicking the Staylane logo five times quickly.

Email notifications to support are optional and use the existing server-only `RESEND_API_KEY` and `CONTACT_EMAIL_FROM` (or `BOOKING_EMAIL_FROM`) settings. The enquiry is saved first; email notification failure does not undo a saved submission.
