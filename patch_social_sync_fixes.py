from pathlib import Path
import shutil
import sys

EDGE = Path("supabase/functions/hubspot-companies/index.ts")

if not EDGE.exists():
    raise SystemExit(
        "Run this script from the pinbirds-command-center project root. "
        "Missing: supabase/functions/hubspot-companies/index.ts"
    )

source = EDGE.read_text(encoding="utf-8")

def replace_block(text, start_marker, end_marker, replacement, label):
    start = text.find(start_marker)
    if start < 0:
        raise SystemExit(f"Cannot find start of {label}; no files changed.")
    end = text.find(end_marker, start + len(start_marker))
    if end < 0:
        raise SystemExit(f"Cannot find end of {label}; no files changed.")
    return text[:start] + replacement.rstrip() + "\n\n" + text[end:]

youtube = r"""
      if (action === "socialSyncYouTube") {
        const apiKey = Deno.env.get("YOUTUBE_API_KEY");
        if (!apiKey) {
          return jsonResponse({
            success: false,
            code: "YOUTUBE_NOT_CONFIGURED",
            error: "YOUTUBE_API_KEY is missing from Supabase Edge Function Secrets.",
          }, 400);
        }

        const profileId = String(body?.profileId || "");
        if (!profileId) return jsonResponse({ success: false, error: "Social profile ID is required." }, 400);

        const { data: profile, error: profileError } = await ctx.supabaseAdmin
          .from("pb_social_accounts")
          .select("*")
          .eq("id", profileId)
          .maybeSingle();

        if (profileError || !profile || profile.platform !== "YouTube") {
          return jsonResponse({ success: false, error: "YouTube profile was not found." }, 404);
        }

        const youtubeGet = async (resource: string, params: Record<string, string>) => {
          const url = new URL(`https://www.googleapis.com/youtube/v3/${resource}`);
          for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
          url.searchParams.set("key", apiKey);
          const response = await fetch(url.toString());
          const raw = await response.text();
          let payload: any = {};
          try { payload = raw ? JSON.parse(raw) : {}; }
          catch { payload = { error: { message: raw } }; }
          if (!response.ok || payload?.error) {
            const detail = payload?.error?.message || `YouTube ${resource} request returned ${response.status}.`;
            throw new Error(`YouTube ${resource} request failed: ${detail}`);
          }
          return payload;
        };

        const rawInput = String(profile.profile_url || profile.username || "").trim();
        let channelId = "";
        let legacyUsername = "";
        let handle = String(profile.username || "").trim().replace(/^@+/, "");

        try {
          const parsed = new URL(rawInput.startsWith("http") ? rawInput : `https://www.youtube.com/${rawInput.replace(/^\/+/, "")}`);
          const parts = parsed.pathname.split("/").filter(Boolean);
          const channelIndex = parts.indexOf("channel");
          const userIndex = parts.indexOf("user");
          if (channelIndex >= 0 && parts[channelIndex + 1]) channelId = parts[channelIndex + 1];
          else if (userIndex >= 0 && parts[userIndex + 1]) legacyUsername = parts[userIndex + 1];
          else {
            const handlePart = parts.find((part) => part.startsWith("@"));
            if (handlePart) handle = handlePart.slice(1);
          }
        } catch (_) {
          // Use the saved username as a handle when the URL is not parseable.
        }

        if (!channelId && !legacyUsername && /^UC[A-Za-z0-9_-]{20,}$/.test(handle)) channelId = handle;
        if (!channelId && !legacyUsername && !handle) {
          return jsonResponse({ success: false, error: "Enter a YouTube channel handle, channel ID or channel URL." }, 400);
        }

        const channelParams: Record<string, string> = {
          part: "snippet,statistics,contentDetails",
        };
        if (channelId) channelParams.id = channelId;
        else if (legacyUsername) channelParams.forUsername = legacyUsername;
        else channelParams.forHandle = handle;

        const channelPayload = await youtubeGet("channels", channelParams);
        const channel = channelPayload?.items?.[0];
        if (!channel) {
          throw new Error("YouTube did not return a matching public channel. Check the saved handle, channel ID or URL.");
        }

        const asCount = (value: any) => {
          const parsed = Number(value);
          return value === undefined || value === null || !Number.isFinite(parsed) ? null : Math.round(parsed);
        };

        const stats = channel.statistics || {};
        const subscribers = stats.hiddenSubscriberCount ? null : asCount(stats.subscriberCount);
        const totalViews = asCount(stats.viewCount);
        const videoCount = asCount(stats.videoCount);

        // Public engagement estimate from the 10 most recent uploaded videos:
        // (likes + comments) / views * 100, weighted by each video's view count.
        // It is not the channel owner's private YouTube Studio analytics.
        let recentVideoCount = 0;
        let recentVideoViews = 0;
        let recentVideoInteractions = 0;
        const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;

        if (uploadsPlaylistId) {
          const playlistPayload = await youtubeGet("playlistItems", {
            part: "contentDetails",
            playlistId: String(uploadsPlaylistId),
            maxResults: "10",
          });

          const videoIds = [...new Set(
            (playlistPayload.items || [])
              .map((item: any) => String(item?.contentDetails?.videoId || ""))
              .filter(Boolean)
          )];

          if (videoIds.length) {
            const videosPayload = await youtubeGet("videos", {
              part: "statistics",
              id: videoIds.join(","),
            });

            for (const video of videosPayload.items || []) {
              const videoStats = video.statistics || {};
              const views = asCount(videoStats.viewCount);
              const hasPublicInteractionCounts =
                videoStats.likeCount !== undefined || videoStats.commentCount !== undefined;

              if (views === null || views <= 0 || !hasPublicInteractionCounts) continue;

              recentVideoViews += views;
              recentVideoInteractions += (asCount(videoStats.likeCount) || 0) + (asCount(videoStats.commentCount) || 0);
              recentVideoCount += 1;
            }
          }
        }

        const engagementRate = recentVideoViews > 0 && recentVideoCount > 0
          ? Number((recentVideoInteractions / recentVideoViews * 100).toFixed(2))
          : null;

        const syncedAt = new Date().toISOString();
        const patch = {
          youtube_channel_id: String(channel.id),
          followers_count: subscribers,
          following_count: null,
          media_count: videoCount,
          total_views: totalViews,
          average_engagement_rate: engagementRate,
          source: "youtube_data_api",
          sync_status: "connected",
          sync_error: engagementRate === null
            ? "Channel totals synced, but recent public likes/comments were unavailable to calculate engagement."
            : null,
          last_synced_at: syncedAt,
          platform_data_updated_at: syncedAt,
          updated_at: syncedAt,
        };

        const { data: saved, error: saveError } = await ctx.supabaseAdmin
          .from("pb_social_accounts")
          .update(patch)
          .eq("id", profileId)
          .select("*")
          .single();

        if (saveError) throw new Error(`Could not save YouTube metrics: ${saveError.message}`);

        const { error: snapshotError } = await ctx.supabaseAdmin
          .from("pb_social_metric_snapshots")
          .insert({
            social_account_id: profileId,
            followers_count: subscribers,
            media_count: videoCount,
            total_views: totalViews,
            engagement_rate: engagementRate,
            captured_at: syncedAt,
          });

        if (snapshotError) console.error("Could not save YouTube metric history:", snapshotError.message);

        return jsonResponse({
          success: true,
          action,
          profile: saved,
          channel: {
            id: channel.id,
            title: channel.snippet?.title || "",
            subscribers,
            totalViews,
            videoCount,
            recentVideoCount,
            recentVideoViews,
            recentVideoInteractions,
            engagementRate,
          },
          engagementAvailable: engagementRate !== null,
          engagementDefinition: "Likes plus comments divided by views across the latest public videos with visible interaction counts.",
        });
      }
"""

