import { supabase } from "./lib/supabaseClient";
import { memo, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cached, invalidate, failureCount } from "./lib/cache";
import { SectionContext, SessionContext } from "./lib/contexts";
import {
ArrowRight,
  LayoutDashboard,
  PhoneCall,
  Building2,
  Users,
  Share2,
  Network,
  Package,
  BriefcaseBusiness,
  ListChecks,
  Menu,
  Handshake,
  UsersRound,
  ChartNoAxesCombined,
  Settings,
  Search,
  Plus,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
} from "lucide-react";

import "./App.css";

const navigation = [
  { group: "Daily work", items: [["Dashboard", LayoutDashboard], ["Calling Workspace", PhoneCall], ["Activities & Follow-ups", ListChecks]] },
  { group: "CRM", items: [["Businesses", Building2], ["Contacts", Users], ["Deals & Sales Pipeline", BriefcaseBusiness], ["Client Management", Handshake]] },
  { group: "Research", items: [["Social Intelligence", Share2], ["Industry Intelligence", Network], ["Services", Package]] },
  { group: "Admin", items: [["Reports", ChartNoAxesCombined], ["Team Management", UsersRound], ["Settings", Settings]] },
];

// Loads a section's data when it opens. On later visits it re-reads quietly from the
// cache, so what is on screen (search, filters, selection) stays exactly as it was.
function useSectionData(load) {
  const { active } = useContext(SectionContext);
  const latestLoad = useRef(load);
  const hasLoaded = useRef(false);

  useEffect(() => { latestLoad.current = load; });

  useEffect(() => {
    if (!active) return;
    const quiet = hasLoaded.current;
    hasLoaded.current = true;
    const failuresBefore = failureCount();
    // If the load fails, the next visit shows the spinner again instead of an empty page.
    const retryNextVisit = () => { hasLoaded.current = false; };
    Promise.resolve()
      .then(() => latestLoad.current({ quiet }))
      .then(() => { if (failureCount() > failuresBefore) retryNextVisit(); }, retryNextVisit);
  }, [active]);
}

// Marks each load as the newest one, so a slow older request that finishes late
// can never put outdated records back on screen.
function useLatestRequest() {
  const counter = useRef(0);
  return () => {
    counter.current += 1;
    const id = counter.current;
    return () => id === counter.current;
  };
}

