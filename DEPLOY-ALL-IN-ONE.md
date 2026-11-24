# Pinbirds Command Center — Consolidated Release

This release consolidates the current CRM modules into one application update and one Supabase Edge Function.

## Included

- **Dashboard:** live company, contact, deal, task and client-account metrics.
- **Calling Workspace:** HubSpot companies and contacts, with follow-up task creation.
- **Businesses:** HubSpot company sync, Pinbirds `PB-CMP-` IDs, company properties.
- **Contacts:** HubSpot contacts, company associations and `PB-CON-` IDs; contact creation.
- **Deals:** HubSpot deals, real pipeline stages, company/contact associations, `PB-DL-` IDs, deal creation and stage updates.
- **Activities & Follow-ups:** HubSpot task records, company/contact associations, `PB-ACT-` IDs, task creation and completion updates. Call/email reminders are task types, not logged call/email conversations.
- **Social Intelligence:** persistent profiles for Instagram, Facebook, YouTube and LinkedIn; Instagram Business Discovery when Meta is configured; saved follower/media snapshots.
- **Industry Intelligence:** live company records grouped by HubSpot industry/sub-industry values.
- **Services:** Pinbirds service catalogue; selected services are saved to the HubSpot company `services_interested` property.
- **Client Management:** persistent onboarding/status, services, contract dates, retainers and payment tracking in Supabase.
- **Team Management:** real active/inactive Supabase-authenticated team members and editable directory details. Invites, passwords and access roles remain managed in Supabase Auth / `pb_team_members`.
- **Reports:** metrics and CSV exports calculated from connected records; no fabricated revenue or demo records.

## One-time rollout

### 1. Run the SQL migration once

In Supabase, open **SQL Editor → New query**. Paste the complete file:

`supabase/migrations/202611230001_command_center_extended.sql`

Run it once. It creates the persistent tables needed by Social Intelligence, Client Management and Team Directory. It does not modify the existing website enquiry table or existing HubSpot registry tables. It expects the existing `public.pb_generate_id()` function and Pinbirds ID counters to remain in place.

### 2. Replace the Supabase Edge Function once

Open **Supabase → Edge Functions → hubspot-companies → Code**.

Replace the entire `index.ts` with:

`supabase/functions/hubspot-companies/index.ts`

Click **Deploy updates** once. Keep the existing `HUBSPOT_SERVICE_KEY` secret. The current Service Key already has company, contact and deal scopes configured. Tasks use the connected HubSpot CRM activity permissions available to the key; if HubSpot returns a scope error for tasks, the error response identifies the denied endpoint/permission.

### 3. Optional: enable Instagram Business Discovery

Social profile storage and manual profile management work without Meta credentials. To automatically retrieve public follower/media metrics:

1. Create a Meta developer app and add the Instagram Graph API product.
2. Connect an Instagram **professional** account (Business or Creator) that your Meta app is authorized to use as the querying account.
3. Generate a suitable user access token and identify that querying account's Instagram User ID.
4. In **Supabase → Edge Functions → Secrets**, add:
   - `META_IG_USER_ID` — the querying professional Instagram account's numeric IG User ID.
   - `META_IG_ACCESS_TOKEN` — its server-side access token.
   - `META_GRAPH_API_VERSION` — optional; defaults to `v27.0`.

Never put the Meta token in `.env.local`, React code, GitHub or Cloudflare frontend variables. Meta app review / advanced access may be required before use with accounts outside your own app roles or test users. Business Discovery only covers eligible public professional accounts; it does not return private account insights or audience demographics for other businesses. Private client insights require a separate client authorization flow and are not claimed as active by this release.

### 4. Update the local React project

Extract the project ZIP over your existing project folder and replace matching files. Preserve these existing local items:

- `.env.local` — contains your Supabase URL and publishable key.
- `.git` — retains the GitHub connection/history.
- `node_modules` — local installed dependencies.

The ZIP intentionally excludes `.env.local`, `.git`, `node_modules` and `dist`.

### 5. Run and test

Open PowerShell in the existing project folder:

```powershell
npm.cmd run dev
```

If port `5173` is already running, do not start a second Vite server; open `http://127.0.0.1:5173/` and refresh with `Ctrl + F5`.

Test the live screens from the same Command Center login. Refresh each screen once. The initial release loads up to 20 pages of 100 records per CRM sync operation (up to 2,000 records per object per refresh); larger portals will need an extended background sync strategy.

### 6. Deploy to Cloudflare after local verification

```powershell
npm.cmd run build
git add -A
git status
```

Confirm `.env.local` is **not** staged. Then:

```powershell
git commit -m "Release consolidated Pinbirds Command Center"
git push origin main
```

Cloudflare should start its connected deployment automatically.

## Data ownership / limitations

- HubSpot remains authoritative for companies, contacts, deals and tasks.
- Supabase stores Pinbirds IDs, social profiles/snapshots, client operations and team directory metadata.
- Client retainers/payment status are operational entries; this release does not create invoices or collect payments.
- Instagram auto-sync currently supports Business Discovery of eligible public professional accounts only. Facebook, YouTube and LinkedIn entries can be stored manually; their API sync is not implemented in this release.
- Calls and email reminders are HubSpot task records. Actual logged calls, emails and meetings are separate engagement types.
- Reports summarize the records returned by the connected APIs; they are not a full historical accounting ledger.