facebook = r"""
      if (action === "socialSyncFacebook") {
        const userAccessToken = Deno.env.get("META_USER_ACCESS_TOKEN");
        const fallbackPageToken = Deno.env.get("META_PAGE_ACCESS_TOKEN");
        const accessTokenConfigured = Boolean(userAccessToken || fallbackPageToken);

        if (!accessTokenConfigured) {
          return jsonResponse({
            success: false,
            code: "META_PAGE_NOT_CONFIGURED",
            error: "Add META_USER_ACCESS_TOKEN to Supabase Edge Function Secrets. It must be a User Access Token with pages_show_list and pages_read_engagement. Do not use your Instagram token here.",
          }, 400);
        }

        const profileId = String(body?.profileId || "");
        if (!profileId) return jsonResponse({ success: false, error: "Social profile ID is required." }, 400);

        const { data: profile, error: profileError } = await ctx.supabaseAdmin
          .from("pb_social_accounts")
          .select("*")
          .eq("id", profileId)
          .maybeSingle();

        if (profileError || !profile || profile.platform !== "Facebook") {
          return jsonResponse({ success: false, error: "Facebook profile was not found." }, 404);
        }

        let pageIdentifier = String(profile.username || "").trim().replace(/^@+/, "");
        const rawUrl = String(profile.profile_url || body?.profileUrl || "").trim();

        try {
          if (rawUrl) {
            const parsed = new URL(rawUrl);
            const idFromUrl = parsed.searchParams.get("id");
            const parts = parsed.pathname.split("/").filter(Boolean);
            if (idFromUrl) pageIdentifier = idFromUrl;
            else if (parts.length && parts[parts.length - 1] !== "profile.php") {
              pageIdentifier = parts[parts.length - 1].replace(/^@+/, "");
            }
          }
        } catch (_) {
          // Use the saved username as the Page identifier.
        }

        if (!pageIdentifier) {
          return jsonResponse({ success: false, error: "Enter a Facebook Page username, Page ID or full Page URL." }, 400);
        }

        const apiVersion = Deno.env.get("META_GRAPH_API_VERSION") || "v27.0";
        let accessToken = userAccessToken || fallbackPageToken;
        let requestedPageId = pageIdentifier;
        let managedPage: any = null;
        let managedPageTasks: string[] = [];

        // When a User Access Token is configured, resolve the correct Page-specific
        // token for Pages this user manages. A single Page token must not be reused
        // for unrelated client/prospect Pages.
        if (userAccessToken) {
          const accountsUrl = new URL(`https://graph.facebook.com/${apiVersion}/me/accounts`);
          accountsUrl.searchParams.set("fields", "id,name,username,access_token,tasks");
          accountsUrl.searchParams.set("limit", "100");
          accountsUrl.searchParams.set("access_token", userAccessToken);

          const accountsResponse = await fetch(accountsUrl.toString());
          const accountsRaw = await accountsResponse.text();
          let accountsPayload: any = {};
          try { accountsPayload = accountsRaw ? JSON.parse(accountsRaw) : {}; }
          catch { accountsPayload = { error: { message: accountsRaw } }; }

          if (!accountsResponse.ok || accountsPayload?.error) {
            const detail = accountsPayload?.error?.message || `Meta returned ${accountsResponse.status} while listing managed Pages.`;
            throw new Error(`Facebook Page access lookup failed: ${detail}`);
          }

          const normalise = (value: any) => String(value || "").trim().toLowerCase().replace(/^@+/, "").replace(/\/+$/, "");
          const candidate = normalise(pageIdentifier);

          managedPage = (accountsPayload.data || []).find((page: any) =>
            String(page.id || "") === pageIdentifier ||
            normalise(page.username) === candidate ||
            normalise(page.name) === candidate
          ) || null;

          if (managedPage?.access_token) {
            accessToken = String(managedPage.access_token);
            requestedPageId = String(managedPage.id);
            managedPageTasks = Array.isArray(managedPage.tasks) ? managedPage.tasks : [];
          } else {
            // The User token can still read a public Page only when the app has
            // Meta Page Public Metadata/Content Access approval.
            accessToken = userAccessToken;
          }
        }

        const pageUrl = new URL(`https://graph.facebook.com/${apiVersion}/${encodeURIComponent(requestedPageId)}`);
        pageUrl.searchParams.set("fields", "id,name,username,followers_count,fan_count,link");
        pageUrl.searchParams.set("access_token", String(accessToken));

        const pageResponse = await fetch(pageUrl.toString());
        const pageRaw = await pageResponse.text();
        let pagePayload: any = {};
        try { pagePayload = pageRaw ? JSON.parse(pageRaw) : {}; }
        catch { pagePayload = { error: { message: pageRaw } }; }

        if (!pageResponse.ok || pagePayload?.error) {
          const detail = pagePayload?.error?.message || `Meta Graph API returned ${pageResponse.status}.`;
          const publicAccessHint = !managedPage
            ? " This Page is not in the /me/accounts list. To read an unrelated public Page, the Meta app needs Page Public Metadata Access or Page Public Content Access approval; otherwise the Page owner must authorise access."
            : "";
          const message = `Facebook Page lookup failed: ${detail}.${publicAccessHint}`;

          await ctx.supabaseAdmin.from("pb_social_accounts")
            .update({ sync_status: "error", sync_error: message, updated_at: new Date().toISOString() })
            .eq("id", profileId);

          throw new Error(message);
        }

        const asCount = (value: any) => {
          const parsed = Number(value);
          return value === undefined || value === null || !Number.isFinite(parsed) ? null : Math.round(parsed);
        };

        // Insights require a Page token for a person with the ANALYZE task and
        // read_insights access. If unavailable, use the public Page follower field.
        let pageFollowers = asCount(pagePayload.followers_count) ?? asCount(pagePayload.fan_count);
        if (managedPage && managedPageTasks.includes("ANALYZE")) {
          try {
            const insightsUrl = new URL(`https://graph.facebook.com/${apiVersion}/${encodeURIComponent(String(pagePayload.id))}/insights`);
            insightsUrl.searchParams.set("metric", "page_follows");
            insightsUrl.searchParams.set("period", "day");
            insightsUrl.searchParams.set("access_token", String(accessToken));
            const insightsResponse = await fetch(insightsUrl.toString());
            const insightsRaw = await insightsResponse.text();
            let insightsPayload: any = {};
            try { insightsPayload = insightsRaw ? JSON.parse(insightsRaw) : {}; }
            catch { insightsPayload = { error: { message: insightsRaw } }; }

            if (insightsResponse.ok && !insightsPayload?.error) {
              const followerMetric = (insightsPayload.data || []).find((item: any) => item.name === "page_follows");
              const values = followerMetric?.values || [];
              if (values.length) pageFollowers = asCount(values[values.length - 1]?.value) ?? pageFollowers;
            }
          } catch (insightsError) {
            console.warn("Facebook Page Insights unavailable; using Page follower metadata:", insightsError);
          }
        }

        const syncedAt = new Date().toISOString();
        const patch = {
          followers_count: pageFollowers,
          source: "meta_page_graph_api",
          sync_status: pageFollowers === null ? "partial" : "connected",
          sync_error: pageFollowers === null
            ? "The Page was found, but Meta did not return follower data. Confirm that the Page is managed by the token owner or that the app has Page Public Metadata/Content Access approval."
            : null,
          last_synced_at: syncedAt,
          platform_data_updated_at: syncedAt,
          updated_at: syncedAt,
        };

        const { data: saved, error: saveError } = await ctx.supabaseAdmin
          .from("pb_social_accounts")
          .update(patch)
          .eq("id", profileId)
          .select("*")
          .single();

        if (saveError) throw new Error(`Could not save Facebook metrics: ${saveError.message}`);

        const { error: snapshotError } = await ctx.supabaseAdmin
          .from("pb_social_metric_snapshots")
          .insert({ social_account_id: profileId, followers_count: pageFollowers, captured_at: syncedAt });

        if (snapshotError) console.error("Could not save Facebook metric history:", snapshotError.message);

        return jsonResponse({
          success: true,
          action,
          profile: saved,
          page: {
            id: pagePayload.id,
            name: pagePayload.name || "",
            followers: pageFollowers,
            managedByTokenOwner: Boolean(managedPage),
            insightTaskAvailable: managedPageTasks.includes("ANALYZE"),
          },
        });
      }
"""

# Both replacements are prepared entirely in memory first. No file is changed if a marker is missing.
patched = source
patched = replace_block(
    patched,
    '      if (action === "socialSyncYouTube") {',
    '      if (action === "socialSyncFacebook") {',
    youtube,
    "YouTube sync handler",
)
patched = replace_block(
    patched,
    '      if (action === "socialSyncFacebook") {',
    '      if (action === "socialDelete") {',
    facebook,
    "Facebook sync handler",
)

backup = EDGE.with_suffix(EDGE.suffix + ".before-social-sync-fix.bak")
if not backup.exists():
    shutil.copy2(EDGE, backup)

EDGE.write_text(patched, encoding="utf-8")
print("Patched YouTube engagement calculation and Facebook Page-token resolution.")
print(f"Backup: {backup}")
print("Next: deploy this Edge Function in Supabase.")
