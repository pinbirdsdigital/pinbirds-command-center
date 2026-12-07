from pathlib import Path
import shutil
import sys

ROOT = Path.cwd()
APP = ROOT / "src" / "App.jsx"
CSS = ROOT / "src" / "App.css"
EDGE = ROOT / "supabase" / "functions" / "hubspot-companies" / "index.ts"

for file in (APP, CSS, EDGE):
    if not file.exists():
        raise SystemExit(f"Missing required file: {file.relative_to(ROOT)}")

def backup(path: Path):
    backup_path = path.with_suffix(path.suffix + ".business360.bak")
    if not backup_path.exists():
        shutil.copy2(path, backup_path)

def replace_between(source: str, start_marker: str, end_marker: str, replacement: str, label: str):
    start = source.find(start_marker)
    if start < 0:
        raise ValueError(f"Could not find start marker for {label}: {start_marker}")
    end = source.find(end_marker, start)
    if end < 0:
        raise ValueError(f"Could not find end marker for {label}: {end_marker}")
    return source[:start] + replacement + source[end:]

BUSINESSES_COMPONENT = r"""
function Businesses() {
  const [businesses, setBusinesses] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [deals, setDeals] = useState([]);
  const [activities, setActivities] = useState([]);
  const [socialProfiles, setSocialProfiles] = useState([]);
  const [clientAccounts, setClientAccounts] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  async function loadBusinessWorkspace({ showRefresh = false } = {}) {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    // Refresh the underlying shared caches. Data is still created/edited in
    // each original section; this page only assembles it into one profile.
    hubSpotSyncCache = null;
    hubSpotSyncPromise = null;
    hubSpotContactsCache = null;
    hubSpotContactsPromise = null;
    hubSpotDealsCache = null;
    hubSpotDealsPromise = null;

    const errors = [];
    try {
      // Load in dependency order so contacts/deals/activities share the same
      // current company and contact maps without issuing redundant requests.
      const companyResult = await syncHubSpotCompanies({ force: true });
      const contactResult = await syncHubSpotContacts();

      const [dealResultSettled, socialResultSettled, clientResultSettled] = await Promise.allSettled([
        syncHubSpotDeals(),
        callCommandCenter("socialList"),
        callCommandCenter("clientList"),
      ]);

      const dealResult = dealResultSettled.status === "fulfilled" ? dealResultSettled.value : null;
      const socialResult = socialResultSettled.status === "fulfilled" ? socialResultSettled.value : null;
      const clientResult = clientResultSettled.status === "fulfilled" ? clientResultSettled.value : null;

      if (!dealResult) errors.push("Deals: " + (dealResultSettled.reason?.message || "could not load"));
      if (!socialResult) errors.push("Social profiles: " + (socialResultSettled.reason?.message || "could not load"));
      if (!clientResult) errors.push("Client accounts: " + (clientResultSettled.reason?.message || "could not load"));

      let activityResult = null;
      try {
        activityResult = await syncHubSpotActivities({
          deals: dealResult?.deals || [],
          companyResult,
          contactResult,
        });
      } catch (activityError) {
        errors.push("Activities: " + (activityError.message || "could not load"));
      }

      setBusinesses(companyResult.companies || []);
      setContacts(contactResult.contacts || []);
      setDeals(dealResult?.deals || []);
      setActivities(activityResult?.activities || []);
      setSocialProfiles(socialResult?.profiles || []);
      setClientAccounts(clientResult?.clients || []);
      setSelectedId((current) => (companyResult.companies || []).some((business) => business.id === current)
        ? current
        : (companyResult.companies?.[0]?.id || ""));
      setError(errors.join(" · "));
    } catch (loadError) {
      setError(loadError.message || "Could not load the business workspace.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => loadBusinessWorkspace());
  }, []);

  const filteredBusinesses = businesses.filter((business) => {
    const searchable = [
      business.name,
      business.industry,
      business.subIndustry,
      business.city,
      business.phone,
      business.hubspotId,
    ].join(" ").toLowerCase();
    return searchable.includes(searchTerm.toLowerCase())
      && (priorityFilter === "All" || business.priority === priorityFilter);
  });

  const groupedBusinesses = filteredBusinesses.reduce((groups, business) => {
    const industry = business.industry || "Unassigned";
    if (!groups[industry]) groups[industry] = [];
    groups[industry].push(business);
    return groups;
  }, {});
  const industryGroups = Object.entries(groupedBusinesses).sort((a, b) => a[0].localeCompare(b[0]));
  const selectedBusiness = businesses.find((business) => business.id === selectedId) || null;

  const selectedContacts = selectedBusiness
    ? contacts.filter((contact) => String(contact.companyHubSpotId) === String(selectedBusiness.hubspotId))
    : [];
  const selectedDeals = selectedBusiness
    ? deals.filter((deal) => String(deal.companyHubSpotId) === String(selectedBusiness.hubspotId))
      .sort((a, b) => String(b.createdAt || b.closeDate || "").localeCompare(String(a.createdAt || a.closeDate || "")))
    : [];
  const selectedActivities = selectedBusiness
    ? activities.filter((activity) => String(activity.companyHubSpotId) === String(selectedBusiness.hubspotId))
      .sort((a, b) => String(b.dueDate || b.createdAt || "").localeCompare(String(a.dueDate || a.createdAt || "")))
    : [];
  const selectedSocialProfiles = selectedBusiness
    ? socialProfiles.filter((profile) => String(profile.company_hubspot_id) === String(selectedBusiness.hubspotId))
    : [];
  const selectedClientAccount = selectedBusiness
    ? clientAccounts.find((client) => String(client.hubspot_company_id) === String(selectedBusiness.hubspotId))
    : null;

  const highPriorityCount = businesses.filter((business) => business.priority === "High").length;
  const newProspectCount = businesses.filter((business) => /new/i.test(business.status || "")).length;
  const formatDate = (value) => {
    if (!value) return "Not set";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? String(value)
      : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  };
  const formatCount = (value) => value == null ? "—" : Number(value).toLocaleString("en-IN");
  const formatLink = (value) => {
    if (!value || value === "Not set") return "";
    return /^https?:\/\//i.test(value) ? value : "https://" + value;
  };

  return (
    <div className="page-content businesses-page business-360-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 03 / BUSINESS 360</div>
          <h1>Businesses<span>.</span></h1>
          <p>One consolidated profile for every business. Add and update records in their original sections; review everything here.</p>
        </div>
        <div className="heading-actions">
          <button className="button-secondary" onClick={() => loadBusinessWorkspace({ showRefresh: true })} disabled={loading || refreshing}>
            {refreshing ? "Refreshing all data…" : "Refresh all data"}
          </button>
          <a className="button-primary" href="https://app.hubspot.com" target="_blank" rel="noreferrer">
            Open HubSpot <ArrowUpRight size={15} />
          </a>
        </div>
      </div>

      {error && <div className="integration-alert" role="alert">Some sections could not be loaded: {error}</div>}

      <div className="business-summary business-360-summary">
        <div className="business-summary-card"><span>TOTAL BUSINESSES</span><strong>{loading ? "—" : businesses.length}</strong></div>
        <div className="business-summary-card"><span>HIGH PRIORITY</span><strong>{loading ? "—" : highPriorityCount}</strong></div>
        <div className="business-summary-card"><span>CONTACTS</span><strong>{loading ? "—" : contacts.length}</strong></div>
        <div className="business-summary-card"><span>DEALS</span><strong>{loading ? "—" : deals.length}</strong></div>
        <div className="business-summary-card"><span>NEW PROSPECTS</span><strong>{loading ? "—" : newProspectCount}</strong></div>
      </div>

      <div className="business-360-layout">
        <aside className="panel business-directory-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">BUSINESS DIRECTORY</span><h2>By industry</h2></div>
            <span className="panel-tag">{filteredBusinesses.length} / {businesses.length}</span>
          </div>
          <div className="business-360-search">
            <Search size={16} />
            <input placeholder="Search businesses…" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
          </div>
          <select className="business-360-priority" value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value)}>
            <option value="All">All priorities</option>
            <option value="High">High priority</option>
            <option value="Medium">Medium priority</option>
            <option value="Low">Low priority</option>
            <option value="Unassigned">Unassigned</option>
          </select>
          <div className="business-directory-groups">
            {industryGroups.map(([industry, items]) => (
              <details className="business-industry-group" open key={industry}>
                <summary><span>{industry}</span><strong>{items.length}</strong></summary>
                <div className="business-directory-items">
                  {items.map((business) => (
                    <button
                      type="button"
                      key={business.hubspotId}
                      className={"business-directory-item" + (selectedId === business.id ? " active" : "")}
                      onClick={() => setSelectedId(business.id)}
                    >
                      <span className="business-directory-initial">{(business.name || "?").charAt(0).toUpperCase()}</span>
                      <span className="business-directory-copy">
                        <strong>{business.name}</strong>
                        <small>{business.subIndustry} · {business.city}</small>
                      </span>
                      <span className={"priority " + String(business.priority || "Unassigned").toLowerCase()}>{business.priority}</span>
                    </button>
                  ))}
                </div>
              </details>
            ))}
            {!loading && industryGroups.length === 0 && <p className="empty-message">{error ? "Business records could not be loaded." : "No businesses match this search."}</p>}
            {loading && <p className="empty-message">Loading businesses…</p>}
          </div>
        </aside>

        <main className="business-360-detail">
          {!selectedBusiness ? (
            <section className="panel business-360-empty">
              <p className="empty-message">{loading ? "Loading the business workspace…" : "Select a business to see its complete profile."}</p>
            </section>
          ) : (
            <>
              <section className="panel business-360-hero">
                <div className="business-360-hero-top">
                  <div>
                    <span className="eyebrow">CONSOLIDATED BUSINESS PROFILE</span>
                    <h2>{selectedBusiness.name}</h2>
                    <p>{selectedBusiness.subIndustry} · {selectedBusiness.city}</p>
                  </div>
                  <span className={"priority " + String(selectedBusiness.priority || "Unassigned").toLowerCase()}>{selectedBusiness.priority} Priority</span>
                </div>
                <div className="business-360-actions">
                  {selectedBusiness.phone && selectedBusiness.phone !== "Not set" && (
                    <a className="button-primary" href={"tel:" + selectedBusiness.phone.replace(/[^+\d]/g, "")}>Call business</a>
                  )}
                  {formatLink(selectedBusiness.website) && (
                    <a className="button-secondary" href={formatLink(selectedBusiness.website)} target="_blank" rel="noreferrer">
                      Website <ArrowUpRight size={14} />
                    </a>
                  )}
                  <span className="panel-tag">{selectedBusiness.pbId || "Pinbirds ID pending"}</span>
                </div>
                <div className="business-360-stat-grid">
                  <div><strong>{selectedContacts.length}</strong><span>CONTACTS</span></div>
                  <div><strong>{selectedSocialProfiles.length}</strong><span>SOCIAL PROFILES</span></div>
                  <div><strong>{selectedDeals.length}</strong><span>ALL DEALS</span></div>
                  <div><strong>{selectedActivities.length}</strong><span>ACTIVITIES</span></div>
                </div>
              </section>

              <section className="panel business-360-section">
                <div className="panel-heading"><div><span className="eyebrow">01 / COMPANY RECORD</span><h3>Business information</h3></div><span className="panel-tag">HUBSPOT</span></div>
                <div className="business-360-fields">
                  <div><span>HubSpot ID</span><strong>{selectedBusiness.hubspotId}</strong></div>
                  <div><span>Industry</span><strong>{selectedBusiness.industry}</strong></div>
                  <div><span>Sub-industry</span><strong>{selectedBusiness.subIndustry}</strong></div>
                  <div><span>Location</span><strong>{selectedBusiness.city}</strong></div>
                  <div><span>Phone</span><strong>{selectedBusiness.phone}</strong></div>
                  <div><span>Website</span><strong>{selectedBusiness.website}</strong></div>
                  <div><span>Lead status</span><strong>{selectedBusiness.status}</strong></div>
                  <div><span>Priority</span><strong>{selectedBusiness.priority}</strong></div>
                  <div><span>Current marketing agency</span><strong>{selectedBusiness.marketingAgency || "Not set"}</strong></div>
                  <div><span>Estimated marketing budget</span><strong>{selectedBusiness.marketingBudget || "Not set"}</strong></div>
                  <div><span>Employees</span><strong>{selectedBusiness.employees || "Not set"}</strong></div>
                  <div><span>Annual revenue</span><strong>{selectedBusiness.annualRevenue || "Not set"}</strong></div>
                  <div><span>Company owner ID</span><strong>{selectedBusiness.ownerId || "Not assigned"}</strong></div>
                  <div><span>Created</span><strong>{formatDate(selectedBusiness.createdAt)}</strong></div>
                  <div><span>Last updated</span><strong>{formatDate(selectedBusiness.updatedAt)}</strong></div>
                  <div className="business-360-field-wide"><span>Description</span><strong>{selectedBusiness.description || "No description recorded."}</strong></div>
                </div>
                <div className="business-services-detail">
                  <span>INTERESTED SERVICES</span>
                  <div className="service-tags">
                    {selectedBusiness.services.length
                      ? selectedBusiness.services.map((service) => <span key={service}>{service}</span>)
                      : <small>No services assigned.</small>}
                  </div>
                </div>
              </section>

              <section className="panel business-360-section">
                <div className="panel-heading"><div><span className="eyebrow">02 / PEOPLE</span><h3>Associated contacts</h3></div><span className="panel-tag">{selectedContacts.length} CONTACTS</span></div>
                {selectedContacts.length ? (
                  <div className="business-360-record-list">
                    {selectedContacts.map((contact) => (
                      <article className="business-360-record" key={contact.hubspotId}>
                        <div className="business-360-record-main">
                          <strong>{[contact.firstName, contact.lastName].filter(Boolean).join(" ") || contact.email || "Unnamed contact"}</strong>
                          <small>{contact.jobTitle || "Role not set"} · {contact.leadStatus || "Status not set"}</small>
                        </div>
                        <div className="business-360-record-links">
                          {contact.email && <a href={"mailto:" + contact.email}>{contact.email}</a>}
                          {contact.phone && <a href={"tel:" + contact.phone.replace(/[^+\d]/g, "")}>{contact.phone}</a>}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : <p className="empty-message">No contacts are associated with this company in HubSpot.</p>}
              </section>

              <section className="panel business-360-section">
                <div className="panel-heading"><div><span className="eyebrow">03 / DIGITAL PRESENCE</span><h3>Social profiles & audience</h3></div><span className="panel-tag">{selectedSocialProfiles.length} PROFILES</span></div>
                {selectedSocialProfiles.length ? (
                  <div className="business-360-social-grid">
                    {selectedSocialProfiles.map((profile) => (
                      <article className="business-360-social-card" key={profile.id}>
                        <div className="business-360-social-heading">
                          <strong>{profile.platform}</strong>
                          <span className="status">{profile.sync_status || "Manual"}</span>
                        </div>
                        <a href={profile.profile_url || (profile.platform === "Instagram" ? "https://www.instagram.com/" + profile.username + "/" : undefined)} target="_blank" rel="noreferrer">
                          @{profile.username} <ArrowUpRight size={13} />
                        </a>
                        <div className="business-360-social-metrics">
                          <div><strong>{formatCount(profile.followers_count)}</strong><span>FOLLOWERS</span></div>
                          <div><strong>{formatCount(profile.following_count)}</strong><span>FOLLOWING</span></div>
                          <div><strong>{formatCount(profile.media_count)}</strong><span>POSTS</span></div>
                          <div><strong>{profile.average_engagement_rate == null ? "—" : Number(profile.average_engagement_rate).toFixed(2) + "%"}</strong><span>ENGAGEMENT</span></div>
                        </div>
                        <small>Last synced: {formatDate(profile.last_synced_at)}</small>
                        {profile.sync_error && <small className="business-360-error">{profile.sync_error}</small>}
                      </article>
                    ))}
                  </div>
                ) : <p className="empty-message">No social profiles are saved for this company. Add them in Social Intelligence.</p>}
              </section>

              <section className="panel business-360-section">
                <div className="panel-heading"><div><span className="eyebrow">04 / COMMERCIAL HISTORY</span><h3>Deals & sales history</h3></div><span className="panel-tag">{selectedDeals.length} TOTAL · OPEN AND CLOSED</span></div>
                {selectedDeals.length ? (
                  <div className="business-360-table-wrap">
                    <table className="business-360-table">
                      <thead><tr><th>DEAL</th><th>VALUE</th><th>PIPELINE / STAGE</th><th>CONTACT</th><th>CLOSE DATE</th></tr></thead>
                      <tbody>{selectedDeals.map((deal) => (
                        <tr key={deal.hubspotId}>
                          <td><strong>{deal.name}</strong><small>{deal.pbId || "HubSpot " + deal.hubspotId}</small></td>
                          <td>{formatINR(deal.amount)}</td>
                          <td>{deal.pipelineName}<small>{deal.stage}</small></td>
                          <td>{deal.contactName}</td>
                          <td>{formatDate(deal.closeDate)}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                ) : <p className="empty-message">No deals are associated with this company. Deals added in the sales pipeline will appear here.</p>}
              </section>

              <section className="panel business-360-section">
                <div className="panel-heading"><div><span className="eyebrow">05 / RELATIONSHIP HISTORY</span><h3>Calls, tasks & follow-ups</h3></div><span className="panel-tag">{selectedActivities.length} ACTIVITIES</span></div>
                {selectedActivities.length ? (
                  <div className="business-360-timeline">
                    {selectedActivities.map((activity) => (
                      <article className="business-360-timeline-item" key={activity.hubspotId}>
                        <div className="business-360-timeline-marker" />
                        <div className="business-360-timeline-content">
                          <div><strong>{activity.title}</strong><span className="status">{activity.status}</span></div>
                          <p>{activity.type} · {activity.dueDate || "No due date"} · {activity.owner}</p>
                          {activity.contactName !== "Not associated" && <small>Contact: {activity.contactName}</small>}
                          {activity.dealName && <small>Deal: {activity.dealName}</small>}
                          {activity.notes && <small>{activity.notes}</small>}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : <p className="empty-message">No company-linked activities found. Activities linked to this company, its contacts or its deals appear here.</p>}
              </section>

              <section className="panel business-360-section">
                <div className="panel-heading"><div><span className="eyebrow">06 / CLIENT DELIVERY</span><h3>Client account</h3></div><span className="panel-tag">{selectedClientAccount ? "REGISTERED" : "NOT REGISTERED"}</span></div>
                {selectedClientAccount ? (
                  <div className="business-360-fields">
                    <div><span>Account status</span><strong>{selectedClientAccount.status || "Not set"}</strong></div>
                    <div><span>Payment status</span><strong>{selectedClientAccount.payment_status || "Not set"}</strong></div>
                    <div><span>Monthly retainer</span><strong>{formatINR(selectedClientAccount.monthly_retainer)}</strong></div>
                    <div><span>One-time fee</span><strong>{formatINR(selectedClientAccount.one_time_fee)}</strong></div>
                    <div><span>Contract start</span><strong>{formatDate(selectedClientAccount.contract_start)}</strong></div>
                    <div><span>Contract end</span><strong>{formatDate(selectedClientAccount.contract_end)}</strong></div>
                    <div><span>Renewal date</span><strong>{formatDate(selectedClientAccount.renewal_date)}</strong></div>
                    <div><span>Account manager</span><strong>{selectedClientAccount.account_manager || "Not assigned"}</strong></div>
                    <div className="business-360-field-wide"><span>Account notes</span><strong>{selectedClientAccount.notes || "No notes recorded."}</strong></div>
                  </div>
                ) : <p className="empty-message">No client account is registered. Add it in Client Management when this prospect becomes a client.</p>}
              </section>

              <p className="business-360-footnote">
                This is a consolidated, read-only view. Add or edit companies, contacts, social profiles, deals and activities in their existing sections; refresh this page to pull the latest records.
              </p>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
"""

