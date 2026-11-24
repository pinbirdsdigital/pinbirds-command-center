# Pinbirds Command Center

React + Vite operating workspace for Pinbirds Digital. Supabase handles authentication and Pinbirds operational data; HubSpot is the source of truth for companies, contacts, deals and follow-up tasks.

## Local setup (Windows PowerShell)

Use Node.js 22 LTS.

```powershell
cd "$HOME\OneDrive\Documents\pinbirds-command-center"
```

Keep your existing `.env.local` file. For a new local setup, copy `.env.example` to `.env.local` and fill in the Supabase project URL and publishable key:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Install dependencies and run:

```powershell
npm.cmd install
npm.cmd run dev
```

Vite uses `http://127.0.0.1:5173/`. If port 5173 is already occupied, use the server already running at that address instead of launching another copy.

## Consolidated Supabase release

Follow **[DEPLOY-ALL-IN-ONE.md](./DEPLOY-ALL-IN-ONE.md)**. It contains the one-time rollout sequence and the exact integration requirements.

The complete deployable Edge Function is:

`supabase/functions/hubspot-companies/index.ts`

The one-time migration is:

`supabase/migrations/202611230001_command_center_extended.sql`

The Edge Function reads `HUBSPOT_SERVICE_KEY` from Supabase Function Secrets. Optional Instagram Business Discovery uses server-side secrets `META_IG_USER_ID`, `META_IG_ACCESS_TOKEN`, and optionally `META_GRAPH_API_VERSION`. Never put either service credential in browser code, `.env.local`, a `VITE_*` variable, or GitHub.

## Current integration coverage

- Supabase authentication and active-team membership verification.
- HubSpot companies, contacts, deals, pipelines and tasks; Pinbirds IDs; supported create/update actions.
- Supabase-backed social account records, metric snapshots, client accounts and team directory details.
- Optional Instagram Business Discovery for eligible public professional accounts when Meta credentials and app access are configured.
- Industry classification, service assignments and reports derived from actual connected CRM records.

See the consolidated deployment guide for important scope and provider limitations. Settings preferences remain workspace-local and are not presented as integrated CRM records.
