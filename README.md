# Mayorcity's Christmas Presents & End-of-Year Recognition
The Better Version of Mayorcity, 2026 Edition.

## Setup
1. In Supabase, run `database/schema.sql`, then `database/policies.sql`, in the SQL editor.
2. Turn off public sign-ups. Create your user under Authentication, then run:
   `insert into admins (user_id) values ('YOUR-USER-UUID');`
3. Push to GitHub, import into Vercel, and add the variables from `.env.example`.
4. Local run: `npx vercel dev`.

Recipient links: `https://your-site/#t=TOKEN`. Only the SHA-256 hash of TOKEN is stored.

## Deployment notes
No build step (framework preset: Other). Create publishable and secret keys under Supabase Settings > API Keys. `.env` files are git-ignored.

## Deployment notes
No build step (framework preset: Other). Create publishable and secret keys under Supabase Settings > API Keys. `.env` files are git-ignored.
