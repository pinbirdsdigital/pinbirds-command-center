# Pinbirds Social Intelligence — Facebook and YouTube public metrics

## What this update adds

- YouTube: public subscriber count, channel lifetime views, and video count through YouTube Data API v3.
- Facebook: Page follower count through the Meta Graph API. It first tries the Page Insights `page_follows` metric and then falls back to Page `fan_count` when available.
- The Social Intelligence table now displays total YouTube views and provides a Sync action for Facebook and YouTube profiles.
- Instagram's existing Business Discovery sync remains unchanged.

## Important metric limitations

- YouTube subscriber totals may be rounded by YouTube.
- YouTube retention reports (`audienceWatchRatio` / relative retention) are video-level Analytics reports and require OAuth authorisation from the channel owner. Public channel access cannot retrieve them.
- The official YouTube Analytics API metrics catalog does not expose the YouTube Studio `returning viewers` measure as a standard query metric. The dashboard therefore does not invent or approximate that value.
- Facebook `page_follows` requires a token authorised to read that Page's Insights. The fallback `fan_count` is the Page's fan/like count on legacy Pages; for New Page Experience Pages Meta documents that this maps to followers. Meta public Page metadata access and/or Page permissions may be required.
- Private client analytics require each client to authorise access to their own Page or YouTube channel. The public-metrics sync is intended for prospect research and public profile data.

## Deployment

### 1. Apply the SQL migration

Run `supabase/migrations/202612070001_social_platform_metrics.sql` in Supabase → SQL Editor.

### 2. Configure YouTube Data API

1. Open Google Cloud Console and select/create the Google Cloud project used by Pinbirds.
2. Enable **YouTube Data API v3**.
3. Create an API key. Restrict it to YouTube Data API v3 where possible.
4. In Supabase → Edge Functions → Secrets, add `YOUTUBE_API_KEY`.

### 3. Configure Facebook Page access

Add `META_PAGE_ACCESS_TOKEN` in Supabase → Edge Functions → Secrets. Use a token which can read the target Page. The existing `META_IG_ACCESS_TOKEN` is used as a fallback, but it will only work for Pages and permissions actually available to that token. For a prospect Page that the connected account does not manage, Meta's Page Public Metadata access/app review may be required. Do not paste tokens into React code, GitHub, `.env.local`, or Cloudflare frontend variables.

### 4. Deploy the Edge Function

Open Supabase → Edge Functions → `hubspot-companies` → Code. Replace the entire `index.ts` with the updated file from your project, then click **Deploy updates**. Keep `HUBSPOT_SERVICE_KEY`, `META_IG_USER_ID`, and `META_IG_ACCESS_TOKEN` as they are.

### 5. Build and push the frontend

From the project root:

```powershell
npm.cmd run build
git add src/App.jsx supabase/functions/hubspot-companies/index.ts supabase/migrations/202612070001_social_platform_metrics.sql
git commit -m "Add Facebook and YouTube social metrics"
git push origin main
```

Cloudflare should deploy the frontend from GitHub. Supabase Edge Function deployment remains a separate manual step.

## How to enter profiles

- YouTube username: channel handle without `@`, or enter the channel ID. Profile URL can be a channel URL, e.g. `https://www.youtube.com/@channelhandle` or `https://www.youtube.com/channel/UC...`.
- Facebook username: Page username or Page ID. Profile URL can be the complete Facebook Page URL.
- Press **Sync** on the saved profile to retrieve its available public metrics.

## Troubleshooting

- `YouTube API key is not configured`: check the exact secret name `YOUTUBE_API_KEY` and redeploy the Edge Function after changing secrets if needed.
- `quotaExceeded` or API not enabled: check Google Cloud YouTube Data API v3 enablement and key quota restrictions.
- Facebook `Unsupported get request`, OAuth permission errors, or missing follower data: confirm the Page URL/ID, token validity, Page access and `pages_read_engagement` / Page Insights permissions. Public Page metadata access may require Meta approval.
- If a Page resolves but the follower count remains blank, the app has successfully identified the Page but Meta has not returned a permitted follower metric.
