This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Customer enquiries and admin access

Apply [`docs/sql/phase15_enquiries.sql`](docs/sql/phase15_enquiries.sql) once in the SQL Editor for the Supabase project configured by this app. The migration creates the private `public.enquiries` table and indexes, enables row-level security, and grants table access only to the server-side `service_role`. Customers submit enquiries through `/api/contact`; all reads and updates go through `/api/admin/enquiries*` after the server verifies `profiles.role = 'admin'`.

The app must have `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and the server-only `SUPABASE_SERVICE_ROLE_KEY` configured. Keep the service-role key out of `NEXT_PUBLIC_*` variables. The admin account must already exist in Supabase Auth with its corresponding `profiles.role` set to `admin`; there is no public admin registration. Open `/admin/login` by clicking the Staylane logo five times quickly.

Email notifications to support are optional and use the existing server-only `RESEND_API_KEY` and `CONTACT_EMAIL_FROM` (or `BOOKING_EMAIL_FROM`) settings. The enquiry is saved first; email notification failure does not undo a saved submission.
