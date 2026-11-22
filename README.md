# Pinbirds Command Center

React + Vite workspace for Pinbirds Digital. Authentication is handled by Supabase. The Companies register and its Pinbirds ID mapping are synchronized through the deployed Supabase Edge Function `hubspot-companies`.

## 1. Local setup (Windows PowerShell)

Use Node.js 22.12+ (Node 22 LTS recommended).

```powershell
cd "$HOME\OneDrive\Documents\pinbirds-command-center"
copy .env.example .env.local
```

Open `.env.local` and add the existing Supabase project URL and publishable key:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Install dependencies and start the app:

```powershell
npm.cmd install
npm.cmd run dev
```

The local address is fixed to **http://localhost:5173**. Close any older Vite terminal sessions before starting this one. Do not open an old port such as 5174 or 5175.

## 2. Production build

```powershell
npm.cmd run build
```

The deployable output is generated in `dist/`.

## 3. Required Supabase setup

The app expects the existing Supabase project and these already-deployed resources:

- Supabase Auth and `public.pb_team_members` for authenticated team access.
- `public.pb_record_registry` and its Pinbirds ID trigger/function.
- Supabase Edge Function named `hubspot-companies`.
- Edge Function secret `HUBSPOT_SERVICE_KEY` (never place this key in `.env.local`, frontend code, or Cloudflare Vite variables).

The Edge Function must accept `{ action: "sync", limit: 100, after?: "..." }` and return `success`, `companies`, `newlyRegistered`, and HubSpot `paging.next.after` when another page exists. It is responsible for verifying the caller's team role, contacting HubSpot server-side, and registering each HubSpot company in `pb_record_registry`.

The current HubSpot service key scope set supports company read/write and company schema read. It does **not** enable Contacts, Deals, Tasks, or Associations. These modules are therefore not shown as live CRM data in this release.

## 4. Security

- `.env.local` is ignored by Git and must not be committed.
- Only the Supabase publishable key belongs in the browser.
- Keep the HubSpot Service Key and Supabase service-role/secret keys in Supabase Edge Function Secrets.
- Never expose service credentials in `VITE_*` variables.

## 5. Deployment

Push the source to the private GitHub repository connected to the Cloudflare Worker. Cloudflare must use:

- Build command: `npm run build`
- Build output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`

After deployment, the Worker URL must remain listed in Supabase Auth's allowed redirect URLs.

## Current integration coverage

- **Live:** Supabase sign-in and team membership check; HubSpot Companies synchronization; Pinbirds company ID registry.
- **Not yet enabled:** HubSpot Contacts, Deals, activities/tasks and company-contact associations; Google Calendar/Maps; Instagram/Meta, YouTube and LinkedIn APIs.
- **Local-only UI:** workspace preferences, notification switches and non-integrated modules. Do not treat their sample entries or figures as actual agency records.
