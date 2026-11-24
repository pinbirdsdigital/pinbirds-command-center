# Activate the live Deals module

The Deals module now uses HubSpot deal records and the pipeline stages configured in your HubSpot account. It reads and writes deals in HubSpot and stores only the HubSpot-to-Pinbirds ID mapping in `pb_record_registry`.

## 1. Deploy the Supabase Edge Function

1. Open Supabase → Edge Functions → `hubspot-companies` → Code.
2. Replace the complete existing `index.ts` with `supabase/functions/hubspot-companies/index.ts` from this update.
3. Click **Deploy updates**.
4. Keep the existing `HUBSPOT_SERVICE_KEY` secret. Do not expose it in frontend code.

The existing Service Key must retain these scopes:

- `crm.objects.companies.read`
- `crm.objects.companies.write`
- `crm.schemas.companies.read`
- `crm.objects.contacts.read`
- `crm.objects.contacts.write`
- `crm.schemas.contacts.read`
- `crm.objects.deals.read`
- `crm.objects.deals.write`
- `crm.schemas.deals.read`

## 2. Update the local project

Copy the updated `src/App.jsx` and `src/App.css` over the same files in your existing project. Preserve `.env.local`, `.git`, and `node_modules`.

## 3. Test locally

Run from the project folder:

```powershell
npm.cmd run dev
```

Open the Local URL shown by Vite, sign in, and open **Deals & Sales Pipeline**.

Use **Refresh / Sync**. The board should load deal records and stage names from HubSpot. Deal creation and stage changes are written back to HubSpot. New deals receive `PB-DL-...` IDs.

Do not push to GitHub or deploy Cloudflare until the local Deals page has been tested.