function displayHubSpotValue(value, fallback = "Not set") {
  if (value === null || value === undefined || value === "") return fallback;
  if (Array.isArray(value)) return value.map((item) => displayHubSpotValue(item, "")).filter(Boolean).join(", ");
  const text = String(value).trim();
  // Only tidy HubSpot's internal codes (OPEN_DEAL, real_estate, lead). Text a person
  // typed, such as "Short-form Videos", is shown exactly as stored.
  if (!/^([A-Z0-9]+(_[A-Z0-9]+)*|[a-z0-9]+(_[a-z0-9]+)*)$/.test(text)) return text;
  return text.toLowerCase().replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

// Matches stored values back to the service catalogue, including names an earlier
// version rewrote (for example "Short Form Videos" for "Short-form Videos").
function canonicalService(value) {
  const key = (text) => String(text).toLowerCase().replace(/[^a-z0-9]/g, "");
  const names = serviceCatalog.flatMap((category) => category.groups.flatMap((group) => group.items));
  return names.find((name) => key(name) === key(value)) || displayHubSpotValue(value);
}

function parseHubSpotDate(value) {
  if (!value) return null;
  // HubSpot sends ISO text ("2026-12-09T05:30:00Z") or milliseconds.
  const date = new Date(/^\d+$/.test(String(value)) ? Number(value) : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

const telHref = (phone) => (phone && phone !== "Not set" ? `tel:${phone.replace(/[^+\d]/g, "")}` : "");
const webHref = (url) => (!url || url === "Not set" ? "" : /^https?:\/\//i.test(url) ? url : `https://${url}`);
const PRIORITY_RANK = { High: 0, Medium: 1, Low: 2, Unassigned: 3 };

function splitHubSpotMultiValue(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  return String(value)
    .split(/[;,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function mapHubSpotCompany(record) {
  const properties = record?.properties || {};
  const priorityRaw = String(properties.prospect_priority || "").toLowerCase();
  const priority = ["high", "medium", "low"].includes(priorityRaw)
    ? priorityRaw.charAt(0).toUpperCase() + priorityRaw.slice(1)
    : "Unassigned";
  const location = [properties.address, properties.city, properties.state, properties.zip, properties.country]
    .filter(Boolean)
    .join(", ");

  return {
    id: record.pb_id || String(record.id),
    pbId: record.pb_id || "",
    hubspotId: String(record.id || ""),
    name: properties.name || "Unnamed company",
    industry: displayHubSpotValue(properties.industry_name || properties.industry, "Unassigned"),
    subIndustry: displayHubSpotValue(properties.pinbirds_sub_industry, "Not assigned"),
    city: location || "Not set",
    website: properties.website || properties.domain || "Not set",
    phone: properties.phone || "Not set",
    description: properties.description || "",
    marketingAgency: properties.current_marketing_agency || "",
    marketingBudget: properties.estimate_marketing_budget || "",
    employees: properties.numberofemployees || "",
    annualRevenue: properties.annualrevenue || "",
    ownerId: properties.hubspot_owner_id || "",
    createdAt: record.createdAt || properties.createdate || "",
    updatedAt: record.updatedAt || properties.hs_lastmodifieddate || "",
    rating: "Not connected",
    reviews: "—",
    priority,
    status: displayHubSpotValue(properties.hs_lead_status || properties.lifecyclestage, "Not set"),
    contact: {
      name: "Contacts are not included in this sync",
      title: "",
      phone: "Not set",
      email: "Not set",
    },
    services: [...new Set(splitHubSpotMultiValue(properties.services_interested).map(canonicalService))],
    instagram: "Not connected",
    followers: "—",
    lastPost: "—",
    research: "Company details are synchronized from HubSpot. Contact associations and Google Business research are not yet connected.",
  };
}

async function fetchAllPages(action, field) {
  const records = [];
  let after = null;
  let newlyRegistered = 0;
  let pageCount = 0;

  // Bounded to 20 pages of 100 records. The backend keeps the HubSpot key private
  // and assigns Pinbirds IDs in pb_record_registry.
  do {
    const data = await callCommandCenter(action, { limit: 100, ...(after ? { after } : {}) });
    records.push(...(data[field] || []));
    newlyRegistered += Number(data.newlyRegistered || 0);
    after = data.paging?.next?.after || data.nextAfter || null;
    pageCount += 1;
  } while (after && pageCount < 20);

  return { records, newlyRegistered, pageCount, hasMore: Boolean(after) };
}

const byHubSpotId = (items) => new Map(items.map((item) => [String(item.hubspotId), item]));

function syncHubSpotCompanies() {
  return cached("companies", async () => {
    const { records, ...page } = await fetchAllPages("sync", "companies");
    return { companies: records.map(mapHubSpotCompany), ...page };
  });
}

const fetchSocialProfiles = () => cached("social", () => callCommandCenter("socialList"));
const fetchClients = () => cached("clients", () => callCommandCenter("clientList"));
const fetchTeam = () => cached("team", () => callCommandCenter("teamList"));

function mapHubSpotContact(record, companyByHubSpotId = new Map()) {
  const properties = record?.properties || {};
  const companyAssociation = record?.associations?.companies?.results?.[0]?.id || "";
  const company = companyAssociation ? companyByHubSpotId.get(String(companyAssociation)) : null;

  return {
    id: record.pb_id || String(record.id || ""),
    pbId: record.pb_id || "",
    hubspotId: String(record.id || ""),
    firstName: properties.firstname || "",
    lastName: properties.lastname || "",
    jobTitle: properties.jobtitle || "",
    email: properties.email || "",
    phone: properties.phone || properties.mobilephone || "",
    whatsapp: properties.mobilephone || "",
    companyId: company?.id || "",
    companyName: company?.name || (companyAssociation ? "Associated company" : "Not associated"),
    companyHubSpotId: String(companyAssociation || ""),
    ownerId: properties.hubspot_owner_id || "",
    leadStatus: displayHubSpotValue(properties.hs_lead_status || properties.lifecyclestage, "Not set"),
    source: displayHubSpotValue(properties.hs_analytics_source || properties.hs_latest_source, "Not set"),
    createdAt: record.createdAt || "",
    updatedAt: record.updatedAt || "",
  };
}

function syncHubSpotContacts() {
  return cached("contacts", async () => {
    const [{ companies }, { records, ...page }] = await Promise.all([
      syncHubSpotCompanies(),
      fetchAllPages("syncContacts", "contacts"),
    ]);
    const companyMap = byHubSpotId(companies);
    return { contacts: records.map((record) => mapHubSpotContact(record, companyMap)), companies, ...page };
  });
}


function mapHubSpotDeal(record, companyByHubSpotId, contactByHubSpotId, pipelineById) {
  const properties = record?.properties || {};
  const pipelineId = String(properties.pipeline || 'default');
  const pipeline = pipelineById.get(pipelineId);
  const stageId = String(properties.dealstage || '');
  const stage = pipeline?.stages?.find((item) => String(item.id) === stageId);
  const companyAssociation = record?.associations?.companies?.results?.[0]?.id || '';
  const contactAssociation = record?.associations?.contacts?.results?.[0]?.id || '';
  const company = companyAssociation ? companyByHubSpotId.get(String(companyAssociation)) : null;
  const contact = contactAssociation ? contactByHubSpotId.get(String(contactAssociation)) : null;
  const closeDateRaw = properties.closedate || '';
  const closeDate = closeDateRaw && /^\d+$/.test(String(closeDateRaw))
    ? new Date(Number(closeDateRaw)).toISOString().slice(0, 10)
    : String(closeDateRaw).slice(0, 10);
  const probabilityRaw = stage?.metadata?.probability;
  const probability = probabilityRaw !== undefined && probabilityRaw !== null
    ? Number(probabilityRaw) * 100
    : 0;

  return {
    id: record.pb_id || String(record.id || ''),
    pbId: record.pb_id || '',
    hubspotId: String(record.id || ''),
    name: properties.dealname || 'Untitled deal',
    companyId: company?.id || '',
    companyHubSpotId: String(companyAssociation || ''),
    companyName: company?.name || (companyAssociation ? 'Associated company' : 'Unlinked company'),
    contactHubSpotId: String(contactAssociation || ''),
    contactName: contact
      ? `${contact.firstName} ${contact.lastName}`.trim() || contact.email
      : (contactAssociation ? 'Associated contact' : 'No contact associated'),
    service: properties.dealtype || 'Not specified',
    amount: Number(properties.amount || 0),
    pipelineId,
    pipelineName: pipeline?.label || pipeline?.name || 'Sales pipeline',
    stageId,
    stage: stage?.label || displayHubSpotValue(stageId, 'Stage not set'),
    stageProbability: Number.isFinite(probability) ? probability : 0,
    stageClosed: String(stage?.metadata?.isClosed || '').toLowerCase() === 'true',
    ownerId: properties.hubspot_owner_id || '',
    owner: properties.hubspot_owner_id ? `HubSpot owner ${properties.hubspot_owner_id}` : 'Unassigned',
    closeDate,
    notes: properties.description || '',
    createdAt: record.createdAt || '',
    updatedAt: record.updatedAt || '',
  };
}

function syncHubSpotDeals() {
  return cached("deals", async () => {
    const [{ companies }, { contacts }, metadata, { records, ...page }] = await Promise.all([
      syncHubSpotCompanies(),
      syncHubSpotContacts(),
      callCommandCenter("dealMetadata"),
      fetchAllPages("syncDeals", "deals"),
    ]);
    const pipelines = metadata.pipelines || [];
    const pipelineById = new Map(pipelines.map((pipeline) => [String(pipeline.id), pipeline]));
    const companyMap = byHubSpotId(companies);
    const contactMap = byHubSpotId(contacts);

    return {
      deals: records.map((record) => mapHubSpotDeal(record, companyMap, contactMap, pipelineById)),
      contacts,
      pipelines,
      ...page,
    };
  });
}

// Anything not listed here changes data, so the cache is dropped afterwards.
const READ_ACTIONS = new Set(["sync", "syncContacts", "syncDeals", "syncActivities", "dealMetadata", "socialList", "clientList", "teamList"]);

async function callCommandCenter(action, payload = {}) {
  const { data, error } = await supabase.functions.invoke("hubspot-companies", {
    body: { action, ...payload },
  });
  if (!READ_ACTIONS.has(action)) invalidate();

  if (error) {
    let backendMessage = "";
    const status = error.context?.status;

    // Supabase FunctionsHttpError stores the Edge Function's JSON response
    // in error.context. Reading it reveals the function's actual error
    // instead of the generic "non-2xx status code" message.
    if (typeof error.context?.json === "function") {
      try {
        const details = await error.context.json();
        backendMessage =
          details?.error ||
          details?.message ||
          details?.msg ||
          (details ? JSON.stringify(details) : "");
      } catch {
        // The response may not contain JSON; fall back to the SDK message.
      }
    }

    const statusLabel = status ? ` (HTTP ${status})` : "";
    const detail = backendMessage || error.message || `Unable to run ${action}.`;
    throw new Error(`${action}: ${detail}${statusLabel}`);
  }

  if (!data?.success) {
    throw new Error(data?.error || `${action} failed.`);
  }

  return data;
}
function syncHubSpotActivities() {
  return cached("activities", async () => {
    const [{ companies }, { contacts }, { records, ...page }] = await Promise.all([
      syncHubSpotCompanies(),
      syncHubSpotContacts(),
      fetchAllPages("syncActivities", "activities"),
    ]);
    // Deal names are a bonus: a deals problem must not hide the follow-ups.
    const deals = await syncHubSpotDeals().then((result) => result.deals, () => []);
    const companyMap = byHubSpotId(companies);
    const contactMap = byHubSpotId(contacts);
    const dealMap = byHubSpotId(deals);
    const activities = records
      .map((record) => mapHubSpotActivity(record, companyMap, contactMap, dealMap))
      .sort((a, b) => (a.dueDate || "9999-12-31").localeCompare(b.dueDate || "9999-12-31"));

    return { activities, companies, contacts, ...page };
  });
}

// "2026-12-07" -> "7 Dec 2026", read as a local calendar date so it never shifts a day.
function formatLocalDate(value) {
  if (!value) return "";
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many}`;
}

function formatINR(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function Dashboard() {
  const [data, setData] = useState({ companies: [], contacts: [], deals: [], activities: [], clients: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState([]);

  async function load({ quiet = false, refresh = false } = {}) {
    if (refresh) { invalidate(); setRefreshing(true); }
    else if (!quiet) setLoading(true);
    const tasks = await Promise.allSettled([
      syncHubSpotCompanies(),
      syncHubSpotContacts(),
      syncHubSpotDeals(),
      syncHubSpotActivities(),
      fetchClients(),
    ]);
    const next = {};
    const nextErrors = [];
    const keys = ["companies", "contacts", "deals", "activities", "clients"];
    tasks.forEach((result, index) => {
      const key = keys[index];
      if (result.status === "rejected") nextErrors.push(`${key}: ${result.reason?.message || "could not load"}`);
      else next[key] = result.value[key] || [];
    });
    setData((previous) => ({ ...previous, ...next }));
    setErrors(nextErrors);
    setLoading(false);
    setRefreshing(false);
  }

  useSectionData(load);

  const openDeals = data.deals.filter((deal) => !deal.stageClosed && !["Closed Won", "Closed Lost"].includes(deal.stage));
  const openValue = openDeals.reduce((sum, deal) => sum + Number(deal.amount || 0), 0);
  const activeClients = data.clients.filter((client) => client.status === "Active");
  const monthlyRevenue = activeClients.reduce((sum, client) => sum + Number(client.monthly_retainer || 0), 0);
  const today = getActivityDateOffset(0);
  const dueNow = data.activities.filter((activity) => activity.status !== "Completed" && activity.dueDate && activity.dueDate <= today);
  const newestCompanies = [...data.companies].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 8);
  const metricCards = [
    { title: "Businesses", value: data.companies.length, detail: "Live company records", icon: Building2 },
    { title: "Contacts", value: data.contacts.length, detail: "Live contact records", icon: Users },
    { title: "Open Deal Value", value: formatINR(openValue), detail: plural(openDeals.length, "open opportunity", "open opportunities"), icon: BriefcaseBusiness },
    { title: "Active Clients", value: activeClients.length, detail: `${formatINR(monthlyRevenue)} monthly retainers recorded`, icon: Handshake },
  ];
  const industryCounts = Object.entries(data.companies.reduce((counts, company) => {
    const key = company.industry || "Unassigned";
    counts[key] = (counts[key] || 0) + 1;
    return counts;
  }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6);

  return (
    <div className="page-content">
      <div className="page-heading">
        <div><h1>Agency overview</h1><p>Live CRM records and Pinbirds operational data.</p></div>
        <div className="heading-actions">{(errors.length > 0 || loading) && <span className="panel-tag">{errors.length ? "Partly loaded" : "Connecting"}</span>}<button className="button-secondary" onClick={() => load({ refresh: true })} disabled={loading || refreshing}>{refreshing ? "Refreshing…" : "Refresh all data"}</button></div>
      </div>
      {errors.length > 0 && <div className="integration-alert" role="alert">Some integrations could not load: {errors.join(" · ")}</div>}
      <div className="metrics-grid">
        {metricCards.map((metric) => { const Icon = metric.icon; return <div className="metric-card" key={metric.title}><div className="metric-top"><span>{metric.title}</span><Icon size={18} /></div><div className="metric-value">{loading ? "—" : metric.value}</div><div className="metric-detail">{metric.detail}</div></div>; })}
      </div>
      <div className="dashboard-grid">
        <section className="panel industry-panel"><div className="panel-heading"><div><h2>Businesses by industry</h2></div></div>
          {loading ? <p className="empty-message">Loading CRM records…</p> : industryCounts.length ? <div className="industry-list">{industryCounts.map(([industry, count]) => <div className="industry-item" key={industry}><div className="industry-label"><span>{industry}</span><strong>{count}</strong></div><div className="progress-track"><div className="progress-fill" style={{ width: `${industryCounts[0] && industryCounts[0][1] ? count / industryCounts[0][1] * 100 : 0}%` }} /></div></div>)}</div> : <p className="empty-message">No companies returned by HubSpot.</p>}
        </section>
        <section className="panel due-panel">
          <div className="panel-heading"><h2>Follow-ups due</h2><span className="panel-tag">{dueNow.length}</span></div>
          {loading ? <p className="empty-message">Loading follow-ups…</p> : dueNow.length === 0 ? <p className="empty-message">Nothing due today. You are all caught up.</p> : dueNow.slice(0, 5).map((activity) => {
            const phone = data.companies.find((company) => company.hubspotId === activity.companyHubSpotId)?.phone;
            return (
              <div className="due-row" key={activity.hubspotId}>
                <div><strong>{activity.title}</strong><span>{activity.companyName}</span></div>
                <span className={`status ${activity.dueDate < today ? "status-overdue" : "status-pending"}`}>{activity.dueDate < today ? "Overdue" : "Today"}</span>
                {telHref(phone) && <a className="button-secondary" href={telHref(phone)}>Call</a>}
              </div>
            );
          })}
          <button className="text-button" onClick={() => goTo("Activities & Follow-ups")}>View all follow-ups <ArrowRight size={16} /></button>
        </section>
      </div>
      <section className="panel activity-panel"><div className="panel-heading"><div><h2>Newest businesses</h2></div><span className="panel-tag">{plural(data.companies.length, "company", "companies")}</span></div><div className="table-scroll"><table><thead><tr><th>Business</th><th>Pinbirds ID</th><th>Industry</th><th>Priority</th><th>Lead status</th></tr></thead><tbody>{newestCompanies.map((company) => <tr key={company.hubspotId}><td className="company-cell">{company.name}</td><td>{company.pbId || "Pending"}</td><td>{company.industry}</td><td>{company.priority}</td><td>{company.status}</td></tr>)}{!loading && data.companies.length === 0 && <tr><td colSpan="5"><div className="empty-message">No live HubSpot companies available.</div></td></tr>}</tbody></table></div></section>
    </div>
  );
}

function CallingWorkspace() {
  const blankForm = () => ({ contactHubSpotId: "", subject: "Call follow-up", dueDate: getActivityDateOffset(1), notes: "" });
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [deals, setDeals] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(blankForm);

  async function load({ quiet = false } = {}) {
    if (!quiet) setLoading(true);
    setError("");
    try {
      const [companyResult, contactResult] = await Promise.all([syncHubSpotCompanies(), syncHubSpotContacts()]);
      const queue = [...companyResult.companies].sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.name.localeCompare(b.name));
      setCompanies(queue);
      setContacts(contactResult.contacts);
      setSelectedId((current) => (queue.some((item) => item.hubspotId === current) ? current : queue[0]?.hubspotId || ""));
      setLoading(false);
      // Extra context for the call. A failure here must not block calling.
      const [social, dealResult] = await Promise.allSettled([fetchSocialProfiles(), syncHubSpotDeals()]);
      setProfiles(social.status === "fulfilled" ? social.value.profiles || [] : null);
      setDeals(dealResult.status === "fulfilled" ? dealResult.value.deals : null);
    } catch (err) {
      setError(err.message || "Could not load HubSpot prospect queue.");
    } finally {
      setLoading(false);
    }
  }
  useSectionData(load);

  const selected = companies.find((item) => item.hubspotId === selectedId) || null;
  const linkedContacts = selected ? contacts.filter((contact) => contact.companyHubSpotId === selected.hubspotId) : [];
  const social = selected && profiles ? profiles.filter((profile) => String(profile.company_hubspot_id) === selected.hubspotId) : [];
  const companyDeals = selected && deals ? deals.filter((deal) => deal.companyHubSpotId === selected.hubspotId) : [];
  const filtered = companies.filter((item) => `${item.name} ${item.industry} ${item.city} ${item.phone}`.toLowerCase().includes(search.toLowerCase()));

  async function createFollowUp(event) {
    event.preventDefault();
    setSaving(true); setMessage(""); setError("");
    try {
      const timestamp = new Date(`${form.dueDate}T10:00:00`).getTime();
      await callCommandCenter("createActivity", {
        properties: { hs_task_subject: form.subject || "Call follow-up", hs_task_body: form.notes, hs_task_type: "CALL", hs_task_status: "NOT_STARTED", hs_task_priority: "MEDIUM", hs_timestamp: String(timestamp) },
        companyId: selected?.hubspotId || undefined,
        contactId: form.contactHubSpotId || undefined,
      });
      setMessage("Call follow-up created in HubSpot.");
      setShowForm(false);
      setForm(blankForm());
    } catch (err) {
      setError(err.message || "Could not create follow-up.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-content calling-page">
      <div className="page-heading">
        <div><h1>Calling Workspace</h1><p>High-priority businesses are listed first.</p></div>
        <button className="button-secondary" onClick={() => { invalidate(); load(); }} disabled={loading}>{loading ? "Loading…" : "Refresh prospects"}</button>
      </div>
      {error && !showForm && <div className="integration-alert" role="alert">{error}</div>}
      {message && <div className="integration-success" role="status">{message}</div>}

      <div className="calling-layout">
        <section className="panel prospect-queue">
          <div className="queue-search"><Search size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, city or phone…" /></div>
          <p className="queue-total">{plural(filtered.length, "business", "businesses")}</p>
          <div className="prospect-list">
            {filtered.map((company) => (
              <button key={company.hubspotId} className={`prospect-row ${selectedId === company.hubspotId ? "selected" : ""}`} onClick={() => setSelectedId(company.hubspotId)}>
                <span className="prospect-initial">{company.name.charAt(0)}</span>
                <span className="prospect-info">
                  <strong>{company.name}</strong>
                  <span>{company.industry}</span>
                  <span className="prospect-meta"><span className="status">{company.status}</span><span className={`priority ${company.priority.toLowerCase()}`}>{company.priority}</span></span>
                </span>
              </button>
            ))}
            {!loading && filtered.length === 0 && <p className="empty-message">No matching HubSpot companies.</p>}
          </div>
        </section>

        <section className="panel business-intelligence">
          {!selected ? <p className="empty-message">{loading ? "Loading live prospects…" : "Select a company from the calling queue."}</p> : (
            <>
              <div className="business-title">
                <div><h2>{selected.name}</h2><p>{selected.subIndustry} · {selected.city}</p></div>
                <span className={`priority ${selected.priority.toLowerCase()}`}>{selected.priority} priority</span>
              </div>
              <div className="call-actions">
                {telHref(selected.phone)
                  ? <a className="button-call" href={telHref(selected.phone)}><PhoneCall size={20} /> Call {selected.phone}</a>
                  : <span className="no-phone">No phone number in HubSpot</span>}
                {webHref(selected.website) && <a className="button-secondary" href={webHref(selected.website)} target="_blank" rel="noreferrer">Open website <ArrowUpRight size={16} /></a>}
                <button className="button-secondary" onClick={() => { setError(""); setMessage(""); setForm((current) => (current.dueDate < getActivityDateOffset(0) ? { ...current, dueDate: getActivityDateOffset(1) } : current)); setShowForm(true); }}>Schedule follow-up</button>
              </div>

              <div className="business-facts">
                <div><span>Lead status</span><strong>{selected.status}</strong></div>
                <div><span>Industry</span><strong>{selected.industry}</strong></div>
                <div className="fact-wide"><span>Website</span><strong>{selected.website}</strong></div>
                <div><span>Interested in</span><strong>{selected.services.join(", ") || "Not set"}</strong></div>
              </div>

              <h3>Social media</h3>
              {profiles === null ? <p className="empty-message">Social numbers could not be loaded.</p> : social.length ? (
                <div className="follower-grid">
                  {social.map((profile) => (
                    <a key={profile.id} className="follower-card" target="_blank" rel="noreferrer" href={webHref(profile.profile_url) || (profile.platform === "Instagram" ? `https://www.instagram.com/${profile.username}/` : undefined)}>
                      <span>{profile.platform}</span>
                      <strong>{profile.followers_count == null ? "—" : Number(profile.followers_count).toLocaleString("en-IN")}</strong>
                      <small>{profile.platform === "YouTube" ? "subscribers" : "followers"} · @{profile.username}</small>
                    </a>
                  ))}
                </div>
              ) : <p className="empty-message">No social profiles saved. Add them in Social Intelligence.</p>}

              <h3>Contacts</h3>
              {linkedContacts.length ? linkedContacts.map((contact) => (
                <div className="cc-contact-row" key={contact.hubspotId}>
                  <div><strong>{`${contact.firstName} ${contact.lastName}`.trim() || contact.email || "Contact"}</strong><span>{contact.jobTitle || "Role not set"}</span></div>
                  <span>{contact.phone || "Phone not set"}</span>
                  {contact.phone && <a className="button-secondary" href={telHref(contact.phone)}>Call</a>}
                </div>
              )) : <p className="empty-message">No associated HubSpot contacts found.</p>}

              <h3>Deals</h3>
              {deals === null ? <p className="empty-message">Deals could not be loaded.</p> : companyDeals.length ? companyDeals.map((deal) => (
                <div className="cc-contact-row" key={deal.hubspotId}>
                  <div><strong>{deal.name}</strong><span>{deal.stage}</span></div>
                  <span>{formatINR(deal.amount)}</span>
                </div>
              )) : <p className="empty-message">No deals yet.</p>}
            </>
          )}
        </section>
      </div>

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal" role="dialog" aria-modal="true">
            <div className="panel-heading"><h2>Schedule call follow-up</h2><button className="modal-close" aria-label="Close" onClick={() => setShowForm(false)}>×</button></div>
            <form onSubmit={createFollowUp}>
              {error && <div className="integration-alert" role="alert">{error}</div>}
              <div className="business-form-grid">
                <label className="full-width-field">Subject<input value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} required /></label>
                <label>Associated contact<select value={form.contactHubSpotId} onChange={(event) => setForm({ ...form, contactHubSpotId: event.target.value })}><option value="">No contact</option>{linkedContacts.map((contact) => <option key={contact.hubspotId} value={contact.hubspotId}>{`${contact.firstName} ${contact.lastName}`.trim() || contact.email}</option>)}</select></label>
                <label>Due date<input type="date" value={form.dueDate} onChange={(event) => setForm({ ...form, dueDate: event.target.value })} required /></label>
                <label className="full-width-field">Notes<textarea rows="3" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} /></label>
              </div>
              <div className="business-form-actions"><button type="button" className="button-secondary" onClick={() => setShowForm(false)}>Cancel</button><button className="button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Create follow-up"}</button></div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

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
  const { target } = useContext(SectionContext);
  const [shownTarget, setShownTarget] = useState(null);
  if (target && target !== shownTarget) {
    setShownTarget(target);
    setSearchTerm(target.name);
    setPriorityFilter("All");
    setSelectedId(target.id);
  }

  async function loadBusinessWorkspace({ showRefresh = false, quiet = false } = {}) {
    if (showRefresh) { invalidate(); setRefreshing(true); }
    else if (!quiet) setLoading(true);
    setError("");

    const errors = [];
    try {
      const [companyResult, contactResult] = await Promise.all([syncHubSpotCompanies(), syncHubSpotContacts()]);

      const [dealResultSettled, socialResultSettled, clientResultSettled] = await Promise.allSettled([
        syncHubSpotDeals(),
        fetchSocialProfiles(),
        fetchClients(),
      ]);

      const dealResult = dealResultSettled.status === "fulfilled" ? dealResultSettled.value : null;
      const socialResult = socialResultSettled.status === "fulfilled" ? socialResultSettled.value : null;
      const clientResult = clientResultSettled.status === "fulfilled" ? clientResultSettled.value : null;

      if (!dealResult) errors.push("Deals: " + (dealResultSettled.reason?.message || "could not load"));
      if (!socialResult) errors.push("Social profiles: " + (socialResultSettled.reason?.message || "could not load"));
      if (!clientResult) errors.push("Client accounts: " + (clientResultSettled.reason?.message || "could not load"));

      let activityResult = null;
      try {
        activityResult = await syncHubSpotActivities();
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

  useSectionData(loadBusinessWorkspace);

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
          <h1>Businesses</h1>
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
        <div className="business-summary-card"><span>Total businesses</span><strong>{loading ? "—" : businesses.length}</strong></div>
        <div className="business-summary-card"><span>High priority</span><strong>{loading ? "—" : highPriorityCount}</strong></div>
        <div className="business-summary-card"><span>Contacts</span><strong>{loading ? "—" : contacts.length}</strong></div>
        <div className="business-summary-card"><span>Deals</span><strong>{loading ? "—" : deals.length}</strong></div>
        <div className="business-summary-card"><span>New prospects</span><strong>{loading ? "—" : newProspectCount}</strong></div>
      </div>

      <div className="business-360-layout">
        <aside className="panel business-directory-panel">
          <div className="panel-heading">
            <div><h2>By industry</h2></div>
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
                  <div><strong>{selectedContacts.length}</strong><span>Contacts</span></div>
                  <div><strong>{selectedSocialProfiles.length}</strong><span>Social profiles</span></div>
                  <div><strong>{selectedDeals.length}</strong><span>All deals</span></div>
                  <div><strong>{selectedActivities.length}</strong><span>Activities</span></div>
                </div>
              </section>

              <section className="panel business-360-section">
                <div className="panel-heading"><div><h3>Business information</h3></div></div>
                <div className="business-360-fields">
                  <div><span>HubSpot ID</span><strong>{selectedBusiness.hubspotId}</strong></div>
                  <div><span>Industry</span><strong>{selectedBusiness.industry}</strong></div>
                  <div><span>Sub-industry</span><strong>{selectedBusiness.subIndustry}</strong></div>
                  <div><span>Location</span><strong>{selectedBusiness.city}</strong></div>
                  <div><span>Phone</span><strong>{selectedBusiness.phone}</strong></div>
                  <div className="fact-wide"><span>Website</span><strong>{selectedBusiness.website}</strong></div>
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
                  <span>Interested services</span>
                  <div className="service-tags">
                    {selectedBusiness.services.length
                      ? selectedBusiness.services.map((service) => <span key={service}>{service}</span>)
                      : <small>No services assigned.</small>}
                  </div>
                </div>
              </section>

              <section className="panel business-360-section">
                <div className="panel-heading"><div><h3>Associated contacts</h3></div><span className="panel-tag">{plural(selectedContacts.length, "contact", "contacts")}</span></div>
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
                <div className="panel-heading"><div><h3>Social profiles & audience</h3></div><span className="panel-tag">{plural(selectedSocialProfiles.length, "profile", "profiles")}</span></div>
                {selectedSocialProfiles.length ? (
                  <div className="business-360-social-grid">
                    {selectedSocialProfiles.map((profile) => (
                      <article className="business-360-social-card" key={profile.id}>
                        <div className="business-360-social-heading">
                          <strong>{profile.platform}</strong>
                          <span className="status">{profile.sync_status || "Manual"}</span>
                        </div>
                        <a href={webHref(profile.profile_url) || (profile.platform === "Instagram" ? "https://www.instagram.com/" + profile.username + "/" : undefined)} target="_blank" rel="noreferrer">
                          @{profile.username} <ArrowUpRight size={13} />
                        </a>
                        <div className="business-360-social-metrics">
                          <div><strong>{formatCount(profile.followers_count)}</strong><span>Followers</span></div>
                          <div><strong>{formatCount(profile.following_count)}</strong><span>Following</span></div>
                          <div><strong>{formatCount(profile.media_count)}</strong><span>Posts</span></div>
                          <div><strong>{profile.average_engagement_rate == null ? "—" : Number(profile.average_engagement_rate).toFixed(2) + "%"}</strong><span>Engagement</span></div>
                        </div>
                        <small>Last synced: {formatDate(profile.last_synced_at)}</small>
                        {profile.sync_error && <small className="business-360-error">{profile.sync_error}</small>}
                      </article>
                    ))}
                  </div>
                ) : <p className="empty-message">No social profiles are saved for this company. Add them in Social Intelligence.</p>}
              </section>

              <section className="panel business-360-section">
                <div className="panel-heading"><div><h3>Deals & sales history</h3></div><span className="panel-tag">{selectedDeals.length} total · open and closed</span></div>
                {selectedDeals.length ? (
                  <div className="business-360-table-wrap">
                    <table className="business-360-table">
                      <thead><tr><th>Deal</th><th>Value</th><th>Pipeline / stage</th><th>Contact</th><th>Close date</th></tr></thead>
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
                <div className="panel-heading"><div><h3>Calls, tasks & follow-ups</h3></div><span className="panel-tag">{plural(selectedActivities.length, "activity", "activities")}</span></div>
                {selectedActivities.length ? (
                  <div className="business-360-timeline">
                    {selectedActivities.map((activity) => (
                      <article className="business-360-timeline-item" key={activity.hubspotId}>
                        <div className="business-360-timeline-marker" />
                        <div className="business-360-timeline-content">
                          <div><strong>{activity.title}</strong><span className="status">{activity.status}</span></div>
                          <p>{activity.type} · {formatLocalDate(activity.dueDate) || "No due date"} · {activity.owner}</p>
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
                <div className="panel-heading"><div><h3>Client account</h3></div><span className="panel-tag">{selectedClientAccount ? "Registered" : "Not registered"}</span></div>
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
function Contacts() {
  const [contacts, setContacts] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("All");
  const [selectedId, setSelectedId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [syncMessage, setSyncMessage] = useState("");
  const { target } = useContext(SectionContext);
  const [shownTarget, setShownTarget] = useState(null);
  if (target && target !== shownTarget) {
    setShownTarget(target);
    setSearch(target.name);
    setCompanyFilter("All");
    setSelectedId(target.id);
  }
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    companyId: "",
    jobTitle: "",
    email: "",
    phone: "",
    whatsapp: "",
  });

  async function loadContacts({ showRefresh = false, quiet = false } = {}) {
    if (showRefresh) { invalidate(); setRefreshing(true); }
    else if (!quiet) setLoading(true);
    setError("");
    if (!quiet) setSyncMessage("");
    const isLatest = beginRequest();

    try {
      const result = await syncHubSpotContacts();
      if (!isLatest()) return;
      setContacts(result.contacts);
      setCompanies(result.companies);
      setSelectedId((current) => result.contacts.some((contact) => contact.id === current)
        ? current
        : (result.contacts[0]?.id || ""));
      if (!quiet) setSyncMessage(
        `${result.contacts.length} live HubSpot contacts loaded · ${result.newlyRegistered} new Pinbirds IDs assigned` +
        (result.hasMore ? " · First 2,000 records loaded" : "")
      );
    } catch (loadError) {
      console.error("Contacts HubSpot sync failed:", loadError);
      setError(loadError.message || "Could not load HubSpot contacts.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const beginRequest = useLatestRequest();
  useSectionData(loadContacts);

  const selectedContact = contacts.find((contact) => contact.id === selectedId) || null;
  const filteredContacts = contacts.filter((contact) => {
    const searchText = [
      contact.firstName,
      contact.lastName,
      contact.jobTitle,
      contact.email,
      contact.phone,
      contact.companyName,
      contact.hubspotId,
      contact.pbId,
    ].join(" ").toLowerCase();
    const matchesSearch = searchText.includes(search.toLowerCase());
    const matchesCompany = companyFilter === "All" || contact.companyId === companyFilter;
    return matchesSearch && matchesCompany;
  });
  const associatedCount = contacts.filter((contact) => contact.companyHubSpotId).length;
  const newLeadCount = contacts.filter((contact) => /new|lead/i.test(contact.leadStatus)).length;

  function updateContactForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function saveContact(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const company = companies.find((item) => item.id === form.companyId);
    const properties = {
      firstname: form.firstName.trim(),
      lastname: form.lastName.trim(),
      jobtitle: form.jobTitle.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      mobilephone: form.whatsapp.trim(),
    };
    Object.keys(properties).forEach((key) => {
      if (!properties[key]) delete properties[key];
    });

    try {
      const data = await callCommandCenter("createContact", { properties, companyId: company?.hubspotId || "" });
      const refreshed = await syncHubSpotContacts();
      setContacts(refreshed.contacts);
      setCompanies(refreshed.companies);
      const createdId = String(data.contact?.id || "");
      const created = refreshed.contacts.find((contact) => contact.hubspotId === createdId);
      if (created) setSelectedId(created.id);
      setSyncMessage(
        `Contact created in HubSpot · ${data.contact?.pb_id || "Pinbirds ID assigned"}` +
        (data.associationWarning ? ` · Company association warning: ${data.associationWarning}` : "")
      );
      setShowForm(false);
      setForm({ firstName: "", lastName: "", companyId: "", jobTitle: "", email: "", phone: "", whatsapp: "" });
    } catch (saveError) {
      console.error("HubSpot contact creation failed:", saveError);
      setError(saveError.message || "Could not save contact.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page-content contacts-page">
      <div className="page-heading">
        <div>
          <h1>Contacts</h1>
          <p>Live people records synchronized from HubSpot with Pinbirds contact IDs.</p>
        </div>
        <div className="heading-actions">
          <button className="button-secondary" onClick={() => loadContacts({ showRefresh: true })} disabled={loading || refreshing}>
            {refreshing ? "Syncing…" : "Refresh / Sync"}
          </button>
          <a className="button-secondary" href="https://app.hubspot.com" target="_blank" rel="noreferrer">Open HubSpot <ArrowUpRight size={15} /></a>
          <button className="button-primary" onClick={() => { setError(""); setShowForm(true); }}><Plus size={16} /> Add contact</button>
        </div>
      </div>

      {error && <div className="integration-alert" role="alert">HubSpot Contacts: {error}</div>}
      {syncMessage && <p className="small-disclaimer">{syncMessage}</p>}

      <div className="business-summary">
        <div className="business-summary-card"><span>Total contacts</span><strong>{loading ? "—" : contacts.length}</strong></div>
        <div className="business-summary-card"><span>Associated with companies</span><strong>{loading ? "—" : associatedCount}</strong></div>
        <div className="business-summary-card"><span>New / lead stage</span><strong>{loading ? "—" : newLeadCount}</strong></div>
      </div>

      <section className="panel businesses-table-panel">
        <div className="business-toolbar">
          <div className="business-search">
            <Search size={16} />
            <input placeholder="Search contacts, companies, email or HubSpot ID…" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <select value={companyFilter} onChange={(event) => setCompanyFilter(event.target.value)}>
            <option value="All">All companies</option>
            {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
          </select>
        </div>

        <div className="business-result-count">
          {loading ? "Loading HubSpot contacts…" : `Showing ${filteredContacts.length} of ${contacts.length} HubSpot contacts`}
          
        </div>

        <div className="table-scroll">
          <table className="contacts-table">
            <thead><tr>
              <th>Contact / Pinbirds ID</th><th>Associated company</th><th>Job title</th><th>Email</th><th>Phone</th><th>Lead status</th><th>Action</th>
            </tr></thead>
            <tbody>
              {filteredContacts.map((contact) => (
                <tr key={contact.id} className={selectedId === contact.id ? "selected-business-row" : ""}>
                  <td><button className="business-name-button" onClick={() => setSelectedId(contact.id)}>
                    <strong>{`${contact.firstName} ${contact.lastName}`.trim() || "Unnamed contact"}</strong>
                    <small>{contact.pbId || "Pinbirds ID pending"} · HS {contact.hubspotId}</small>
                  </button></td>
                  <td>{contact.companyName}</td>
                  <td>{contact.jobTitle || "Not set"}</td>
                  <td>{contact.email ? <a href={`mailto:${contact.email}`}>{contact.email}</a> : "Not set"}</td>
                  <td>{contact.phone ? <a href={telHref(contact.phone)}>{contact.phone}</a> : "Not set"}</td>
                  <td>{contact.leadStatus}</td>
                  <td><button className="view-business-button" onClick={() => setSelectedId(contact.id)}>View →</button></td>
                </tr>
              ))}
              {!loading && filteredContacts.length === 0 && <tr><td colSpan="7"><div className="empty-message">{error ? "Contacts could not be loaded. Check the integration error above." : "No HubSpot contacts match this search or company filter."}</div></td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      {selectedContact && (
        <section className="panel contact-detail-panel">
          <div className="panel-heading">
            <div>
              <h2>{`${selectedContact.firstName} ${selectedContact.lastName}`.trim() || "Unnamed contact"}</h2>
              <p>{selectedContact.jobTitle || "No job title specified"} · {selectedContact.pbId || "Pinbirds ID pending"}</p>
            </div>
            
          </div>
          <div className="business-detail-grid">
            <div><span>Associated company</span><strong>{selectedContact.companyName}</strong></div>
            <div><span>Email</span><strong>{selectedContact.email || "Not set"}</strong></div>
            <div><span>Phone</span><strong>{selectedContact.phone || "Not set"}</strong></div>
            <div><span>WhatsApp / mobile</span><strong>{selectedContact.whatsapp || "Not set"}</strong></div>
            <div><span>Lead status</span><strong>{selectedContact.leadStatus}</strong></div>
            <div><span>HubSpot record ID</span><strong>{selectedContact.hubspotId}</strong></div>
            <div><span>Original source</span><strong>{selectedContact.source}</strong></div>
            <div><span>Created</span><strong>{selectedContact.createdAt ? new Date(selectedContact.createdAt).toLocaleDateString("en-IN") : "Not returned"}</strong></div>
            <div><span>Last updated</span><strong>{selectedContact.updatedAt ? new Date(selectedContact.updatedAt).toLocaleDateString("en-IN") : "Not returned"}</strong></div>
          </div>
        </section>
      )}

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal" role="dialog" aria-modal="true">
            <div className="panel-heading">
              <div><h2>Add a contact</h2></div>
              <button type="button" className="modal-close" aria-label="Close" onClick={() => setShowForm(false)}>×</button>
            </div>
            <form onSubmit={saveContact}>{error && <div className="integration-alert" role="alert">{error}</div>}
              <div className="business-form-grid">
                <label>First name *<input name="firstName" value={form.firstName} onChange={updateContactForm} required placeholder="Anaya" /></label>
                <label>Last name<input name="lastName" value={form.lastName} onChange={updateContactForm} placeholder="Kulkarni" /></label>
                <label>Associated company<select name="companyId" value={form.companyId} onChange={updateContactForm}>
                  <option value="">No associated company</option>
                  {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
                </select></label>
                <label>Job title<input name="jobTitle" value={form.jobTitle} onChange={updateContactForm} placeholder="Founder / Clinic Owner" /></label>
                <label>Email<input type="email" name="email" value={form.email} onChange={updateContactForm} placeholder="name@example.com" /></label>
                <label>Phone<input name="phone" value={form.phone} onChange={updateContactForm} placeholder="+91..." /></label>
                <label>WhatsApp / mobile<input name="whatsapp" value={form.whatsapp} onChange={updateContactForm} placeholder="+91..." /></label>
              </div>
              <div className="business-form-actions">
                <button type="button" className="button-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="button-primary" disabled={saving}>{saving ? "Saving to HubSpot…" : <><Plus size={15} /> Create in HubSpot</>}</button>
              </div>
            </form>
            <p className="small-disclaimer">This creates a real HubSpot contact, optionally associates it with the selected company, and assigns a Pinbirds contact ID.</p>
          </div>
        </div>
      )}
    </div>
  );
}


function SocialIntelligence() {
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

  async function load({ quiet = false } = {}) {
    if (!quiet) setLoading(true);
    setError("");
    try {
      const isLatest = beginRequest();
      const [companyResult, socialResult] = await Promise.all([syncHubSpotCompanies(), fetchSocialProfiles()]);
      if (!isLatest()) return;
      setCompanies(companyResult.companies || []); setProfiles(socialResult.profiles || []);
      setForm((current) => ({ ...current, companyHubSpotId: current.companyHubSpotId || companyResult.companies[0]?.hubspotId || "" }));
    } catch (err) { setError(err.message || "Social Intelligence could not load."); }
    finally { setLoading(false); }
  }
  const beginRequest = useLatestRequest();
  useSectionData(load);
  const visible = profiles.filter((profile) => `${profile.company_name} ${profile.username} ${profile.platform}`.toLowerCase().includes(search.toLowerCase()) && (platform === "All" || profile.platform === platform));

  async function saveProfile(event) {
    event.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const company = companies.find((item) => item.hubspotId === form.companyHubSpotId);
      if (!company) throw new Error("Select a HubSpot company.");
      await callCommandCenter("socialUpsert", { ...form, companyName: company.name, companyPbId: company.pbId });
      setMessage("Social profile saved to Supabase."); setShowForm(false);
      setForm({ companyHubSpotId: company.hubspotId, platform: "Instagram", username: "", profileUrl: "" });
      await load({ quiet: true });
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
      await load({ quiet: true });
    } catch (err) { setError(err.message || `${profile.platform} sync failed.`); }
    finally { setSaving(false); }
  }

  async function deleteProfile(profile) {
    if (!window.confirm(`Remove @${profile.username} from Social Intelligence?`)) return;
    setSaving(true); setError("");
    try { await callCommandCenter("socialDelete", { profileId: profile.id }); await load({ quiet: true }); setMessage("Social profile removed."); }
    catch (err) { setError(err.message || "Could not remove profile."); }
    finally { setSaving(false); }
  }

  const count = (value) => value == null || !Number.isFinite(Number(value)) ? "—" : Number(value).toLocaleString("en-IN");
  const syncable = (item) => ["Instagram", "Facebook", "YouTube"].includes(item.platform);

  return <div className="page-content social-page">
    <div className="page-heading"><div><h1>Social Intelligence</h1><p>Cross-platform public metrics and client performance snapshots.</p></div><div className="heading-actions"><button className="button-secondary" onClick={() => { invalidate(); load(); }} disabled={loading || saving}>Refresh</button><button className="button-primary" onClick={() => { setError(""); setShowForm(true); }}><Plus size={15}/> Add profile</button></div></div>
    <div className="social-summary">
      <div className="business-summary-card"><span>Total profiles</span><strong>{profiles.length}</strong></div>
      <div className="business-summary-card"><span>Instagram</span><strong>{profiles.filter((item) => item.platform === "Instagram").length}</strong></div>
      <div className="business-summary-card"><span>Facebook</span><strong>{profiles.filter((item) => item.platform === "Facebook").length}</strong></div>
      <div className="business-summary-card"><span>YouTube</span><strong>{profiles.filter((item) => item.platform === "YouTube").length}</strong></div>
    </div>
    {error && <div className="integration-alert" role="alert">{error}</div>}
    {message && <div className="integration-success" role="status">{message}</div>}
    <section className="panel">
      <div className="cc-toolbar"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search company or username…"/><select value={platform} onChange={(event) => setPlatform(event.target.value)}><option>All</option><option>Instagram</option><option>Facebook</option><option>YouTube</option><option>LinkedIn</option></select></div>
      <div className="business-result-count">Showing {visible.length} of {profiles.length} saved social profiles </div>
      <div className="table-scroll"><table className="cc-table"><thead><tr><th>Business</th><th>Platform</th><th>Followers</th><th>Views</th><th>Following</th><th>Posts</th><th>Engagement</th><th>Status</th><th>Action</th></tr></thead><tbody>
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
    <details className="help-note"><summary>About these numbers</summary><p className="small-disclaimer">Instagram metrics use the existing Meta Business Discovery connection. YouTube subscriber and lifetime view totals are public channel statistics from YouTube Data API; subscriber counts may be rounded by YouTube. YouTube watch time and audience-retention reports require the channel owner to authorise YouTube Analytics access, and retention is reported per video. The standard YouTube Analytics API does not expose the Studio returning-viewers metric. Facebook follower counts require Page access or approved Meta public Page metadata access; Page Insights may require a Page-admin connection. Private analytics for third-party accounts cannot be retrieved without the account owner's authorisation.</p></details>
    {showForm && <div className="business-modal-backdrop"><div className="business-modal" role="dialog" aria-modal="true"><div className="panel-heading"><div><h2>Add account</h2></div><button className="modal-close" aria-label="Close" onClick={() => setShowForm(false)}>×</button></div><form onSubmit={saveProfile}>{error && <div className="integration-alert" role="alert">{error}</div>}<div className="business-form-grid"><label className="full-width-field">HubSpot company<select value={form.companyHubSpotId} onChange={(event) => setForm({ ...form, companyHubSpotId: event.target.value })} required><option value="">Select company</option>{companies.map((company) => <option key={company.hubspotId} value={company.hubspotId}>{company.name}</option>)}</select></label><label>Platform<select value={form.platform} onChange={(event) => setForm({ ...form, platform: event.target.value })}><option>Instagram</option><option>Facebook</option><option>YouTube</option><option>LinkedIn</option></select></label><label>Username / handle *<input value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value.replace(/^@/, "") })} placeholder="brandhandle" required/></label><label className="full-width-field">Profile URL<input value={form.profileUrl} onChange={(event) => setForm({ ...form, profileUrl: event.target.value })} placeholder="Paste the full social profile URL"/></label></div><div className="business-form-actions"><button type="button" className="button-secondary" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="button-primary" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button></div></form></div></div>}
  </div>;
}

const industryCatalog = [
  {
    name: "Healthcare",
    description: "Healthcare providers, medical practices and wellness clinics.",
    subIndustries: [
      "Doctors & Specialty Clinics",
      "Hospitals & Nursing Homes",
      "Dental Clinics",
      "Skin, Hair & Aesthetic Clinics",
      "Diagnostic & Pathology Centers",
      "Physiotherapy & Wellness Centers",
    ],
  },
  {
    name: "Education",
    description: "Educational institutions, coaching and professional training.",
    subIndustries: [
      "Schools & Preschools",
      "Coaching Classes",
      "Colleges & Educational Institutes",
      "Training Institutes",
      "Skill Development & Vocational Institutes",
      "EdTech & Online Education",
    ],
  },
  {
    name: "Interior Design & Architecture",
    description: "Design studios, architecture practices and renovation businesses.",
    subIndustries: [
      "Interior Designers",
      "Architects",
      "Home Renovation Companies",
      "Modular Kitchen Designers",
      "Furniture & Interior Brands",
      "Turnkey Contractors",
    ],
  },
  {
    name: "Restaurants & Cafés",
    description: "Food businesses, restaurants, cafés and speciality food brands.",
    subIndustries: [
      "Restaurants",
      "Cafés & Coffee Shops",
      "Cloud Kitchens",
      "Bakeries & Dessert Brands",
      "QSR & Fast Food Brands",
      "Catering & Food Businesses",
    ],
  },
  {
    name: "Beauty & Wellness",
    description: "Beauty, personal care, salon and wellness businesses.",
    subIndustries: [
      "Salons",
      "Beauty Clinics",
      "Hair Studios",
      "Makeup Studios",
      "Spas & Wellness Centers",
      "Nail, Lash & Beauty Studios",
    ],
  },
  {
    name: "Real Estate",
    description: "Property development, sales, construction and management.",
    subIndustries: [
      "Builders & Developers",
      "Real Estate Agencies",
      "Property Consultants",
      "Construction Companies",
      "Commercial Real Estate",
      "Property Management Companies",
    ],
  },
];

function IndustryIntelligence() {
  const [companies, setCompanies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState("Healthcare");
  const [selectedSubIndustry, setSelectedSubIndustry] = useState(null);
  const [search, setSearch] = useState("");
  async function load({ quiet = false } = {}) { if (!quiet) setLoading(true); setError(""); try { const result = await syncHubSpotCompanies(); setCompanies(result.companies || []); } catch (err) { setError(err.message || "Unable to load HubSpot companies."); } finally { setLoading(false); } }
  useSectionData(load);
  const normalize = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const selectedCategory = industryCatalog.find((item) => item.name === selectedIndustry);
  const matchesIndustry = (company, industry) => { const a = normalize(company.industry); const b = normalize(industry.name); return a.includes(b) || b.includes(a) || (b === "healthcare" && a.includes("health")); };
  const matchingIndustries = industryCatalog.filter((item) => `${item.name} ${item.subIndustries.join(" ")}`.toLowerCase().includes(search.toLowerCase()));
  const industryCompanies = companies.filter((company) => selectedCategory && matchesIndustry(company, selectedCategory));
  const matchingBusinesses = industryCompanies.filter((company) => !selectedSubIndustry || normalize(company.subIndustry).includes(normalize(selectedSubIndustry)) || normalize(selectedSubIndustry).includes(normalize(company.subIndustry)));
  return <div className="page-content industry-page"><div className="page-heading"><div><h1>Industry Intelligence</h1><p>Explore live HubSpot businesses by industry and sub-industry.</p></div><button className="button-secondary" onClick={() => { invalidate(); load(); }} disabled={loading}>Refresh companies</button></div>
    {error && <div className="integration-alert" role="alert">{error}</div>}<div className="industry-overview"><div className="industry-overview-card"><span>Industry categories</span><strong>{industryCatalog.length}</strong><small>Pinbirds target markets</small></div><div className="industry-overview-card"><span>Sub-industries</span><strong>{industryCatalog.reduce((sum, item) => sum + item.subIndustries.length, 0)}</strong><small>Classification directory</small></div><div className="industry-overview-card"><span>Live HubSpot companies</span><strong>{loading ? "—" : companies.length}</strong><small>Actual CRM records</small></div></div>
    <section className="panel industry-directory"><div className="panel-heading"><div><h2>Choose an industry</h2></div></div><div className="industry-search"><Search size={16}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search industries or sub-industries…"/></div><div className="industry-card-grid">{matchingIndustries.map((industry) => <button key={industry.name} className={`industry-select-card ${selectedIndustry === industry.name ? "industry-selected" : ""}`} onClick={() => { setSelectedIndustry(industry.name); setSelectedSubIndustry(null); }}><div className="industry-card-top"><span className="industry-card-number">{String(industryCatalog.indexOf(industry) + 1).padStart(2, "0")}</span><Network size={19}/></div><strong>{industry.name}</strong><p>{industry.description}</p><div className="industry-card-bottom"><span>{industry.subIndustries.length} sub-industries</span><span>{(() => { const n = companies.filter((company) => matchesIndustry(company, industry)).length; return `${n} live ${n === 1 ? "company" : "companies"}`; })()}</span></div></button>)}</div></section>
    {selectedCategory && <section className="industry-detail-layout"><div className="panel subindustry-panel"><div className="panel-heading"><div><h2>{selectedCategory.name}</h2></div><span className="queue-count">{selectedCategory.subIndustries.length}</span></div><p className="industry-description">{selectedCategory.description}</p><div className="subindustry-list">{selectedCategory.subIndustries.map((sub, index) => { const count = industryCompanies.filter((company) => normalize(company.subIndustry).includes(normalize(sub)) || normalize(sub).includes(normalize(company.subIndustry))).length; return <button key={sub} className={`subindustry-item ${selectedSubIndustry === sub ? "subindustry-selected" : ""}`} onClick={() => setSelectedSubIndustry(selectedSubIndustry === sub ? null : sub)}><span className="subindustry-index">{String(index + 1).padStart(2, "0")}</span><span className="subindustry-name">{sub}</span><span className="subindustry-count">{count} companies</span><ArrowRight size={15}/></button>; })}</div></div><div className="panel industry-business-panel"><div className="panel-heading"><div><h2>{selectedSubIndustry || selectedCategory.name}</h2></div><span className="queue-count">{matchingBusinesses.length}</span></div>{matchingBusinesses.length ? matchingBusinesses.map((company) => <div className="industry-business-item" key={company.hubspotId}><div><strong>{company.name}</strong><span>{company.city}</span><small>{company.subIndustry}</small></div><span className="panel-tag">{company.pbId}</span></div>) : <div className="empty-message">{loading ? "Loading companies…" : "No live HubSpot companies match this category yet."}</div>}</div></section>}
  </div>;
}

const serviceCatalog = [
  {
    name: "Digital Marketing",
    code: "01",
    description:
      "Overall marketing direction for a brand or campaign, including strategy, planning, campaigns and performance measurement.",
    groups: [
      {
        name: "Marketing Strategy",
        items: [
          "Digital Marketing Strategy",
          "Brand Strategy",
          "Campaign Strategy",
          "Content Strategy",
          "Digital Campaign Management",
          "Marketing Analytics & Reporting",
        ],
      },
    ],
  },
  {
    name: "Social Media Marketing",
    code: "02",
    description:
      "Ongoing management of a client's social media presence, from content planning and publishing to community management and reporting.",
    groups: [
      {
        name: "Social Media Management",
        items: [
          "Social Media Management",
          "Instagram Management",
          "Facebook Management",
          "Content Planning & Strategy",
          "Content Calendar",
          "Caption & Copywriting",
          "Hashtag Management",
          "Posting & Scheduling",
          "Community Management",
          "Page Optimization",
          "Monthly Performance Reporting",
        ],
      },
      {
        name: "Content Add-ons",
        items: [
          "Reels",
          "Short-form Videos",
          "Reels Video Shoot",
          "Social Media Posts",
          "Posters",
          "Social Media Creatives",
          "Stories",
          "Reels Editing",
        ],
      },
    ],
  },
  {
    name: "Performance Marketing",
    code: "03",
    description:
      "Paid advertising on Meta and Google, focused on measurable objectives such as leads, conversions, sales and retargeting.",
    groups: [
      {
        name: "Meta Advertising",
        items: [
          "Facebook & Instagram Advertising",
          "Lead Generation Campaigns",
          "Conversion & Sales Campaigns",
          "Retargeting Campaigns",
          "Campaign Optimization",
          "Performance Reporting",
        ],
      },
      {
        name: "Google Advertising",
        items: [
          "Google Search Advertising",
          "Google Display Advertising",
          "YouTube Advertising",
          "Lead Generation Campaigns",
          "Conversion & Sales Campaigns",
          "Remarketing",
          "Campaign Optimization",
          "Performance Reporting",
        ],
      },
    ],
  },
  {
    name: "Creative & Content",
    code: "04",
    description:
      "Video production and editing for promotional, product, brand, advertisement, YouTube and long-form content requirements.",
    groups: [
      {
        name: "Video Production",
        items: [
          "Promotional Videos",
          "Product Videos",
          "Brand Videos",
          "Advertisement Videos",
          "YouTube Videos",
          "Long-form Videos",
          "Professional Video Production & Shoots",
        ],
      },
      {
        name: "Video Editing",
        items: [
          "YouTube Video Editing",
          "Long-form Video Editing",
          "Advertisement Video Editing",
          "Promotional Video Editing",
          "Content Repurposing",
        ],
      },
    ],
  },
  {
    name: "Design & Ad Creatives",
    code: "05",
    description:
      "Visual design for social media, campaigns, advertising and digital brand communication.",
    groups: [
      {
        name: "Design Services",
        items: [
          "Social Media Design",
          "Posters & Digital Banners",
          "Advertising Creatives",
          "Meta Ad Creatives",
          "Google Ad Creatives",
          "Campaign Creatives",
          "YouTube Thumbnails",
        ],
      },
    ],
  },
  {
    name: "UGC Editing",
    code: "06",
    description:
      "Editing creator-provided UGC footage into social content and advertisements. The creator supplies the original footage; Pinbirds handles editing.",
    groups: [
      {
        name: "UGC Services",
        items: [
          "UGC Video Editing",
          "UGC Reels Editing",
          "Creator-style Video Editing",
          "UGC Ad Editing",
        ],
      },
    ],
  },
  {
    name: "AI Creative",
    code: "07",
    description:
      "AI-assisted image, video and advertising production for brand and campaign requirements.",
    groups: [
      {
        name: "AI Image Production",
        items: [
          "AI-generated Images",
          "AI Posters",
          "AI Product Visuals",
          "AI Campaign Visuals",
        ],
      },
      {
        name: "AI Video Production",
        items: [
          "AI-generated Videos",
          "AI Reels",
          "AI Product Videos",
          "AI Promotional Videos",
        ],
      },
      {
        name: "AI Advertising",
        items: [
          "AI Ad Creatives",
          "AI Video Ads",
          "AI UGC-style Ads",
        ],
      },
    ],
  },
];

function Services() {
  const [companies, setCompanies] = useState([]);
  const [companyId, setCompanyId] = useState("");
  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(serviceCatalog[0].name);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const unsaved = useRef(false);
  async function load({ quiet = false } = {}) { if (!quiet) setLoading(true); setError(""); const isLatest = beginRequest(); try { const result = await syncHubSpotCompanies(); if (!isLatest()) return; const list = result.companies || []; const chosen = list.find((item) => item.hubspotId === companyId) || list[0] || null; setCompanies(list); setCompanyId(chosen?.hubspotId || ""); if (!unsaved.current) setSelectedServices(chosen?.services || []); } catch (err) { setError(err.message || "Could not load companies."); } finally { setLoading(false); } }
  const beginRequest = useLatestRequest();
  useSectionData(load);
  const company = companies.find((item) => item.hubspotId === companyId) || null;
  const currentCategory = serviceCatalog.find((item) => item.name === selectedCategory) || serviceCatalog[0];
  const filteredCategories = serviceCatalog.filter((category) => `${category.name} ${category.groups.flatMap((group) => group.items).join(" ")}`.toLowerCase().includes(search.toLowerCase()));
  function toggleService(service) { unsaved.current = true; setSelectedServices((previous) => previous.includes(service) ? previous.filter((item) => item !== service) : [...previous, service]); }
  async function saveServices() { if (!company) return; setSaving(true); setError(""); setMessage(""); try { await callCommandCenter("updateCompanyServices", { hubspotId: company.hubspotId, services: selectedServices }); setMessage(`Saved ${selectedServices.length} services to ${company.name} in HubSpot.`); unsaved.current = false; await load({ quiet: true }); } catch (err) { setError(err.message || "Could not save services to HubSpot."); } finally { setSaving(false); } }
  const matchingItems = currentCategory.groups.map((group) => ({ ...group, items: group.items.filter((item) => `${currentCategory.name} ${item}`.toLowerCase().includes(search.toLowerCase())) })).filter((group) => group.items.length);
  return <div className="page-content services-page"><div className="page-heading"><div><h1>Services</h1><p>Choose services for a real company and save them to its HubSpot record.</p></div><button className="button-secondary" onClick={() => { unsaved.current = false; invalidate(); load(); }} disabled={loading}>Refresh companies</button></div>
    {error && <div className="integration-alert" role="alert">{error}</div>}{message && <div className="integration-success" role="status">{message}</div>}
    <div className="cc-toolbar cc-service-toolbar"><label>HubSpot company<select value={companyId} onChange={(event) => { const nextId = event.target.value; unsaved.current = false; setCompanyId(nextId); const nextCompany = companies.find((item) => item.hubspotId === nextId); setSelectedServices(nextCompany?.services || []); }}><option value="">Select company</option>{companies.map((item) => <option key={item.hubspotId} value={item.hubspotId}>{item.name}</option>)}</select></label><div><span className="eyebrow">Selected services</span><strong>{selectedServices.length}</strong></div><button className="button-primary" onClick={saveServices} disabled={!company || saving}>{saving ? "Saving…" : "Save to HubSpot"}</button></div>
    <div className="services-search"><Search size={17}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search service categories or deliverables…"/></div>
    <div className="services-layout"><section className="panel service-categories-panel"><div className="panel-heading"><div><h2>Categories</h2></div></div><div className="service-category-list">{filteredCategories.map((item) => <button key={item.name} className={`service-category-button ${selectedCategory === item.name ? "service-category-active" : ""}`} onClick={() => setSelectedCategory(item.name)}><span className="service-category-code">{item.code}</span><span className="service-category-name"><strong>{item.name}</strong><small>{item.groups.reduce((sum, group) => sum + group.items.length, 0)} deliverables</small></span><ArrowRight size={15}/></button>)}</div></section>
      <section className="panel service-details-panel"><div className="service-detail-header"><div><h2>{currentCategory.name}</h2><p>{currentCategory.description}</p></div><span className="panel-tag">{currentCategory.groups.reduce((sum, group) => sum + group.items.length, 0)} items</span></div>{matchingItems.map((group) => <div className="service-group" key={group.name}><div className="service-group-heading"><span>{group.name}</span><span>{group.items.length} services</span></div><div className="service-item-grid">{group.items.map((item) => <button key={item} className={`service-item-button ${selectedServices.includes(item) ? "service-item-selected" : ""}`} onClick={() => toggleService(item)}><span className={`service-check ${selectedServices.includes(item) ? "checked" : ""}`}>{selectedServices.includes(item) ? "✓" : "+"}</span><span>{item}</span></button>)}</div></div>)}<p className="small-disclaimer">Service selections are saved in the HubSpot company property <code>services_interested</code>. This is a service catalogue; it does not create invoices or projects.</p></section></div>
  </div>;
}

function DealsPipeline() {
  const [deals, setDeals] = useState([]);
  const [pipelines, setPipelines] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('All');
  const [selectedPipelineId, setSelectedPipelineId] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedDealId, setSelectedDealId] = useState('');
  const [draggedDealId, setDraggedDealId] = useState(null);
  const { target } = useContext(SectionContext);
  const [shownTarget, setShownTarget] = useState(null);
  if (target && target !== shownTarget) {
    setShownTarget(target);
    setSearch(target.name);
    setOwnerFilter('All');
    setSelectedPipelineId(target.pipelineId);
    setSelectedDealId(target.id);
  }
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    companyId: '',
    contactId: '',
    amount: '',
    pipelineId: '',
    stageId: '',
    closeDate: '',
    notes: '',
  });

  const activePipeline = pipelines.find((pipeline) => String(pipeline.id) === String(selectedPipelineId)) || pipelines[0] || null;
  const activeStages = [...(activePipeline?.stages || [])].sort(
    (a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0),
  );

  async function loadDeals({ refresh = false, quiet = false } = {}) {
    if (refresh) { invalidate(); setRefreshing(true); }
    else if (!quiet) setLoading(true);
    setError('');
    if (!quiet) setMessage('');
    const isLatest = beginRequest();
    try {
      const result = await syncHubSpotDeals();
      if (!isLatest()) return;
      setDeals(result.deals);
      setPipelines(result.pipelines);
      setContacts(result.contacts || []);
      const companyResult = await syncHubSpotCompanies();
      if (!isLatest()) return;
      setCompanies(companyResult.companies);
      const defaultPipeline = result.pipelines.find((pipeline) => String(pipeline.id) === 'default') || result.pipelines[0];
      const nextPipelineId = selectedPipelineId || String(defaultPipeline?.id || '');
      setSelectedPipelineId(nextPipelineId);
      if (!form.pipelineId && defaultPipeline) {
        const firstStage = [...(defaultPipeline.stages || [])].sort(
          (a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0),
        )[0];
        setForm((previous) => ({
          ...previous,
          pipelineId: String(defaultPipeline.id),
          stageId: String(firstStage?.id || ''),
        }));
      }
      setSelectedDealId((previous) => result.deals.some((deal) => deal.id === previous) ? previous : (result.deals[0]?.id || ''));
      if (!quiet) setMessage(`Loaded ${result.deals.length} HubSpot deals. ${result.newlyRegistered} new Pinbirds IDs assigned.` + (result.hasMore ? ' More records are available in HubSpot.' : ''));
    } catch (loadError) {
      console.error('Deals HubSpot sync failed:', loadError);
      setError(loadError instanceof Error ? loadError.message : 'Unable to load HubSpot deals.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  const beginRequest = useLatestRequest();
  useSectionData(loadDeals);

  const filteredDeals = deals.filter((deal) => {
    const matchesPipeline = !activePipeline || String(deal.pipelineId) === String(activePipeline.id);
    const searchable = `${deal.name} ${deal.companyName} ${deal.contactName} ${deal.hubspotId} ${deal.pbId}`.toLowerCase();
    return matchesPipeline && searchable.includes(search.toLowerCase()) && (ownerFilter === 'All' || deal.owner === ownerFilter);
  });

  const selectedDeal = deals.find((deal) => deal.id === selectedDealId) || filteredDeals[0] || null;
  const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', maximumFractionDigits: 0,
  }).format(amount || 0);
  const isClosed = (deal) => deal.stageClosed || deal.stageProbability >= 100 || /closed won|closed lost/i.test(deal.stage);
  const openDeals = deals.filter((deal) => !isClosed(deal));
  const wonDeals = deals.filter((deal) => /closed won/i.test(deal.stage) || (deal.stageClosed && deal.stageProbability >= 100));
  const weightedPipeline = openDeals.reduce((sum, deal) => sum + deal.amount * (deal.stageProbability || 0) / 100, 0);
  const ownerOptions = [...new Set(deals.map((deal) => deal.owner).filter((owner) => owner && owner !== 'Unassigned'))];

  function updateDealForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === 'pipelineId' ? {
        stageId: String([...(pipelines.find((pipeline) => String(pipeline.id) === String(value))?.stages || [])]
          .sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0))[0]?.id || ''),
      } : {}),
    }));
  }

  async function createDeal(event) {
    event.preventDefault();
    if (!form.name.trim() || Number(form.amount) <= 0 || !form.pipelineId || !form.stageId) {
      setMessage('Enter a deal name, a valid amount, pipeline and stage.');
      return;
    }
    setSaving(true);
    setMessage('Creating deal in HubSpot…');
    try {
      const properties = {
        dealname: form.name.trim(),
        amount: String(Number(form.amount)),
        pipeline: String(form.pipelineId),
        dealstage: String(form.stageId),
        description: form.notes.trim(),
      };
      if (form.closeDate) properties.closedate = String(Date.parse(`${form.closeDate}T00:00:00.000Z`));
      const data = await callCommandCenter('createDeal', { properties, companyId: form.companyId || '', contactId: form.contactId || '' });
      await loadDeals({ quiet: true });
      setSelectedDealId(data.deal?.pb_id || String(data.deal?.id || ''));
      setShowForm(false);
      setForm((previous) => ({ ...previous, name: '', amount: '', closeDate: '', notes: '' }));
      setMessage(`Deal created in HubSpot${data.deal?.pb_id ? ` · ${data.deal.pb_id}` : ''}.`);
    } catch (createError) {
      console.error('HubSpot deal creation failed:', createError);
      setMessage(createError instanceof Error ? createError.message : 'Deal could not be created.');
    } finally {
      setSaving(false);
    }
  }

  async function moveDeal(dealId, newStageId) {
    const deal = deals.find((item) => item.id === dealId);
    const newStage = activeStages.find((stage) => String(stage.id) === String(newStageId));
    if (!deal || !newStage || String(deal.stageId) === String(newStageId)) return;
    setMessage('Updating deal stage in HubSpot…');
    try {
      await callCommandCenter('updateDealStage', { hubspotId: deal.hubspotId, pipelineId: deal.pipelineId, stageId: String(newStageId) });
      setDeals((previous) => previous.map((item) => item.id === dealId ? {
        ...item,
        stageId: String(newStage.id),
        stage: newStage.label,
        stageProbability: Number(newStage.metadata?.probability || 0) * 100,
        stageClosed: String(newStage.metadata?.isClosed || '').toLowerCase() === 'true',
      } : item));
      setSelectedDealId(dealId);
      setMessage(`HubSpot deal moved to ${newStage.label}.`);
    } catch (updateError) {
      console.error('HubSpot deal stage update failed:', updateError);
      setMessage(updateError instanceof Error ? updateError.message : 'Could not update deal stage.');
    } finally {
      setDraggedDealId(null);
    }
  }

  return (
    <div className="page-content deals-page">
      <div className="page-heading">
        <div>
          <h1>Deals & Pipeline</h1>
          <p>Live sales opportunities synchronized with HubSpot.</p>
        </div>
        <div className="page-heading-actions">
          <button className="button-secondary" onClick={() => loadDeals({ refresh: true })} disabled={loading || refreshing}>
            {refreshing ? 'Syncing…' : 'Refresh / Sync'}
          </button>
          <button className="button-primary" onClick={() => { setMessage(''); setShowForm(true); }} disabled={!pipelines.length}>
            <Plus size={16} /> Create deal
          </button>
        </div>
      </div>

      <div className="integration-subtitle">{loading ? 'Loading HubSpot deals…' : `${deals.length} live HubSpot deals loaded · Pinbirds deal IDs assigned automatically`}</div>
      {error && <div className="integration-alert" role="alert">HubSpot Deals: {error}</div>}

      <div className="deals-overview">
        <div className="business-summary-card"><span>Open deals</span><strong>{openDeals.length}</strong></div>
        <div className="business-summary-card"><span>Pipeline value</span><strong>{formatCurrency(openDeals.reduce((sum, deal) => sum + deal.amount, 0))}</strong></div>
        <div className="business-summary-card"><span>Weighted pipeline</span><strong>{formatCurrency(weightedPipeline)}</strong></div>
        <div className="business-summary-card"><span>Won deals</span><strong>{wonDeals.length}</strong></div>
      </div>

      <section className="panel deals-board-panel">
        <div className="deals-toolbar">
          <div className="business-search">
            <Search size={16} />
            <input placeholder="Search deals, companies or HubSpot IDs…" value={search} onChange={(event) => setSearch(event.target.value)} />
          </div>
          <select aria-label="Deal pipeline" value={activePipeline?.id || ''} onChange={(event) => setSelectedPipelineId(event.target.value)}>
            {pipelines.map((pipeline) => <option key={pipeline.id} value={pipeline.id}>{pipeline.label || pipeline.name || pipeline.id}</option>)}
          </select>
          <select value={ownerFilter} onChange={(event) => setOwnerFilter(event.target.value)}>
            <option value="All">All deal owners</option>
            {ownerOptions.map((owner) => <option key={owner} value={owner}>{owner}</option>)}
          </select>
          
        </div>
        <p className="deals-board-hint">Drag a deal into another stage or use the stage selector in its details. Changes are saved to HubSpot.</p>
        {!loading && !activeStages.length && <div className="empty-message">No deal stages were returned for this HubSpot pipeline.</div>}
        <div className="kanban-board" style={{ "--deal-stage-count": Math.max(activeStages.length, 1) }}>
          {activeStages.map((stage, stageIndex) => {
            const stageDeals = filteredDeals.filter((deal) => String(deal.stageId) === String(stage.id));
            const stageValue = stageDeals.reduce((sum, deal) => sum + deal.amount, 0);
            return (
              <div className="kanban-column" key={stage.id} onDragOver={(event) => event.preventDefault()} onDrop={() => { if (draggedDealId) moveDeal(draggedDealId, String(stage.id)); }}>
                <div className="kanban-column-header">
                  <div><span className="kanban-stage-number">{String(stageIndex + 1).padStart(2, '0')}</span><strong>{stage.label}</strong></div>
                  <span className="kanban-count">{stageDeals.length}</span>
                </div>
                <div className="kanban-stage-value">{formatCurrency(stageValue)}</div>
                <div className="kanban-cards">
                  {stageDeals.map((deal) => (
                    <div key={deal.id} className={`deal-card ${selectedDealId === deal.id ? 'deal-card-selected' : ''}`} draggable onDragStart={() => setDraggedDealId(deal.id)} onDragEnd={() => setDraggedDealId(null)} onClick={() => setSelectedDealId(deal.id)}>
                      <div className="deal-card-top"><span>{deal.pbId || `HS ${deal.hubspotId}`}</span><span className="drag-indicator">⠿</span></div>
                      <strong className="deal-card-name">{deal.name}</strong>
                      <span className="deal-company">{deal.companyName}</span>
                      <div className="deal-card-amount">{formatCurrency(deal.amount)}</div>
                      <div className="deal-card-footer"><span>{deal.owner}</span><span>{deal.closeDate || 'No close date'}</span></div>
                    </div>
                  ))}
                  {stageDeals.length === 0 && <div className="kanban-empty">No deals in this stage</div>}
                </div>
              </div>
            );
          })}
        </div>
        {!loading && filteredDeals.length === 0 && <div className="empty-message">No HubSpot deals found in this pipeline.</div>}
      </section>

      {selectedDeal && (
        <section className="panel deal-detail-panel">
          <div className="panel-heading">
            <div><h2>{selectedDeal.name}</h2><span className="small-disclaimer">{selectedDeal.pbId || 'Pinbirds ID pending'} · HubSpot {selectedDeal.hubspotId}</span></div>
            <span className="panel-tag">{selectedDeal.stage}</span>
          </div>
          <div className="deal-detail-grid">
            <div><span>Deal value</span><strong>{formatCurrency(selectedDeal.amount)}</strong></div>
            <div><span>Associated company</span><strong>{selectedDeal.companyName}</strong></div>
            <div><span>Associated contact</span><strong>{selectedDeal.contactName}</strong></div>
            <div><span>Deal owner</span><strong>{selectedDeal.owner}</strong></div>
            <div><span>Current pipeline</span><strong>{selectedDeal.pipelineName}</strong></div>
            <div><span>Win probability</span><strong>{Math.round(selectedDeal.stageProbability)}%</strong></div>
            <div><span>Expected close date</span><strong>{selectedDeal.closeDate || 'Not scheduled'}</strong></div>
            <div><span>Deal type</span><strong>{selectedDeal.service}</strong></div>
          </div>
          <div className="deal-notes"><span>Deal description</span><p>{selectedDeal.notes || 'No description recorded in HubSpot.'}</p></div>
          {String(selectedDeal.pipelineId) === String(activePipeline?.id) && (
            <label className="deal-stage-control">Change deal stage
              <select value={selectedDeal.stageId} onChange={(event) => moveDeal(selectedDeal.id, event.target.value)}>
                {activeStages.map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}
              </select>
            </label>
          )}
        </section>
      )}

      {message && <p className="call-message" role="status">{message}</p>}

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal" role="dialog" aria-modal="true">
            <div className="panel-heading"><div><h2>Create a deal</h2></div><button type="button" className="modal-close" aria-label="Close" onClick={() => setShowForm(false)}>×</button></div>
            <form onSubmit={createDeal}>{message && <p className="call-message" role="alert">{message}</p>}
              <div className="business-form-grid">
                <label>Deal name *<input name="name" value={form.name} onChange={updateDealForm} placeholder="Skinzone — Social Media Management" required /></label>
                <label>Associated company<select name="companyId" value={form.companyId} onChange={updateDealForm}><option value="">No company association</option>{companies.map((company) => <option key={company.hubspotId} value={company.hubspotId}>{company.name}</option>)}</select></label>
                <label>Associated contact<select name="contactId" value={form.contactId} onChange={updateDealForm}><option value="">No contact association</option>{contacts.map((contact) => <option key={contact.hubspotId} value={contact.hubspotId}>{`${contact.firstName} ${contact.lastName}`.trim() || contact.email || `HubSpot ${contact.hubspotId}`}</option>)}</select></label>
                <label>Pipeline<select name="pipelineId" value={form.pipelineId} onChange={updateDealForm} required>{pipelines.map((pipeline) => <option key={pipeline.id} value={pipeline.id}>{pipeline.label || pipeline.name || pipeline.id}</option>)}</select></label>
                <label>Deal stage<select name="stageId" value={form.stageId} onChange={updateDealForm} required>{[...(pipelines.find((pipeline) => String(pipeline.id) === String(form.pipelineId))?.stages || [])].sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0)).map((stage) => <option key={stage.id} value={stage.id}>{stage.label}</option>)}</select></label>
                <label>Deal value (INR) *<input type="number" min="1" name="amount" value={form.amount} onChange={updateDealForm} placeholder="20000" required /></label>
                <label>Expected closing date<input type="date" name="closeDate" value={form.closeDate} onChange={updateDealForm} /></label>
                <label className="full-width">Deal description<textarea name="notes" value={form.notes} onChange={updateDealForm} placeholder="Client requirements, services and proposal notes" rows="3" /></label>
              </div>
              <div className="business-form-actions"><button type="button" className="button-secondary" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button type="submit" className="button-primary" disabled={saving}>{saving ? 'Saving…' : <><Plus size={15} /> Save in HubSpot</>}</button></div>
            </form>
            <p className="small-disclaimer">The deal will be created in HubSpot and assigned a Pinbirds deal ID.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function getActivityDateOffset(offset) {
  const date = new Date();
  date.setDate(date.getDate() + offset);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function mapHubSpotActivity(record, companyByHubSpotId, contactByHubSpotId, dealByHubSpotId = new Map()) {
  const properties = record?.properties || {};
  const directCompanyHubSpotId = String(record?.associations?.companies?.results?.[0]?.id || "");
  const contactHubSpotId = String(record?.associations?.contacts?.results?.[0]?.id || "");
  const dealHubSpotId = String(record?.associations?.deals?.results?.[0]?.id || "");
  const contact = contactHubSpotId ? contactByHubSpotId.get(contactHubSpotId) : null;
  const deal = dealHubSpotId ? dealByHubSpotId.get(dealHubSpotId) : null;
  const companyHubSpotId = directCompanyHubSpotId || String(contact?.companyHubSpotId || deal?.companyHubSpotId || "");
  const company = companyHubSpotId ? companyByHubSpotId.get(companyHubSpotId) : null;
  const due = parseHubSpotDate(properties.hs_timestamp || properties.hs_createdate || record.createdAt);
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
}

function Activities() {
  const [activities, setActivities] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [ownerFilter, setOwnerFilter] = useState("All");
  const [selectedId, setSelectedId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const today = getActivityDateOffset(0);
  const emptyForm = {
    type: "Task",
    title: "",
    companyHubSpotId: "",
    contactHubSpotId: "",
    dueDate: today,
    dueTime: "11:00",
    priority: "MEDIUM",
    notes: "",
  };
  const [form, setForm] = useState(emptyForm);

  async function loadActivities({ refresh = false, quiet = false } = {}) {
    if (refresh) invalidate();
    if (!quiet) { setLoading(true); setMessage(""); }
    setError("");
    const isLatest = beginRequest();
    try {
      const result = await syncHubSpotActivities();
      if (!isLatest()) return;
      setCompanies(result.companies);
      setContacts(result.contacts);
      setActivities(result.activities);
      setSelectedId((current) => result.activities.some((item) => item.id === current) ? current : (result.activities[0]?.id || ""));
      if (!quiet) setMessage(`Loaded ${result.activities.length} HubSpot tasks.`);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load HubSpot activities.");
    } finally {
      setLoading(false);
    }
  }

  const beginRequest = useLatestRequest();
  useSectionData(loadActivities);

  const getStatus = (activity) => {
    if (activity.status === "Completed") return "Completed";
    if (activity.dueDate && activity.dueDate < today) return "Overdue";
    return activity.status;
  };

  const filteredActivities = activities.filter((activity) => {
    const searchable = [activity.title, activity.type, activity.notes, activity.companyName, activity.contactName, activity.id].join(" ").toLowerCase();
    const status = getStatus(activity);
    return searchable.includes(search.toLowerCase()) &&
      (typeFilter === "All" || activity.type === typeFilter) &&
      (statusFilter === "All" || status === statusFilter) &&
      (ownerFilter === "All" || (ownerFilter === "Unassigned" ? activity.owner === "Unassigned" : activity.owner !== "Unassigned"));
  });

  const selectedActivity = activities.find((activity) => activity.id === selectedId) || null;
  const dueToday = activities.filter((item) => item.dueDate === today && getStatus(item) !== "Completed").length;
  const overdueCount = activities.filter((item) => getStatus(item) === "Overdue").length;
  const completedCount = activities.filter((item) => item.status === "Completed").length;
  const upcomingCount = activities.filter((item) => item.dueDate > today && item.status !== "Completed").length;

  function updateActivityForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  async function saveActivity(event) {
    event.preventDefault();
    if (!form.title.trim() || !form.dueDate) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const dueTimestamp = new Date(`${form.dueDate}T${form.dueTime || "09:00"}`).getTime();
      if (!Number.isFinite(dueTimestamp)) throw new Error("Enter a valid due date and time.");
      const taskType = form.type === "Call reminder" ? "CALL" : form.type === "Email reminder" ? "EMAIL" : "TODO";
      const data = await callCommandCenter("createActivity", {
        properties: {
          hs_task_subject: form.title.trim(),
          hs_task_body: form.notes.trim(),
          hs_task_type: taskType,
          hs_task_status: "NOT_STARTED",
          hs_task_priority: form.priority,
          hs_timestamp: String(dueTimestamp),
        },
        companyId: form.companyHubSpotId || undefined,
        contactId: form.contactHubSpotId || undefined,
      });
      setShowForm(false);
      setForm(emptyForm);
      await loadActivities({ quiet: true });
      setMessage(`Created ${data.activity?.pb_id || "HubSpot task"} in HubSpot.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save activity.");
    } finally {
      setSaving(false);
    }
  }

  async function markCompleted(activity) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await callCommandCenter("updateActivityStatus", { hubspotId: activity.hubspotId, status: "COMPLETED" });
      await loadActivities({ quiet: true });
      setMessage(`${activity.pbId || activity.id} marked completed in HubSpot.`);
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to complete activity.");
    } finally {
      setSaving(false);
    }
  }

  const formatDate = (date) => {
    if (!date) return "Not scheduled";
    const parsed = new Date(`${date}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? "Not scheduled" : parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  };

  return (
    <div className="page-content activities-page">
      <div className="page-heading">
        <div>
          <h1>Activities & Follow-ups</h1>
          <p>Manage HubSpot tasks, call reminders and email follow-ups.</p>
          <div className="integration-subtitle">{loading ? "Synchronizing HubSpot tasks…" : `${activities.length} live HubSpot tasks loaded · Pinbirds activity IDs assigned automatically`}</div>
        </div>
        <div className="page-heading-actions">
          <button className="button-secondary" onClick={() => loadActivities({ refresh: true })} disabled={loading || saving}>Refresh / Sync</button>
          <button className="button-primary" onClick={() => { setForm((current) => (current.dueDate < today ? { ...current, dueDate: today } : current)); setShowForm(true); }} disabled={loading || saving}><Plus size={16} /> Create follow-up</button>
        </div>
      </div>

      <div className="activity-summary">
        <div className="business-summary-card"><span>Total activities</span><strong>{activities.length}</strong></div>
        <div className="business-summary-card"><span>Due today</span><strong>{dueToday}</strong></div>
        <div className="business-summary-card"><span>Overdue</span><strong>{overdueCount}</strong></div>
        <div className="business-summary-card"><span>Completed</span><strong>{completedCount}</strong></div>
        <div className="business-summary-card"><span>Upcoming</span><strong>{upcomingCount}</strong></div>
      </div>

      <section className="panel activities-table-panel">
        <div className="panel-heading">
          <div><h2>Activity register</h2></div>
          
        </div>
        <div className="activities-toolbar">
          <div className="business-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search tasks, businesses or contacts…" /></div>
          <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
            <option value="All">All types</option><option>Task</option><option>Call reminder</option><option>Email reminder</option><option>LinkedIn reminder</option><option>WhatsApp reminder</option>
          </select>
          <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="All">All statuses</option><option>Pending</option><option>In progress</option><option>Waiting</option><option>Deferred</option><option>Overdue</option><option>Completed</option>
          </select>
          <select value={ownerFilter} onChange={(event) => setOwnerFilter(event.target.value)}><option value="All">All owners</option><option value="Unassigned">Unassigned</option><option value="Assigned">Assigned</option></select>
        </div>
        <div className="business-result-count">Showing {filteredActivities.length} of {activities.length} HubSpot activities</div>
        <div className="table-scroll">
          <table className="activities-table">
            <thead><tr><th>Activity / Pinbirds ID</th><th>Type</th><th>Business</th><th>Contact</th><th>Due date</th><th>Priority</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {filteredActivities.map((activity) => {
                const status = getStatus(activity);
                return <tr key={activity.id} className={selectedId === activity.id ? "selected-business-row" : ""}>
                  <td><button className="business-name-button" onClick={() => setSelectedId(activity.id)}><strong>{activity.title}</strong><small>{activity.pbId || activity.id}</small></button></td>
                  <td><span className="activity-type-tag">{activity.type}</span></td>
                  <td>{activity.companyName}</td><td>{activity.contactName}</td><td>{formatDate(activity.dueDate)}{activity.dueTime ? ` · ${activity.dueTime}` : ""}</td>
                  <td><span className={`priority ${activity.priority.toLowerCase()}`}>{activity.priority}</span></td>
                  <td><span className={`status status-${status.toLowerCase().replaceAll(" ", "-")}`}>{status}</span></td>
                  <td>{status !== "Completed" ? <button className="view-business-button" onClick={() => markCompleted(activity)} disabled={saving}>Complete</button> : <span className="activity-completed-label">Done ✓</span>}</td>
                </tr>;
              })}
              {!loading && filteredActivities.length === 0 && <tr><td colSpan="8"><div className="empty-message">{error ? "Activities could not be loaded." : "No HubSpot tasks match your search or filters."}</div></td></tr>}
            </tbody>
          </table>
        </div>
        {loading && <div className="empty-message">Loading activities from HubSpot…</div>}
        {error && <div className="integration-error" role="alert">{error}</div>}
        {message && !error && <div className="integration-success" role="status">{message}</div>}
      </section>

      {selectedActivity && <section className="panel activity-detail-panel">
        <div className="panel-heading"><div><h2>{selectedActivity.title}</h2></div><span className={`status status-${getStatus(selectedActivity).toLowerCase().replaceAll(" ", "-")}`}>{getStatus(selectedActivity)}</span></div>
        <div className="activity-detail-grid">
          <div><span>Pinbirds activity ID</span><strong>{selectedActivity.pbId || "Not assigned"}</strong></div>
          <div><span>HubSpot record ID</span><strong>{selectedActivity.hubspotId}</strong></div>
          <div><span>Type</span><strong>{selectedActivity.type}</strong></div>
          <div><span>Associated business</span><strong>{selectedActivity.companyName}</strong></div>
          <div><span>Associated contact</span><strong>{selectedActivity.contactName}</strong></div>
          <div><span>Assigned owner</span><strong>{selectedActivity.owner}</strong></div>
          <div><span>Due date & time</span><strong>{formatDate(selectedActivity.dueDate)} · {selectedActivity.dueTime || "--"}</strong></div>
          <div><span>Priority</span><strong>{selectedActivity.priority}</strong></div>
        </div>
        <div className="activity-notes"><span>Description / notes</span><p>{selectedActivity.notes || "No notes recorded."}</p></div>
        {selectedActivity.status !== "Completed" && <button className="button-primary activity-complete-button" onClick={() => markCompleted(selectedActivity)} disabled={saving}><CheckCircle2 size={15} /> Mark as completed in HubSpot</button>}
      </section>}

      {showForm && <div className="business-modal-backdrop"><div className="business-modal" role="dialog" aria-modal="true">
        <div className="panel-heading"><div><h2>Create follow-up</h2></div><button type="button" className="modal-close" aria-label="Close" onClick={() => setShowForm(false)} disabled={saving}>×</button></div>
        <form onSubmit={saveActivity}>{error && <div className="integration-alert" role="alert">{error}</div>}
          <div className="business-form-grid">
            <label>Follow-up type<select name="type" value={form.type} onChange={updateActivityForm}><option>Task</option><option>Call reminder</option><option>Email reminder</option></select></label>
            <label>Priority<select name="priority" value={form.priority} onChange={updateActivityForm}><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option></select></label>
            <label className="full-width-field">Subject *<input name="title" value={form.title} onChange={updateActivityForm} placeholder="Follow up with the business owner" required /></label>
            <label>Associated business<select name="companyHubSpotId" value={form.companyHubSpotId} onChange={updateActivityForm}><option value="">No business selected</option>{companies.map((company) => <option key={company.hubspotId} value={company.hubspotId}>{company.name}</option>)}</select></label>
            <label>Associated contact<select name="contactHubSpotId" value={form.contactHubSpotId} onChange={updateActivityForm}><option value="">No contact selected</option>{contacts.map((contact) => <option key={contact.hubspotId} value={contact.hubspotId}>{`${contact.firstName} ${contact.lastName}`.trim() || contact.email || contact.hubspotId}</option>)}</select></label>
            <label>Due date *<input type="date" name="dueDate" value={form.dueDate} onChange={updateActivityForm} required /></label>
            <label>Due time<input type="time" name="dueTime" value={form.dueTime} onChange={updateActivityForm} /></label>
            <label className="full-width-field">Notes / Description<textarea name="notes" value={form.notes} onChange={updateActivityForm} placeholder="Describe the next action or conversation…" rows={4} /></label>
          </div>
          <div className="business-form-actions"><button type="button" className="button-secondary" onClick={() => setShowForm(false)} disabled={saving}>Cancel</button><button type="submit" className="button-primary" disabled={saving}>{saving ? "Saving…" : <><Plus size={15} /> Save in HubSpot</>}</button></div>
        </form>
        <p className="small-disclaimer">This creates a HubSpot task reminder. Call and email reminders are task types, not logged call or email conversations. Meeting records are a separate HubSpot engagement type.</p>
      </div></div>}
    </div>
  );
}

function ClientManagement() {
  const [companies, setCompanies] = useState([]);
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(null);
  const blank = { companyHubSpotId: "", status: "Onboarding", services: "", monthlyRetainer: "", oneTimeFee: "", contractStart: "", contractEnd: "", renewalDate: "", paymentStatus: "Not set", accountManager: "", notes: "" };
  const [form, setForm] = useState(blank);
  async function load({ quiet = false } = {}) { if (!quiet) setLoading(true); setError(""); const isLatest = beginRequest(); try { const [companyResult, clientResult] = await Promise.all([syncHubSpotCompanies(), fetchClients()]); if (!isLatest()) return; setCompanies(companyResult.companies || []); setClients(clientResult.clients || []); } catch (err) { setError(err.message || "Could not load client register."); } finally { setLoading(false); } }
  const beginRequest = useLatestRequest();
  useSectionData(load);
  const filtered = clients.filter((client) => `${client.company_name} ${client.pb_id} ${client.account_manager || ""}`.toLowerCase().includes(search.toLowerCase()) && (statusFilter === "All" || client.status === statusFilter));
  const active = clients.filter((client) => client.status === "Active");
  const monthly = active.reduce((sum, client) => sum + Number(client.monthly_retainer || 0), 0);
  function editClient(client = null) { setError(""); setEditing(client); setForm(client ? { companyHubSpotId: client.hubspot_company_id, status: client.status, services: (client.services || []).join(", "), monthlyRetainer: client.monthly_retainer || "", oneTimeFee: client.one_time_fee || "", contractStart: client.contract_start || "", contractEnd: client.contract_end || "", renewalDate: client.renewal_date || "", paymentStatus: client.payment_status || "Not set", accountManager: client.account_manager || "", notes: client.notes || "" } : { ...blank }); }
  async function save(event) { event.preventDefault(); setSaving(true); setError(""); setMessage(""); try { const company = companies.find((item) => item.hubspotId === form.companyHubSpotId); if (!company) throw new Error("Select a HubSpot company."); const payload = { ...form, companyHubSpotId: company.hubspotId, companyPbId: company.pbId, companyName: company.name, services: form.services.split(",").map((item) => item.trim()).filter(Boolean), monthlyRetainer: Number(form.monthlyRetainer) || 0, oneTimeFee: Number(form.oneTimeFee) || 0 }; await callCommandCenter("clientUpsert", payload); setMessage(`${company.name} client account saved.`); setEditing(null); setForm(blank); await load({ quiet: true }); } catch (err) { setError(err.message || "Could not save client account."); } finally { setSaving(false); } }
  return <div className="page-content clients-page"><div className="page-heading"><div><h1>Client Management</h1><p>Manage active engagements, contracts, retainers and payment status.</p></div><div className="heading-actions"><button className="button-secondary" onClick={() => { invalidate(); load(); }} disabled={loading}>Refresh</button><button className="button-primary" onClick={() => editClient(null)}><Plus size={15}/> Add client</button></div></div>
    {error && <div className="integration-alert" role="alert">{error}</div>}{message && <div className="integration-success" role="status">{message}</div>}
    <div className="clients-summary"><div className="business-summary-card"><span>Total client accounts</span><strong>{clients.length}</strong></div><div className="business-summary-card"><span>Active clients</span><strong>{active.length}</strong></div><div className="business-summary-card"><span>Monthly retainers</span><strong>{formatINR(monthly)}</strong></div><div className="business-summary-card"><span>Payments pending</span><strong>{clients.filter((client) => client.status === "Active" && ["Pending", "Overdue", "Part-paid"].includes(client.payment_status)).length}</strong></div></div>
    <section className="panel"><div className="cc-toolbar"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search client or account manager…"/><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}><option>All</option><option>Onboarding</option><option>Active</option><option>Paused</option><option>Completed</option><option>Former</option></select></div><div className="business-result-count">Showing {filtered.length} of {clients.length} client records</div><div className="table-scroll"><table className="cc-table"><thead><tr><th>Client / Pinbirds ID</th><th>Status</th><th>Services</th><th>Monthly retainer</th><th>Payment</th><th>Account manager</th><th>Renewal</th><th>Action</th></tr></thead><tbody>{filtered.map((client) => <tr key={client.id}><td><strong>{client.company_name}</strong><small>{client.pb_id}</small></td><td>{client.status}</td><td>{(client.services || []).length}</td><td>{formatINR(client.monthly_retainer)}</td><td>{client.payment_status}</td><td>{client.account_manager || "Not assigned"}</td><td>{client.renewal_date || "—"}</td><td><button className="view-business-button" onClick={() => editClient(client)}>Edit</button></td></tr>)}{!loading && filtered.length === 0 && <tr><td colSpan="8"><div className="empty-message">No client accounts yet. Add a HubSpot company after signing a contract.</div></td></tr>}</tbody></table></div>{loading && <p className="empty-message">Loading client register…</p>}</section>
    <p className="small-disclaimer">Client records are Pinbirds operational metadata stored in Supabase. They do not automatically convert every HubSpot company or deal into a client; mark a company as a client only after the engagement is confirmed.</p>
    {editing !== null && <div className="business-modal-backdrop"><div className="business-modal" role="dialog" aria-modal="true"><div className="panel-heading"><div><h2>{editing ? `Edit ${editing.company_name}` : "Add client"}</h2></div><button className="modal-close" aria-label="Close" onClick={() => setEditing(null)}>×</button></div><form onSubmit={save}>{error && <div className="integration-alert" role="alert">{error}</div>}<div className="business-form-grid"><label className="full-width-field">HubSpot company<select value={form.companyHubSpotId} onChange={(event) => setForm({ ...form, companyHubSpotId: event.target.value })} required disabled={Boolean(editing)}><option value="">Select company</option>{companies.map((company) => <option key={company.hubspotId} value={company.hubspotId}>{company.name}</option>)}</select></label><label>Status<select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>{["Onboarding", "Active", "Paused", "Completed", "Former"].map((v) => <option key={v}>{v}</option>)}</select></label><label>Payment status<select value={form.paymentStatus} onChange={(event) => setForm({ ...form, paymentStatus: event.target.value })}>{["Not set", "Pending", "Paid", "Overdue", "Part-paid"].map((v) => <option key={v}>{v}</option>)}</select></label><label>Monthly retainer (INR)<input type="number" min="0" value={form.monthlyRetainer} onChange={(event) => setForm({ ...form, monthlyRetainer: event.target.value })}/></label><label>One-time fee (INR)<input type="number" min="0" value={form.oneTimeFee} onChange={(event) => setForm({ ...form, oneTimeFee: event.target.value })}/></label><label>Contract start<input type="date" value={form.contractStart} onChange={(event) => setForm({ ...form, contractStart: event.target.value })}/></label><label>Contract end<input type="date" value={form.contractEnd} onChange={(event) => setForm({ ...form, contractEnd: event.target.value })}/></label><label>Renewal date<input type="date" value={form.renewalDate} onChange={(event) => setForm({ ...form, renewalDate: event.target.value })}/></label><label>Account manager<input value={form.accountManager} onChange={(event) => setForm({ ...form, accountManager: event.target.value })}/></label><label className="full-width-field">Services (comma separated)<input value={form.services} onChange={(event) => setForm({ ...form, services: event.target.value })} placeholder="Social Media Management, Reels Production"/></label><label className="full-width-field">Notes<textarea rows="3" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })}/></label></div><div className="business-form-actions"><button type="button" className="button-secondary" onClick={() => setEditing(null)}>Cancel</button><button className="button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save client account"}</button></div></form></div></div>}
  </div>;
}

function TeamManagement() {
  const [members, setMembers] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ name: "", designation: "", department: "", responsibilities: "" });
  const unsaved = useRef(false);
  async function load({ quiet = false } = {}) { if (!quiet) setLoading(true); setError(""); const isLatest = beginRequest(); try { const result = await fetchTeam(); if (!isLatest()) return; setMembers(result.members || []); const selected = (result.members || []).find((item) => item.userId === selectedId) || result.members?.[0]; setSelectedId(selected?.userId || ""); if (selected && !unsaved.current) setForm({ name: selected.name || "", designation: selected.designation === "Not set" ? "" : selected.designation || "", department: selected.department || "", responsibilities: (selected.responsibilities || []).join(", ") }); } catch (err) { setError(err.message || "Could not load team directory."); } finally { setLoading(false); } }
  const beginRequest = useLatestRequest();
  useSectionData(load);
  const filtered = members.filter((member) => `${member.name} ${member.email} ${member.department} ${member.accessRole}`.toLowerCase().includes(search.toLowerCase()));
  const selected = members.find((member) => member.userId === selectedId) || null;
  function choose(member) { unsaved.current = false; setSelectedId(member.userId); setForm({ name: member.name || "", designation: member.designation === "Not set" ? "" : member.designation || "", department: member.department || "", responsibilities: (member.responsibilities || []).join(", ") }); setMessage(""); }
  async function save(event) { event.preventDefault(); if (!selected) return; setSaving(true); setError(""); setMessage(""); try { await callCommandCenter("teamUpsert", { userId: selected.userId, name: form.name, designation: form.designation, department: form.department, responsibilities: form.responsibilities.split(",").map((item) => item.trim()).filter(Boolean) }); setMessage("Team directory details saved."); unsaved.current = false; await load({ quiet: true }); } catch (err) { setError(err.message || "Could not save team details."); } finally { setSaving(false); } }
  const activeCount = members.filter((member) => member.active).length;
  return <div className="page-content team-page"><div className="page-heading"><div><h1>Team Management</h1><p>Manage directory details for authenticated Pinbirds team members.</p></div><button className="button-secondary" onClick={() => { unsaved.current = false; invalidate(); load(); }} disabled={loading}>Refresh directory</button></div>
    {error && <div className="integration-alert" role="alert">{error}</div>}{message && <div className="integration-success" role="status">{message}</div>}<div className="team-summary"><div className="business-summary-card"><span>Authenticated members</span><strong>{members.length}</strong></div><div className="business-summary-card"><span>Active members</span><strong>{activeCount}</strong></div><div className="business-summary-card"><span>Inactive members</span><strong>{members.length - activeCount}</strong></div></div>
    <div className="cc-two-column"><section className="panel"><div className="panel-heading"><div><h2>Team directory</h2></div></div><div className="cc-toolbar"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search team members…"/></div><div className="cc-member-list">{filtered.map((member) => <button key={member.userId} className={selectedId === member.userId ? "selected" : ""} onClick={() => choose(member)}><strong>{member.name}</strong><small>{member.email}</small><span>{member.accessRole} · {member.department} · {member.active ? "Active" : "Inactive"}</span></button>)}{!loading && filtered.length === 0 && <p className="empty-message">No authenticated team members found.</p>}</div></section>
      <section className="panel"><div className="panel-heading"><div><h2>{selected?.name || "Select a team member"}</h2></div>{selected && <span className="panel-tag">{selected.accessRole}</span>}</div>{selected ? <><div className="cc-profile-meta"><div><span>Email</span><strong>{selected.email || "Not available"}</strong></div><div><span>Auth status</span><strong>{selected.active ? "Active" : "Inactive"}</strong></div><div><span>User ID</span><strong>{selected.userId}</strong></div></div><form onSubmit={save} onChange={() => { unsaved.current = true; }}><div className="business-form-grid"><label>Full name<input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })}/></label><label>Designation<input value={form.designation} onChange={(event) => setForm({ ...form, designation: event.target.value })}/></label><label>Department<input value={form.department} onChange={(event) => setForm({ ...form, department: event.target.value })}/></label><label className="full-width-field">Responsibilities (comma separated)<textarea rows="3" value={form.responsibilities} onChange={(event) => setForm({ ...form, responsibilities: event.target.value })}/></label></div><div className="business-form-actions"><button className="button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save directory profile"}</button></div></form><p className="small-disclaimer">Account invitations, passwords, activation and access roles remain managed in Supabase Authentication and pb_team_members. This screen edits directory details only.</p></> : <p className="empty-message">{loading ? "Loading team…" : "No member selected."}</p>}</section></div>
  </div>;
}

