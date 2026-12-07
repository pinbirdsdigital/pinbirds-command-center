from pathlib import Path
import shutil
import sys

ROOT = Path.cwd()
APP_PATH = ROOT / "src" / "App.jsx"
FUNCTION_PATH = ROOT / "supabase" / "functions" / "hubspot-companies" / "index.ts"
MIGRATION_SOURCE = Path(__file__).with_name("202612070001_social_platform_metrics.sql")
MIGRATION_TARGET = ROOT / "supabase" / "migrations" / "202612070001_social_platform_metrics.sql"

NEW_COMPONENT = r"""function SocialIntelligence() {
  const [companies, setCompanies] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [platform, setPlatform] = useState("All");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ companyHubSpotId: "", platform: "Instagram", username: "", profileUrl: "" });

  async function load() {
    setLoading(true); setError("");
    try {
      const [companyResult, socialResult] = await Promise.all([syncHubSpotCompanies(), callCommandCenter("socialList")]);
      setCompanies(companyResult.companies || []); setProfiles(socialResult.profiles || []);
      setForm((current) => ({ ...current, companyHubSpotId: current.companyHubSpotId || companyResult.companies[0]?.hubspotId || "" }));
    } catch (err) { setError(err.message || "Social Intelligence could not load."); }
    finally { setLoading(false); }
  }
  useEffect(() => { Promise.resolve().then(() => load()); }, []);
  const visible = profiles.filter((profile) => `${profile.company_name} ${profile.username} ${profile.platform}`.toLowerCase().includes(search.toLowerCase()) && (platform === "All" || profile.platform === platform));

  async function saveProfile(event) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const company = companies.find((item) => item.hubspotId === form.companyHubSpotId);
      if (!company) throw new Error("Select a HubSpot company.");
      await callCommandCenter("socialUpsert", { ...form, companyName: company.name, companyPbId: company.pbId });
      setMessage("Social profile saved to Supabase."); setShowForm(false);
      setForm({ companyHubSpotId: company.hubspotId, platform: "Instagram", username: "", profileUrl: "" });
      await load();
    } catch (err) { setError(err.message || "Could not save profile."); }
    finally { setSaving(false); }
  }

  async function syncProfile(profile) {
    const actionByPlatform = {
      Instagram: "socialSyncInstagram",
      Facebook: "socialSyncFacebook",
      YouTube: "socialSyncYouTube",
    };
    const action = actionByPlatform[profile.platform];
    if (!action) return;
    setSaving(true); setError(""); setMessage("");
    try {
      await callCommandCenter(action, { profileId: profile.id, username: profile.username, profileUrl: profile.profile_url });
      const label = profile.platform === "YouTube" ? "YouTube channel metrics" : `${profile.platform} metrics`;
      setMessage(`${label} refreshed for @${profile.username}.`);
      await load();
    } catch (err) { setError(err.message || `${profile.platform} sync failed.`); }
    finally { setSaving(false); }
  }

  async function deleteProfile(profile) {
    if (!window.confirm(`Remove @${profile.username} from Social Intelligence?`)) return;
    setSaving(true); setError("");
    try { await callCommandCenter("socialDelete", { profileId: profile.id }); await load(); setMessage("Social profile removed."); }
    catch (err) { setError(err.message || "Could not remove profile."); }
    finally { setSaving(false); }
  }

  const count = (value) => value == null || !Number.isFinite(Number(value)) ? "—" : Number(value).toLocaleString("en-IN");
  const syncable = (item) => ["Instagram", "Facebook", "YouTube"].includes(item.platform);

  return <div className="page-content social-page">
    <div className="page-heading"><div><div className="eyebrow">SECTION 05 / DIGITAL RESEARCH</div><h1>Social Intelligence<span>.</span></h1><p>Cross-platform public metrics and client performance snapshots.</p></div><div className="heading-actions"><button className="button-secondary" onClick={() => load()} disabled={loading || saving}>Refresh</button><button className="button-primary" onClick={() => setShowForm(true)}><Plus size={15}/> Add profile</button></div></div>
    <div className="social-summary">
      <div className="business-summary-card"><span>TOTAL PROFILES</span><strong>{profiles.length}</strong></div>
      <div className="business-summary-card"><span>INSTAGRAM</span><strong>{profiles.filter((item) => item.platform === "Instagram").length}</strong></div>
      <div className="business-summary-card"><span>FACEBOOK</span><strong>{profiles.filter((item) => item.platform === "Facebook").length}</strong></div>
      <div className="business-summary-card"><span>YOUTUBE</span><strong>{profiles.filter((item) => item.platform === "YouTube").length}</strong></div>
    </div>
    {error && <div className="integration-alert" role="alert">{error}</div>}
    {message && <div className="integration-success" role="status">{message}</div>}
    <section className="panel">
      <div className="cc-toolbar"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company or username…"/><select value={platform} onChange={(event) => setPlatform(event.target.value)}><option>All</option><option>Instagram</option><option>Facebook</option><option>YouTube</option><option>LinkedIn</option></select></div>
      <div className="business-result-count">Showing {visible.length} of {profiles.length} saved social profiles <span>SUPABASE RECORDS</span></div>
      <div className="table-scroll"><table className="cc-table"><thead><tr><th>BUSINESS</th><th>PLATFORM / USERNAME</th><th>FOLLOWERS / SUBSCRIBERS</th><th>TOTAL VIEWS</th><th>FOLLOWING</th><th>POSTS / VIDEOS</th><th>ENGAGEMENT</th><th>SYNC STATUS</th><th>ACTION</th></tr></thead><tbody>
        {visible.map((profile) => <tr key={profile.id}>
          <td><strong>{profile.company_name}</strong><small>{profile.company_pb_id || profile.company_hubspot_id}</small></td>
          <td>{profile.platform}<small>@{profile.username}</small></td>
          <td>{count(profile.followers_count)}</td>
          <td>{profile.platform === "YouTube" ? count(profile.total_views) : "—"}</td>
          <td>{profile.platform === "Instagram" ? count(profile.following_count) : "—"}</td>
          <td>{count(profile.media_count)}</td>
          <td>{profile.average_engagement_rate == null ? "—" : `${Number(profile.average_engagement_rate).toFixed(2)}%`}</td>
          <td><span className="status">{profile.sync_status || "Manual"}</span>{profile.sync_error && <small title={profile.sync_error}>Sync error</small>}</td>
          <td><div className="cc-actions">{syncable(profile) && <button className="view-business-button" disabled={saving} onClick={() => syncProfile(profile)}>Sync</button>}<button className="view-business-button" disabled={saving} onClick={() => deleteProfile(profile)}>Remove</button></div></td>
        </tr>)}
        {!loading && visible.length === 0 && <tr><td colSpan="9"><div className="empty-message">No social profiles saved yet. Add one to begin tracking.</div></td></tr>}
      </tbody></table></div>
      {loading && <p className="empty-message">Loading saved profiles…</p>}
    </section>
    <p className="small-disclaimer">Instagram metrics use the existing Meta Business Discovery connection. YouTube subscriber and lifetime view totals are public channel statistics from YouTube Data API; subscriber counts may be rounded by YouTube. YouTube watch time and audience-retention reports require the channel owner to authorise YouTube Analytics access, and retention is reported per video. The standard YouTube Analytics API does not expose the Studio returning-viewers metric. Facebook follower counts require Page access or approved Meta public Page metadata access; Page Insights may require a Page-admin connection. Private analytics for third-party accounts cannot be retrieved without the account owner's authorisation.</p>
    {showForm && <div className="business-modal-backdrop"><div className="business-modal"><div className="panel-heading"><div><span className="eyebrow">NEW SOCIAL PROFILE</span><h2>Add account</h2></div><button className="modal-close" onClick={() => setShowForm(false)}>×</button></div><form onSubmit={saveProfile}><div className="business-form-grid"><label className="full-width-field">HubSpot company<select value={form.companyHubSpotId} onChange={(event) => setForm({ ...form, companyHubSpotId: event.target.value })} required><option value="">Select company</option>{companies.map((company) => <option key={company.hubspotId} value={company.hubspotId}>{company.name}</option>)}</select></label><label>Platform<select value={form.platform} onChange={(event) => setForm({ ...form, platform: event.target.value })}><option>Instagram</option><option>Facebook</option><option>YouTube</option><option>LinkedIn</option></select></label><label>Username / handle *<input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value.replace(/^@/, "") })} placeholder="brandhandle" required/></label><label className="full-width-field">Profile URL<input value={form.profileUrl} onChange={(event) => setForm({ ...form, profileUrl: event.target.value })} placeholder="Paste the full social profile URL"/></label></div><div className="business-form-actions"><button type="button" className="button-secondary" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="button-primary" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button></div></form></div></div>}
  </div>;
}
"""