ACTIVITY_MAPPER = r"""function mapHubSpotActivity(record, companyByHubSpotId, contactByHubSpotId, dealByHubSpotId = new Map()) {
  const properties = record?.properties || {};
  const directCompanyHubSpotId = String(record?.associations?.companies?.results?.[0]?.id || "");
  const contactHubSpotId = String(record?.associations?.contacts?.results?.[0]?.id || "");
  const dealHubSpotId = String(record?.associations?.deals?.results?.[0]?.id || "");
  const contact = contactHubSpotId ? contactByHubSpotId.get(contactHubSpotId) : null;
  const deal = dealHubSpotId ? dealByHubSpotId.get(dealHubSpotId) : null;
  const companyHubSpotId = directCompanyHubSpotId || String(contact?.companyHubSpotId || deal?.companyHubSpotId || "");
  const company = companyHubSpotId ? companyByHubSpotId.get(companyHubSpotId) : null;
  const rawTimestamp = Number(properties.hs_timestamp || properties.hs_createdate || record.createdAt || 0);
  const due = Number.isFinite(rawTimestamp) && rawTimestamp > 0 ? new Date(rawTimestamp) : null;
  const typeMap = {
    TODO: "Task",
    CALL: "Call reminder",
    EMAIL: "Email reminder",
    LINKEDIN_MESSAGE: "LinkedIn reminder",
    WHATS_APP: "WhatsApp reminder",
  };
  const statusMap = {
    NOT_STARTED: "Pending",
    IN_PROGRESS: "In progress",
    COMPLETED: "Completed",
    WAITING: "Waiting",
    DEFERRED: "Deferred",
  };
  const priorityMap = { HIGH: "High", MEDIUM: "Medium", LOW: "Low" };
  return {
    id: record.pb_id || "HS-" + record.id,
    pbId: record.pb_id || "",
    hubspotId: String(record.id || ""),
    type: typeMap[String(properties.hs_task_type || "TODO").toUpperCase()] || "Task",
    title: properties.hs_task_subject || "Untitled follow-up",
    companyId: company?.id || "",
    companyHubSpotId,
    companyName: company?.name || (companyHubSpotId ? "Associated company" : "Not associated"),
    contactId: contact?.id || "",
    contactHubSpotId,
    contactName: contact
      ? [contact.firstName, contact.lastName].filter(Boolean).join(" ") || contact.email || "Associated contact"
      : (contactHubSpotId ? "Associated contact" : "Not associated"),
    dealHubSpotId,
    dealName: deal?.name || "",
    ownerId: String(properties.hubspot_owner_id || ""),
    owner: properties.hubspot_owner_id ? "HubSpot owner " + properties.hubspot_owner_id : "Unassigned",
    dueDate: due && !Number.isNaN(due.getTime())
      ? due.getFullYear() + "-" + String(due.getMonth() + 1).padStart(2, "0") + "-" + String(due.getDate()).padStart(2, "0")
      : "",
    dueTime: due && !Number.isNaN(due.getTime())
      ? String(due.getHours()).padStart(2, "0") + ":" + String(due.getMinutes()).padStart(2, "0")
      : "",
    priority: priorityMap[String(properties.hs_task_priority || "MEDIUM").toUpperCase()] || "Medium",
    status: statusMap[String(properties.hs_task_status || "NOT_STARTED").toUpperCase()] || "Pending",
    notes: properties.hs_task_body || "",
    createdAt: record.createdAt || "",
  };
}"""