function Reports() {
  const [data, setData] = useState({ companies: [], contacts: [], deals: [], activities: [], clients: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState([]);
  const [activeReport, setActiveReport] = useState("Overview");
  async function load({ quiet = false, refresh = false } = {}) {
    if (refresh) { invalidate(); setRefreshing(true); }
    else if (!quiet) setLoading(true);
    const results = await Promise.allSettled([syncHubSpotCompanies(), syncHubSpotContacts(), syncHubSpotDeals(), syncHubSpotActivities(), fetchClients()]);
    const next = {}; const nextErrors = [];
    const keys = ["companies", "contacts", "deals", "activities", "clients"];
    results.forEach((result, index) => { const key = keys[index]; if (result.status === "rejected") nextErrors.push(`${key}: ${result.reason?.message || "unavailable"}`); else next[key] = result.value[key] || []; });
    setData((previous) => ({ ...previous, ...next })); setErrors(nextErrors); setLoading(false); setRefreshing(false);
  }
  useSectionData(load);
  const openDeals = data.deals.filter((deal) => !deal.stageClosed && !["Closed Won", "Closed Lost"].includes(deal.stage));
  const wonDeals = data.deals.filter((deal) => deal.stageClosed && /won/i.test(deal.stage));
  const activeClients = data.clients.filter((client) => client.status === "Active");
  const monthlyRetainers = activeClients.reduce((sum, client) => sum + Number(client.monthly_retainer || 0), 0);
  const industryCounts = Object.entries(data.companies.reduce((acc, company) => { const key = company.industry || "Unassigned"; acc[key] = (acc[key] || 0) + 1; return acc; }, {})).sort((a, b) => b[1] - a[1]);
  const stageCounts = Object.entries(data.deals.reduce((acc, deal) => { const key = deal.stage || "Unstaged"; acc[key] = (acc[key] || 0) + 1; return acc; }, {})).sort((a, b) => b[1] - a[1]);
  function exportCSV() {
    let rows;
    if (activeReport === "Sales") rows = [["Deal", "HubSpot ID", "Pinbirds ID", "Company", "Stage", "Amount"], ...data.deals.map((d) => [d.name, d.hubspotId, d.pbId, d.companyName, d.stage, d.amount])];
    else if (activeReport === "Clients") rows = [["Client", "Pinbirds ID", "Status", "Monthly Retainer", "Payment", "Manager"], ...data.clients.map((c) => [c.company_name, c.pb_id, c.status, c.monthly_retainer, c.payment_status, c.account_manager])];
    else if (activeReport === "Activities") rows = [["Activity", "Pinbirds ID", "Company", "Contact", "Due Date", "Status"], ...data.activities.map((a) => [a.title, a.pbId, a.companyName, a.contactName, a.dueDate, a.status])];
    else rows = [["Company", "Pinbirds ID", "Industry", "Priority", "Lead status"], ...data.companies.map((c) => [c.name, c.pbId, c.industry, c.priority, c.status])];
    const csv = rows.map((row) => row.map((value) => `"${String(value ?? "").replace(/^(?=[=+\-@\t\r])/, typeof value === "string" ? "'" : "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" })); const link = document.createElement("a"); link.href = url; link.download = `pinbirds-${activeReport.toLowerCase()}-report.csv`; link.click(); URL.revokeObjectURL(url);
  }
  const tabs = ["Overview", "Sales", "Clients", "Activities"];
  return <div className="page-content reports-page"><div className="page-heading"><div><h1>Reports & Analytics</h1><p>Analytics calculated from live HubSpot CRM and Pinbirds client records.</p></div><div className="heading-actions"><button className="button-secondary" onClick={() => load({ refresh: true })} disabled={loading || refreshing}>{refreshing ? "Refreshing…" : "Refresh reports"}</button><button className="button-primary" onClick={exportCSV}>Export CSV</button></div></div>
    {errors.length > 0 && <div className="integration-alert" role="alert">Some report sources could not load: {errors.join(" · ")}</div>}<div className="report-tabs">{tabs.map((tab) => <button key={tab} className={activeReport === tab ? "report-tab-active" : ""} onClick={() => setActiveReport(tab)}>{tab}</button>)}</div>
    {activeReport === "Overview" && <><div className="report-kpi-grid"><div className="report-kpi"><span>Businesses</span><strong>{loading ? "—" : data.companies.length}</strong><small>HubSpot companies</small></div><div className="report-kpi"><span>Contacts</span><strong>{loading ? "—" : data.contacts.length}</strong><small>HubSpot contacts</small></div><div className="report-kpi"><span>Open pipeline</span><strong>{loading ? "—" : formatINR(openDeals.reduce((sum, deal) => sum + Number(deal.amount || 0), 0))}</strong><small>{openDeals.length} open deals</small></div><div className="report-kpi"><span>Active retainers</span><strong>{loading ? "—" : formatINR(monthlyRetainers)}</strong><small>{plural(activeClients.length, "active client account", "active client accounts")}</small></div></div><div className="reports-grid"><section className="panel report-panel"><div className="panel-heading"><div><h2>Companies by industry</h2></div></div><div className="report-bars">{industryCounts.map(([name, count]) => <div className="report-bar-row" key={name}><div className="report-bar-label"><span>{name}</span><strong>{count}</strong></div><div className="report-bar-track"><div className="report-bar-fill" style={{ width: `${count / Math.max(industryCounts[0]?.[1] || 1, 1) * 100}%` }}/></div></div>)}</div>{industryCounts.length === 0 && <p className="empty-message">No company data.</p>}</section><section className="panel report-panel"><div className="panel-heading"><div><h2>Deals by stage</h2></div></div><div className="report-bars">{stageCounts.map(([name, count]) => <div className="report-bar-row" key={name}><div className="report-bar-label"><span>{name}</span><strong>{count}</strong></div><div className="report-bar-track"><div className="report-bar-fill" style={{ width: `${count / Math.max(stageCounts[0]?.[1] || 1, 1) * 100}%` }}/></div></div>)}</div>{stageCounts.length === 0 && <p className="empty-message">No deal data.</p>}</section></div></>}
    {activeReport === "Sales" && <section className="panel"><div className="panel-heading"><div><h2>{plural(data.deals.length, "deal", "deals")} · {wonDeals.length} won</h2></div></div><div className="table-scroll"><table className="cc-table"><thead><tr><th>Deal</th><th>Pinbirds ID</th><th>Company</th><th>Stage</th><th>Amount</th></tr></thead><tbody>{data.deals.map((d) => <tr key={d.hubspotId}><td>{d.name}</td><td>{d.pbId}</td><td>{d.companyName}</td><td>{d.stage}</td><td>{formatINR(d.amount)}</td></tr>)}</tbody></table></div></section>}
    {activeReport === "Clients" && <section className="panel"><div className="panel-heading"><div><h2>{data.clients.length} client accounts</h2></div></div><div className="table-scroll"><table className="cc-table"><thead><tr><th>Client</th><th>Pinbirds ID</th><th>Status</th><th>Monthly retainer</th><th>Payment</th></tr></thead><tbody>{data.clients.map((c) => <tr key={c.id}><td>{c.company_name}</td><td>{c.pb_id}</td><td>{c.status}</td><td>{formatINR(c.monthly_retainer)}</td><td>{c.payment_status}</td></tr>)}</tbody></table></div></section>}
    {activeReport === "Activities" && <section className="panel"><div className="panel-heading"><div><h2>{data.activities.length} follow-ups</h2></div></div><div className="table-scroll"><table className="cc-table"><thead><tr><th>Activity</th><th>Pinbirds ID</th><th>Company</th><th>Due</th><th>Status</th></tr></thead><tbody>{data.activities.map((a) => <tr key={a.hubspotId}><td>{a.title}</td><td>{a.pbId}</td><td>{a.companyName}</td><td>{a.dueDate}</td><td>{a.status}</td></tr>)}</tbody></table></div></section>}
    <p className="small-disclaimer">Reports show records the connected APIs return. Revenue is calculated only from client retainers you enter; HubSpot deal values are shown separately. Unavailable integrations are not estimated or fabricated.</p>
  </div>;
}

function SettingsPage() {
  const [activeTab, setActiveTab] = useState("General");
  const [saved, setSaved] = useState(false);

  const [general, setGeneral] = useState({
    workspace: "Pinbirds Command Center",
    company: "Pinbirds Digital",
    timezone: "Asia/Kolkata",
    currency: "INR",
    dateFormat: "DD/MM/YYYY",
    defaultCity: "Pune, Maharashtra",
  });

  const [branding, setBranding] = useState({
    primary: "#FDEA2B",
    background: "#F5F4ED",
    ink: "#11110F",
  });

  const [notifications, setNotifications] = useState({
    followUps: true,
    overdue: true,
    meetings: true,
    dailySummary: false,
    dealUpdates: true,
    teamUpdates: false,
  });

  const tabs = [
    "General",
    "Branding",
    "Integrations",
    "Notifications",
    "Access & Security",
  ];

  const integrations = [
    {
      name: "HubSpot CRM",
      description: "Companies, contacts, deals and the Pinbirds ID registry are connected to HubSpot.",
      phase: "Active",
      status: "CRM connected",
    },
    {
      name: "Supabase",
      description: "Authentication, team access checks, database and Pinbirds ID generation.",
      phase: "Active",
      status: "Connected",
    },
    {
      name: "Google Calendar",
      description: "Synchronize client meetings and scheduled activities.",
      phase: "Phase 3",
      status: "Not connected",
    },
    {
      name: "Google Maps",
      description: "Business locations, ratings and review information.",
      phase: "Phase 3",
      status: "Not connected",
    },
    {
      name: "Instagram / Meta",
      description: "Permitted social profile and account analytics.",
      phase: "Active",
      status: "Sync from Social Intelligence",
    },
    {
      name: "YouTube",
      description: "Channel and video analytics through approved APIs.",
      phase: "Active",
      status: "Sync from Social Intelligence",
    },
    {
      name: "LinkedIn",
      description: "Professional profile and business data integrations.",
      phase: "Phase 3",
      status: "Not connected",
    },
  ];

  const team = [
    ["Vedant", "Founder", "Administrator"],
    ["Shivam", "Founder", "Administrator"],
    ["Prasad", "Business Development", "Sales Member"],
    ["Editor", "Video Editing", "Production Member"],
    ["Cinematographer", "Video Production", "Production Member"],
    ["Social Media Manager", "Social Media Operations", "Marketing Member"],
  ];

  function updateGeneral(event) {
    const { name, value } = event.target;
    setGeneral((previous) => ({ ...previous, [name]: value }));
    setSaved(false);
  }

  function updateBranding(event) {
    const { name, value } = event.target;
    setBranding((previous) => ({ ...previous, [name]: value }));
    setSaved(false);
  }

  function toggleNotification(name) {
    setNotifications((previous) => ({
      ...previous,
      [name]: !previous[name],
    }));
    setSaved(false);
  }

  function saveSettings(event) {
    event.preventDefault();
    setSaved(true);
  }

  return (
    <div className="page-content settings-page">
      <div className="page-heading">
        <div>
          <h1>Settings</h1>
          <p>Manage your workspace, integrations, team access and preferences.</p>
        </div>
        
      </div>

      <div className="settings-layout">
        <aside className="panel settings-navigation">

          {tabs.map((tab) => (
            <button
              key={tab}
              className={`settings-tab ${activeTab === tab ? "settings-tab-active" : ""}`}
              onClick={() => {
                setActiveTab(tab);
                setSaved(false);
              }}
            >
              {tab}
              <ArrowRight size={15} />
            </button>
          ))}
        </aside>

        <section className="panel settings-content">
          {activeTab === "General" && (
            <>
              <div className="settings-section-heading">
                <h2>General settings</h2>
                <p>Configure the basic information and regional preferences of your agency.</p>
              </div>

              <form onSubmit={saveSettings}>
                <div className="settings-form-grid">
                  <label>
                    Workspace name
                    <input
                      name="workspace"
                      value={general.workspace}
                      onChange={updateGeneral}
                    />
                  </label>

                  <label>
                    Organization name
                    <input
                      name="company"
                      value={general.company}
                      onChange={updateGeneral}
                    />
                  </label>

                  <label>
                    Time zone
                    <select
                      name="timezone"
                      value={general.timezone}
                      onChange={updateGeneral}
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (GMT +05:30)</option>
                      <option value="UTC">UTC</option>
                      <option value="Asia/Dubai">Asia/Dubai</option>
                      <option value="Europe/London">Europe/London</option>
                    </select>
                  </label>

                  <label>
                    Currency
                    <select
                      name="currency"
                      value={general.currency}
                      onChange={updateGeneral}
                    >
                      <option value="INR">INR — Indian Rupee</option>
                      <option value="USD">USD — US Dollar</option>
                      <option value="EUR">EUR — Euro</option>
                    </select>
                  </label>

                  <label>
                    Date format
                    <select
                      name="dateFormat"
                      value={general.dateFormat}
                      onChange={updateGeneral}
                    >
                      <option>DD/MM/YYYY</option>
                      <option>MM/DD/YYYY</option>
                      <option>YYYY-MM-DD</option>
                    </select>
                  </label>

                  <label>
                    Default business location
                    <input
                      name="defaultCity"
                      value={general.defaultCity}
                      onChange={updateGeneral}
                    />
                  </label>
                </div>

                <button className="button-primary settings-save-button" type="submit">
                  Save general settings
                </button>
              </form>
            </>
          )}

          {activeTab === "Branding" && (
            <>
              <div className="settings-section-heading">
                <h2>Branding settings</h2>
                <p>Configure the visual identity of Pinbirds Command Center.</p>
              </div>

              <div className="branding-preview">
                <div
                  className="branding-preview-mark"
                  style={{ background: branding.primary, color: branding.ink }}
                >
                  P
                </div>
                <div>
                  <strong>Pinbirds Digital</strong>
                  <span>Command Center</span>
                </div>
              </div>

              <div className="color-settings">
                <label>
                  Primary yellow
                  <div className="color-input-row">
                    <input
                      type="color"
                      name="primary"
                      value={branding.primary}
                      onChange={updateBranding}
                    />
                    <strong>{branding.primary}</strong>
                  </div>
                </label>

                <label>
                  Background
                  <div className="color-input-row">
                    <input
                      type="color"
                      name="background"
                      value={branding.background}
                      onChange={updateBranding}
                    />
                    <strong>{branding.background}</strong>
                  </div>
                </label>

                <label>
                  Primary text
                  <div className="color-input-row">
                    <input
                      type="color"
                      name="ink"
                      value={branding.ink}
                      onChange={updateBranding}
                    />
                    <strong>{branding.ink}</strong>
                  </div>
                </label>
              </div>

              <button
                className="button-primary settings-save-button"
                onClick={() => setSaved(true)}
              >
                Save branding preferences
              </button>
            </>
          )}

          {activeTab === "Integrations" && (
            <>
              <div className="settings-section-heading">
                <h2>Integrations</h2>
                <p>Manage the services that will power Pinbirds Command Center.</p>
              </div>

              <div className="integration-list">
                {integrations.map((integration) => (
                  <div className="integration-card" key={integration.name}>
                    <div className="integration-initial">
                      {integration.name.charAt(0)}
                    </div>

                    <div className="integration-information">
                      <strong>{integration.name}</strong>
                      <p>{integration.description}</p>
                      <small>{integration.phase}</small>
                    </div>

                    <div className="integration-actions">
                      <span className="integration-status">
                        {integration.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === "Notifications" && (
            <>
              <div className="settings-section-heading">
                <h2>Notifications</h2>
                <p>Select which notifications the application should generate.</p>
              </div>

              <div className="notification-list">
                {[
                  ["followUps", "Follow-up reminders", "Notify assigned employees before scheduled follow-ups."],
                  ["overdue", "Overdue activities", "Highlight incomplete activities whose due dates have passed."],
                  ["meetings", "Meeting reminders", "Provide reminders for scheduled client meetings."],
                  ["dailySummary", "Daily summary", "Prepare a daily summary of team activity and pending work."],
                  ["dealUpdates", "Deal updates", "Notify relevant team members when deal stages change."],
                  ["teamUpdates", "Team activity updates", "Display relevant updates about team assignments."],
                ].map(([key, title, description]) => (
                  <div className="notification-item" key={key}>
                    <div>
                      <strong>{title}</strong>
                      <p>{description}</p>
                    </div>

                    <button
                      type="button"
                      className={`toggle-switch ${notifications[key] ? "toggle-on" : ""}`}
                      onClick={() => toggleNotification(key)}
                      aria-label={`Toggle ${title}`}
                    >
                      <span />
                    </button>
                  </div>
                ))}
              </div>

              <button
                className="button-primary settings-save-button"
                onClick={() => setSaved(true)}
              >
                Save notification preferences
              </button>
            </>
          )}

          {activeTab === "Access & Security" && (
            <>
              <div className="settings-section-heading">
                <h2>Access & Security</h2>
                <p>Supabase verifies each signed-in user against the active team-member table. The directory below is the planned organization structure.</p>
              </div>

              <div className="security-notice">
                <CircleAlert size={17} />
                Supabase authentication and active team-member verification are enabled for this workspace.
              </div>

              <div className="access-table-wrapper">
                <table className="access-table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th>Access level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {team.map((member) => (
                      <tr key={member[0]}>
                        <td><strong>{member[0]}</strong></td>
                        <td>{member[1]}</td>
                        <td>{member[2]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="security-information">
                <div>
                  <strong>Database security</strong>
                  <span>Row Level Security is enabled on the protected Pinbirds tables.</span>
                </div>
                <div>
                  <strong>CRM credentials</strong>
                  <span>HubSpot Service Key is stored as a Supabase Edge Function secret, not in browser code.</span>
                </div>
                <div>
                  <strong>Unique identification</strong>
                  <span>Pinbirds IDs are generated by the database function and stored in the record registry.</span>
                </div>
              </div>
            </>
          )}

          {saved && (
            <div className="settings-save-message">
              <CheckCircle2 size={16} />
              Demonstration settings updated in the current browser session.
            </div>
          )}
        </section>
      </div>

      <p className="small-disclaimer">
        Workspace preferences and notification switches are currently local to this browser session. Authentication, HubSpot CRM and Pinbirds operational data use Supabase and HubSpot. Meta social discovery requires Meta developer credentials.
      </p>
    </div>
  );
}

function GlobalSearch({ onOpen }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [records, setRecords] = useState([]);
  const [loadFailed, setLoadFailed] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const input = useRef(null);

  useEffect(() => {
    function onKey(event) {
      if ((event.ctrlKey || event.metaKey) && event.key?.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  async function loadRecords() {
    setOpen(true);
    const [companies, contacts, deals] = await Promise.allSettled([syncHubSpotCompanies(), syncHubSpotContacts(), syncHubSpotDeals()]);
    setLoadFailed([companies, contacts, deals].every((result) => result.status === "rejected"));
    setRecords([
      ...(companies.value?.companies || []).map((item) => ({ page: "Businesses", kind: "Business", id: item.id, name: item.name, detail: `${item.industry} · ${item.phone}`, phone: item.phone, text: `${item.name} ${item.industry} ${item.city}` })),
      ...(contacts.value?.contacts || []).map((item) => {
        const name = `${item.firstName} ${item.lastName}`.trim() || item.email;
        return { page: "Contacts", kind: "Contact", id: item.id, name, detail: item.companyName, phone: item.phone, text: `${name} ${item.email} ${item.companyName}` };
      }),
      ...(deals.value?.deals || []).map((item) => ({ page: "Deals & Sales Pipeline", kind: "Deal", id: item.id, pipelineId: item.pipelineId, name: item.name, detail: item.companyName, phone: "", text: `${item.name} ${item.companyName}` })),
    ]);
  }

  const term = query.trim().toLowerCase();
  const digits = /^[\d\s+()-]+$/.test(term) ? term.replace(/\D/g, "") : "";
  const matches = term
    ? records.filter((item) => item.text.toLowerCase().includes(term) || (digits.length >= 4 && item.phone.replace(/\D/g, "").includes(digits))).slice(0, 8)
    : [];

  function choose(item) {
    setQuery("");
    setOpen(false);
    input.current?.blur();
    onOpen(item);
  }

  function onKeyDown(event) {
    if (event.key === "Escape") input.current?.blur();
    if (event.key === "ArrowDown") { event.preventDefault(); setHighlight((value) => Math.min(value + 1, matches.length - 1)); }
    if (event.key === "ArrowUp") { event.preventDefault(); setHighlight((value) => Math.max(value - 1, 0)); }
    if (event.key === "Enter" && matches[highlight]) choose(matches[highlight]);
  }

  return (
    <div className="global-search">
      <Search size={18} />
      <input
        ref={input}
        value={query}
        role="combobox"
        aria-label="Search the CRM"
        aria-autocomplete="list"
        aria-expanded={Boolean(open && term)}
        aria-controls="global-search-results"
        aria-activedescendant={open && matches[highlight] ? `search-option-${highlight}` : undefined}
        placeholder="Search a business, contact, deal or phone number"
        onFocus={loadRecords}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        onChange={(event) => { setQuery(event.target.value); setHighlight(0); setOpen(true); }}
      />
      <kbd>Ctrl K</kbd>
      {open && term && (
        <ul className="search-results" id="global-search-results" role="listbox" aria-label="Search results">
          {matches.map((item, index) => (
            <li key={item.kind + item.id} role="presentation">
              <button type="button" role="option" id={`search-option-${index}`} aria-selected={index === highlight} className={index === highlight ? "highlight" : ""} onMouseDown={(event) => { event.preventDefault(); choose(item); }}>
                <span className="search-kind">{item.kind}</span>
                <strong>{item.name}</strong>
                <small>{item.detail}</small>
              </button>
            </li>
          ))}
          {!matches.length && <li className="search-empty" role="status">{loadFailed ? "Search could not load your records. Click the box again to retry." : records.length ? "No matches" : "Loading records…"}</li>}
        </ul>
      )}
    </div>
  );
}

const sections = {
  "Dashboard": Dashboard,
  "Calling Workspace": CallingWorkspace,
  "Businesses": Businesses,
  "Contacts": Contacts,
  "Social Intelligence": SocialIntelligence,
  "Industry Intelligence": IndustryIntelligence,
  "Services": Services,
  "Deals & Sales Pipeline": DealsPipeline,
  "Activities & Follow-ups": Activities,
  "Client Management": ClientManagement,
  "Team Management": TeamManagement,
  "Reports": Reports,
  "Settings": SettingsPage,
};

const sectionHash = (name) => "#/" + name.toLowerCase().replace(/[^a-z]+/g, "-");
const sectionFromHash = () => Object.keys(sections).find((name) => sectionHash(name) === window.location.hash) || "Dashboard";
const goTo = (name) => { window.location.hash = sectionHash(name); };

// One mounted section. Memoised so opening the menu or the search box does not
// re-render every section that has been visited, tables of thousands of rows included.
const SectionHost = memo(function SectionHost({ name, active, target }) {
  const Section = sections[name];
  const value = useMemo(() => ({ active, target }), [active, target]);
  return (
    <SectionContext.Provider value={value}>
      <div hidden={!active}><Section /></div>
    </SectionContext.Provider>
  );
});

// Keyboard and screen-reader behaviour shared by every pop-up form: Escape closes it,
// focus moves into it when it opens and returns to where it was when it closes.
function useDialogBehavior(closeMenu) {
  useEffect(() => {
    let opener = null;
    const observer = new MutationObserver(() => {
      const dialog = document.querySelector(".business-modal");
      if (dialog && !opener) {
        opener = document.activeElement;
        dialog.querySelector("input:not([disabled]), select:not([disabled]), textarea:not([disabled])")?.focus();
      } else if (!dialog && opener) {
        if (document.contains(opener)) opener.focus();
        opener = null;
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    function onKeyDown(event) {
      if (event.key !== "Escape") return;
      const close = document.querySelector(".business-modal .modal-close:not(:disabled)");
      if (close) close.click();
      else closeMenu();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => { observer.disconnect(); window.removeEventListener("keydown", onKeyDown); };
  }, [closeMenu]);
}

function App() {
  const { profile, signOut } = useContext(SessionContext);
  const [nav, setNav] = useState(() => ({ page: sectionFromHash(), visited: [sectionFromHash()] }));
  const [target, setTarget] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const scrollByPage = useRef({});
  const currentPage = useRef(nav.page);
  const activePage = nav.page;
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useDialogBehavior(closeMenu);

  useEffect(() => {
    function onHashChange() {
      scrollByPage.current[currentPage.current] = window.scrollY;
      const page = sectionFromHash();
      currentPage.current = page;
      setMenuOpen(false);
      setNav((previous) => ({ page, visited: previous.visited.includes(page) ? previous.visited : [...previous.visited, page] }));
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => { document.title = `${activePage} · Pinbirds`; }, [activePage]);

  function openRecord(record) {
    setTarget({ ...record });
    goTo(record.page);
  }

  useLayoutEffect(() => { window.scrollTo(0, scrollByPage.current[activePage] || 0); }, [activePage]);

  return (
    <div className="app-shell">
      <aside id="sidebar" className={`sidebar ${menuOpen ? "open" : ""}`}>
        <div className="brand">
          <img className="brand-mark" src="/pinbirds-mark.webp" alt="" />
          <div>
            <div className="brand-name">Command Center</div>
            <div className="brand-overline">Pinbirds Digital</div>
          </div>
        </div>

        <nav className="navigation">
          {navigation.map(({ group, items }) => (
            <div className="nav-group" key={group}>
              <div className="nav-label">{group}</div>
              {items.map(([name, Icon]) => (
                <button key={name} className={`nav-item ${activePage === name ? "active" : ""}`} aria-current={activePage === name ? "page" : undefined} onClick={() => { setMenuOpen(false); goTo(name); }}>
                  <Icon size={19} strokeWidth={1.9} />
                  <span>{name}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="avatar">{(profile?.full_name || "?").charAt(0).toUpperCase()}</div>
          <div>
            <strong>{profile?.full_name || "Team member"}</strong>
            <span>{displayHubSpotValue(profile?.role, "Team")}</span>
          </div>
          <button type="button" className="sign-out" onClick={signOut}>Sign out</button>
        </div>
      </aside>

      {menuOpen && <button type="button" className="menu-backdrop" aria-label="Close menu" tabIndex={-1} onClick={() => setMenuOpen(false)} />}

      <main className="main-area">
        <header className="topbar">
          <button type="button" className="menu-button" aria-label="Menu" aria-expanded={menuOpen} aria-controls="sidebar" onClick={() => setMenuOpen((value) => !value)}><Menu size={22} /></button>
          <GlobalSearch onOpen={openRecord} />

          <div className="topbar-right">
            <span className="system-date">{new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date())} · IST</span>
          </div>
        </header>

        {nav.visited.map((name) => (
          <SectionHost key={name} name={name} active={name === activePage} target={target?.page === name ? target : null} />
        ))}
      </main>
    </div>
  );
}

export default App;