SOCIAL_SYNC_ACTIONS = r"""      if (action === "socialSyncYouTube") {
        const apiKey = Deno.env.get("YOUTUBE_API_KEY");
        if (!apiKey) return jsonResponse({ success: false, code: "YOUTUBE_NOT_CONFIGURED", error: "YouTube public metrics are not configured. Add YOUTUBE_API_KEY to Supabase Edge Function Secrets after enabling YouTube Data API v3 in Google Cloud." }, 400);
        const profileId = String(body?.profileId || "");
        if (!profileId) return jsonResponse({ success: false, error: "Social profile ID is required." }, 400);
        const { data: profile, error: profileError } = await ctx.supabaseAdmin.from("pb_social_accounts").select("*").eq("id", profileId).maybeSingle();
        if (profileError || !profile || profile.platform !== "YouTube") return jsonResponse({ success: false, error: "YouTube profile was not found." }, 404);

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
        } catch (_) { /* Use the saved username as a handle. */ }
        if (!channelId && !legacyUsername && /^UC[A-Za-z0-9_-]{20,}$/.test(handle)) channelId = handle;
        if (!channelId && !legacyUsername && !handle) return jsonResponse({ success: false, error: "Enter a YouTube channel handle, channel ID or channel URL." }, 400);

        const youtubeUrl = new URL("https://www.googleapis.com/youtube/v3/channels");
        youtubeUrl.searchParams.set("part", "snippet,statistics");
        youtubeUrl.searchParams.set("key", apiKey);
        if (channelId) youtubeUrl.searchParams.set("id", channelId);
        else if (legacyUsername) youtubeUrl.searchParams.set("forUsername", legacyUsername);
        else youtubeUrl.searchParams.set("forHandle", handle);
        const youtubeResponse = await fetch(youtubeUrl.toString());
        const youtubeRaw = await youtubeResponse.text();
        let youtubePayload: any = {};
        try { youtubePayload = youtubeRaw ? JSON.parse(youtubeRaw) : {}; } catch { youtubePayload = { error: { message: youtubeRaw } }; }
        if (!youtubeResponse.ok || youtubePayload?.error) {
          const detail = youtubePayload?.error?.message || `YouTube API returned ${youtubeResponse.status}.`;
          throw new Error(`YouTube channel lookup failed: ${detail}`);
        }
        const channel = youtubePayload?.items?.[0];
        if (!channel) throw new Error("YouTube did not return a matching public channel. Check the saved handle or URL.");
        const stats = channel.statistics || {};
        const asCount = (value: any) => {
          const parsed = Number(value);
          return value === undefined || value === null || !Number.isFinite(parsed) ? null : Math.round(parsed);
        };
        const subscribers = stats.hiddenSubscriberCount ? null : asCount(stats.subscriberCount);
        const totalViews = asCount(stats.viewCount);
        const videoCount = asCount(stats.videoCount);
        const syncedAt = new Date().toISOString();
        const patch = {
          youtube_channel_id: String(channel.id),
          followers_count: subscribers,
          following_count: null,
          media_count: videoCount,
          total_views: totalViews,
          source: "youtube_data_api",
          sync_status: "connected",
          sync_error: null,
          last_synced_at: syncedAt,
          platform_data_updated_at: syncedAt,
        };
        const { data: saved, error: saveError } = await ctx.supabaseAdmin.from("pb_social_accounts").update(patch).eq("id", profileId).select("*").single();
        if (saveError) throw new Error(`Could not save YouTube metrics: ${saveError.message}`);
        const { error: snapshotError } = await ctx.supabaseAdmin.from("pb_social_metric_snapshots").insert({ social_account_id: profileId, followers_count: subscribers, media_count: videoCount, total_views: totalViews, captured_at: syncedAt });
        if (snapshotError) console.error("Could not save YouTube metric history:", snapshotError.message);
        return jsonResponse({ success: true, action, profile: saved, channel: { id: channel.id, title: channel.snippet?.title || "", subscribers, totalViews, videoCount } });
      }

      if (action === "socialSyncFacebook") {
        const accessToken = Deno.env.get("META_PAGE_ACCESS_TOKEN") || Deno.env.get("META_IG_ACCESS_TOKEN");
        if (!accessToken) return jsonResponse({ success: false, code: "META_PAGE_NOT_CONFIGURED", error: "Facebook Page metrics are not configured. Add a valid META_PAGE_ACCESS_TOKEN to Supabase Edge Function Secrets, or use an existing Meta token with the required Page permissions." }, 400);
        const profileId = String(body?.profileId || "");
        if (!profileId) return jsonResponse({ success: false, error: "Social profile ID is required." }, 400);
        const { data: profile, error: profileError } = await ctx.supabaseAdmin.from("pb_social_accounts").select("*").eq("id", profileId).maybeSingle();
        if (profileError || !profile || profile.platform !== "Facebook") return jsonResponse({ success: false, error: "Facebook profile was not found." }, 404);

        let pageIdentifier = String(profile.username || "").trim().replace(/^@+/, "");
        const rawUrl = String(profile.profile_url || body?.profileUrl || "").trim();
        try {
          if (rawUrl) {
            const parsed = new URL(rawUrl);
            const profileIdFromUrl = parsed.searchParams.get("id");
            const parts = parsed.pathname.split("/").filter(Boolean);
            if (profileIdFromUrl) pageIdentifier = profileIdFromUrl;
            else if (parts.length) pageIdentifier = parts[parts.length - 1].replace(/^@+/, "");
          }
        } catch (_) { /* Use the saved username as the Page identifier. */ }
        if (!pageIdentifier) return jsonResponse({ success: false, error: "Enter a Facebook Page username, Page ID or full Page URL." }, 400);

        const apiVersion = Deno.env.get("META_GRAPH_API_VERSION") || "v27.0";
        const pageUrl = new URL(`https://graph.facebook.com/${apiVersion}/${encodeURIComponent(pageIdentifier)}`);
        pageUrl.searchParams.set("fields", "id,name,fan_count,link");
        pageUrl.searchParams.set("access_token", accessToken);
        const pageResponse = await fetch(pageUrl.toString());
        const pageRaw = await pageResponse.text();
        let pagePayload: any = {};
        try { pagePayload = pageRaw ? JSON.parse(pageRaw) : {}; } catch { pagePayload = { error: { message: pageRaw } }; }
        if (!pageResponse.ok || pagePayload?.error) {
          const detail = pagePayload?.error?.message || `Meta Graph API returned ${pageResponse.status}.`;
          throw new Error(`Facebook Page lookup failed: ${detail}`);
        }
        const asCount = (value: any) => {
          const parsed = Number(value);
          return value === undefined || value === null || !Number.isFinite(parsed) ? null : Math.round(parsed);
        };

        // Prefer the Page Insights follower metric when the token can read it.
        // Fall back to fan_count; on New Page Experience Pages this field maps to followers.
        let pageFollowers: number | null = null;
        try {
          const insightsUrl = new URL(`https://graph.facebook.com/${apiVersion}/${encodeURIComponent(String(pagePayload.id))}/insights`);
          insightsUrl.searchParams.set("metric", "page_follows");
          insightsUrl.searchParams.set("period", "day");
          insightsUrl.searchParams.set("access_token", accessToken);
          const insightsResponse = await fetch(insightsUrl.toString());
          const insightsRaw = await insightsResponse.text();
          const insightsPayload = insightsRaw ? JSON.parse(insightsRaw) : {};
          if (insightsResponse.ok && !insightsPayload?.error) {
            const followerMetric = (insightsPayload.data || []).find((item: any) => item.name === "page_follows");
            const values = followerMetric?.values || [];
            if (values.length) pageFollowers = asCount(values[values.length - 1]?.value);
          }
        } catch (insightsError) {
          console.warn("Facebook Page Insights follower metric unavailable; using Page fan_count:", insightsError);
        }
        if (pageFollowers === null) pageFollowers = asCount(pagePayload.fan_count);
        const syncedAt = new Date().toISOString();
        const patch = {
          followers_count: pageFollowers,
          source: "meta_page_graph_api",
          sync_status: pageFollowers === null ? "partial" : "connected",
          sync_error: pageFollowers === null ? "The Page resolved, but Meta did not return follower data. Check Page permissions and public metadata access." : null,
          last_synced_at: syncedAt,
          platform_data_updated_at: syncedAt,
        };
        const { data: saved, error: saveError } = await ctx.supabaseAdmin.from("pb_social_accounts").update(patch).eq("id", profileId).select("*").single();
        if (saveError) throw new Error(`Could not save Facebook metrics: ${saveError.message}`);
        const { error: snapshotError } = await ctx.supabaseAdmin.from("pb_social_metric_snapshots").insert({ social_account_id: profileId, followers_count: pageFollowers, captured_at: syncedAt });
        if (snapshotError) console.error("Could not save Facebook metric history:", snapshotError.message);
        return jsonResponse({ success: true, action, profile: saved, page: { id: pagePayload.id, name: pagePayload.name || "", followers: pageFollowers, fanCountFallback: pageFollowers !== null && pageFollowers === asCount(pagePayload.fan_count) } });
      }

"""


