# LeadCRM

LeadCRM is a React + Vite lead tracker. The public homepage links to an interactive demo; the signed-in workspace starts empty and keeps leads/settings separate per Google account.

## Local development

Use Node.js 22 or newer. Run `npm ci` then `npm run dev`. The demo works without credentials; it stores sample-record changes in this browser under a separate key. It does not import the original prototype's records or move demo data into any real account.

`npm run lint` and `npm run build` check the code. `npm run preview` serves the production build.

## Enable Google login and private storage

1. Run the SQL migration in `supabase/migrations/` on a dedicated Supabase project.
2. Create a Google OAuth **Web application** for LeadCRM. Add the live Vercel origin to authorized JavaScript origins; add the exact Supabase callback `https://PROJECT_REF.supabase.co/auth/v1/callback` as an authorized redirect URI. Use the client ID and secret only in the Supabase Google provider settings. Request only the default identity/profile scopes.
3. In Supabase Auth URL Configuration, set the live Vercel origin as Site URL and allow the exact `https://YOUR_SITE/auth/callback`. For local testing, allow `http://localhost:5173/auth/callback` separately. Do not wildcard preview domains.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (public browser key only) in Vercel. After configuring the Google provider, set `VITE_GOOGLE_AUTH_ENABLED=true` and redeploy. For local testing, place these values in a Git-ignored `.env.local` file. Never use a service-role or secret key here.
5. Test sign-in and create/edit with your own account. Confirm a second Google account starts empty and cannot read or change the first account's workspace. The application only considers a write saved after the database confirms it; conflicting edits require a reload rather than silently overwriting saved data.

Vercel serves the SPA routes via `vercel.json`. With the Git integration, pushes to the production branch deploy automatically. The existing GitHub Pages URL is not the intended deployment target.