ACTIVITY_SYNC = r"""async function syncHubSpotActivities({
  force = false,
  deals = [],
  companyResult: suppliedCompanyResult = null,
  contactResult: suppliedContactResult = null,
} = {}) {
  const [companyResult, contactResult] = await Promise.all([
    suppliedCompanyResult || syncHubSpotCompanies({ force }),
    suppliedContactResult || syncHubSpotContacts({ force }),
  ]);
  const records = [];
  let newlyRegistered = 0;
  let cursor = null;
  let pageCount = 0;
  do {
    const result = await callCommandCenter("syncActivities", {
      limit: 100,
      ...(cursor ? { after: cursor } : {}),
    });
    records.push(...(result.activities || []));
    newlyRegistered += Number(result.newlyRegistered || 0);
    cursor = result.paging?.next?.after || null;
    pageCount += 1;
  } while (cursor && pageCount < 20);

  const companyByHubSpotId = new Map(companyResult.companies.map((item) => [String(item.hubspotId), item]));
  const contactByHubSpotId = new Map(contactResult.contacts.map((item) => [String(item.hubspotId), item]));
  const dealByHubSpotId = new Map(deals.map((item) => [String(item.hubspotId), item]));
  return {
    activities: records.map((record) => mapHubSpotActivity(record, companyByHubSpotId, contactByHubSpotId, dealByHubSpotId)),
    newlyRegistered,
    pageCount,
    hasMore: Boolean(cursor),
    companies: companyResult.companies,
    contacts: contactResult.contacts,
  };
}"""

