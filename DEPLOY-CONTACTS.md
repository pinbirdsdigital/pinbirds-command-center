# Enable the live Contacts module

1. In Supabase, open **Edge Functions → hubspot-companies → Code**.
2. Replace the complete function with the contents of `supabase/functions/hubspot-companies/index.ts`.
3. Click **Deploy updates**.
4. Confirm the existing `HUBSPOT_SERVICE_KEY` secret is still present. Do not put it in frontend environment variables.
5. Open Command Center → **Contacts** → **Refresh / Sync**.

The deployed function must use the HubSpot Service Key with these scopes:

- `crm.objects.contacts.read`
- `crm.objects.contacts.write`
- `crm.schemas.contacts.read`

Company permissions must remain enabled. The function verifies the signed-in user as an active Pinbirds team member before reading or writing records. Contact records are stored in HubSpot; only the external-ID mapping and Pinbirds ID are written to `pb_record_registry` in Supabase.
