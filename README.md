# LeadCRM

LeadCRM is a React + Vite CRM for website enquiries and business clients. [Open the live site](https://leadcrm-suhaib.vercel.app) or the [interactive demo](https://leadcrm-suhaib.vercel.app/demo/dashboard). The signed-in workspace starts empty and keeps leads and settings separate per Google account.

- Dashboard: upcoming follow-ups, pipeline stages, and lead sources in one view.
- Leads: manage companies, contacts, websites, services, stages, owners, and next follow-up dates.
- Settings: customize workspace defaults and pipeline options, or download a JSON backup.

The business lead fields are additive. Existing company-independent records, contact details, notes, and legacy values are retained.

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

## Privacy, terms, and account deletion

The public legal documents are static HTML under `public/privacy/` and `public/terms/`, with canonical routes at `/privacy` and `/terms`. Both must load without an account. Keep them in sync with the actual data flows and keep the footer and Google OAuth branding links pointed at the published URLs.

There is no self-service account deletion button. For a verified request, the operator should:

1. Confirm the requester controls the Google email address tied to the exact LeadCRM Auth user. Never ask for their password or one-time codes. If the requester cannot access that email, do not delete the account until identity is independently verified.
2. In the dedicated LeadCRM Supabase project, verify the target user ID and delete that Auth user (not a user from another project). The database foreign key cascades the deletion to the matching workspace. Do not expose any admin key in the browser or persist it in source control.
3. Verify the Auth user and workspace are absent before confirming. Do not promise immediate erasure from provider logs/backups, and do not confuse removing the Google connection with deleting LeadCRM data.


## Invite-only trials

The public home page offers an email request, not a link to the demo or private workspace. From the owner’s private workspace, open **Settings → Manage access**, approve the exact Google email, and share the link from that screen. No email is sent by the app.

An invited Google account's first private workspace visit starts its 14-day editing trial. Expired accounts can still read and export their own workspace. When payment has been confirmed separately, the owner can extend editing by one calendar month. The app does not process payments or renew automatically.

Supabase database policies enforce access and expiry even if someone opens an old bookmark or bypasses the interface. Do not replace them with browser-only checks. An uninvited Google identity may complete Google authentication but cannot access a workspace. The invite list and extension functions are restricted to the owner. Deleting a matched Auth user through the approved deletion workflow removes the bound invite and workspace. The unlinked sample demo remains browser-local and separate from signed-in data.