BUSINESS_360_CSS = r"""
/* BUSINESS 360 UNIFIED VIEW */
.business-360-summary {
  grid-template-columns: repeat(5, minmax(0, 1fr));
}
.business-360-layout {
  display: grid;
  grid-template-columns: minmax(280px, 0.78fr) minmax(0, 1.8fr);
  align-items: start;
  gap: 18px;
}
.business-directory-panel {
  position: sticky;
  top: 18px;
  min-width: 0;
  padding: 18px;
}
.business-360-search {
  display: flex;
  align-items: center;
  gap: 9px;
  margin: 14px 0 9px;
  padding: 0 12px;
  min-height: 42px;
  border: 1px solid var(--border, #deded8);
  border-radius: 9px;
  background: var(--surface, #fff);
}
.business-360-search input {
  width: 100%;
  min-width: 0;
  border: 0;
  outline: 0;
  background: transparent;
  color: inherit;
  font: inherit;
}
.business-360-priority {
  width: 100%;
  min-height: 40px;
  padding: 0 10px;
  border: 1px solid var(--border, #deded8);
  border-radius: 9px;
  background: var(--surface, #fff);
  color: inherit;
}
.business-directory-groups {
  max-height: min(70vh, 760px);
  overflow: auto;
  margin-top: 14px;
  padding-right: 3px;
}
.business-industry-group {
  border-bottom: 1px solid var(--border, #e6e6e1);
}
.business-industry-group summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 3px;
  cursor: pointer;
  list-style: none;
  font-size: 12px;
  font-weight: 750;
  text-transform: uppercase;
  letter-spacing: .045em;
}
.business-industry-group summary::-webkit-details-marker {
  display: none;
}
.business-industry-group summary strong {
  color: var(--muted, #777);
  font-size: 11px;
}
.business-directory-items {
  display: grid;
  gap: 5px;
  padding: 0 0 10px;
}
.business-directory-item {
  display: grid;
  grid-template-columns: 34px minmax(0, 1fr);
  align-items: center;
  gap: 9px;
  width: 100%;
  padding: 9px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.business-directory-item.active {
  border-color: var(--border, #d9d9d0);
  background: var(--surface-soft, #f4f4ef);
}
.business-directory-initial {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  border-radius: 9px;
  background: var(--accent, #fdea2b);
  color: #11110f;
  font-weight: 800;
}
.business-directory-copy {
  display: grid;
  min-width: 0;
  gap: 3px;
}
.business-directory-copy strong {
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.business-directory-copy small {
  overflow: hidden;
  color: var(--muted, #777);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.business-360-detail {
  display: grid;
  min-width: 0;
  gap: 14px;
}
.business-360-hero,
.business-360-section {
  min-width: 0;
  padding: 20px;
}
.business-360-hero-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}
.business-360-hero-top h2 {
  margin: 7px 0 4px;
  overflow-wrap: anywhere;
  font-size: clamp(22px, 3vw, 30px);
}
.business-360-hero-top p {
  margin: 0;
  color: var(--muted, #777);
  font-size: 12px;
}
.business-360-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 9px;
  margin-top: 17px;
}
.business-360-stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
  margin-top: 18px;
}
.business-360-stat-grid > div {
  display: grid;
  gap: 4px;
  padding: 12px;
  border: 1px solid var(--border, #e1e1da);
  border-radius: 9px;
}
.business-360-stat-grid strong {
  font-size: 20px;
}
.business-360-stat-grid span,
.business-360-fields > div > span,
.business-360-social-metrics span {
  color: var(--muted, #777);
  font-size: 9px;
  font-weight: 750;
  letter-spacing: .055em;
}
.business-360-section .panel-heading h3 {
  margin: 5px 0 0;
  font-size: 17px;
}
.business-360-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px 18px;
}
.business-360-fields > div {
  display: grid;
  min-width: 0;
  gap: 5px;
}
.business-360-fields strong {
  overflow-wrap: anywhere;
  font-size: 12px;
  line-height: 1.5;
}
.business-360-field-wide {
  grid-column: 1 / -1;
}
.business-360-section .business-services-detail {
  margin-top: 17px;
}
.business-360-record-list {
  display: grid;
  gap: 8px;
}
.business-360-record {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px;
  border: 1px solid var(--border, #e3e3dc);
  border-radius: 9px;
}
.business-360-record-main {
  display: grid;
  gap: 4px;
}
.business-360-record-main strong {
  font-size: 13px;
}
.business-360-record-main small,
.business-360-record-links,
.business-360-social-card > small {
  color: var(--muted, #777);
  font-size: 11px;
}
.business-360-record-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.business-360-record-links a,
.business-360-social-card > a {
  color: inherit;
  overflow-wrap: anywhere;
}
.business-360-social-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.business-360-social-card {
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 13px;
  border: 1px solid var(--border, #e3e3dc);
  border-radius: 10px;
}
.business-360-social-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.business-360-social-card > a {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-weight: 700;
}
.business-360-social-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 9px;
}
.business-360-social-metrics > div {
  display: grid;
  gap: 3px;
}
.business-360-social-metrics strong {
  font-size: 17px;
}
.business-360-error {
  overflow-wrap: anywhere;
  color: #a33;
}
.business-360-table-wrap {
  width: 100%;
  overflow-x: auto;
}
.business-360-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}
.business-360-table th,
.business-360-table td {
  padding: 11px 10px;
  border-bottom: 1px solid var(--border, #e5e5df);
  text-align: left;
  vertical-align: top;
}
.business-360-table th {
  color: var(--muted, #777);
  font-size: 9px;
  letter-spacing: .05em;
}
.business-360-table td strong,
.business-360-table td small {
  display: block;
}
.business-360-table td small {
  margin-top: 4px;
  color: var(--muted, #777);
  font-size: 10px;
}
.business-360-timeline {
  display: grid;
  gap: 0;
}
.business-360-timeline-item {
  display: grid;
  grid-template-columns: 13px minmax(0, 1fr);
  gap: 10px;
  padding: 0 0 16px;
}
.business-360-timeline-marker {
  width: 9px;
  height: 9px;
  margin-top: 5px;
  border: 2px solid var(--accent, #fdea2b);
  border-radius: 50%;
}
.business-360-timeline-content {
  display: grid;
  gap: 5px;
  min-width: 0;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--border, #e5e5df);
}
.business-360-timeline-content > div {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.business-360-timeline-content > div strong {
  font-size: 13px;
}
.business-360-timeline-content p,
.business-360-timeline-content small {
  margin: 0;
  color: var(--muted, #777);
  font-size: 11px;
  overflow-wrap: anywhere;
}
.business-360-footnote {
  margin: 0 2px 12px;
  color: var(--muted, #777);
  font-size: 11px;
  line-height: 1.6;
}
.business-360-empty {
  padding: 22px;
}
@media (max-width: 1050px) {
  .business-360-layout {
    grid-template-columns: minmax(230px, .8fr) minmax(0, 1.5fr);
  }
  .business-360-summary {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 760px) {
  .business-360-layout {
    grid-template-columns: minmax(0, 1fr);
  }
  .business-directory-panel {
    position: static;
  }
  .business-directory-groups {
    max-height: 380px;
  }
  .business-360-summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .business-360-stat-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .business-360-social-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 480px) {
  .business-360-hero,
  .business-360-section,
  .business-directory-panel {
    padding: 14px;
  }
  .business-360-fields {
    grid-template-columns: minmax(0, 1fr);
  }
  .business-360-field-wide {
    grid-column: auto;
  }
  .business-360-hero-top {
    flex-direction: column;
  }
  .business-360-table {
    min-width: 620px;
  }
}
"""

