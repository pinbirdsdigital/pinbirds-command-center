import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "jsr:@supabase/server@^1";

const HUBSPOT_BASE_URL = "https://api.hubapi.com";

const COMPANY_PROPERTIES = [
  "name", "domain", "phone", "website", "address", "city", "state", "zip", "country",
  "description", "hubspot_owner_id", "numberofemployees", "annualrevenue", "createdate", "hs_lastmodifieddate",
  "industry", "industry_name", "pinbirds_sub_industry", "prospect_priority",
  "services_interested", "current_marketing_agency", "estimate_marketing_budget",
  "hs_lead_status", "lifecyclestage",
];

const CONTACT_PROPERTIES = [
  "firstname", "lastname", "email", "phone", "mobilephone", "jobtitle",
  "hs_lead_status", "lifecyclestage", "hs_analytics_source", "hs_latest_source",
  "hubspot_owner_id", "createdate", "lastmodifieddate",
];

const DEAL_PROPERTIES = [
  "dealname", "amount", "dealstage", "pipeline", "closedate", "description",
  "hubspot_owner_id", "dealtype", "createdate", "hs_lastmodifieddate",
];

const TASK_PROPERTIES = [
  "hs_task_subject", "hs_task_body", "hs_task_type", "hs_task_status",
  "hs_task_priority", "hs_timestamp", "hubspot_owner_id", "hs_createdate",
  "hs_lastmodifieddate",
];