def backup(path: Path):
    backup_path = path.with_name(path.name + ".before-social-public-metrics.bak")
    if not backup_path.exists():
        shutil.copy2(path, backup_path)


def main():
    for needed in (APP_PATH, FUNCTION_PATH, MIGRATION_SOURCE):
        if not needed.exists():
            print(f"ERROR: Required file not found: {needed}")
            print("Run this script from the root of your pinbirds-command-center repository, after extracting the complete ZIP.")
            sys.exit(1)

    app = APP_PATH.read_text(encoding="utf-8")
    start_marker = "function SocialIntelligence() {"
    end_marker = "\nconst industryCatalog = ["
    start = app.find(start_marker)
    end = app.find(end_marker, start + len(start_marker))
    if start < 0 or end < 0:
        print("ERROR: Could not locate the expected SocialIntelligence component boundaries. No files were changed.")
        sys.exit(1)

    function_source = FUNCTION_PATH.read_text(encoding="utf-8")
    action_marker = '      if (action === "socialDelete") {'
    if action_marker not in function_source:
        print("ERROR: Could not locate the socialDelete action marker. No files were changed.")
        sys.exit(1)
    if 'action === "socialSyncYouTube"' in function_source or 'action === "socialSyncFacebook"' in function_source:
        print("The Facebook/YouTube sync actions already exist in the Edge Function. Refusing to insert duplicates.")
        sys.exit(1)

    backup(APP_PATH)
    backup(FUNCTION_PATH)
    APP_PATH.write_text(app[:start] + NEW_COMPONENT + app[end:], encoding="utf-8")
    FUNCTION_PATH.write_text(function_source.replace(action_marker, SOCIAL_SYNC_ACTIONS + action_marker, 1), encoding="utf-8")

    MIGRATION_TARGET.parent.mkdir(parents=True, exist_ok=True)
    if MIGRATION_TARGET.exists():
        print(f"Migration already exists; leaving it unchanged: {MIGRATION_TARGET}")
    else:
        shutil.copy2(MIGRATION_SOURCE, MIGRATION_TARGET)

    print("Social Intelligence public-metrics update applied.")
    print("Updated: src/App.jsx")
    print("Updated: supabase/functions/hubspot-companies/index.ts")
    print(f"Added:   {MIGRATION_TARGET.relative_to(ROOT)}")
    print("Backups: *.before-social-public-metrics.bak")
    print("Next: run the SQL migration in Supabase, set YOUTUBE_API_KEY and META_PAGE_ACCESS_TOKEN secrets, deploy the Edge Function, then npm run build.")

if __name__ == "__main__":
    main()