def main():
    app = APP.read_text(encoding="utf-8")
    css = CSS.read_text(encoding="utf-8")
    edge = EDGE.read_text(encoding="utf-8")

    # Avoid overwriting a previous successful application.
    if "SECTION 03 / BUSINESS 360" in app:
        raise SystemExit("Business 360 already appears to be installed. No files were changed.")

    # Verify every expected source marker before creating backups or writing.
    for marker, source, label in [
        ("function Businesses() {", app, "Businesses component"),
        ("function Contacts() {", app, "Contacts component"),
        ("function mapHubSpotActivity(", app, "activity mapper"),
        ("function Activities()", app, "Activities component"),
        ("async function syncHubSpotActivities(", app, "activity sync"),
        ("function formatINR(", app, "currency formatter"),
        ('"name", "domain", "phone", "website", "city", "state", "zip", "country",', edge, "company property list"),
        ("const location = [properties.city, properties.state, properties.country]", app, "company location mapping"),
        ('website: properties.website || properties.domain || "Not set",', app, "company field mapping"),
    ]:
        if marker not in source:
            raise SystemExit(f"Source check failed: missing {label}. No files were changed.")

    new_app = replace_between(app, "function Businesses() {", "function Contacts() {",
                              BUSINESSES_COMPONENT, "Businesses component")
    new_app = replace_between(new_app, "function mapHubSpotActivity(",
                              "\n\nfunction Activities()", ACTIVITY_MAPPER,
                              "activity mapper")
    new_app = replace_between(new_app, "async function syncHubSpotActivities(",
                              "\n\nfunction formatINR(", ACTIVITY_SYNC,
                              "activity sync")

    new_app = new_app.replace(
        "const location = [properties.city, properties.state, properties.country]\n    .filter(Boolean)\n    .join(\", \");",
        "const location = [properties.address, properties.city, properties.state, properties.zip, properties.country]\n    .filter(Boolean)\n    .join(\", \");",
        1,
    )
    new_app = new_app.replace(
        '    website: properties.website || properties.domain || "Not set",\n    phone: properties.phone || "Not set",',
        '    website: properties.website || properties.domain || "Not set",\n    phone: properties.phone || "Not set",\n    description: properties.description || "",\n    marketingAgency: properties.current_marketing_agency || "",\n    marketingBudget: properties.estimate_marketing_budget || "",\n    employees: properties.numberofemployees || "",\n    annualRevenue: properties.annualrevenue || "",\n    ownerId: properties.hubspot_owner_id || "",\n    createdAt: record.createdAt || properties.createdate || "",\n    updatedAt: record.updatedAt || properties.hs_lastmodifieddate || "",',
        1,
    )

    new_edge = edge.replace(
        '  "name", "domain", "phone", "website", "city", "state", "zip", "country",\n  "industry", "industry_name", "pinbirds_sub_industry", "prospect_priority",',
        '  "name", "domain", "phone", "website", "address", "city", "state", "zip", "country",\n  "description", "hubspot_owner_id", "numberofemployees", "annualrevenue", "createdate", "hs_lastmodifieddate",\n  "industry", "industry_name", "pinbirds_sub_industry", "prospect_priority",',
        1,
    )

    new_css = css
    if "/* BUSINESS 360 UNIFIED VIEW */" not in new_css:
        new_css = new_css.rstrip() + "\n\n" + BUSINESS_360_CSS.strip() + "\n"

    # Confirm replacements actually took place.
    if new_app == app:
        raise SystemExit("App.jsx did not change. No files were written.")
    if new_edge == edge:
        raise SystemExit("Edge Function property list did not change. No files were written.")
    if "/* BUSINESS 360 UNIFIED VIEW */" not in new_css:
        raise SystemExit("Business 360 styles were not added. No files were written.")

    for file in (APP, CSS, EDGE):
        backup(file)

    APP.write_text(new_app, encoding="utf-8")
    CSS.write_text(new_css, encoding="utf-8")
    EDGE.write_text(new_edge, encoding="utf-8")

    print("Business 360 patch applied successfully.")
    print("Updated:")
    print(" - src/App.jsx")
    print(" - src/App.css")
    print(" - supabase/functions/hubspot-companies/index.ts")
    print("Backups created with suffix: .business360.bak")
    print()
    print("Next checks:")
    print("  npm run build")
    print("  Deploy the updated hubspot-companies Supabase Edge Function.")
    print("  Commit and push the three changed files to trigger the frontend deployment.")

if __name__ == "__main__":
    main()