const PROPERTY_FILTER = /name|domain|phone|website|city|state|zip|country|industry|pinbirds|sub.?industry|priority|service|budget|agency|lifecyclestage|lead.?status/i;

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function hubspotRequest(path: string, token: string, init: RequestInit = {}) {
  const response = await fetch(`${HUBSPOT_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  const raw = await response.text();
  let payload: any = {};
  if (raw) {
    try { payload = JSON.parse(raw); }
    catch { payload = { message: raw }; }
  }
  if (!response.ok) {
    const detail = payload?.message || payload?.category || raw || response.statusText;
    throw new Error(`HubSpot API ${response.status}: ${detail}`);
  }
  return payload;
}

function buildPagePath(
  objectType: "companies" | "contacts" | "deals" | "tasks",
  limit: number,
  after: string | null,
) {
  const path = new URL(`/crm/v3/objects/${objectType}`, HUBSPOT_BASE_URL);
  path.searchParams.set("limit", String(limit));
  path.searchParams.set("archived", "false");
  const properties = objectType === "companies"
    ? COMPANY_PROPERTIES
    : objectType === "contacts" ? CONTACT_PROPERTIES
    : objectType === "deals" ? DEAL_PROPERTIES : TASK_PROPERTIES;
  for (const property of properties) path.searchParams.append("properties", property);
  if (objectType === "contacts") path.searchParams.append("associations", "companies");
  if (objectType === "deals") {
    path.searchParams.append("associations", "companies");
    path.searchParams.append("associations", "contacts");
  }
  if (objectType === "tasks") {
    path.searchParams.append("associations", "companies");
    path.searchParams.append("associations", "contacts");
    path.searchParams.append("associations", "deals");
  }
  if (after) path.searchParams.set("after", after);
  return `${path.pathname}${path.search}`;
}

async function registerHubSpotRecords(
  supabaseAdmin: any,
  userId: string,
  entityType: "company" | "contact" | "deal" | "activity",
  records: Array<{ id: string }>,
): Promise<{ idMap: Map<string, string>; newlyRegistered: number }> {
  const externalIds = [...new Set(records.map((record) => String(record.id)).filter(Boolean))];
  if (externalIds.length === 0) return { idMap: new Map<string, string>(), newlyRegistered: 0 };

  const readExisting = async () => {
    const { data, error } = await supabaseAdmin
      .from("pb_record_registry")
      .select("pb_id, external_record_id")
      .eq("source_system", "hubspot")
      .eq("entity_type", entityType)
      .in("external_record_id", externalIds);
    if (error) throw new Error(`Pinbirds ID lookup failed: ${error.message}`);
    return data || [];
  };

  let existing = await readExisting();
  const knownIds = new Set(existing.map((row: any) => String(row.external_record_id)));
  const newRows = externalIds
    .filter((externalId) => !knownIds.has(externalId))
    .map((externalId) => ({
      source_system: "hubspot",
      entity_type: entityType,
      external_record_id: externalId,
      created_by: userId,
    }));

  if (newRows.length > 0) {
    const { error } = await supabaseAdmin
      .from("pb_record_registry")
      .upsert(newRows, {
        onConflict: "source_system,entity_type,external_record_id",
        ignoreDuplicates: true,
      });
    if (error) throw new Error(`Pinbirds ID registration failed: ${error.message}`);
    existing = await readExisting();
  }

  return {
    idMap: new Map<string, string>(existing.map((row: any) => [String(row.external_record_id), String(row.pb_id)])),
    newlyRegistered: newRows.length,
  };
}

async function associateRecord(
  token: string,
  fromType: "contacts" | "deals" | "tasks",
  fromId: string,
  toType: "companies" | "contacts" | "deals",
  toId: string,
) {
  if (!fromId || !toId) return;
  await hubspotRequest(
    `/crm/v4/objects/${fromType}/${encodeURIComponent(fromId)}/associations/default/${toType}/${encodeURIComponent(toId)}`,
    token,
    { method: "PUT", body: JSON.stringify({}) },
  );
}

export default {
  fetch: withSupabase({ auth: "user" }, async (req, ctx) => {
    if (req.method !== "POST") return jsonResponse({ success: false, error: "Method not allowed." }, 405);
    const userId = ctx.userClaims?.id;
    if (!userId) return jsonResponse({ success: false, error: "Authentication required." }, 401);

    const { data: profile, error: profileError } = await ctx.supabase
      .from("pb_team_members")
      .select("user_id, role, is_active")
      .eq("user_id", userId)
      .maybeSingle();
    if (profileError || !profile || !profile.is_active) {
      return jsonResponse({ success: false, error: "An active Pinbirds team profile is required." }, 403);
    }
    const role = String(profile.role || "").toLowerCase();
    if (!new Set(["administrator", "sales"]).has(role)) {
      return jsonResponse({ success: false, error: "Your team role cannot access CRM synchronization." }, 403);
    }

    const token = Deno.env.get("HUBSPOT_SERVICE_KEY");
    if (!token) return jsonResponse({ success: false, error: "HUBSPOT_SERVICE_KEY is not configured." }, 500);

    let body: any;
    try { body = await req.json(); }
    catch { return jsonResponse({ success: false, error: "Request body must be valid JSON." }, 400); }

    const action = String(body?.action || "sync");
    const limit = Math.min(Math.max(Number(body?.limit) || 100, 1), 100);
    const after = body?.after ? String(body.after) : null;

    try {
      if (action === "properties") {
        const result = await hubspotRequest("/crm/v3/properties/companies", token);
        const properties = (result.results || []).filter((item: any) => PROPERTY_FILTER.test(item.name || ""));
        return jsonResponse({ success: true, action, requestedBy: userId, count: properties.length, properties });
      }

      if (action === "list" || action === "sync") {
        const result = await hubspotRequest(buildPagePath("companies", limit, after), token);
        if (action === "list") return jsonResponse({ success: true, action, requestedBy: userId, ...result });
        const registry = await registerHubSpotRecords(ctx.supabaseAdmin, userId, "company", result.results || []);
        const companies = (result.results || []).map((company: any) => ({ ...company, pb_id: registry.idMap.get(String(company.id)) || null }));
        return jsonResponse({ success: true, action, requestedBy: userId, hubspotCount: companies.length, mappedCount: companies.filter((company: any) => company.pb_id).length, newlyRegistered: registry.newlyRegistered, companies, paging: result.paging || null });
      }

      if (action === "syncContacts") {
        const result = await hubspotRequest(buildPagePath("contacts", limit, after), token);
        const registry = await registerHubSpotRecords(ctx.supabaseAdmin, userId, "contact", result.results || []);
        const contacts = (result.results || []).map((contact: any) => ({ ...contact, pb_id: registry.idMap.get(String(contact.id)) || null }));
        return jsonResponse({ success: true, action, requestedBy: userId, hubspotCount: contacts.length, mappedCount: contacts.filter((contact: any) => contact.pb_id).length, newlyRegistered: registry.newlyRegistered, contacts, paging: result.paging || null });
      }

      if (action === "createContact") {
        const incoming = body?.properties || {};
        const allowed = new Set(["firstname", "lastname", "email", "phone", "mobilephone", "jobtitle"]);
        const properties: Record<string, string> = {};
        for (const [key, value] of Object.entries(incoming)) {
          if (allowed.has(key) && value !== null && value !== undefined && String(value).trim()) properties[key] = String(value).trim();
        }
        if (!properties.firstname) return jsonResponse({ success: false, error: "First name is required." }, 400);
        const created = await hubspotRequest("/crm/v3/objects/contacts", token, { method: "POST", body: JSON.stringify({ properties }) });
        let associationWarning: string | null = null;
        const companyId = body?.companyId ? String(body.companyId) : "";
        if (companyId) {
          try { await associateRecord(token, "contacts", String(created.id), "companies", companyId); }
          catch (error) { associationWarning = error instanceof Error ? error.message : "Company association could not be created."; }
        }
        const registry = await registerHubSpotRecords(ctx.supabaseAdmin, userId, "contact", [created]);
        const contactPath = new URL(`/crm/v3/objects/contacts/${encodeURIComponent(String(created.id))}`, HUBSPOT_BASE_URL);
        for (const property of CONTACT_PROPERTIES) contactPath.searchParams.append("properties", property);
        contactPath.searchParams.append("associations", "companies");
        const fullContact = await hubspotRequest(`${contactPath.pathname}${contactPath.search}`, token);
        return jsonResponse({ success: true, action, requestedBy: userId, contact: { ...fullContact, pb_id: registry.idMap.get(String(created.id)) || null }, associationWarning }, 201);
      }

      if (action === "dealMetadata") {
        const result = await hubspotRequest("/crm/v3/pipelines/deals", token);
        return jsonResponse({ success: true, action, requestedBy: userId, pipelines: result.results || [] });
      }

      if (action === "syncDeals") {
        const result = await hubspotRequest(buildPagePath("deals", limit, after), token);
        const registry = await registerHubSpotRecords(ctx.supabaseAdmin, userId, "deal", result.results || []);
        const deals = (result.results || []).map((deal: any) => ({ ...deal, pb_id: registry.idMap.get(String(deal.id)) || null }));
        return jsonResponse({ success: true, action, requestedBy: userId, hubspotCount: deals.length, mappedCount: deals.filter((deal: any) => deal.pb_id).length, newlyRegistered: registry.newlyRegistered, deals, paging: result.paging || null });
      }

      if (action === "createDeal") {
        const incoming = body?.properties || {};
        const allowed = new Set(["dealname", "amount", "pipeline", "dealstage", "closedate", "description"]);
        const properties: Record<string, string> = {};
        for (const [key, value] of Object.entries(incoming)) {
          if (allowed.has(key) && value !== null && value !== undefined && String(value).trim()) properties[key] = String(value).trim();
        }
        if (!properties.dealname || !properties.amount || !properties.pipeline || !properties.dealstage) {
          return jsonResponse({ success: false, error: "Deal name, amount, pipeline and stage are required." }, 400);
        }
        const created = await hubspotRequest("/crm/v3/objects/deals", token, { method: "POST", body: JSON.stringify({ properties }) });
        const associationWarnings: string[] = [];
        const companyId = body?.companyId ? String(body.companyId) : "";
        if (companyId) {
          try { await associateRecord(token, "deals", String(created.id), "companies", companyId); }
          catch (error) { associationWarnings.push(error instanceof Error ? error.message : "Company association could not be created."); }
        }
        const contactId = body?.contactId ? String(body.contactId) : "";
        if (contactId) {
          try { await associateRecord(token, "deals", String(created.id), "contacts", contactId); }
          catch (error) { associationWarnings.push(error instanceof Error ? error.message : "Contact association could not be created."); }
        }
        const registry = await registerHubSpotRecords(ctx.supabaseAdmin, userId, "deal", [created]);
        const fullPath = new URL(`/crm/v3/objects/deals/${encodeURIComponent(String(created.id))}`, HUBSPOT_BASE_URL);
        for (const property of DEAL_PROPERTIES) fullPath.searchParams.append("properties", property);
        fullPath.searchParams.append("associations", "companies");
        fullPath.searchParams.append("associations", "contacts");
        const fullDeal = await hubspotRequest(`${fullPath.pathname}${fullPath.search}`, token);
        return jsonResponse({ success: true, action, requestedBy: userId, deal: { ...fullDeal, pb_id: registry.idMap.get(String(created.id)) || null }, associationWarnings }, 201);
      }

      if (action === "updateDealStage") {
        const hubspotId = body?.hubspotId ? String(body.hubspotId) : "";
        const stageId = body?.stageId ? String(body.stageId) : "";
        if (!hubspotId || !stageId) return jsonResponse({ success: false, error: "HubSpot deal ID and stage ID are required." }, 400);
        const properties: Record<string, string> = { dealstage: stageId };
        const updated = await hubspotRequest(`/crm/v3/objects/deals/${encodeURIComponent(hubspotId)}`, token, {
          method: "PATCH",
          body: JSON.stringify({ properties }),
        });
        return jsonResponse({ success: true, action, requestedBy: userId, deal: updated });
      }

      // HubSpot follow-up tasks (including call and email reminders).
      // HubSpot exposes task records through the CRM Tasks object API.
      if (action === "syncActivities") {
        const result = await hubspotRequest(buildPagePath("tasks", limit, after), token);
        const registry = await registerHubSpotRecords(ctx.supabaseAdmin, userId, "activity", result.results || []);
        const activities = (result.results || []).map((activity: any) => ({
          ...activity,
          pb_id: registry.idMap.get(String(activity.id)) || null,
        }));
        return jsonResponse({
          success: true,
          action,
          requestedBy: userId,
          hubspotCount: activities.length,
          mappedCount: activities.filter((activity: any) => activity.pb_id).length,
          newlyRegistered: registry.newlyRegistered,
          activities,
          paging: result.paging || null,
        });
      }

      if (action === "createActivity") {
        const incoming = body?.properties || {};
        const allowed = new Set([
          "hs_task_subject", "hs_task_body", "hs_task_type", "hs_task_status",
          "hs_task_priority", "hs_timestamp", "hubspot_owner_id",
        ]);
        const properties: Record<string, string> = {};
        for (const [key, value] of Object.entries(incoming)) {
          if (allowed.has(key) && value !== null && value !== undefined && String(value).trim()) {
            properties[key] = String(value).trim();
          }
        }
        if (!properties.hs_task_subject || !properties.hs_timestamp) {
          return jsonResponse({ success: false, error: "Activity subject and due date are required." }, 400);
        }
        properties.hs_task_type = properties.hs_task_type || "TODO";
        properties.hs_task_status = properties.hs_task_status || "NOT_STARTED";
        properties.hs_task_priority = properties.hs_task_priority || "MEDIUM";

        const created = await hubspotRequest("/crm/v3/objects/tasks", token, {
          method: "POST",
          body: JSON.stringify({ properties }),
        });

        const associationWarnings: string[] = [];
        const companyId = body?.companyId ? String(body.companyId) : "";
        const contactId = body?.contactId ? String(body.contactId) : "";
        if (companyId) {
          try { await associateRecord(token, "tasks", String(created.id), "companies", companyId); }
          catch (error) { associationWarnings.push(error instanceof Error ? error.message : "Company association could not be created."); }
        }
        if (contactId) {
          try { await associateRecord(token, "tasks", String(created.id), "contacts", contactId); }
          catch (error) { associationWarnings.push(error instanceof Error ? error.message : "Contact association could not be created."); }
        }

        const registry = await registerHubSpotRecords(ctx.supabaseAdmin, userId, "activity", [created]);
        const taskPath = new URL(`/crm/v3/objects/tasks/${encodeURIComponent(String(created.id))}`, HUBSPOT_BASE_URL);
        for (const property of TASK_PROPERTIES) taskPath.searchParams.append("properties", property);
        taskPath.searchParams.append("associations", "companies");
        taskPath.searchParams.append("associations", "contacts");
        const fullActivity = await hubspotRequest(`${taskPath.pathname}${taskPath.search}`, token);
        return jsonResponse({
          success: true,
          action,
          requestedBy: userId,
          activity: {
            ...fullActivity,
            pb_id: registry.idMap.get(String(created.id)) || null,
          },
          associationWarnings,
        }, 201);
      }

      if (action === "updateActivityStatus") {
        const hubspotId = body?.hubspotId ? String(body.hubspotId) : "";
        const status = body?.status ? String(body.status).toUpperCase() : "";
        const allowedStatuses = new Set(["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "WAITING", "DEFERRED"]);
        if (!hubspotId || !allowedStatuses.has(status)) {
          return jsonResponse({ success: false, error: "A valid HubSpot task ID and status are required." }, 400);
        }
        const updated = await hubspotRequest(`/crm/v3/objects/tasks/${encodeURIComponent(hubspotId)}`, token, {
          method: "PATCH",
          body: JSON.stringify({ properties: { hs_task_status: status } }),
        });
        return jsonResponse({ success: true, action, requestedBy: userId, activity: updated });
      }

      // ------------------------------------------------------------------
      // SOCIAL INTELLIGENCE — Supabase persistence + optional Meta Business
      // Discovery. Meta credentials remain server-side Edge Function secrets.
      // ------------------------------------------------------------------
      if (action === "socialList") {
        const { data, error } = await ctx.supabaseAdmin
          .from("pb_social_accounts")
          .select("*")
          .order("updated_at", { ascending: false });
        if (error) throw new Error(`Social profile load failed: ${error.message}`);
        return jsonResponse({ success: true, action, profiles: data || [] });
      }

      if (action === "socialUpsert") {
        const allowedPlatforms = new Set(["Instagram", "Facebook", "YouTube", "LinkedIn"]);
        const platform = String(body?.platform || "Instagram");
        const username = String(body?.username || "").trim().replace(/^@+/, "");
        const companyHubSpotId = String(body?.companyHubSpotId || "").trim();
        if (!allowedPlatforms.has(platform) || !username || !companyHubSpotId) {
          return jsonResponse({ success: false, error: "Choose a company, platform and valid username." }, 400);
        }
        const hubspotCompany = await hubspotRequest(`/crm/v3/objects/companies/${encodeURIComponent(companyHubSpotId)}?properties=name`, token);
        const verifiedCompanyName = String(hubspotCompany?.properties?.name || body?.companyName || "").trim();
        if (!verifiedCompanyName) return jsonResponse({ success: false, error: "The selected HubSpot company has no name." }, 400);
        const row = {
          company_hubspot_id: companyHubSpotId,
          company_pb_id: String(body?.companyPbId || "") || null,
          company_name: verifiedCompanyName,
          platform,
          username,
          profile_url: String(body?.profileUrl || (platform === "Instagram" ? `https://www.instagram.com/${username}/` : "")),
          source: "manual",
          sync_status: "manual",
          created_by: userId,
          sync_error: null,
          updated_at: new Date().toISOString(),
        };
        const { data, error } = await ctx.supabaseAdmin
          .from("pb_social_accounts")
          .upsert(row, { onConflict: "platform,username" })
          .select("*")
          .single();
        if (error) throw new Error(`Social profile save failed: ${error.message}`);
        return jsonResponse({ success: true, action, profile: data }, 201);
      }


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

      if (action === "socialDelete") {
        const profileId = String(body?.profileId || "");
        if (!profileId) return jsonResponse({ success: false, error: "Profile ID is required." }, 400);
        const { error } = await ctx.supabaseAdmin.from("pb_social_accounts").delete().eq("id", profileId);
        if (error) throw new Error(`Social profile delete failed: ${error.message}`);
        return jsonResponse({ success: true, action, profileId });
      }

      if (action === "socialSyncInstagram") {
        const igUserId = Deno.env.get("META_IG_USER_ID");
        const accessToken = Deno.env.get("META_IG_ACCESS_TOKEN");
        const apiVersion = Deno.env.get("META_GRAPH_API_VERSION") || "v27.0";
        if (!igUserId || !accessToken) {
          return jsonResponse({
            success: false,
            code: "META_NOT_CONFIGURED",
            error: "Meta Instagram Business Discovery is not configured. Add META_IG_USER_ID and META_IG_ACCESS_TOKEN as Supabase Edge Function secrets after connecting a professional Instagram account to your Meta app.",
          });
        }
        const profileId = String(body?.profileId || "");
        const targetUsername = String(body?.username || "").trim().replace(/^@+/, "");
        if (!/^[A-Za-z0-9._]{1,30}$/.test(targetUsername)) {
          return jsonResponse({ success: false, error: "Enter a valid Instagram username (letters, numbers, periods or underscores; up to 30 characters)." }, 400);
        }

        // Request post-level likes/comments first. If Meta withholds those fields
        // for the connected app/account, retry profile and media basics so follower
        // and media counts can still be refreshed without inventing engagement.
        const fieldSets = [
          `business_discovery.username(${targetUsername}){username,name,biography,website,followers_count,follows_count,media_count,profile_picture_url,media.limit(10){id,caption,media_type,timestamp,permalink,like_count,comments_count}}`,
          `business_discovery.username(${targetUsername}){username,name,biography,website,followers_count,follows_count,media_count,profile_picture_url,media.limit(10){id,caption,media_type,timestamp,permalink}}`,
        ];
        let metaPayload: any = {};
        let metaStatus = 0;
        for (const fields of fieldSets) {
          const metaUrl = new URL(`https://graph.facebook.com/${apiVersion}/${encodeURIComponent(igUserId)}`);
          metaUrl.searchParams.set("fields", fields);
          metaUrl.searchParams.set("access_token", accessToken);
          const metaResponse = await fetch(metaUrl.toString());
          const metaRaw = await metaResponse.text();
          metaStatus = metaResponse.status;
          try { metaPayload = metaRaw ? JSON.parse(metaRaw) : {}; }
          catch { metaPayload = { error: { message: metaRaw } }; }
          if (metaResponse.ok && !metaPayload?.error) break;
        }
        if (metaStatus < 200 || metaStatus >= 300 || metaPayload?.error) {
          const metaMessage = metaPayload?.error?.message || `Meta API returned ${metaStatus}.`;
          const { error: saveError } = await ctx.supabaseAdmin
            .from("pb_social_accounts")
            .update({ sync_status: "error", sync_error: metaMessage, updated_at: new Date().toISOString() })
            .eq("id", profileId);
          if (saveError) console.error("Could not save Meta sync error:", saveError.message);
          throw new Error(`Instagram Business Discovery failed: ${metaMessage}`);
        }
        const discovered = metaPayload?.business_discovery;
        if (!discovered?.username) {
          throw new Error("Meta did not return this profile. Business Discovery supports eligible public Instagram professional accounts, not personal/private accounts.");
        }
        const media = Array.isArray(discovered?.media?.data) ? discovered.media.data : [];
        const followers = Number(discovered.followers_count || 0);
        const mediaWithEngagement = media.filter((item: any) => Number.isFinite(Number(item.like_count)) || Number.isFinite(Number(item.comments_count)));
        const engagementRate = followers > 0 && mediaWithEngagement.length > 0
          ? mediaWithEngagement.reduce((sum: number, item: any) => sum + Number(item.like_count || 0) + Number(item.comments_count || 0), 0) / mediaWithEngagement.length / followers * 100
          : null;
        const latestPost = media.find((item: any) => item.timestamp)?.timestamp || null;
        const patch = {
          username: discovered.username,
          profile_url: `https://www.instagram.com/${discovered.username}/`,
          biography: discovered.biography || null,
          website: discovered.website || null,
          followers_count: followers,
          following_count: Number(discovered.follows_count || 0),
          media_count: Number(discovered.media_count || 0),
          average_engagement_rate: engagementRate,
          last_post_at: latestPost,
          latest_media: media,
          source: "meta_business_discovery",
          sync_status: "connected",
          sync_error: null,
          last_synced_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };
        let saved: any;
        if (profileId) {
          const { data, error } = await ctx.supabaseAdmin.from("pb_social_accounts").update(patch).eq("id", profileId).select("*").single();
          if (error) throw new Error(`Could not save Instagram metrics: ${error.message}`);
          saved = data;
        } else {
          const { data, error } = await ctx.supabaseAdmin.from("pb_social_accounts").upsert({ ...patch, platform: "Instagram", company_hubspot_id: String(body?.companyHubSpotId || ""), company_pb_id: String(body?.companyPbId || "") || null, company_name: String(body?.companyName || "Unknown company") }, { onConflict: "platform,username" }).select("*").single();
          if (error) throw new Error(`Could not save Instagram metrics: ${error.message}`);
          saved = data;
        }
        const { error: historyError } = await ctx.supabaseAdmin.from("pb_social_metric_snapshots").insert({
          social_account_id: saved.id,
          followers_count: followers,
          following_count: Number(discovered.follows_count || 0),
          media_count: Number(discovered.media_count || 0),
          engagement_rate: engagementRate,
          captured_at: new Date().toISOString(),
        });
        if (historyError) console.error("Could not save social metric history:", historyError.message);
        return jsonResponse({ success: true, action, profile: saved, recentMedia: media, engagementAvailable: engagementRate !== null });
      }

      // ------------------------------------------------------------------
      // CLIENT ACCOUNTS — contracts/retainers/payment tracking are Pinbirds
      // operational metadata; HubSpot remains the company/contact/deal CRM.
      // ------------------------------------------------------------------
      if (action === "clientList") {
        const { data, error } = await ctx.supabaseAdmin
          .from("pb_client_accounts")
          .select("*")
          .order("updated_at", { ascending: false });
        if (error) throw new Error(`Client register load failed: ${error.message}`);
        return jsonResponse({ success: true, action, clients: data || [] });
      }

      if (action === "clientUpsert") {
        const companyHubSpotId = String(body?.companyHubSpotId || "").trim();
        const companyName = String(body?.companyName || "").trim();
        if (!companyHubSpotId) return jsonResponse({ success: false, error: "A HubSpot company is required." }, 400);
        const hubspotCompany = await hubspotRequest(`/crm/v3/objects/companies/${encodeURIComponent(companyHubSpotId)}?properties=name`, token);
        const verifiedCompanyName = String(hubspotCompany?.properties?.name || companyName || "").trim();
        if (!verifiedCompanyName) return jsonResponse({ success: false, error: "The selected HubSpot company has no name." }, 400);
        const allowedStatuses = new Set(["Onboarding", "Active", "Paused", "Completed", "Former"]);
        const allowedPayments = new Set(["Not set", "Pending", "Paid", "Overdue", "Part-paid"]);
        const status = String(body?.status || "Onboarding");
        const paymentStatus = String(body?.paymentStatus || "Not set");
        if (!allowedStatuses.has(status) || !allowedPayments.has(paymentStatus)) return jsonResponse({ success: false, error: "Invalid client or payment status." }, 400);
        const services = Array.isArray(body?.services) ? body.services.map((item: any) => String(item).trim()).filter(Boolean).slice(0, 100) : [];
        const row = {
          hubspot_company_id: companyHubSpotId,
          company_pb_id: String(body?.companyPbId || "") || null,
          company_name: verifiedCompanyName,
          status,
          services,
          monthly_retainer: Math.max(0, Number(body?.monthlyRetainer) || 0),
          one_time_fee: Math.max(0, Number(body?.oneTimeFee) || 0),
          contract_start: body?.contractStart || null,
          contract_end: body?.contractEnd || null,
          renewal_date: body?.renewalDate || null,
          payment_status: paymentStatus,
          account_manager: String(body?.accountManager || "").trim() || null,
          notes: String(body?.notes || "").trim() || null,
          updated_by: userId,
          updated_at: new Date().toISOString(),
        };
        const { data, error } = await ctx.supabaseAdmin.from("pb_client_accounts").upsert(row, { onConflict: "hubspot_company_id" }).select("*").single();
        if (error) throw new Error(`Client account save failed: ${error.message}`);
        return jsonResponse({ success: true, action, client: data });
      }

      // ------------------------------------------------------------------
      // TEAM DIRECTORY — only enrich existing authenticated team members.
      // Authentication and role permissions continue to come from pb_team_members.
      // ------------------------------------------------------------------
      if (action === "teamList") {
        const { data: memberships, error: memberError } = await ctx.supabaseAdmin
          .from("pb_team_members")
          .select("user_id, role, department, is_active")
          .order("department", { ascending: true });
        if (memberError) throw new Error(`Team membership load failed: ${memberError.message}`);
        const ids = (memberships || []).map((item: any) => item.user_id).filter(Boolean);
        let directory: any[] = [];
        if (ids.length) {
          const { data, error } = await ctx.supabaseAdmin.from("pb_team_directory").select("*").in("user_id", ids);
          if (error) throw new Error(`Team directory load failed: ${error.message}`);
          directory = data || [];
        }
        const directoryById = new Map(directory.map((item: any) => [String(item.user_id), item]));
        const members = await Promise.all((memberships || []).map(async (membership: any) => {
          const directoryRecord = directoryById.get(String(membership.user_id)) || {};
          let user: any = null;
          try {
            const result = await ctx.supabaseAdmin.auth.admin.getUserById(String(membership.user_id));
            user = result?.data?.user || null;
          } catch (error) {
            console.warn("Could not load team user metadata:", error);
          }
          return {
            userId: membership.user_id,
            email: user?.email || "",
            name: directoryRecord.full_name || user?.user_metadata?.full_name || user?.email || "Team member",
            designation: directoryRecord.designation || "Not set",
            department: directoryRecord.department || membership.department || "Unassigned",
            accessRole: membership.role || "member",
            active: Boolean(membership.is_active),
            responsibilities: directoryRecord.responsibilities || [],
          };
        }));
        return jsonResponse({ success: true, action, members });
      }

      if (action === "teamUpsert") {
        if (role !== "administrator") {
          return jsonResponse({ success: false, error: "Only administrators can edit team directory profiles." }, 403);
        }
        const targetUserId = String(body?.userId || "");
        if (!targetUserId) return jsonResponse({ success: false, error: "Existing team member user ID is required." }, 400);
        const { data: membership, error: membershipError } = await ctx.supabaseAdmin
          .from("pb_team_members")
          .select("user_id")
          .eq("user_id", targetUserId)
          .maybeSingle();
        if (membershipError || !membership) return jsonResponse({ success: false, error: "Only an existing authenticated Pinbirds team member can be edited here." }, 404);
        const responsibilities = Array.isArray(body?.responsibilities) ? body.responsibilities.map((item: any) => String(item).trim()).filter(Boolean).slice(0, 30) : [];
        const row = {
          user_id: targetUserId,
          full_name: String(body?.name || "").trim() || null,
          designation: String(body?.designation || "").trim() || null,
          department: String(body?.department || "").trim() || null,
          responsibilities,
          updated_by: userId,
          updated_at: new Date().toISOString(),
        };
        const { data, error } = await ctx.supabaseAdmin.from("pb_team_directory").upsert(row, { onConflict: "user_id" }).select("*").single();
        if (error) throw new Error(`Team directory save failed: ${error.message}`);
        return jsonResponse({ success: true, action, member: data });
      }

      // Service selections update the existing HubSpot company property.
      if (action === "updateCompanyServices") {
        const companyId = String(body?.hubspotId || "");
        const services = Array.isArray(body?.services) ? body.services.map((item: any) => String(item).trim()).filter(Boolean) : [];
        if (!companyId) return jsonResponse({ success: false, error: "HubSpot company ID is required." }, 400);
        const updated = await hubspotRequest(`/crm/v3/objects/companies/${encodeURIComponent(companyId)}`, token, {
          method: "PATCH",
          body: JSON.stringify({ properties: { services_interested: services.join(";") } }),
        });
        return jsonResponse({ success: true, action, company: updated, services });
      }

      return jsonResponse({ success: false, error: `Unsupported action: ${action}` }, 400);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected HubSpot integration error.";
      console.error("hubspot-companies function error:", message);
      return jsonResponse({ success: false, error: message }, 500);
    }
  }),
};
