
import { useState } from "react";
import {
  MessageSquare,
Filter,
Globe,
Mail,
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
  Handshake,
  UsersRound,
  ChartNoAxesCombined,
  Settings,
  Search,
  Bell,
  Plus,
  MapPin,
  Star,
  Clock3,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  CalendarDays,
} from "lucide-react";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

import "./App.css";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Calling Workspace", icon: PhoneCall },
  { name: "Businesses", icon: Building2 },
  { name: "Contacts", icon: Users },
  { name: "Social Intelligence", icon: Share2 },
  { name: "Industry Intelligence", icon: Network },
  { name: "Services", icon: Package },
  { name: "Deals & Sales Pipeline", icon: BriefcaseBusiness },
  { name: "Activities & Follow-ups", icon: ListChecks },
  { name: "Client Management", icon: Handshake },
  { name: "Team Management", icon: UsersRound },
  { name: "Reports", icon: ChartNoAxesCombined },
];

const metrics = [
  { title: "Total Businesses", value: "128", detail: "Across 6 industries", icon: Building2 },
  { title: "Total Contacts", value: "196", detail: "Decision-makers included", icon: Users },
  { title: "New Prospects", value: "24", detail: "Added this month", icon: Plus },
  { title: "Qualified Opportunities", value: "18", detail: "Ready for discovery", icon: CheckCircle2 },
  { title: "Calls Today", value: "32", detail: "Across the sales team", icon: PhoneCall },
  { title: "Follow-ups Due", value: "12", detail: "Today and overdue", icon: Clock3 },
];

const revenueData = [
  { month: "Jun", revenue: 45000 },
  { month: "Jul", revenue: 62000 },
  { month: "Aug", revenue: 58000 },
  { month: "Sep", revenue: 85000 },
  { month: "Oct", revenue: 105000 },
  { month: "Nov", revenue: 128000 },
];

const industries = [
  { name: "Healthcare", count: 38 },
  { name: "Education", count: 26 },
  { name: "Interior Design", count: 22 },
  { name: "Restaurants & Cafés", count: 18 },
  { name: "Beauty & Wellness", count: 14 },
  { name: "Real Estate", count: 10 },
];

const activities = [
  { company: "ABC Dental Clinic", action: "Call completed", owner: "Prasad", time: "10:30 AM", status: "Completed" },
  { company: "Urban Skin Studio", action: "Follow-up required", owner: "Prasad", time: "11:00 AM", status: "Pending" },
  { company: "Bright Academy", action: "Meeting scheduled", owner: "Shivam", time: "12:30 PM", status: "Scheduled" },
  { company: "Studio Forma", action: "Proposal sent", owner: "Vedant", time: "02:15 PM", status: "Completed" },
];

function Dashboard() {
  return (
    <div className="page-content">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 01 / OVERVIEW</div>
          <h1>Agency overview<span>.</span></h1>
          <p>Monitor your business development and sales performance.</p>
        </div>
        <div className="heading-actions">
          <select defaultValue="30">
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
          <button className="button-primary"><Plus size={16} /> Add business</button>
        </div>
      </div>

      <div className="metrics-grid">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <div className="metric-card" key={metric.title}>
              <div className="metric-top">
                <span>{metric.title}</span>
                <Icon size={18} />
              </div>
              <div className="metric-value">{metric.value}</div>
              <div className="metric-detail">{metric.detail}</div>
            </div>
          );
        })}
      </div>

      <div className="dashboard-grid">
        <section className="panel revenue-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">FINANCIAL PERFORMANCE</span>
              <h2>Revenue overview</h2>
            </div>
            <span className="panel-tag">DEMO DATA</span>
          </div>

          <div className="revenue-total">
            ₹3,83,000
            <span><ArrowUpRight size={15} /> Illustrative revenue</span>
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="yellowFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fdea2b" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#fdea2b" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e8e7df" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => `₹${value.toLocaleString("en-IN")}`} />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#11110f"
                  strokeWidth={2}
                  fill="url(#yellowFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel industry-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">BUSINESS DISTRIBUTION</span>
              <h2>Businesses by industry</h2>
            </div>
          </div>

          <div className="industry-list">
            {industries.map((industry) => (
              <div className="industry-item" key={industry.name}>
                <div className="industry-label">
                  <span>{industry.name}</span>
                  <strong>{industry.count}</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${(industry.count / 38) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="panel activity-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">LATEST OPERATIONS</span>
            <h2>Recent activities</h2>
          </div>
          <button className="button-secondary">View all activities</button>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>BUSINESS</th>
                <th>ACTIVITY</th>
                <th>ASSIGNED TO</th>
                <th>TIME</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((activity) => (
                <tr key={activity.company}>
                  <td className="company-cell">{activity.company}</td>
                  <td>{activity.action}</td>
                  <td>{activity.owner}</td>
                  <td>{activity.time}</td>
                  <td>
                    <span className={`status status-${activity.status.toLowerCase()}`}>
                      {activity.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="dashboard-bottom">
        <div className="mini-card">
          <div className="mini-icon"><CalendarDays size={19} /></div>
          <div><strong>8</strong><span>Upcoming meetings</span></div>
        </div>
        <div className="mini-card">
          <div className="mini-icon"><CircleAlert size={19} /></div>
          <div><strong>3</strong><span>Overdue follow-ups</span></div>
        </div>
        <div className="mini-card">
          <div className="mini-icon"><Star size={19} /></div>
          <div><strong>6</strong><span>High-priority prospects</span></div>
        </div>
        <div className="mini-card">
          <div className="mini-icon"><MapPin size={19} /></div>
          <div><strong>5</strong><span>Target cities</span></div>
        </div>
      </div>
    </div>
  );
}

const prospects = [
  {
    id: "PB-CMP-DEMO-0001",
    name: "ABC Skin & Hair Clinic",
    industry: "Healthcare",
    subIndustry: "Skin, Hair & Aesthetic Clinics",
    city: "Pune, Maharashtra",
    rating: "4.7",
    reviews: "325",
    priority: "High",
    status: "New",
    website: "abcskin.example",
    contact: {
      name: "Dr. Anaya Kulkarni",
      title: "Clinic Owner",
      phone: "+91 90000 10001",
      email: "anaya@example.test",
    },
    services: ["Social Media Management", "Reels Production"],
    instagram: "@abcskinclinic",
    followers: "12.5K",
    lastPost: "6 days ago",
    research:
      "The clinic has an established social presence but inconsistent short-form content. Professional reels and regular content planning may be useful opportunities.",
  },
  {
    id: "PB-CMP-DEMO-0002",
    name: "Bright Dental Studio",
    industry: "Healthcare",
    subIndustry: "Dental Clinics",
    city: "Pune, Maharashtra",
    rating: "4.5",
    reviews: "218",
    priority: "Medium",
    status: "Contacted",
    website: "brightdental.example",
    contact: {
      name: "Dr. Rahul Patil",
      title: "Founder",
      phone: "+91 90000 10002",
      email: "rahul@example.test",
    },
    services: ["Creative & Content", "Social Media Marketing"],
    instagram: "@brightdental",
    followers: "8.2K",
    lastPost: "3 days ago",
    research:
      "The business has regular social activity. Potential opportunities include professional video production and stronger promotional creatives.",
  },
  {
    id: "PB-CMP-DEMO-0003",
    name: "Urban Skin Studio",
    industry: "Beauty & Wellness",
    subIndustry: "Beauty Clinics",
    city: "Mumbai, Maharashtra",
    rating: "4.8",
    reviews: "410",
    priority: "High",
    status: "Follow-up",
    website: "urbanskin.example",
    contact: {
      name: "Dr. Neha Shah",
      title: "Director",
      phone: "+91 90000 10003",
      email: "neha@example.test",
    },
    services: ["AI Creative", "Performance Marketing"],
    instagram: "@urbanskinstudio",
    followers: "18.4K",
    lastPost: "Yesterday",
    research:
      "A strong visual brand with potential for campaign creatives, paid advertising and promotional video production.",
  },
];

function CallingWorkspace() {
  const [selectedId, setSelectedId] = useState(prospects[0].id);
  const [search, setSearch] = useState("");
  const [outcome, setOutcome] = useState("Connected");
  const [notes, setNotes] = useState("");
  const [followUp, setFollowUp] = useState("");
  const [logs, setLogs] = useState([]);
  const [message, setMessage] = useState("");

  const selected = prospects.find((item) => item.id === selectedId);

  const filtered = prospects.filter((item) =>
    `${item.name} ${item.contact.name} ${item.industry}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  function saveCall() {
    if (!notes.trim()) {
      setMessage("Please enter the conversation notes first.");
      return;
    }

    setLogs((previous) => [
      {
        company: selected.name,
        outcome,
        notes,
        followUp,
        time: new Date().toLocaleString("en-IN"),
      },
      ...previous,
    ]);

    setNotes("");
    setMessage("Demo call activity recorded successfully.");
  }

  return (
    <div className="page-content calling-page">
      <div className="calling-header">
        <div>
          <div className="eyebrow">SECTION 02 / SALES OPERATIONS</div>
          <h1>Calling Workspace<span>.</span></h1>
          <p>Research businesses, manage conversations and schedule follow-ups.</p>
        </div>

        <span className="panel-tag">DEMO DATA</span>
      </div>

      <div className="calling-layout">

        {/* LEFT: PROSPECT QUEUE */}
        <section className="panel prospect-queue">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">YOUR PROSPECTS</span>
              <h2>Calling queue</h2>
            </div>
            <span className="queue-count">{filtered.length}</span>
          </div>

          <div className="queue-search">
            <Search size={16} />
            <input
              placeholder="Search prospects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="queue-filter">
            <Filter size={14} />
            Priority prospects
          </div>

          <div className="prospect-list">
            {filtered.map((prospect) => (
              <button
                key={prospect.id}
                onClick={() => {
                  setSelectedId(prospect.id);
                  setMessage("");
                }}
                className={`prospect-row ${
                  selectedId === prospect.id ? "selected" : ""
                }`}
              >
                <div className="prospect-initial">
                  {prospect.name.charAt(0)}
                </div>

                <div className="prospect-info">
                  <strong>{prospect.name}</strong>
                  <span>{prospect.industry}</span>
                  <small>{prospect.city}</small>
                  <div className="prospect-meta">
                    <span>{prospect.status}</span>
                    <span className={`priority ${prospect.priority.toLowerCase()}`}>
                      {prospect.priority}
                    </span>
                  </div>
                </div>
              </button>
            ))}

            {filtered.length === 0 && (
              <p className="empty-message">No matching prospects found.</p>
            )}
          </div>
        </section>

        {/* CENTRE: BUSINESS INTELLIGENCE */}
        <section className="panel business-intelligence">
          <div className="eyebrow">BUSINESS INTELLIGENCE</div>

          <div className="business-title">
            <div>
              <h2>{selected.name}</h2>
              <p>{selected.subIndustry}</p>
            </div>
            <span className={`priority ${selected.priority.toLowerCase()}`}>
              {selected.priority} Priority
            </span>
          </div>

          <div className="business-facts">
            <div>
              <span>INDUSTRY</span>
              <strong>{selected.industry}</strong>
            </div>
            <div>
              <span>LOCATION</span>
              <strong>{selected.city}</strong>
            </div>
            <div>
              <span>GOOGLE RATING</span>
              <strong>★ {selected.rating} / 5</strong>
            </div>
            <div>
              <span>REVIEWS</span>
              <strong>{selected.reviews}</strong>
            </div>
          </div>

          <div className="profile-section">
            <div className="section-title">
              <Globe size={16} />
              Business information
            </div>

            <div className="detail-line">
              <span>Website</span>
              <strong>{selected.website}</strong>
            </div>

            <div className="detail-line">
              <span>Prospect ID</span>
              <strong>{selected.id}</strong>
            </div>
          </div>

          <div className="profile-section">
            <div className="section-title">
              <Users size={16} />
              Decision maker
            </div>

            <div className="contact-card">
              <div className="prospect-initial">
                {selected.contact.name.charAt(0)}
              </div>
              <div>
                <strong>{selected.contact.name}</strong>
                <span>{selected.contact.title}</span>
                <span>{selected.contact.phone}</span>
                <span>{selected.contact.email}</span>
              </div>
            </div>
          </div>

          <div className="profile-section">
            <div className="section-title">
              <Share2 size={16} />
              Social intelligence
            </div>

            <div className="social-card">
              <div>
                <span>INSTAGRAM PROFILE</span>
                <strong>{selected.instagram}</strong>
              </div>
              <div>
                <span>FOLLOWERS</span>
                <strong>{selected.followers}</strong>
              </div>
              <div>
                <span>LAST POST</span>
                <strong>{selected.lastPost}</strong>
              </div>
            </div>
          </div>

          <div className="profile-section">
            <div className="section-title">
              <CheckCircle2 size={16} />
              Potential services
            </div>

            <div className="service-tags">
              {selected.services.map((service) => (
                <span key={service}>{service}</span>
              ))}
            </div>
          </div>

          <div className="research-box">
            <span>INITIAL MARKETING OBSERVATION</span>
            <p>{selected.research}</p>
          </div>
          <p className="small-disclaimer">
            All business information and metrics above are fictional demonstration data.
          </p>
        </section>

        {/* RIGHT: CALL MANAGEMENT */}
        <section className="panel call-management">
          <div className="eyebrow">INTERACTION MANAGEMENT</div>
          <h2>Record a call</h2>
          <p className="call-subtitle">
            Record the outcome and decide the next action.
          </p>

          <label className="call-field">
            Call outcome
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
            >
              <option>Connected</option>
              <option>No Answer</option>
              <option>Busy</option>
              <option>Interested</option>
              <option>Not Interested</option>
              <option>Call Back Requested</option>
            </select>
          </label>

          <label className="call-field">
            Conversation notes
            <textarea
              rows={7}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did the prospect say? What services are they interested in? What should happen next?"
            />
          </label>

          <label className="call-field">
            Next follow-up date
            <input
              type="date"
              value={followUp}
              onChange={(e) => setFollowUp(e.target.value)}
            />
          </label>

          <button className="save-call-button" onClick={saveCall}>
            <PhoneCall size={16} />
            Save call activity
          </button>

          {message && (
            <div className="call-message">{message}</div>
          )}

          <div className="call-history">
            <div className="section-title">
              <Clock3 size={15} />
              Recent demo interactions
            </div>

            {logs.length === 0 ? (
              <p className="empty-message">
                No new interactions recorded in this session.
              </p>
            ) : (
              logs.map((log, index) => (
                <div className="log-item" key={index}>
                  <strong>{log.outcome} · {log.company}</strong>
                  <p>{log.notes}</p>
                  <small>{log.time}</small>
                  {log.followUp && <small>Follow-up: {log.followUp}</small>}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}



function Businesses() {
  const [businesses, setBusinesses] = useState(prospects);
  const [searchTerm, setSearchTerm] = useState("");
  const [industryFilter, setIndustryFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(prospects[0].id);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    name: "",
    industry: "Healthcare",
    subIndustry: "",
    city: "",
    website: "",
    phone: "",
    contactName: "",
    contactTitle: "",
    priority: "Medium",
    services: "",
  });

  const industries = [
    "Healthcare",
    "Education",
    "Interior Design & Architecture",
    "Restaurants & Cafés",
    "Beauty & Wellness",
    "Real Estate",
  ];

  const filteredBusinesses = businesses.filter((business) => {
    const matchesSearch =
      `${business.name} ${business.contact.name} ${business.city}`
        .toLowerCase()
        .includes(searchTerm.toLowerCase());

    const matchesIndustry =
      industryFilter === "All" || business.industry === industryFilter;

    const matchesPriority =
      priorityFilter === "All" || business.priority === priorityFilter;

    return matchesSearch && matchesIndustry && matchesPriority;
  });

  const selectedBusiness =
    businesses.find((business) => business.id === selectedId);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function addBusiness(event) {
    event.preventDefault();

    if (!form.name.trim()) return;

    const newBusiness = {
      id: `PB-CMP-DEMO-${String(businesses.length + 1).padStart(4, "0")}`,
      name: form.name.trim(),
      industry: form.industry,
      subIndustry: form.subIndustry || "Not specified",
      city: form.city || "Not specified",
      website: form.website || "Not provided",
      phone: form.phone || "Not provided",
      rating: "Not researched",
      reviews: "--",
      priority: form.priority,
      status: "New",
      contact: {
        name: form.contactName || "Contact not added",
        title: form.contactTitle || "Not specified",
        phone: form.phone || "Not provided",
        email: "Not provided",
      },
      services: form.services
        ? form.services.split(",").map((service) => service.trim()).filter(Boolean)
        : [],
      instagram: "Not added",
      followers: "--",
      lastPost: "--",
      research: "Business research has not been completed yet.",
    };

    setBusinesses((previous) => [newBusiness, ...previous]);
    setSelectedId(newBusiness.id);
    setShowForm(false);

    setForm({
      name: "",
      industry: "Healthcare",
      subIndustry: "",
      city: "",
      website: "",
      phone: "",
      contactName: "",
      contactTitle: "",
      priority: "Medium",
      services: "",
    });
  }

  return (
    <div className="page-content businesses-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 03 / DATABASE MANAGEMENT</div>
          <h1>Businesses<span>.</span></h1>
          <p>Manage prospects, target industries and business relationships.</p>
        </div>

        <button
          className="button-primary"
          onClick={() => setShowForm(true)}
        >
          <Plus size={16} /> Add business
        </button>
      </div>

      <div className="business-summary">
        <div className="business-summary-card">
          <span>TOTAL BUSINESSES</span>
          <strong>{businesses.length}</strong>
        </div>
        <div className="business-summary-card">
          <span>HIGH PRIORITY</span>
          <strong>{businesses.filter((b) => b.priority === "High").length}</strong>
        </div>
        <div className="business-summary-card">
          <span>NEW PROSPECTS</span>
          <strong>{businesses.filter((b) => b.status === "New").length}</strong>
        </div>
      </div>

      <section className="panel businesses-table-panel">
        <div className="business-toolbar">
          <div className="business-search">
            <Search size={16} />
            <input
              placeholder="Search businesses, contacts or locations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
          >
            <option value="All">All industries</option>
            {industries.map((industry) => (
              <option key={industry}>{industry}</option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
          >
            <option value="All">All priorities</option>
            <option value="High">High priority</option>
            <option value="Medium">Medium priority</option>
            <option value="Low">Low priority</option>
          </select>
        </div>

        <div className="business-result-count">
          Showing {filteredBusinesses.length} of {businesses.length} businesses
          <span>DEMO DATA</span>
        </div>

        <div className="table-scroll">
          <table className="business-table">
            <thead>
              <tr>
                <th>BUSINESS</th>
                <th>INDUSTRY</th>
                <th>LOCATION</th>
                <th>CONTACT</th>
                <th>PRIORITY</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {filteredBusinesses.map((business) => (
                <tr
                  key={business.id}
                  className={selectedId === business.id ? "selected-business-row" : ""}
                >
                  <td>
                    <button
                      className="business-name-button"
                      onClick={() => setSelectedId(business.id)}
                    >
                      <strong>{business.name}</strong>
                      <small>{business.id}</small>
                    </button>
                  </td>
                  <td>
                    <div>{business.industry}</div>
                    <small>{business.subIndustry}</small>
                  </td>
                  <td>{business.city}</td>
                  <td>{business.contact.name}</td>
                  <td>
                    <span className={`priority ${business.priority.toLowerCase()}`}>
                      {business.priority}
                    </span>
                  </td>
                  <td>{business.status}</td>
                  <td>
                    <button
                      className="view-business-button"
                      onClick={() => setSelectedId(business.id)}
                    >
                      View →
                    </button>
                  </td>
                </tr>
              ))}

              {filteredBusinesses.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="empty-message">
                      No businesses match your search or filters.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedBusiness && (
        <section className="panel business-detail-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SELECTED BUSINESS / DEMO PROFILE</span>
              <h2>{selectedBusiness.name}</h2>
            </div>
            <span className={`priority ${selectedBusiness.priority.toLowerCase()}`}>
              {selectedBusiness.priority} Priority
            </span>
          </div>

          <div className="business-detail-grid">
            <div>
              <span>INDUSTRY</span>
              <strong>{selectedBusiness.industry}</strong>
            </div>
            <div>
              <span>SUB-INDUSTRY</span>
              <strong>{selectedBusiness.subIndustry}</strong>
            </div>
            <div>
              <span>LOCATION</span>
              <strong>{selectedBusiness.city}</strong>
            </div>
            <div>
              <span>CONTACT PERSON</span>
              <strong>{selectedBusiness.contact.name}</strong>
            </div>
            <div>
              <span>PHONE</span>
              <strong>{selectedBusiness.phone || selectedBusiness.contact.phone}</strong>
            </div>
            <div>
              <span>GOOGLE RATING</span>
              <strong>{selectedBusiness.rating} / 5</strong>
            </div>
            <div>
              <span>WEBSITE</span>
              <strong>{selectedBusiness.website}</strong>
            </div>
            <div>
              <span>LEAD STATUS</span>
              <strong>{selectedBusiness.status}</strong>
            </div>
          </div>

          <div className="business-services-detail">
            <span>INTERESTED SERVICES</span>
            <div className="service-tags">
              {selectedBusiness.services.length > 0
                ? selectedBusiness.services.map((service) => (
                    <span key={service}>{service}</span>
                  ))
                : <small>No services recorded yet.</small>}
            </div>
          </div>

          <p className="small-disclaimer">
            {selectedBusiness.research}
          </p>
        </section>
      )}

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">NEW RECORD / DEMO</span>
                <h2>Add a business</h2>
              </div>
              <button
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={addBusiness}>
              <div className="business-form-grid">
                <label>
                  Business name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={updateForm}
                    placeholder="ABC Dental Clinic"
                    required
                  />
                </label>

                <label>
                  Industry
                  <select name="industry" value={form.industry} onChange={updateForm}>
                    {industries.map((industry) => (
                      <option key={industry}>{industry}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Sub-industry
                  <input
                    name="subIndustry"
                    value={form.subIndustry}
                    onChange={updateForm}
                    placeholder="Dental Clinics"
                  />
                </label>

                <label>
                  City
                  <input
                    name="city"
                    value={form.city}
                    onChange={updateForm}
                    placeholder="Pune, Maharashtra"
                  />
                </label>

                <label>
                  Website
                  <input
                    name="website"
                    value={form.website}
                    onChange={updateForm}
                    placeholder="https://example.com"
                  />
                </label>

                <label>
                  Business phone
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={updateForm}
                    placeholder="+91..."
                  />
                </label>

                <label>
                  Contact person
                  <input
                    name="contactName"
                    value={form.contactName}
                    onChange={updateForm}
                    placeholder="Business owner"
                  />
                </label>

                <label>
                  Designation
                  <input
                    name="contactTitle"
                    value={form.contactTitle}
                    onChange={updateForm}
                    placeholder="Owner / Director"
                  />
                </label>

                <label>
                  Prospect priority
                  <select name="priority" value={form.priority} onChange={updateForm}>
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </label>

                <label>
                  Interested services
                  <input
                    name="services"
                    value={form.services}
                    onChange={updateForm}
                    placeholder="Reels, Social Media Management"
                  />
                </label>
              </div>

              <div className="business-form-actions">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button-primary">
                  <Plus size={15} /> Save demo business
                </button>
              </div>
            </form>

            <p className="small-disclaimer">
              This creates a temporary demonstration record only. It does not save to HubSpot or Supabase.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}


const demoContacts = [
  {
    id: "PB-CON-DEMO-0001",
    firstName: "Anaya",
    lastName: "Kulkarni",
    companyId: prospects[0].id,
    jobTitle: "Clinic Owner",
    email: "anaya@example.test",
    phone: "+91 90000 10001",
    whatsapp: "+91 90000 10001",
    owner: "Prasad",
    decisionMaker: true,
    leadStatus: "New",
    source: "Google Maps",
    preferredChannel: "WhatsApp",
  },
  {
    id: "PB-CON-DEMO-0002",
    firstName: "Rahul",
    lastName: "Patil",
    companyId: prospects[1].id,
    jobTitle: "Founder",
    email: "rahul@example.test",
    phone: "+91 90000 10002",
    whatsapp: "+91 90000 10002",
    owner: "Prasad",
    decisionMaker: true,
    leadStatus: "Contacted",
    source: "Instagram",
    preferredChannel: "Phone Call",
  },
  {
    id: "PB-CON-DEMO-0003",
    firstName: "Neha",
    lastName: "Shah",
    companyId: prospects[2].id,
    jobTitle: "Director",
    email: "neha@example.test",
    phone: "+91 90000 10003",
    whatsapp: "+91 90000 10003",
    owner: "Vedant",
    decisionMaker: true,
    leadStatus: "Follow-up",
    source: "Referral",
    preferredChannel: "Email",
  },
];

function Contacts() {
  const [contacts, setContacts] = useState(demoContacts);
  const [search, setSearch] = useState("");
  const [companyFilter, setCompanyFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(demoContacts[0].id);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    companyId: prospects[0]?.id || "",
    jobTitle: "",
    email: "",
    phone: "",
    whatsapp: "",
    owner: "Prasad",
    decisionMaker: true,
    preferredChannel: "WhatsApp",
  });

  const selectedContact =
    contacts.find((contact) => contact.id === selectedId) || contacts[0];

  const filteredContacts = contacts.filter((contact) => {
    const company = prospects.find((item) => item.id === contact.companyId);

    const searchText = [
      contact.firstName,
      contact.lastName,
      contact.jobTitle,
      contact.email,
      company?.name || "",
    ].join(" ").toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());
    const matchesCompany =
      companyFilter === "All" || contact.companyId === companyFilter;

    return matchesSearch && matchesCompany;
  });

  const selectedCompany = selectedContact
    ? prospects.find((item) => item.id === selectedContact.companyId)
    : null;

  function updateContactForm(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  function saveContact(event) {
    event.preventDefault();

    const newContact = {
      ...form,
      id: `PB-CON-DEMO-${String(contacts.length + 1).padStart(4, "0")}`,
      leadStatus: "New",
      source: "Manual Entry",
    };

    setContacts((previous) => [newContact, ...previous]);
    setSelectedId(newContact.id);
    setShowForm(false);

    setForm({
      firstName: "",
      lastName: "",
      companyId: prospects[0]?.id || "",
      jobTitle: "",
      email: "",
      phone: "",
      whatsapp: "",
      owner: "Prasad",
      decisionMaker: true,
      preferredChannel: "WhatsApp",
    });
  }

  return (
    <div className="page-content contacts-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 04 / PEOPLE MANAGEMENT</div>
          <h1>Contacts<span>.</span></h1>
          <p>Manage business owners, decision-makers and professional relationships.</p>
        </div>

        <button
          className="button-primary"
          onClick={() => setShowForm(true)}
        >
          <Plus size={16} /> Add contact
        </button>
      </div>

      <div className="business-summary">
        <div className="business-summary-card">
          <span>TOTAL CONTACTS</span>
          <strong>{contacts.length}</strong>
        </div>
        <div className="business-summary-card">
          <span>DECISION-MAKERS</span>
          <strong>{contacts.filter((c) => c.decisionMaker).length}</strong>
        </div>
        <div className="business-summary-card">
          <span>ASSIGNED TO PRASAD</span>
          <strong>{contacts.filter((c) => c.owner === "Prasad").length}</strong>
        </div>
      </div>

      <section className="panel businesses-table-panel">
        <div className="business-toolbar">
          <div className="business-search">
            <Search size={16} />
            <input
              placeholder="Search name, company, email..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={companyFilter}
            onChange={(event) => setCompanyFilter(event.target.value)}
          >
            <option value="All">All companies</option>
            {prospects.map((company) => (
              <option key={company.id} value={company.id}>
                {company.name}
              </option>
            ))}
          </select>
        </div>

        <div className="business-result-count">
          Showing {filteredContacts.length} of {contacts.length} contacts
          <span>DEMO DATA</span>
        </div>

        <div className="table-scroll">
          <table className="contacts-table">
            <thead>
              <tr>
                <th>CONTACT</th>
                <th>ASSOCIATED COMPANY</th>
                <th>JOB TITLE</th>
                <th>PHONE</th>
                <th>CONTACT OWNER</th>
                <th>DECISION MAKER</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {filteredContacts.map((contact) => {
                const company = prospects.find(
                  (item) => item.id === contact.companyId
                );

                return (
                  <tr
                    key={contact.id}
                    className={selectedId === contact.id ? "selected-business-row" : ""}
                  >
                    <td>
                      <button
                        className="business-name-button"
                        onClick={() => setSelectedId(contact.id)}
                      >
                        <strong>{contact.firstName} {contact.lastName}</strong>
                        <small>{contact.id}</small>
                      </button>
                    </td>

                    <td>{company?.name || "Not associated"}</td>
                    <td>{contact.jobTitle || "Not specified"}</td>
                    <td>{contact.phone || "Not provided"}</td>
                    <td>{contact.owner}</td>
                    <td>
                      <span className={`status ${contact.decisionMaker ? "status-completed" : "status-pending"}`}>
                        {contact.decisionMaker ? "Yes" : "No"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="view-business-button"
                        onClick={() => setSelectedId(contact.id)}
                      >
                        View →
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredContacts.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="empty-message">
                      No contacts match your search.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedContact && (
        <section className="panel contact-detail-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">CONTACT PROFILE / DEMO</span>
              <h2>{selectedContact.firstName} {selectedContact.lastName}</h2>
              <p>{selectedContact.jobTitle}</p>
            </div>
            <span className="panel-tag">DEMO RECORD</span>
          </div>

          <div className="business-detail-grid">
            <div>
              <span>ASSOCIATED COMPANY</span>
              <strong>{selectedCompany?.name || "Not associated"}</strong>
            </div>
            <div>
              <span>EMAIL</span>
              <strong>{selectedContact.email || "Not provided"}</strong>
            </div>
            <div>
              <span>PHONE</span>
              <strong>{selectedContact.phone || "Not provided"}</strong>
            </div>
            <div>
              <span>WHATSAPP</span>
              <strong>{selectedContact.whatsapp || "Not provided"}</strong>
            </div>
            <div>
              <span>CONTACT OWNER</span>
              <strong>{selectedContact.owner}</strong>
            </div>
            <div>
              <span>DECISION MAKER</span>
              <strong>{selectedContact.decisionMaker ? "Yes" : "No"}</strong>
            </div>
            <div>
              <span>LEAD STATUS</span>
              <strong>{selectedContact.leadStatus}</strong>
            </div>
            <div>
              <span>LEAD SOURCE</span>
              <strong>{selectedContact.source}</strong>
            </div>
            <div>
              <span>PREFERRED CHANNEL</span>
              <strong>{selectedContact.preferredChannel}</strong>
            </div>
          </div>
        </section>
      )}

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">NEW RECORD / DEMO</span>
                <h2>Add a contact</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={saveContact}>
              <div className="business-form-grid">
                <label>
                  First name *
                  <input
                    name="firstName"
                    value={form.firstName}
                    onChange={updateContactForm}
                    required
                    placeholder="Anaya"
                  />
                </label>

                <label>
                  Last name *
                  <input
                    name="lastName"
                    value={form.lastName}
                    onChange={updateContactForm}
                    required
                    placeholder="Kulkarni"
                  />
                </label>

                <label>
                  Associated company
                  <select
                    name="companyId"
                    value={form.companyId}
                    onChange={updateContactForm}
                  >
                    <option value="">No associated company</option>
                    {prospects.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Job title
                  <input
                    name="jobTitle"
                    value={form.jobTitle}
                    onChange={updateContactForm}
                    placeholder="Clinic Owner"
                  />
                </label>

                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={updateContactForm}
                    placeholder="name@example.com"
                  />
                </label>

                <label>
                  Phone
                  <input
                    name="phone"
                    value={form.phone}
                    onChange={updateContactForm}
                    placeholder="+91..."
                  />
                </label>

                <label>
                  WhatsApp number
                  <input
                    name="whatsapp"
                    value={form.whatsapp}
                    onChange={updateContactForm}
                    placeholder="+91..."
                  />
                </label>

                <label>
                  Contact owner
                  <select
                    name="owner"
                    value={form.owner}
                    onChange={updateContactForm}
                  >
                    <option>Prasad</option>
                    <option>Vedant</option>
                    <option>Shivam</option>
                  </select>
                </label>

                <label>
                  Preferred communication
                  <select
                    name="preferredChannel"
                    value={form.preferredChannel}
                    onChange={updateContactForm}
                  >
                    <option>WhatsApp</option>
                    <option>Phone Call</option>
                    <option>Email</option>
                    <option>LinkedIn</option>
                    <option>In-person</option>
                    <option>No Preference</option>
                  </select>
                </label>

                <label className="decision-maker-field">
                  <input
                    type="checkbox"
                    name="decisionMaker"
                    checked={form.decisionMaker}
                    onChange={updateContactForm}
                  />
                  Decision-maker
                </label>
              </div>

              <div className="business-form-actions">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button-primary">
                  <Plus size={15} /> Save demo contact
                </button>
              </div>
            </form>

            <p className="small-disclaimer">
              This record is temporary demonstration data. It is not saved to HubSpot or Supabase.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}


const socialDemoProfiles = [
  {
    id: "PB-SOC-DEMO-0001",
    companyId: prospects[0].id,
    platform: "Instagram",
    username: "@abcskinclinic",
    profileUrl: "https://example.test/abcskinclinic",
    followers: 12500,
    following: 850,
    totalPosts: 185,
    lastPost: "14 Nov 2026",
    engagement: 3.8,
    averageViews: 5200,
    lastUpdated: "20 Nov 2026",
  },
  {
    id: "PB-SOC-DEMO-0002",
    companyId: prospects[0].id,
    platform: "Facebook",
    username: "ABC Skin Clinic",
    profileUrl: "https://example.test/abcskinclinic-facebook",
    followers: 8400,
    following: 0,
    totalPosts: 142,
    lastPost: "12 Nov 2026",
    engagement: 2.4,
    averageViews: 2100,
    lastUpdated: "20 Nov 2026",
  },
  {
    id: "PB-SOC-DEMO-0003",
    companyId: prospects[1].id,
    platform: "Instagram",
    username: "@brightdental",
    profileUrl: "https://example.test/brightdental",
    followers: 8200,
    following: 620,
    totalPosts: 230,
    lastPost: "17 Nov 2026",
    engagement: 4.1,
    averageViews: 4100,
    lastUpdated: "20 Nov 2026",
  },
  {
    id: "PB-SOC-DEMO-0004",
    companyId: prospects[1].id,
    platform: "YouTube",
    username: "Bright Dental Studio",
    profileUrl: "https://example.test/brightdental-youtube",
    followers: 2400,
    following: 0,
    totalPosts: 48,
    lastPost: "10 Nov 2026",
    engagement: 3.2,
    averageViews: 1800,
    lastUpdated: "20 Nov 2026",
  },
  {
    id: "PB-SOC-DEMO-0005",
    companyId: prospects[2].id,
    platform: "Instagram",
    username: "@urbanskinstudio",
    profileUrl: "https://example.test/urbanskinstudio",
    followers: 18400,
    following: 1100,
    totalPosts: 315,
    lastPost: "19 Nov 2026",
    engagement: 4.6,
    averageViews: 8700,
    lastUpdated: "20 Nov 2026",
  },
  {
    id: "PB-SOC-DEMO-0006",
    companyId: prospects[2].id,
    platform: "LinkedIn",
    username: "Urban Skin Studio",
    profileUrl: "https://example.test/urbanskin-linkedin",
    followers: 1600,
    following: 0,
    totalPosts: 36,
    lastPost: "15 Nov 2026",
    engagement: 2.1,
    averageViews: 950,
    lastUpdated: "20 Nov 2026",
  },
];

function SocialIntelligence() {
  const [profiles, setProfiles] = useState(socialDemoProfiles);
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(socialDemoProfiles[0].id);
  const [showForm, setShowForm] = useState(false);

  const emptyForm = {
    companyId: prospects[0]?.id || "",
    platform: "Instagram",
    username: "",
    profileUrl: "",
    followers: "",
    following: "",
    totalPosts: "",
    lastPost: "",
    engagement: "",
    averageViews: "",
  };

  const [form, setForm] = useState(emptyForm);

  const filteredProfiles = profiles.filter((profile) => {
    const company = prospects.find((item) => item.id === profile.companyId);

    const searchText = [
      profile.username,
      profile.platform,
      company?.name || "",
    ].join(" ").toLowerCase();

    return (
      searchText.includes(search.toLowerCase()) &&
      (platformFilter === "All" || profile.platform === platformFilter)
    );
  });

  const selectedProfile =
    filteredProfiles.find((profile) => profile.id === selectedId) ||
    filteredProfiles[0] ||
    null;

  const selectedCompany = selectedProfile
    ? prospects.find((item) => item.id === selectedProfile.companyId)
    : null;

  const platformCount = (platform) =>
    profiles.filter((profile) => profile.platform === platform).length;

  function updateSocialForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function saveSocialProfile(event) {
    event.preventDefault();

    if (!form.username.trim() || !form.companyId) return;

    const newProfile = {
      id: `PB-SOC-DEMO-${String(profiles.length + 1).padStart(4, "0")}`,
      companyId: form.companyId,
      platform: form.platform,
      username: form.username.trim(),
      profileUrl: form.profileUrl.trim() || "Not provided",
      followers: Number(form.followers) || 0,
      following: Number(form.following) || 0,
      totalPosts: Number(form.totalPosts) || 0,
      lastPost: form.lastPost || "Not recorded",
      engagement: Number(form.engagement) || 0,
      averageViews: Number(form.averageViews) || 0,
      lastUpdated: new Date().toLocaleDateString("en-IN"),
    };

    setProfiles((previous) => [newProfile, ...previous]);
    setSelectedId(newProfile.id);
    setPlatformFilter("All");
    setSearch("");
    setShowForm(false);
    setForm(emptyForm);
  }

  return (
    <div className="page-content social-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 05 / DIGITAL RESEARCH</div>
          <h1>Social Intelligence<span>.</span></h1>
          <p>Monitor business social profiles and organise marketing research.</p>
        </div>

        <button
          className="button-primary"
          onClick={() => setShowForm(true)}
        >
          <Plus size={16} /> Add social profile
        </button>
      </div>

      <div className="social-summary">
        <div className="business-summary-card">
          <span>TOTAL PROFILES</span>
          <strong>{profiles.length}</strong>
        </div>
        <div className="business-summary-card">
          <span>INSTAGRAM</span>
          <strong>{platformCount("Instagram")}</strong>
        </div>
        <div className="business-summary-card">
          <span>FACEBOOK</span>
          <strong>{platformCount("Facebook")}</strong>
        </div>
        <div className="business-summary-card">
          <span>YOUTUBE + LINKEDIN</span>
          <strong>{platformCount("YouTube") + platformCount("LinkedIn")}</strong>
        </div>
      </div>

      <section className="panel businesses-table-panel">
        <div className="business-toolbar">
          <div className="business-search">
            <Search size={16} />
            <input
              placeholder="Search company, username or platform..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={platformFilter}
            onChange={(event) => setPlatformFilter(event.target.value)}
          >
            <option value="All">All platforms</option>
            <option>Instagram</option>
            <option>Facebook</option>
            <option>YouTube</option>
            <option>LinkedIn</option>
          </select>
        </div>

        <div className="business-result-count">
          Showing {filteredProfiles.length} of {profiles.length} profiles
          <span>DEMO DATA</span>
        </div>

        <div className="table-scroll">
          <table className="social-table">
            <thead>
              <tr>
                <th>BUSINESS</th>
                <th>PLATFORM</th>
                <th>USERNAME</th>
                <th>FOLLOWERS</th>
                <th>FOLLOWING</th>
                <th>POSTS</th>
                <th>LAST POST</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {filteredProfiles.map((profile) => {
                const company = prospects.find(
                  (item) => item.id === profile.companyId
                );

                return (
                  <tr
                    key={profile.id}
                    className={selectedId === profile.id ? "selected-business-row" : ""}
                  >
                    <td><strong>{company?.name || "Unknown business"}</strong></td>
                    <td><span className="platform-tag">{profile.platform}</span></td>
                    <td>{profile.username}</td>
                    <td>{profile.followers.toLocaleString("en-IN")}</td>
                    <td>
                      {profile.platform === "Instagram"
                        ? profile.following.toLocaleString("en-IN")
                        : "—"}
                    </td>
                    <td>{profile.totalPosts.toLocaleString("en-IN")}</td>
                    <td>{profile.lastPost}</td>
                    <td>
                      <button
                        className="view-business-button"
                        onClick={() => setSelectedId(profile.id)}
                      >
                        View →
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredProfiles.length === 0 && (
                <tr>
                  <td colSpan="8">
                    <div className="empty-message">
                      No social profiles match your search.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedProfile && (
        <section className="panel social-detail-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SOCIAL PROFILE / DEMO</span>
              <h2>{selectedProfile.username}</h2>
              <p>{selectedCompany?.name} · {selectedProfile.platform}</p>
            </div>
            <span className="panel-tag">DEMO RECORD</span>
          </div>

          <div className="social-metrics-grid">
            <div>
              <span>FOLLOWERS / SUBSCRIBERS</span>
              <strong>{selectedProfile.followers.toLocaleString("en-IN")}</strong>
            </div>
            <div>
              <span>FOLLOWING</span>
              <strong>
                {selectedProfile.platform === "Instagram"
                  ? selectedProfile.following.toLocaleString("en-IN")
                  : "Not applicable"}
              </strong>
            </div>
            <div>
              <span>PUBLISHED CONTENT</span>
              <strong>{selectedProfile.totalPosts.toLocaleString("en-IN")}</strong>
            </div>
            <div>
              <span>ENGAGEMENT RATE</span>
              <strong>{selectedProfile.engagement}%</strong>
            </div>
            <div>
              <span>AVERAGE VIEWS</span>
              <strong>{selectedProfile.averageViews.toLocaleString("en-IN")}</strong>
            </div>
            <div>
              <span>LAST POST DATE</span>
              <strong>{selectedProfile.lastPost}</strong>
            </div>
          </div>

          <div className="social-detail-footer">
            <div>
              <span>PROFILE URL</span>
              <strong>{selectedProfile.profileUrl}</strong>
            </div>
            <div>
              <span>LAST DATA UPDATE</span>
              <strong>{selectedProfile.lastUpdated}</strong>
            </div>
          </div>

          <p className="small-disclaimer">
            These are illustrative values. No social platform API is currently connected.
          </p>
        </section>
      )}

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">NEW RECORD / DEMO</span>
                <h2>Add social profile</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={saveSocialProfile}>
              <div className="business-form-grid">
                <label>
                  Associated business *
                  <select
                    name="companyId"
                    value={form.companyId}
                    onChange={updateSocialForm}
                    required
                  >
                    {prospects.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Platform
                  <select
                    name="platform"
                    value={form.platform}
                    onChange={updateSocialForm}
                  >
                    <option>Instagram</option>
                    <option>Facebook</option>
                    <option>YouTube</option>
                    <option>LinkedIn</option>
                  </select>
                </label>

                <label>
                  Username / Handle *
                  <input
                    name="username"
                    value={form.username}
                    onChange={updateSocialForm}
                    placeholder="@businessname"
                    required
                  />
                </label>

                <label>
                  Profile URL
                  <input
                    name="profileUrl"
                    value={form.profileUrl}
                    onChange={updateSocialForm}
                    placeholder="https://..."
                  />
                </label>

                <label>
                  Followers / Subscribers
                  <input
                    type="number"
                    min="0"
                    name="followers"
                    value={form.followers}
                    onChange={updateSocialForm}
                  />
                </label>

                <label>
                  Following
                  <input
                    type="number"
                    min="0"
                    name="following"
                    value={form.following}
                    onChange={updateSocialForm}
                  />
                </label>

                <label>
                  Total posts / videos
                  <input
                    type="number"
                    min="0"
                    name="totalPosts"
                    value={form.totalPosts}
                    onChange={updateSocialForm}
                  />
                </label>

                <label>
                  Last post date
                  <input
                    name="lastPost"
                    value={form.lastPost}
                    onChange={updateSocialForm}
                    placeholder="20 Nov 2026"
                  />
                </label>

                <label>
                  Engagement rate (%)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="engagement"
                    value={form.engagement}
                    onChange={updateSocialForm}
                  />
                </label>

                <label>
                  Average views
                  <input
                    type="number"
                    min="0"
                    name="averageViews"
                    value={form.averageViews}
                    onChange={updateSocialForm}
                  />
                </label>
              </div>

              <div className="business-form-actions">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button-primary">
                  <Plus size={15} /> Save demo profile
                </button>
              </div>
            </form>

            <p className="small-disclaimer">
              Manually entered demonstration data only. Automatic social data retrieval is not connected.
            </p>
          </div>
        </div>
      )}
    </div>
  );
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
  const [selectedIndustry, setSelectedIndustry] = useState("Healthcare");
  const [selectedSubIndustry, setSelectedSubIndustry] = useState(null);
  const [search, setSearch] = useState("");

  const selectedCategory = industryCatalog.find(
    (industry) => industry.name === selectedIndustry
  );

  const matchingIndustries = industryCatalog.filter((industry) => {
    const matchesIndustry = industry.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesSubIndustry = industry.subIndustries.some((sub) =>
      sub.toLowerCase().includes(search.toLowerCase())
    );

    return matchesIndustry || matchesSubIndustry;
  });

  const matchingBusinesses = prospects.filter((business) => {
    return (
      business.industry === selectedIndustry &&
      (!selectedSubIndustry ||
        business.subIndustry === selectedSubIndustry)
    );
  });

  function chooseIndustry(name) {
    setSelectedIndustry(name);
    setSelectedSubIndustry(null);
  }

  return (
    <div className="page-content industry-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 06 / MARKET CLASSIFICATION</div>
          <h1>Industry Intelligence<span>.</span></h1>
          <p>Explore Pinbirds' target markets and their business categories.</p>
        </div>
        <span className="panel-tag">36 SUB-INDUSTRIES</span>
      </div>

      <div className="industry-overview">
        <div className="industry-overview-card">
          <span>PRIMARY INDUSTRIES</span>
          <strong>06</strong>
          <small>Target market categories</small>
        </div>
        <div className="industry-overview-card">
          <span>SUB-INDUSTRIES</span>
          <strong>36</strong>
          <small>Six categories per industry</small>
        </div>
        <div className="industry-overview-card">
          <span>DEMO BUSINESSES</span>
          <strong>{prospects.length}</strong>
          <small>Illustrative records only</small>
        </div>
      </div>

      <section className="panel industry-directory">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">MARKET DIRECTORY</span>
            <h2>Choose an industry</h2>
          </div>
        </div>

        <div className="industry-search">
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search industries or sub-industries..."
          />
        </div>

        <div className="industry-card-grid">
          {matchingIndustries.map((industry, index) => {
            const businessCount = prospects.filter(
              (business) => business.industry === industry.name
            ).length;

            return (
              <button
                key={industry.name}
                className={`industry-select-card ${
                  selectedIndustry === industry.name ? "industry-selected" : ""
                }`}
                onClick={() => chooseIndustry(industry.name)}
              >
                <div className="industry-card-top">
                  <span className="industry-card-number">
                    {String(industryCatalog.indexOf(industry) + 1).padStart(2, "0")}
                  </span>
                  <Network size={19} />
                </div>

                <strong>{industry.name}</strong>
                <p>{industry.description}</p>

                <div className="industry-card-bottom">
                  <span>06 sub-industries</span>
                  <span>{businessCount} demo businesses</span>
                </div>
              </button>
            );
          })}

          {matchingIndustries.length === 0 && (
            <div className="empty-message">
              No matching industry or sub-industry found.
            </div>
          )}
        </div>
      </section>

      {selectedCategory && (
        <section className="industry-detail-layout">
          <div className="panel subindustry-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">SELECTED MARKET</span>
                <h2>{selectedCategory.name}</h2>
              </div>
              <span className="queue-count">06</span>
            </div>

            <p className="industry-description">
              {selectedCategory.description}
            </p>

            <div className="subindustry-list">
              {selectedCategory.subIndustries
                .filter((subIndustry) =>
                  selectedCategory.name
                    .toLowerCase()
                    .includes(search.toLowerCase()) ||
                  subIndustry.toLowerCase().includes(search.toLowerCase())
                )
                .map((subIndustry, index) => {
                  const count = prospects.filter(
                    (business) =>
                      business.industry === selectedIndustry &&
                      business.subIndustry === subIndustry
                  ).length;

                  return (
                    <button
                      key={subIndustry}
                      className={`subindustry-item ${
                        selectedSubIndustry === subIndustry
                          ? "subindustry-selected"
                          : ""
                      }`}
                      onClick={() =>
                        setSelectedSubIndustry(
                          selectedSubIndustry === subIndustry
                            ? null
                            : subIndustry
                        )
                      }
                    >
                      <span className="subindustry-index">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="subindustry-name">{subIndustry}</span>
                      <span className="subindustry-count">{count} prospects</span>
                      <ArrowRight size={15} />
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="panel industry-business-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">BUSINESS DIRECTORY</span>
                <h2>
                  {selectedSubIndustry
                    ? selectedSubIndustry
                    : "Industry prospects"}
                </h2>
              </div>
              <span className="queue-count">
                {matchingBusinesses.length}
              </span>
            </div>

            {matchingBusinesses.length > 0 ? (
              matchingBusinesses.map((business) => (
                <div className="industry-business-item" key={business.id}>
                  <div>
                    <strong>{business.name}</strong>
                    <span>{business.city}</span>
                    <small>{business.contact.name}</small>
                  </div>
                  <span className={`priority ${business.priority.toLowerCase()}`}>
                    {business.priority}
                  </span>
                </div>
              ))
            ) : (
              <div className="industry-empty">
                <Network size={25} />
                <strong>No matching demo prospects</strong>
                <p>
                  This category is ready for prospect research. Actual
                  business records will appear here after database integration.
                </p>
                <button
                  className="button-secondary"
                  onClick={() => setSelectedSubIndustry(null)}
                >
                  View all industry prospects
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <p className="small-disclaimer">
        This directory follows the Pinbirds target-industry structure.
        Business counts are based on fictional demonstration records.
      </p>
    </div>
  );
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
  const [selectedCategory, setSelectedCategory] = useState(
    serviceCatalog[0].name
  );
  const [search, setSearch] = useState("");
  const [selectedServices, setSelectedServices] = useState([]);
  const [activeTab, setActiveTab] = useState("All");

  const category = serviceCatalog.find(
    (item) => item.name === selectedCategory
  );

  const allServices = serviceCatalog.flatMap((item) =>
    item.groups.flatMap((group) =>
      group.items.map((service) => ({
        service,
        category: item.name,
        group: group.name,
      }))
    )
  );

  const filteredCategories = serviceCatalog.filter((item) => {
    const matchesCategory = item.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesService = item.groups.some((group) =>
      group.items.some((service) =>
        service.toLowerCase().includes(search.toLowerCase())
      )
    );

    return matchesCategory || matchesService;
  });

  const filteredGroups = category?.groups.map((group) => ({
    ...group,
    items: group.items.filter((service) => {
      const matchesSearch =
        !search ||
        category.name.toLowerCase().includes(search.toLowerCase()) ||
        service.toLowerCase().includes(search.toLowerCase());

      const isSelected = selectedServices.includes(service);

      const matchesTab =
        activeTab === "All" ||
        (activeTab === "Selected" && isSelected) ||
        (activeTab === "Unselected" && !isSelected);

      return matchesSearch && matchesTab;
    }),
  })).filter((group) => group.items.length > 0);

  function toggleService(service) {
    setSelectedServices((previous) =>
      previous.includes(service)
        ? previous.filter((item) => item !== service)
        : [...previous, service]
    );
  }

  const categoryTotal = (item) =>
    item.groups.reduce((total, group) => total + group.items.length, 0);

  return (
    <div className="page-content services-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 07 / SERVICE CATALOGUE</div>
          <h1>Services<span>.</span></h1>
          <p>Explore Pinbirds' service offerings and prepare client requirements.</p>
        </div>

        <span className="panel-tag">07 CATEGORIES</span>
      </div>

      <div className="services-overview">
        <div className="business-summary-card">
          <span>SERVICE CATEGORIES</span>
          <strong>07</strong>
        </div>
        <div className="business-summary-card">
          <span>TOTAL DELIVERABLES</span>
          <strong>{allServices.length}</strong>
        </div>
        <div className="business-summary-card">
          <span>SELECTED SERVICES</span>
          <strong>{selectedServices.length}</strong>
        </div>
      </div>

      <div className="services-search">
        <Search size={17} />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search service categories or individual services..."
        />
      </div>

      <div className="services-layout">
        <section className="panel service-categories-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SERVICE DIRECTORY</span>
              <h2>Categories</h2>
            </div>
          </div>

          <div className="service-category-list">
            {filteredCategories.map((item) => (
              <button
                key={item.name}
                className={`service-category-button ${
                  selectedCategory === item.name ? "service-category-active" : ""
                }`}
                onClick={() => {
                  setSelectedCategory(item.name);
                  setSearch("");
                  setActiveTab("All");
                }}
              >
                <span className="service-category-code">{item.code}</span>
                <span className="service-category-name">
                  <strong>{item.name}</strong>
                  <small>{categoryTotal(item)} deliverables</small>
                </span>
                <ArrowRight size={15} />
              </button>
            ))}

            {filteredCategories.length === 0 && (
              <div className="empty-message">
                No matching service categories.
              </div>
            )}
          </div>
        </section>

        <section className="panel service-details-panel">
          {category && (
            <>
              <div className="service-detail-header">
                <div>
                  <span className="eyebrow">
                    CATEGORY {category.code} / PINBIRDS DIGITAL
                  </span>
                  <h2>{category.name}</h2>
                  <p>{category.description}</p>
                </div>
                <span className="panel-tag">
                  {categoryTotal(category)} ITEMS
                </span>
              </div>

              <div className="service-tabs">
                {["All", "Selected", "Unselected"].map((tab) => (
                  <button
                    key={tab}
                    className={activeTab === tab ? "service-tab-active" : ""}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab}
                    {tab === "Selected" && (
                      <span>
                        {
                          category.groups
                            .flatMap((group) => group.items)
                            .filter((item) => selectedServices.includes(item))
                            .length
                        }
                      </span>
                    )}
                  </button>
                ))}
              </div>

              <div className="service-groups">
                {filteredGroups.length > 0 ? (
                  filteredGroups.map((group) => (
                    <div className="service-group" key={group.name}>
                      <div className="service-group-heading">
                        <span>{group.name}</span>
                        <span>{group.items.length} SERVICES</span>
                      </div>

                      <div className="service-item-grid">
                        {group.items.map((service) => {
                          const isSelected = selectedServices.includes(service);

                          return (
                            <button
                              key={service}
                              className={`service-item-button ${
                                isSelected ? "service-item-selected" : ""
                              }`}
                              onClick={() => toggleService(service)}
                            >
                              <span className={`service-check ${isSelected ? "checked" : ""}`}>
                                {isSelected ? "✓" : "+"}
                              </span>
                              <span>{service}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-message">
                    No services match this filter.
                  </div>
                )}
              </div>

              <div className="service-selection-footer">
                <div>
                  <strong>{selectedServices.length} services selected</strong>
                  <small>Selections are temporary demonstration data.</small>
                </div>
                <button
                  className="button-secondary"
                  onClick={() => setSelectedServices([])}
                  disabled={selectedServices.length === 0}
                >
                  Clear selection
                </button>
              </div>
            </>
          )}
        </section>
      </div>

      <section className="panel service-shortlist-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">CLIENT REQUIREMENTS / DEMO</span>
            <h2>Selected service shortlist</h2>
          </div>
          <span className="queue-count">{selectedServices.length}</span>
        </div>

        {selectedServices.length > 0 ? (
          <div className="service-shortlist-tags">
            {selectedServices.map((service) => {
              const serviceInfo = allServices.find(
                (item) => item.service === service
              );

              return (
                <button
                  key={service}
                  onClick={() => toggleService(service)}
                  title="Remove service"
                >
                  <span>{service}</span>
                  <small>{serviceInfo?.category}</small>
                  <span>×</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="empty-message">
            Select individual services from the catalogue to create a shortlist.
          </p>
        )}
      </section>

      <p className="small-disclaimer">
        This catalogue follows the Pinbirds service structure. Selected services
        are temporary until we connect the database.
      </p>
    </div>
  );
}


const dealStages = [
  "Qualified Opportunity",
  "Discovery Meeting Scheduled",
  "Discovery Completed",
  "Proposal Preparation",
  "Proposal Sent",
  "Negotiation",
  "Agreement / Payment Pending",
  "Closed Won",
  "Closed Lost",
];

const initialDeals = [
  {
    id: "PB-DL-DEMO-0001",
    name: "ABC Skin Clinic — Social Media Management",
    companyId: prospects[0].id,
    service: "Social Media Marketing",
    amount: 20000,
    stage: "Proposal Sent",
    owner: "Prasad",
    closeDate: "2026-11-30",
    probability: 60,
    notes: "Interested in Instagram management and professional reels.",
  },
  {
    id: "PB-DL-DEMO-0002",
    name: "Bright Dental — Video Production",
    companyId: prospects[1].id,
    service: "Creative & Content",
    amount: 35000,
    stage: "Discovery Meeting Scheduled",
    owner: "Shivam",
    closeDate: "2026-12-05",
    probability: 20,
    notes: "Discussing promotional videos and short-form content.",
  },
  {
    id: "PB-DL-DEMO-0003",
    name: "Urban Skin — AI Campaign Creatives",
    companyId: prospects[2].id,
    service: "AI Creative",
    amount: 15000,
    stage: "Negotiation",
    owner: "Vedant",
    closeDate: "2026-11-28",
    probability: 80,
    notes: "Discussing AI-assisted campaign visuals.",
  },
];

function DealsPipeline() {
  const [deals, setDeals] = useState(initialDeals);
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedDealId, setSelectedDealId] = useState(initialDeals[0].id);
  const [draggedDealId, setDraggedDealId] = useState(null);
  const [message, setMessage] = useState("");

  const emptyForm = {
    name: "",
    companyId: prospects[0]?.id || "",
    service: "Social Media Marketing",
    amount: "",
    stage: "Qualified Opportunity",
    owner: "Prasad",
    closeDate: "",
    notes: "",
  };

  const [form, setForm] = useState(emptyForm);

  const probabilities = {
    "Qualified Opportunity": 10,
    "Discovery Meeting Scheduled": 20,
    "Discovery Completed": 30,
    "Proposal Preparation": 40,
    "Proposal Sent": 60,
    "Negotiation": 80,
    "Agreement / Payment Pending": 90,
    "Closed Won": 100,
    "Closed Lost": 0,
  };

  const filteredDeals = deals.filter((deal) => {
    const company = prospects.find((item) => item.id === deal.companyId);
    const searchable = `${deal.name} ${company?.name || ""} ${deal.service}`
      .toLowerCase();

    return (
      searchable.includes(search.toLowerCase()) &&
      (ownerFilter === "All" || deal.owner === ownerFilter)
    );
  });

  const selectedDeal = deals.find((deal) => deal.id === selectedDealId);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);

  const openDeals = deals.filter(
    (deal) => !["Closed Won", "Closed Lost"].includes(deal.stage)
  );

  const wonDeals = deals.filter((deal) => deal.stage === "Closed Won");

  const weightedPipeline = openDeals.reduce(
    (sum, deal) =>
      sum + deal.amount * (probabilities[deal.stage] || 0) / 100,
    0
  );

  function updateDealForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function createDeal(event) {
    event.preventDefault();

    if (!form.name.trim() || Number(form.amount) <= 0) {
      setMessage("Enter a deal name and a valid amount.");
      return;
    }

    const newDeal = {
      ...form,
      id: `PB-DL-DEMO-${String(deals.length + 1).padStart(4, "0")}`,
      amount: Number(form.amount),
      probability: probabilities[form.stage],
    };

    setDeals((previous) => [newDeal, ...previous]);
    setSelectedDealId(newDeal.id);
    setShowForm(false);
    setMessage("Demo deal created successfully.");
    setForm(emptyForm);
  }

  function moveDeal(dealId, newStage) {
    setDeals((previous) =>
      previous.map((deal) =>
        deal.id === dealId
          ? {
              ...deal,
              stage: newStage,
              probability: probabilities[newStage],
            }
          : deal
      )
    );

    setSelectedDealId(dealId);
    setDraggedDealId(null);
  }

  return (
    <div className="page-content deals-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 08 / REVENUE OPERATIONS</div>
          <h1>Deals & Pipeline<span>.</span></h1>
          <p>Manage sales opportunities, proposals and client conversions.</p>
        </div>

        <button
          className="button-primary"
          onClick={() => {
            setMessage("");
            setShowForm(true);
          }}
        >
          <Plus size={16} /> Create deal
        </button>
      </div>

      <div className="deals-overview">
        <div className="business-summary-card">
          <span>OPEN DEALS</span>
          <strong>{openDeals.length}</strong>
        </div>

        <div className="business-summary-card">
          <span>PIPELINE VALUE</span>
          <strong>{formatCurrency(openDeals.reduce((s, d) => s + d.amount, 0))}</strong>
        </div>

        <div className="business-summary-card">
          <span>WEIGHTED PIPELINE</span>
          <strong>{formatCurrency(weightedPipeline)}</strong>
        </div>

        <div className="business-summary-card">
          <span>WON DEALS</span>
          <strong>{wonDeals.length}</strong>
        </div>
      </div>

      <section className="panel deals-board-panel">
        <div className="deals-toolbar">
          <div className="business-search">
            <Search size={16} />
            <input
              placeholder="Search deals or businesses..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={ownerFilter}
            onChange={(event) => setOwnerFilter(event.target.value)}
          >
            <option value="All">All deal owners</option>
            <option>Vedant</option>
            <option>Shivam</option>
            <option>Prasad</option>
          </select>

          <span className="panel-tag">DEMO PIPELINE</span>
        </div>

        <p className="deals-board-hint">
          Drag a deal card into another stage to update its sales progress.
        </p>

        <div className="kanban-board">
          {dealStages.map((stage, stageIndex) => {
            const stageDeals = filteredDeals.filter(
              (deal) => deal.stage === stage
            );

            const stageValue = stageDeals.reduce(
              (sum, deal) => sum + deal.amount,
              0
            );

            return (
              <div
                className="kanban-column"
                key={stage}
                onDragOver={(event) => event.preventDefault()}
                onDrop={() => {
                  if (draggedDealId) moveDeal(draggedDealId, stage);
                }}
              >
                <div className="kanban-column-header">
                  <div>
                    <span className="kanban-stage-number">
                      {String(stageIndex + 1).padStart(2, "0")}
                    </span>
                    <strong>{stage}</strong>
                  </div>

                  <span className="kanban-count">{stageDeals.length}</span>
                </div>

                <div className="kanban-stage-value">
                  {formatCurrency(stageValue)}
                </div>

                <div className="kanban-cards">
                  {stageDeals.map((deal) => {
                    const company = prospects.find(
                      (item) => item.id === deal.companyId
                    );

                    return (
                      <div
                        key={deal.id}
                        className={`deal-card ${
                          selectedDealId === deal.id ? "deal-card-selected" : ""
                        }`}
                        draggable
                        onDragStart={() => setDraggedDealId(deal.id)}
                        onDragEnd={() => setDraggedDealId(null)}
                        onClick={() => setSelectedDealId(deal.id)}
                      >
                        <div className="deal-card-top">
                          <span>{deal.id}</span>
                          <span className="drag-indicator">⠿</span>
                        </div>

                        <strong className="deal-card-name">{deal.name}</strong>

                        <span className="deal-company">
                          {company?.name || "Unlinked business"}
                        </span>

                        <div className="deal-card-amount">
                          {formatCurrency(deal.amount)}
                        </div>

                        <div className="deal-card-footer">
                          <span>{deal.owner}</span>
                          <span>{deal.closeDate || "No close date"}</span>
                        </div>
                      </div>
                    );
                  })}

                  {stageDeals.length === 0 && (
                    <div className="kanban-empty">
                      Drop deal here
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {selectedDeal && (
        <section className="panel deal-detail-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">SELECTED OPPORTUNITY / DEMO</span>
              <h2>{selectedDeal.name}</h2>
            </div>
            <span className="panel-tag">{selectedDeal.id}</span>
          </div>

          <div className="deal-detail-grid">
            <div>
              <span>DEAL VALUE</span>
              <strong>{formatCurrency(selectedDeal.amount)}</strong>
            </div>

            <div>
              <span>ASSOCIATED COMPANY</span>
              <strong>
                {prospects.find((item) => item.id === selectedDeal.companyId)?.name || "Unlinked"}
              </strong>
            </div>

            <div>
              <span>SERVICE CATEGORY</span>
              <strong>{selectedDeal.service}</strong>
            </div>

            <div>
              <span>DEAL OWNER</span>
              <strong>{selectedDeal.owner}</strong>
            </div>

            <div>
              <span>CURRENT STAGE</span>
              <strong>{selectedDeal.stage}</strong>
            </div>

            <div>
              <span>WIN PROBABILITY</span>
              <strong>{selectedDeal.probability}%</strong>
            </div>

            <div>
              <span>EXPECTED CLOSE DATE</span>
              <strong>{selectedDeal.closeDate || "Not scheduled"}</strong>
            </div>
          </div>

          <div className="deal-notes">
            <span>OPPORTUNITY NOTES</span>
            <p>{selectedDeal.notes || "No notes recorded."}</p>
          </div>

          <label className="deal-stage-control">
            Change deal stage
            <select
              value={selectedDeal.stage}
              onChange={(event) =>
                moveDeal(selectedDeal.id, event.target.value)
              }
            >
              {dealStages.map((stage) => (
                <option key={stage}>{stage}</option>
              ))}
            </select>
          </label>
        </section>
      )}

      {message && <p className="call-message">{message}</p>}

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">NEW OPPORTUNITY / DEMO</span>
                <h2>Create a deal</h2>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={createDeal}>
              <div className="business-form-grid">
                <label>
                  Deal name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={updateDealForm}
                    placeholder="ABC Clinic — Reels Production"
                    required
                  />
                </label>

                <label>
                  Associated business
                  <select
                    name="companyId"
                    value={form.companyId}
                    onChange={updateDealForm}
                  >
                    {prospects.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Service category
                  <select
                    name="service"
                    value={form.service}
                    onChange={updateDealForm}
                  >
                    {serviceCatalog.map((item) => (
                      <option key={item.name}>{item.name}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Proposed deal value (INR) *
                  <input
                    type="number"
                    min="1"
                    name="amount"
                    value={form.amount}
                    onChange={updateDealForm}
                    placeholder="20000"
                    required
                  />
                </label>

                <label>
                  Deal stage
                  <select
                    name="stage"
                    value={form.stage}
                    onChange={updateDealForm}
                  >
                    {dealStages.map((stage) => (
                      <option key={stage}>{stage}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Deal owner
                  <select
                    name="owner"
                    value={form.owner}
                    onChange={updateDealForm}
                  >
                    <option>Prasad</option>
                    <option>Vedant</option>
                    <option>Shivam</option>
                  </select>
                </label>

                <label>
                  Expected closing date
                  <input
                    type="date"
                    name="closeDate"
                    value={form.closeDate}
                    onChange={updateDealForm}
                  />
                </label>

                <label>
                  Opportunity notes
                  <input
                    name="notes"
                    value={form.notes}
                    onChange={updateDealForm}
                    placeholder="Client requirements and notes"
                  />
                </label>
              </div>

              <div className="business-form-actions">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="button-primary">
                  <Plus size={15} /> Save demo deal
                </button>
              </div>
            </form>

            <p className="small-disclaimer">
              This creates a temporary demonstration deal. HubSpot is not connected.
            </p>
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

const initialActivities = [
  {
    id: "PB-ACT-DEMO-0001",
    type: "Task",
    title: "Follow up with ABC Skin Clinic",
    companyId: prospects[0].id,
    contactId: demoContacts[0].id,
    owner: "Prasad",
    dueDate: getActivityDateOffset(0),
    dueTime: "11:00",
    priority: "High",
    status: "Pending",
    notes: "Discuss Instagram management and professional reels production.",
  },
  {
    id: "PB-ACT-DEMO-0002",
    type: "Call",
    title: "Call Bright Dental Studio",
    companyId: prospects[1].id,
    contactId: demoContacts[1].id,
    owner: "Prasad",
    dueDate: getActivityDateOffset(-1),
    dueTime: "10:30",
    priority: "Medium",
    status: "Pending",
    notes: "Previous conversation requested a callback.",
  },
  {
    id: "PB-ACT-DEMO-0003",
    type: "Meeting",
    title: "Discovery meeting - Urban Skin",
    companyId: prospects[2].id,
    contactId: demoContacts[2].id,
    owner: "Vedant",
    dueDate: getActivityDateOffset(1),
    dueTime: "15:00",
    priority: "High",
    status: "Scheduled",
    notes: "Discuss AI campaign creatives and performance marketing.",
  },
  {
    id: "PB-ACT-DEMO-0004",
    type: "Note",
    title: "Marketing requirements recorded",
    companyId: prospects[0].id,
    contactId: demoContacts[0].id,
    owner: "Prasad",
    dueDate: getActivityDateOffset(0),
    dueTime: "09:30",
    priority: "Low",
    status: "Completed",
    notes: "Prospect is interested in a monthly social media management package.",
  },
];

function Activities() {
  const [activities, setActivities] = useState(initialActivities);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [ownerFilter, setOwnerFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(initialActivities[0].id);
  const [showForm, setShowForm] = useState(false);

  const today = getActivityDateOffset(0);

  const emptyForm = {
    type: "Task",
    title: "",
    companyId: prospects[0]?.id || "",
    contactId: "",
    owner: "Prasad",
    dueDate: today,
    dueTime: "11:00",
    priority: "Medium",
    notes: "",
  };

  const [form, setForm] = useState(emptyForm);

  const getCompany = (companyId) =>
    prospects.find((item) => item.id === companyId);

  const getContact = (contactId) =>
    demoContacts.find((item) => item.id === contactId);

  const getStatus = (activity) => {
    if (activity.status === "Completed") return "Completed";

    if (
      activity.type !== "Meeting" &&
      activity.dueDate < today
    ) {
      return "Overdue";
    }

    return activity.status;
  };

  const filteredActivities = activities.filter((activity) => {
    const company = getCompany(activity.companyId);
    const contact = getContact(activity.contactId);
    const status = getStatus(activity);

    const searchable = [
      activity.title,
      activity.type,
      activity.notes,
      company?.name || "",
      contact ? `${contact.firstName} ${contact.lastName}` : "",
    ].join(" ").toLowerCase();

    return (
      searchable.includes(search.toLowerCase()) &&
      (typeFilter === "All" || activity.type === typeFilter) &&
      (statusFilter === "All" || status === statusFilter) &&
      (ownerFilter === "All" || activity.owner === ownerFilter)
    );
  });

  const selectedActivity =
    activities.find((activity) => activity.id === selectedId);

  const dueToday = activities.filter(
    (item) =>
      item.dueDate === today &&
      item.status !== "Completed" &&
      item.type !== "Meeting"
  ).length;

  const overdueCount = activities.filter(
    (item) => getStatus(item) === "Overdue"
  ).length;

  const completedCount = activities.filter(
    (item) => item.status === "Completed"
  ).length;

  const upcomingMeetings = activities.filter(
    (item) =>
      item.type === "Meeting" &&
      item.status === "Scheduled" &&
      item.dueDate >= today
  ).length;

  function updateActivityForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function saveActivity(event) {
    event.preventDefault();

    if (!form.title.trim()) return;

    const newActivity = {
      ...form,
      id: `PB-ACT-DEMO-${String(activities.length + 1).padStart(4, "0")}`,
      status: form.type === "Meeting" ? "Scheduled" : "Pending",
    };

    setActivities((previous) => [newActivity, ...previous]);
    setSelectedId(newActivity.id);
    setShowForm(false);
    setForm(emptyForm);
  }

  function markCompleted(activityId) {
    setActivities((previous) =>
      previous.map((activity) =>
        activity.id === activityId
          ? { ...activity, status: "Completed" }
          : activity
      )
    );
  }

  const formatDate = (date) => {
    if (!date) return "Not scheduled";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="page-content activities-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 09 / ACTIVITY MANAGEMENT</div>
          <h1>Activities & Follow-ups<span>.</span></h1>
          <p>Manage calls, meetings, tasks and team follow-up responsibilities.</p>
        </div>

        <button
          className="button-primary"
          onClick={() => setShowForm(true)}
        >
          <Plus size={16} /> Create activity
        </button>
      </div>

      <div className="activity-summary">
        <div className="business-summary-card">
          <span>TOTAL ACTIVITIES</span>
          <strong>{activities.length}</strong>
        </div>

        <div className="business-summary-card">
          <span>DUE TODAY</span>
          <strong>{dueToday}</strong>
        </div>

        <div className="business-summary-card">
          <span>OVERDUE</span>
          <strong>{overdueCount}</strong>
        </div>

        <div className="business-summary-card">
          <span>COMPLETED</span>
          <strong>{completedCount}</strong>
        </div>

        <div className="business-summary-card">
          <span>UPCOMING MEETINGS</span>
          <strong>{upcomingMeetings}</strong>
        </div>
      </div>

      <section className="panel activities-table-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">TEAM OPERATIONS</span>
            <h2>Activity register</h2>
          </div>
          <span className="panel-tag">DEMO RECORDS</span>
        </div>

        <div className="activities-toolbar">
          <div className="business-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search tasks, businesses or contacts..."
            />
          </div>

          <select
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value)}
          >
            <option value="All">All types</option>
            <option>Task</option>
            <option>Call</option>
            <option>Meeting</option>
            <option>Note</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option>Pending</option>
            <option>Scheduled</option>
            <option>Overdue</option>
            <option>Completed</option>
          </select>

          <select
            value={ownerFilter}
            onChange={(event) => setOwnerFilter(event.target.value)}
          >
            <option value="All">All team members</option>
            <option>Prasad</option>
            <option>Vedant</option>
            <option>Shivam</option>
            <option>Editor</option>
            <option>Cinematographer</option>
            <option>Social Media Manager</option>
          </select>
        </div>

        <div className="business-result-count">
          Showing {filteredActivities.length} of {activities.length} activities
          <span>DEMO DATA</span>
        </div>

        <div className="table-scroll">
          <table className="activities-table">
            <thead>
              <tr>
                <th>ACTIVITY</th>
                <th>TYPE</th>
                <th>BUSINESS</th>
                <th>ASSIGNED TO</th>
                <th>DUE DATE</th>
                <th>PRIORITY</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {filteredActivities.map((activity) => {
                const company = getCompany(activity.companyId);
                const status = getStatus(activity);

                return (
                  <tr
                    key={activity.id}
                    className={selectedId === activity.id ? "selected-business-row" : ""}
                  >
                    <td>
                      <button
                        className="business-name-button"
                        onClick={() => setSelectedId(activity.id)}
                      >
                        <strong>{activity.title}</strong>
                        <small>{activity.id}</small>
                      </button>
                    </td>

                    <td><span className="activity-type-tag">{activity.type}</span></td>
                    <td>{company?.name || "Not associated"}</td>
                    <td>{activity.owner}</td>
                    <td>{formatDate(activity.dueDate)}</td>

                    <td>
                      <span className={`priority ${activity.priority.toLowerCase()}`}>
                        {activity.priority}
                      </span>
                    </td>

                    <td>
                      <span className={`status status-${status.toLowerCase().replace(" ", "-")}`}>
                        {status}
                      </span>
                    </td>

                    <td>
                      {status !== "Completed" ? (
                        <button
                          className="view-business-button"
                          onClick={() => markCompleted(activity.id)}
                        >
                          Complete
                        </button>
                      ) : (
                        <span className="activity-completed-label">Done ✓</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {filteredActivities.length === 0 && (
                <tr>
                  <td colSpan="8">
                    <div className="empty-message">
                      No activities match your search or filters.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedActivity && (
        <section className="panel activity-detail-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">ACTIVITY DETAIL / DEMO</span>
              <h2>{selectedActivity.title}</h2>
            </div>
            <span className={`status status-${getStatus(selectedActivity).toLowerCase().replace(" ", "-")}`}>
              {getStatus(selectedActivity)}
            </span>
          </div>

          <div className="activity-detail-grid">
            <div>
              <span>ACTIVITY ID</span>
              <strong>{selectedActivity.id}</strong>
            </div>
            <div>
              <span>TYPE</span>
              <strong>{selectedActivity.type}</strong>
            </div>
            <div>
              <span>ASSOCIATED BUSINESS</span>
              <strong>{getCompany(selectedActivity.companyId)?.name || "Not associated"}</strong>
            </div>
            <div>
              <span>ASSOCIATED CONTACT</span>
              <strong>
                {(() => {
                  const contact = getContact(selectedActivity.contactId);
                  return contact
                    ? `${contact.firstName} ${contact.lastName}`
                    : "Not associated";
                })()}
              </strong>
            </div>
            <div>
              <span>ASSIGNED TO</span>
              <strong>{selectedActivity.owner}</strong>
            </div>
            <div>
              <span>DUE DATE & TIME</span>
              <strong>
                {formatDate(selectedActivity.dueDate)} · {selectedActivity.dueTime || "--"}
              </strong>
            </div>
          </div>

          <div className="activity-notes">
            <span>DESCRIPTION / NOTES</span>
            <p>{selectedActivity.notes || "No notes recorded."}</p>
          </div>

          {selectedActivity.status !== "Completed" && (
            <button
              className="button-primary activity-complete-button"
              onClick={() => markCompleted(selectedActivity.id)}
            >
              <CheckCircle2 size={15} /> Mark as completed
            </button>
          )}
        </section>
      )}

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">NEW ACTIVITY / DEMO</span>
                <h2>Create activity</h2>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={saveActivity}>
              <div className="business-form-grid">
                <label>
                  Activity type
                  <select name="type" value={form.type} onChange={updateActivityForm}>
                    <option>Task</option>
                    <option>Call</option>
                    <option>Meeting</option>
                    <option>Note</option>
                  </select>
                </label>

                <label>
                  Activity title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateActivityForm}
                    placeholder="Call the business owner"
                    required
                  />
                </label>

                <label>
                  Associated business
                  <select
                    name="companyId"
                    value={form.companyId}
                    onChange={updateActivityForm}
                  >
                    {prospects.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Associated contact
                  <select
                    name="contactId"
                    value={form.contactId}
                    onChange={updateActivityForm}
                  >
                    <option value="">No contact selected</option>
                    {demoContacts
                      .filter((contact) => !form.companyId || contact.companyId === form.companyId)
                      .map((contact) => (
                        <option key={contact.id} value={contact.id}>
                          {contact.firstName} {contact.lastName}
                        </option>
                      ))}
                  </select>
                </label>

                <label>
                  Assigned to
                  <select name="owner" value={form.owner} onChange={updateActivityForm}>
                    <option>Prasad</option>
                    <option>Vedant</option>
                    <option>Shivam</option>
                    <option>Editor</option>
                    <option>Cinematographer</option>
                    <option>Social Media Manager</option>
                  </select>
                </label>

                <label>
                  Priority
                  <select name="priority" value={form.priority} onChange={updateActivityForm}>
                    <option>High</option>
                    <option>Medium</option>
                    <option>Low</option>
                  </select>
                </label>

                <label>
                  Due date
                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    onChange={updateActivityForm}
                    required
                  />
                </label>

                <label>
                  Due time
                  <input
                    type="time"
                    name="dueTime"
                    value={form.dueTime}
                    onChange={updateActivityForm}
                  />
                </label>

                <label className="full-width-field">
                  Notes / Description
                  <textarea
                    name="notes"
                    value={form.notes}
                    onChange={updateActivityForm}
                    placeholder="Describe the next action or conversation..."
                    rows={4}
                  />
                </label>
              </div>

              <div className="business-form-actions">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="button-primary">
                  <Plus size={15} /> Save demo activity
                </button>
              </div>
            </form>

            <p className="small-disclaimer">
              Temporary demonstration activity. HubSpot and Supabase are not connected.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}


const initialClients = [
  {
    id: "PB-CLI-DEMO-0001",
    companyId: prospects[0].id,
    status: "Active",
    services: ["Social Media Management", "Reels Production"],
    monthlyRetainer: 20000,
    oneTimeFee: 10000,
    contractStart: "2026-10-01",
    contractEnd: "2027-03-31",
    renewalDate: "2027-03-15",
    paymentStatus: "Paid",
    accountManager: "Vedant",
    notes: "Monthly social media management and professional reels production.",
  },
  {
    id: "PB-CLI-DEMO-0002",
    companyId: prospects[2].id,
    status: "Active",
    services: ["AI Creative", "Performance Marketing"],
    monthlyRetainer: 35000,
    oneTimeFee: 15000,
    contractStart: "2026-09-15",
    contractEnd: "2027-03-14",
    renewalDate: "2027-03-01",
    paymentStatus: "Pending",
    accountManager: "Shivam",
    notes: "AI-assisted promotional campaigns and performance marketing.",
  },
  {
    id: "PB-CLI-DEMO-0003",
    companyId: prospects[1].id,
    status: "Former",
    services: ["Creative & Content"],
    monthlyRetainer: 15000,
    oneTimeFee: 5000,
    contractStart: "2026-06-01",
    contractEnd: "2026-09-01",
    renewalDate: "",
    paymentStatus: "Paid",
    accountManager: "Vedant",
    notes: "Previous promotional video production engagement.",
  },
];

function ClientManagement() {
  const [clients, setClients] = useState(initialClients);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [managerFilter, setManagerFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(initialClients[0].id);
  const [showForm, setShowForm] = useState(false);

  const emptyForm = {
    companyId: prospects[0]?.id || "",
    status: "Active",
    services: "",
    monthlyRetainer: "",
    oneTimeFee: "",
    contractStart: "",
    contractEnd: "",
    renewalDate: "",
    paymentStatus: "Pending",
    accountManager: "Vedant",
    notes: "",
  };

  const [form, setForm] = useState(emptyForm);

  const getCompany = (companyId) =>
    prospects.find((item) => item.id === companyId);

  const selectedClient =
    clients.find((client) => client.id === selectedId) || clients[0];

  const filteredClients = clients.filter((client) => {
    const company = getCompany(client.companyId);

    const searchText = [
      company?.name || "",
      client.id,
      client.services.join(" "),
      client.accountManager,
    ].join(" ").toLowerCase();

    return (
      searchText.includes(search.toLowerCase()) &&
      (statusFilter === "All" || client.status === statusFilter) &&
      (managerFilter === "All" || client.accountManager === managerFilter)
    );
  });

  const activeClients = clients.filter(
    (client) => client.status === "Active"
  );

  const monthlyRevenue = activeClients.reduce(
    (total, client) => total + Number(client.monthlyRetainer || 0),
    0
  );

  const pendingPayments = clients.filter(
    (client) => client.status === "Active" && client.paymentStatus === "Pending"
  ).length;

  const today = getActivityDateOffset(0);

  const upcomingRenewals = activeClients.filter(
    (client) =>
      client.renewalDate &&
      client.renewalDate >= today &&
      client.renewalDate <= getActivityDateOffset(60)
  ).length;

  const formatCurrency = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(Number(amount) || 0);

  const formatDate = (date) => {
    if (!date) return "Not scheduled";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function addClient(event) {
    event.preventDefault();

    if (!form.companyId) return;

    const alreadyExists = clients.some(
      (client) => client.companyId === form.companyId &&
      client.status === "Active"
    );

    if (alreadyExists) {
      alert("This company already has an active client record.");
      return;
    }

    const newClient = {
      ...form,
      id: `PB-CLI-DEMO-${String(clients.length + 1).padStart(4, "0")}`,
      services: form.services
        .split(",")
        .map((service) => service.trim())
        .filter(Boolean),
      monthlyRetainer: Number(form.monthlyRetainer) || 0,
      oneTimeFee: Number(form.oneTimeFee) || 0,
    };

    setClients((previous) => [newClient, ...previous]);
    setSelectedId(newClient.id);
    setShowForm(false);
    setForm(emptyForm);
  }

  function updateClient(clientId, field, value) {
    setClients((previous) =>
      previous.map((client) =>
        client.id === clientId
          ? { ...client, [field]: value }
          : client
      )
    );
  }

  return (
    <div className="page-content clients-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 10 / CLIENT OPERATIONS</div>
          <h1>Client Management<span>.</span></h1>
          <p>Manage retained clients, service agreements, payments and renewals.</p>
        </div>

        <button
          className="button-primary"
          onClick={() => setShowForm(true)}
        >
          <Plus size={16} /> Add client
        </button>
      </div>

      <div className="client-summary">
        <div className="business-summary-card">
          <span>TOTAL CLIENTS</span>
          <strong>{clients.length}</strong>
        </div>

        <div className="business-summary-card">
          <span>ACTIVE CLIENTS</span>
          <strong>{activeClients.length}</strong>
        </div>

        <div className="business-summary-card">
          <span>MONTHLY RECURRING REVENUE</span>
          <strong>{formatCurrency(monthlyRevenue)}</strong>
        </div>

        <div className="business-summary-card">
          <span>PENDING PAYMENTS</span>
          <strong>{pendingPayments}</strong>
        </div>

        <div className="business-summary-card">
          <span>RENEWALS IN 60 DAYS</span>
          <strong>{upcomingRenewals}</strong>
        </div>
      </div>

      <section className="panel client-table-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">CLIENT DATABASE</span>
            <h2>Client register</h2>
          </div>
          <span className="panel-tag">DEMO RECORDS</span>
        </div>

        <div className="activities-toolbar">
          <div className="business-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search client or service..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option>Active</option>
            <option>Paused</option>
            <option>Former</option>
          </select>

          <select
            value={managerFilter}
            onChange={(event) => setManagerFilter(event.target.value)}
          >
            <option value="All">All account managers</option>
            <option>Vedant</option>
            <option>Shivam</option>
            <option>Prasad</option>
          </select>
        </div>

        <div className="business-result-count">
          Showing {filteredClients.length} of {clients.length} clients
          <span>DEMO DATA</span>
        </div>

        <div className="table-scroll">
          <table className="client-table">
            <thead>
              <tr>
                <th>CLIENT</th>
                <th>STATUS</th>
                <th>SERVICES</th>
                <th>MONTHLY RETAINER</th>
                <th>PAYMENT</th>
                <th>ACCOUNT MANAGER</th>
                <th>RENEWAL DATE</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {filteredClients.map((client) => {
                const company = getCompany(client.companyId);

                return (
                  <tr
                    key={client.id}
                    className={selectedId === client.id ? "selected-business-row" : ""}
                  >
                    <td>
                      <button
                        className="business-name-button"
                        onClick={() => setSelectedId(client.id)}
                      >
                        <strong>{company?.name || "Unknown business"}</strong>
                        <small>{client.id}</small>
                      </button>
                    </td>

                    <td>
                      <span className={`client-status status-${client.status.toLowerCase()}`}>
                        {client.status}
                      </span>
                    </td>

                    <td>
                      {client.services.length} services
                    </td>

                    <td><strong>{formatCurrency(client.monthlyRetainer)}</strong></td>

                    <td>
                      <span className={`status status-${client.paymentStatus.toLowerCase()}`}>
                        {client.paymentStatus}
                      </span>
                    </td>

                    <td>{client.accountManager}</td>
                    <td>{formatDate(client.renewalDate)}</td>

                    <td>
                      <button
                        className="view-business-button"
                        onClick={() => setSelectedId(client.id)}
                      >
                        View →
                      </button>
                    </td>
                  </tr>
                );
              })}

              {filteredClients.length === 0 && (
                <tr>
                  <td colSpan="8">
                    <div className="empty-message">
                      No clients match your search or filters.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedClient && (
        <section className="panel client-detail-panel">
          <div className="panel-heading">
            <div>
              <span className="eyebrow">CLIENT PROFILE / DEMO</span>
              <h2>{getCompany(selectedClient.companyId)?.name || "Unknown business"}</h2>
            </div>

            <span className={`client-status status-${selectedClient.status.toLowerCase()}`}>
              {selectedClient.status}
            </span>
          </div>

          <div className="client-detail-grid">
            <div>
              <span>CLIENT ID</span>
              <strong>{selectedClient.id}</strong>
            </div>
            <div>
              <span>MONTHLY RETAINER</span>
              <strong>{formatCurrency(selectedClient.monthlyRetainer)}</strong>
            </div>
            <div>
              <span>ONE-TIME FEE</span>
              <strong>{formatCurrency(selectedClient.oneTimeFee)}</strong>
            </div>
            <div>
              <span>PAYMENT STATUS</span>
              <strong>{selectedClient.paymentStatus}</strong>
            </div>
            <div>
              <span>CONTRACT START</span>
              <strong>{formatDate(selectedClient.contractStart)}</strong>
            </div>
            <div>
              <span>CONTRACT END</span>
              <strong>{formatDate(selectedClient.contractEnd)}</strong>
            </div>
            <div>
              <span>NEXT RENEWAL</span>
              <strong>{formatDate(selectedClient.renewalDate)}</strong>
            </div>
            <div>
              <span>ACCOUNT MANAGER</span>
              <strong>{selectedClient.accountManager}</strong>
            </div>
          </div>

          <div className="client-services">
            <span>PURCHASED SERVICES</span>
            <div className="service-tags">
              {selectedClient.services.map((service) => (
                <span key={service}>{service}</span>
              ))}
            </div>
          </div>

          <div className="client-edit-controls">
            <label>
              Client status
              <select
                value={selectedClient.status}
                onChange={(event) =>
                  updateClient(selectedClient.id, "status", event.target.value)
                }
              >
                <option>Active</option>
                <option>Paused</option>
                <option>Former</option>
              </select>
            </label>

            <label>
              Payment status
              <select
                value={selectedClient.paymentStatus}
                onChange={(event) =>
                  updateClient(selectedClient.id, "paymentStatus", event.target.value)
                }
              >
                <option>Paid</option>
                <option>Pending</option>
                <option>Overdue</option>
                <option>Partially Paid</option>
              </select>
            </label>
          </div>

          <div className="client-notes">
            <span>ACCOUNT NOTES</span>
            <p>{selectedClient.notes || "No account notes recorded."}</p>
          </div>
        </section>
      )}

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">NEW CLIENT / DEMO</span>
                <h2>Add a client</h2>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={addClient}>
              <div className="business-form-grid">
                <label>
                  Associated business *
                  <select
                    name="companyId"
                    value={form.companyId}
                    onChange={updateForm}
                    required
                  >
                    {prospects.map((company) => (
                      <option key={company.id} value={company.id}>
                        {company.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Client status
                  <select name="status" value={form.status} onChange={updateForm}>
                    <option>Active</option>
                    <option>Paused</option>
                    <option>Former</option>
                  </select>
                </label>

                <label>
                  Services purchased
                  <input
                    name="services"
                    value={form.services}
                    onChange={updateForm}
                    placeholder="Reels, Social Media Management"
                  />
                </label>

                <label>
                  Monthly retainer (INR)
                  <input
                    type="number"
                    min="0"
                    name="monthlyRetainer"
                    value={form.monthlyRetainer}
                    onChange={updateForm}
                    placeholder="20000"
                  />
                </label>

                <label>
                  One-time fee (INR)
                  <input
                    type="number"
                    min="0"
                    name="oneTimeFee"
                    value={form.oneTimeFee}
                    onChange={updateForm}
                    placeholder="10000"
                  />
                </label>

                <label>
                  Payment status
                  <select
                    name="paymentStatus"
                    value={form.paymentStatus}
                    onChange={updateForm}
                  >
                    <option>Paid</option>
                    <option>Pending</option>
                    <option>Overdue</option>
                    <option>Partially Paid</option>
                  </select>
                </label>

                <label>
                  Contract start
                  <input
                    type="date"
                    name="contractStart"
                    value={form.contractStart}
                    onChange={updateForm}
                  />
                </label>

                <label>
                  Contract end
                  <input
                    type="date"
                    name="contractEnd"
                    value={form.contractEnd}
                    onChange={updateForm}
                  />
                </label>

                <label>
                  Renewal date
                  <input
                    type="date"
                    name="renewalDate"
                    value={form.renewalDate}
                    onChange={updateForm}
                  />
                </label>

                <label>
                  Account manager
                  <select
                    name="accountManager"
                    value={form.accountManager}
                    onChange={updateForm}
                  >
                    <option>Vedant</option>
                    <option>Shivam</option>
                    <option>Prasad</option>
                  </select>
                </label>

                <label className="full-width-field">
                  Account notes
                  <textarea
                    name="notes"
                    rows={3}
                    value={form.notes}
                    onChange={updateForm}
                    placeholder="Contract scope, client requirements and important details..."
                  />
                </label>
              </div>

              <div className="business-form-actions">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="button-primary">
                  <Plus size={15} /> Save demo client
                </button>
              </div>
            </form>

            <p className="small-disclaimer">
              Temporary demonstration record. HubSpot and Supabase are not connected.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}


const initialTeamMembers = [
  {
    id: "TEAM-DEMO-001",
    name: "Vedant",
    role: "Founder",
    department: "Leadership",
    accessRole: "Administrator",
    status: "Active",
    businesses: 28,
    openDeals: 6,
    tasksDue: 3,
    tasksCompleted: 18,
    responsibilities: [
      "Business strategy",
      "Creative direction",
      "Client relationships",
      "Agency operations",
    ],
    description: "Oversees agency strategy, creative direction and business development.",
  },
  {
    id: "TEAM-DEMO-002",
    name: "Shivam",
    role: "Founder",
    department: "Leadership",
    accessRole: "Administrator",
    status: "Active",
    businesses: 24,
    openDeals: 4,
    tasksDue: 2,
    tasksCompleted: 15,
    responsibilities: [
      "Business operations",
      "Client relationships",
      "Agency management",
      "Strategic planning",
    ],
    description: "Oversees agency operations, coordination and strategic execution.",
  },
  {
    id: "TEAM-DEMO-003",
    name: "Prasad",
    role: "Business Development",
    department: "Sales",
    accessRole: "Sales Member",
    status: "Active",
    businesses: 42,
    openDeals: 8,
    tasksDue: 7,
    tasksCompleted: 32,
    responsibilities: [
      "Business prospecting",
      "Cold calling",
      "Lead qualification",
      "Meeting scheduling",
      "Sales follow-ups",
    ],
    description: "Manages prospect research, business outreach, lead qualification and sales follow-ups.",
  },
  {
    id: "TEAM-DEMO-004",
    name: "Editor",
    role: "Video Editor",
    department: "Production",
    accessRole: "Production Member",
    status: "Active",
    businesses: 0,
    openDeals: 0,
    tasksDue: 5,
    tasksCompleted: 21,
    responsibilities: [
      "Reels editing",
      "Long-form editing",
      "Promotional video editing",
      "Content repurposing",
    ],
    description: "Responsible for video post-production and editing deliverables.",
  },
  {
    id: "TEAM-DEMO-005",
    name: "Cinematographer",
    role: "Cinematographer",
    department: "Production",
    accessRole: "Production Member",
    status: "Active",
    businesses: 0,
    openDeals: 0,
    tasksDue: 3,
    tasksCompleted: 14,
    responsibilities: [
      "Professional shoots",
      "Camera operations",
      "Lighting",
      "Video production",
    ],
    description: "Handles visual production, filming, lighting and cinematography.",
  },
  {
    id: "TEAM-DEMO-006",
    name: "Social Media Manager",
    role: "Social Media Manager",
    department: "Marketing",
    accessRole: "Marketing Member",
    status: "Active",
    businesses: 14,
    openDeals: 0,
    tasksDue: 4,
    tasksCompleted: 19,
    responsibilities: [
      "Social media management",
      "Content scheduling",
      "Publishing",
      "Community management",
      "Performance reporting",
    ],
    description: "Manages client social media operations, publishing and reporting.",
  },
];

function TeamManagement() {
  const [members, setMembers] = useState(initialTeamMembers);
  const [search, setSearch] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedId, setSelectedId] = useState(initialTeamMembers[0].id);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    name: "",
    role: "",
    department: "Sales",
    accessRole: "Sales Member",
  });

  const selectedMember =
    members.find((member) => member.id === selectedId) || members[0];

  const activeMembers = members.filter(
    (member) => member.status === "Active"
  );

  const filteredMembers = members.filter((member) => {
    const searchText = [
      member.name,
      member.role,
      member.department,
      member.accessRole,
    ].join(" ").toLowerCase();

    return (
      searchText.includes(search.toLowerCase()) &&
      (departmentFilter === "All" ||
        member.department === departmentFilter) &&
      (statusFilter === "All" || member.status === statusFilter)
    );
  });

  const totalTasksDue = members.reduce(
    (total, member) => total + member.tasksDue,
    0
  );

  const totalCompleted = members.reduce(
    (total, member) => total + member.tasksCompleted,
    0
  );

  function updateForm(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function addMember(event) {
    event.preventDefault();

    if (!form.name.trim() || !form.role.trim()) return;

    const newMember = {
      ...form,
      id: `TEAM-DEMO-${String(members.length + 1).padStart(3, "0")}`,
      status: "Active",
      businesses: 0,
      openDeals: 0,
      tasksDue: 0,
      tasksCompleted: 0,
      responsibilities: [],
      description: "Responsibilities to be configured.",
    };

    setMembers((previous) => [...previous, newMember]);
    setSelectedId(newMember.id);
    setShowForm(false);

    setForm({
      name: "",
      role: "",
      department: "Sales",
      accessRole: "Sales Member",
    });
  }

  function updateMember(memberId, field, value) {
    setMembers((previous) =>
      previous.map((member) =>
        member.id === memberId
          ? { ...member, [field]: value }
          : member
      )
    );
  }

  return (
    <div className="page-content team-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 11 / ORGANIZATION MANAGEMENT</div>
          <h1>Team Management<span>.</span></h1>
          <p>Manage team responsibilities, assignments and performance.</p>
        </div>

        <button
          className="button-primary"
          onClick={() => setShowForm(true)}
        >
          <Plus size={16} /> Add team member
        </button>
      </div>

      <div className="team-summary">
        <div className="business-summary-card">
          <span>TOTAL TEAM MEMBERS</span>
          <strong>{members.length}</strong>
        </div>

        <div className="business-summary-card">
          <span>ACTIVE MEMBERS</span>
          <strong>{activeMembers.length}</strong>
        </div>

        <div className="business-summary-card">
          <span>OPEN TASKS</span>
          <strong>{totalTasksDue}</strong>
        </div>

        <div className="business-summary-card">
          <span>COMPLETED TASKS</span>
          <strong>{totalCompleted}</strong>
        </div>
      </div>

      <section className="panel team-table-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">PINBIRDS ORGANIZATION</span>
            <h2>Team directory</h2>
          </div>
          <span className="panel-tag">DEMO RECORDS</span>
        </div>

        <div className="activities-toolbar">
          <div className="business-search">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search team members or roles..."
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(event) => setDepartmentFilter(event.target.value)}
          >
            <option value="All">All departments</option>
            <option>Leadership</option>
            <option>Sales</option>
            <option>Production</option>
            <option>Marketing</option>
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
        </div>

        <div className="business-result-count">
          Showing {filteredMembers.length} of {members.length} team members
          <span>DEMO DATA</span>
        </div>

        <div className="table-scroll">
          <table className="team-table">
            <thead>
              <tr>
                <th>TEAM MEMBER</th>
                <th>DESIGNATION</th>
                <th>DEPARTMENT</th>
                <th>ACCESS ROLE</th>
                <th>BUSINESSES</th>
                <th>OPEN DEALS</th>
                <th>TASKS DUE</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {filteredMembers.map((member) => (
                <tr
                  key={member.id}
                  className={
                    selectedId === member.id ? "selected-business-row" : ""
                  }
                >
                  <td>
                    <button
                      className="business-name-button"
                      onClick={() => setSelectedId(member.id)}
                    >
                      <strong>{member.name}</strong>
                      <small>{member.id}</small>
                    </button>
                  </td>
                  <td>{member.role}</td>
                  <td>{member.department}</td>
                  <td>{member.accessRole}</td>
                  <td>{member.businesses}</td>
                  <td>{member.openDeals}</td>
                  <td>{member.tasksDue}</td>
                  <td>
                    <span className={`client-status status-${member.status.toLowerCase()}`}>
                      {member.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="view-business-button"
                      onClick={() => setSelectedId(member.id)}
                    >
                      View →
                    </button>
                  </td>
                </tr>
              ))}

              {filteredMembers.length === 0 && (
                <tr>
                  <td colSpan="9">
                    <div className="empty-message">
                      No team members match your search.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedMember && (
        <section className="panel team-profile-panel">
          <div className="team-profile-heading">
            <div className="team-avatar">
              {selectedMember.name.charAt(0).toUpperCase()}
            </div>

            <div className="team-profile-identity">
              <span className="eyebrow">TEAM MEMBER PROFILE / DEMO</span>
              <h2>{selectedMember.name}</h2>
              <p>{selectedMember.role} · {selectedMember.department}</p>
            </div>

            <span className={`client-status status-${selectedMember.status.toLowerCase()}`}>
              {selectedMember.status}
            </span>
          </div>

          <p className="team-description">{selectedMember.description}</p>

          <div className="team-profile-metrics">
            <div>
              <span>ASSIGNED BUSINESSES</span>
              <strong>{selectedMember.businesses}</strong>
            </div>
            <div>
              <span>OPEN DEALS</span>
              <strong>{selectedMember.openDeals}</strong>
            </div>
            <div>
              <span>TASKS DUE</span>
              <strong>{selectedMember.tasksDue}</strong>
            </div>
            <div>
              <span>COMPLETED TASKS</span>
              <strong>{selectedMember.tasksCompleted}</strong>
            </div>
          </div>

          <div className="team-responsibilities">
            <span>RESPONSIBILITIES</span>

            <div className="service-tags">
              {selectedMember.responsibilities.length > 0
                ? selectedMember.responsibilities.map((responsibility) => (
                    <span key={responsibility}>{responsibility}</span>
                  ))
                : <small>Responsibilities not configured.</small>}
            </div>
          </div>

          <div className="team-edit-controls">
            <label>
              Application access role
              <select
                value={selectedMember.accessRole}
                onChange={(event) =>
                  updateMember(
                    selectedMember.id,
                    "accessRole",
                    event.target.value
                  )
                }
              >
                <option>Administrator</option>
                <option>Sales Member</option>
                <option>Production Member</option>
                <option>Marketing Member</option>
                <option>Read Only</option>
              </select>
            </label>

            <label>
              Member status
              <select
                value={selectedMember.status}
                onChange={(event) =>
                  updateMember(
                    selectedMember.id,
                    "status",
                    event.target.value
                  )
                }
              >
                <option>Active</option>
                <option>Inactive</option>
              </select>
            </label>
          </div>

          <p className="small-disclaimer">
            Access-role and status selections are demonstration controls.
            Actual authentication and permissions will be implemented using Supabase.
          </p>
        </section>
      )}

      {showForm && (
        <div className="business-modal-backdrop">
          <div className="business-modal">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">NEW MEMBER / DEMO</span>
                <h2>Add team member</h2>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={addMember}>
              <div className="business-form-grid">
                <label>
                  Full name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={updateForm}
                    placeholder="Team member name"
                    required
                  />
                </label>

                <label>
                  Designation *
                  <input
                    name="role"
                    value={form.role}
                    onChange={updateForm}
                    placeholder="Graphic Designer"
                    required
                  />
                </label>

                <label>
                  Department
                  <select
                    name="department"
                    value={form.department}
                    onChange={updateForm}
                  >
                    <option>Leadership</option>
                    <option>Sales</option>
                    <option>Production</option>
                    <option>Marketing</option>
                  </select>
                </label>

                <label>
                  Application access role
                  <select
                    name="accessRole"
                    value={form.accessRole}
                    onChange={updateForm}
                  >
                    <option>Administrator</option>
                    <option>Sales Member</option>
                    <option>Production Member</option>
                    <option>Marketing Member</option>
                    <option>Read Only</option>
                  </select>
                </label>
              </div>

              <div className="business-form-actions">
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="button-primary">
                  <Plus size={15} /> Save demo member
                </button>
              </div>
            </form>

            <p className="small-disclaimer">
              This adds a demonstration directory entry, not an authenticated login account.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}


function Reports() {
  const [activeReport, setActiveReport] = useState("Overview");
  const [ownerFilter, setOwnerFilter] = useState("All");

  const filteredDeals = initialDeals.filter(
    (deal) => ownerFilter === "All" || deal.owner === ownerFilter
  );

  const filteredActivities = initialActivities.filter(
    (activity) => ownerFilter === "All" || activity.owner === ownerFilter
  );

  const filteredTeam = initialTeamMembers.filter(
    (member) => ownerFilter === "All" || member.name === ownerFilter
  );

  const money = (amount) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount || 0);

  const totalPipeline = filteredDeals
    .filter((deal) => !["Closed Won", "Closed Lost"].includes(deal.stage))
    .reduce((sum, deal) => sum + deal.amount, 0);

  const wonDeals = filteredDeals.filter(
    (deal) => deal.stage === "Closed Won"
  );

  const lostDeals = filteredDeals.filter(
    (deal) => deal.stage === "Closed Lost"
  );

  const industryRows = industryCatalog.map((industry) => ({
    name: industry.name,
    count: prospects.filter(
      (business) => business.industry === industry.name
    ).length,
  }));

  const serviceRows = serviceCatalog.map((category) => ({
    name: category.name,
    count: prospects.filter((business) =>
      business.services.some((service) =>
        category.groups.some((group) => group.items.includes(service))
      )
    ).length,
  }));

  const stageRows = dealStages.map((stage) => {
    const stageDeals = filteredDeals.filter(
      (deal) => deal.stage === stage
    );

    return {
      name: stage,
      count: stageDeals.length,
      amount: stageDeals.reduce((sum, deal) => sum + deal.amount, 0),
    };
  });

  const activityRows = ["Call", "Task", "Meeting", "Note"].map((type) => ({
    name: type,
    count: filteredActivities.filter((activity) => activity.type === type).length,
  }));

  const activeClients = initialClients.filter(
    (client) => client.status === "Active"
  );

  const recurringRevenue = activeClients.reduce(
    (sum, client) => sum + client.monthlyRetainer,
    0
  );

  const totalTasks = filteredTeam.reduce(
    (sum, member) => sum + member.tasksDue + member.tasksCompleted,
    0
  );

  const completedTasks = filteredTeam.reduce(
    (sum, member) => sum + member.tasksCompleted,
    0
  );

  const exportCSV = () => {
    let headers = [];
    let rows = [];

    if (activeReport === "Sales") {
      headers = ["Deal Name", "Stage", "Owner", "Amount", "Service"];
      rows = filteredDeals.map((deal) => [
        deal.name,
        deal.stage,
        deal.owner,
        deal.amount,
        deal.service,
      ]);
    } else if (activeReport === "Team") {
      headers = ["Team Member", "Role", "Department", "Tasks Due", "Tasks Completed"];
      rows = filteredTeam.map((member) => [
        member.name,
        member.role,
        member.department,
        member.tasksDue,
        member.tasksCompleted,
      ]);
    } else if (activeReport === "Clients") {
      headers = ["Client ID", "Status", "Monthly Retainer", "Payment Status", "Account Manager"];
      rows = initialClients.map((client) => [
        client.id,
        client.status,
        client.monthlyRetainer,
        client.paymentStatus,
        client.accountManager,
      ]);
    } else {
      headers = ["Industry", "Business Count"];
      rows = industryRows.map((item) => [item.name, item.count]);
    }

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pinbirds-${activeReport.toLowerCase()}-demo-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-content reports-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">SECTION 12 / BUSINESS ANALYTICS</div>
          <h1>Reports & Analytics<span>.</span></h1>
          <p>Measure acquisition, sales, team activities and client revenue.</p>
        </div>

        <button className="button-primary" onClick={exportCSV}>
          <ArrowUpRight size={15} /> Export CSV
        </button>
      </div>

      <div className="reports-toolbar">
        <div className="report-tabs">
          {["Overview", "Sales", "Team", "Clients"].map((tab) => (
            <button
              key={tab}
              className={activeReport === tab ? "report-tab-active" : ""}
              onClick={() => setActiveReport(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        <select
          value={ownerFilter}
          onChange={(event) => setOwnerFilter(event.target.value)}
        >
          <option value="All">All team members</option>
          <option>Vedant</option>
          <option>Shivam</option>
          <option>Prasad</option>
        </select>
      </div>

      <div className="reports-notice">
        <CircleAlert size={15} />
        Demonstration analytics. Figures are based on fictional sample records, not live HubSpot data.
      </div>

      {activeReport === "Overview" && (
        <>
          <div className="report-kpi-grid">
            <div className="report-kpi">
              <span>DEMO BUSINESSES</span>
              <strong>{prospects.length}</strong>
              <small>Sample prospects</small>
            </div>
            <div className="report-kpi">
              <span>OPEN DEAL VALUE</span>
              <strong>{money(totalPipeline)}</strong>
              <small>Active opportunities</small>
            </div>
            <div className="report-kpi">
              <span>ACTIVE CLIENTS</span>
              <strong>{activeClients.length}</strong>
              <small>Sample client records</small>
            </div>
            <div className="report-kpi">
              <span>MONTHLY RETAINERS</span>
              <strong>{money(recurringRevenue)}</strong>
              <small>Illustrative recurring revenue</small>
            </div>
          </div>

          <div className="reports-grid">
            <section className="panel report-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">MARKET DISTRIBUTION</span>
                  <h2>Businesses by industry</h2>
                </div>
              </div>

              <div className="report-bars">
                {industryRows.map((item) => (
                  <div className="report-bar-row" key={item.name}>
                    <div className="report-bar-label">
                      <span>{item.name}</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="report-bar-track">
                      <div
                        className="report-bar-fill"
                        style={{
                          width: `${(item.count / Math.max(...industryRows.map((row) => row.count), 1)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel report-panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">SERVICE INTEREST</span>
                  <h2>Services by demand</h2>
                </div>
              </div>

              <div className="report-bars">
                {serviceRows.map((item) => (
                  <div className="report-bar-row" key={item.name}>
                    <div className="report-bar-label">
                      <span>{item.name}</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="report-bar-track">
                      <div
                        className="report-bar-fill"
                        style={{
                          width: `${(item.count / Math.max(...serviceRows.map((row) => row.count), 1)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="panel report-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">SALES PIPELINE</span>
                <h2>Opportunity distribution</h2>
              </div>
            </div>

            <div className="report-stage-list">
              {stageRows.map((item) => (
                <div className="report-stage-row" key={item.name}>
                  <span>{item.name}</span>
                  <div className="report-stage-progress">
                    <div
                      style={{
                        width: `${(item.count / Math.max(filteredDeals.length, 1)) * 100}%`,
                      }}
                    />
                  </div>
                  <strong>{item.count}</strong>
                  <span className="report-stage-value">{money(item.amount)}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {activeReport === "Sales" && (
        <>
          <div className="report-kpi-grid">
            <div className="report-kpi">
              <span>TOTAL DEALS</span>
              <strong>{filteredDeals.length}</strong>
              <small>Selected sales records</small>
            </div>
            <div className="report-kpi">
              <span>OPEN PIPELINE</span>
              <strong>{money(totalPipeline)}</strong>
              <small>Excludes closed deals</small>
            </div>
            <div className="report-kpi">
              <span>DEALS WON</span>
              <strong>{wonDeals.length}</strong>
              <small>Successful conversions</small>
            </div>
            <div className="report-kpi">
              <span>DEALS LOST</span>
              <strong>{lostDeals.length}</strong>
              <small>Unsuccessful opportunities</small>
            </div>
          </div>

          <section className="panel report-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">SALES ANALYSIS</span>
                <h2>Deals by stage</h2>
              </div>
            </div>

            <div className="report-stage-list">
              {stageRows.map((item) => (
                <div className="report-stage-row" key={item.name}>
                  <span>{item.name}</span>
                  <div className="report-stage-progress">
                    <div
                      style={{
                        width: `${(item.count / Math.max(filteredDeals.length, 1)) * 100}%`,
                      }}
                    />
                  </div>
                  <strong>{item.count}</strong>
                  <span className="report-stage-value">{money(item.amount)}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="panel report-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">OPPORTUNITY REGISTER</span>
                <h2>Deal performance</h2>
              </div>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>DEAL</th>
                    <th>OWNER</th>
                    <th>SERVICE</th>
                    <th>STAGE</th>
                    <th>VALUE</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDeals.map((deal) => (
                    <tr key={deal.id}>
                      <td className="company-cell">{deal.name}</td>
                      <td>{deal.owner}</td>
                      <td>{deal.service}</td>
                      <td>{deal.stage}</td>
                      <td>{money(deal.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {activeReport === "Team" && (
        <>
          <div className="report-kpi-grid">
            <div className="report-kpi">
              <span>TEAM MEMBERS</span>
              <strong>{filteredTeam.length}</strong>
              <small>Selected team members</small>
            </div>
            <div className="report-kpi">
              <span>ASSIGNED BUSINESSES</span>
              <strong>{filteredTeam.reduce((s, m) => s + m.businesses, 0)}</strong>
              <small>Illustrative assignments</small>
            </div>
            <div className="report-kpi">
              <span>TASKS COMPLETED</span>
              <strong>{completedTasks}</strong>
              <small>Demonstration task count</small>
            </div>
            <div className="report-kpi">
              <span>TASKS DUE</span>
              <strong>{filteredTeam.reduce((s, m) => s + m.tasksDue, 0)}</strong>
              <small>Illustrative open tasks</small>
            </div>
          </div>

          <section className="panel report-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">TEAM PRODUCTIVITY</span>
                <h2>Individual performance</h2>
              </div>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>TEAM MEMBER</th>
                    <th>ROLE</th>
                    <th>BUSINESSES</th>
                    <th>OPEN DEALS</th>
                    <th>TASKS COMPLETED</th>
                    <th>TASKS DUE</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTeam.map((member) => (
                    <tr key={member.id}>
                      <td className="company-cell">{member.name}</td>
                      <td>{member.role}</td>
                      <td>{member.businesses}</td>
                      <td>{member.openDeals}</td>
                      <td>{member.tasksCompleted}</td>
                      <td>{member.tasksDue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="panel report-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">TASK COMPLETION</span>
                <h2>Team activity distribution</h2>
              </div>
            </div>
            <div className="report-bars">
              {filteredTeam.map((member) => (
                <div className="report-bar-row" key={member.id}>
                  <div className="report-bar-label">
                    <span>{member.name}</span>
                    <strong>{member.tasksCompleted} completed</strong>
                  </div>
                  <div className="report-bar-track">
                    <div
                      className="report-bar-fill"
                      style={{
                        width: `${(member.tasksCompleted / Math.max(...filteredTeam.map((item) => item.tasksCompleted), 1)) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}

      {activeReport === "Clients" && (
        <>
          <div className="report-kpi-grid">
            <div className="report-kpi">
              <span>TOTAL CLIENTS</span>
              <strong>{initialClients.length}</strong>
              <small>Demonstration records</small>
            </div>
            <div className="report-kpi">
              <span>ACTIVE CLIENTS</span>
              <strong>{activeClients.length}</strong>
              <small>Current engagements</small>
            </div>
            <div className="report-kpi">
              <span>MONTHLY REVENUE</span>
              <strong>{money(recurringRevenue)}</strong>
              <small>Active monthly retainers</small>
            </div>
            <div className="report-kpi">
              <span>WON DEAL REVENUE</span>
              <strong>{money(wonDeals.reduce((sum, deal) => sum + deal.amount, 0))}</strong>
              <small>Based on selected demo deals</small>
            </div>
          </div>

          <section className="panel report-panel">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">CLIENT REGISTER</span>
                <h2>Client revenue and status</h2>
              </div>
            </div>

            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>CLIENT ID</th>
                    <th>ACCOUNT MANAGER</th>
                    <th>STATUS</th>
                    <th>MONTHLY RETAINER</th>
                    <th>PAYMENT STATUS</th>
                  </tr>
                </thead>
                <tbody>
                  {initialClients.map((client) => (
                    <tr key={client.id}>
                      <td className="company-cell">{client.id}</td>
                      <td>{client.accountManager}</td>
                      <td>{client.status}</td>
                      <td>{money(client.monthlyRetainer)}</td>
                      <td>{client.paymentStatus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <p className="small-disclaimer">
        Reports are based exclusively on local demonstration arrays. They are not live business,
        sales, team or financial measurements.
      </p>
    </div>
  );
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
      description: "Synchronize companies, contacts, deals and activities.",
      phase: "Phase 2",
      status: "Not connected",
    },
    {
      name: "Supabase",
      description: "Database, authentication and persistent application data.",
      phase: "Phase 2",
      status: "Not connected",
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
      phase: "Phase 3",
      status: "Not connected",
    },
    {
      name: "YouTube",
      description: "Channel and video analytics through approved APIs.",
      phase: "Phase 3",
      status: "Not connected",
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
          <div className="eyebrow">SECTION 13 / WORKSPACE CONFIGURATION</div>
          <h1>Settings<span>.</span></h1>
          <p>Manage your workspace, integrations, team access and preferences.</p>
        </div>
        <span className="panel-tag">CONFIGURATION</span>
      </div>

      <div className="settings-layout">
        <aside className="panel settings-navigation">
          <span className="eyebrow">SETTINGS MENU</span>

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
                <span className="eyebrow">WORKSPACE CONFIGURATION</span>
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
                <span className="eyebrow">VISUAL IDENTITY</span>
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
                  <strong>PINBIRDS DIGITAL</strong>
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
                <span className="eyebrow">EXTERNAL CONNECTIONS</span>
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
                      <button
                        className="button-secondary"
                        disabled
                        title="Integration will be configured in a later phase"
                      >
                        Configure later
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {activeTab === "Notifications" && (
            <>
              <div className="settings-section-heading">
                <span className="eyebrow">ALERT PREFERENCES</span>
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
                <span className="eyebrow">ACCOUNT ADMINISTRATION</span>
                <h2>Access & Security</h2>
                <p>Review the planned user roles and application security structure.</p>
              </div>

              <div className="security-notice">
                <CircleAlert size={17} />
                User authentication and permission enforcement will be configured using Supabase in Phase 2.
              </div>

              <div className="access-table-wrapper">
                <table className="access-table">
                  <thead>
                    <tr>
                      <th>MEMBER</th>
                      <th>ROLE</th>
                      <th>ACCESS LEVEL</th>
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
                  <span>Supabase Row Level Security to be implemented.</span>
                </div>
                <div>
                  <strong>CRM credentials</strong>
                  <span>Server-side secure storage required for HubSpot OAuth.</span>
                </div>
                <div>
                  <strong>Unique identification</strong>
                  <span>Pinbirds ID sequences will be generated in the backend.</span>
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
        Settings are currently frontend demonstration state. They are not persistently saved.
        Integration connections, authentication and permissions are not active.
      </p>
    </div>
  );
}

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [search, setSearch] = useState("");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">P</div>
          <div>
            <div className="brand-overline">PINBIRDS DIGITAL</div>
            <div className="brand-name">Command Center</div>
          </div>
        </div>

        <div className="demo-label">DEMONSTRATION ENVIRONMENT</div>

        <nav className="navigation">
          <div className="nav-label">WORKSPACE</div>
          {navigation.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? "active" : ""}`}
                onClick={() => setActivePage(item.name)}
              >
                <span className="nav-number">{String(index + 1).padStart(2, "0")}</span>
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.name}</span>
              </button>
            );
          })}
          <div className="nav-bottom">
            <button className={`nav-item ${activePage === "Settings" ? "active" : ""}`} onClick={() => setActivePage("Settings")}>
              <Settings size={17} />
              <span>Settings</span>
            </button>
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="avatar">V</div>
          <div>
            <strong>Vedant</strong>
            <span>Administrator</span>
          </div>
          <span className="online-dot" />
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="global-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search businesses, contacts, deals..."
            />
            <kbd>CTRL K</kbd>
          </div>

          <div className="topbar-right">
            <span className="system-date">20 NOV 2026 · IST</span>
            <button className="icon-button" aria-label="Notifications"><Bell size={18} /></button>
            <div className="user-chip">
              <div className="avatar small">V</div>
              <div><strong>Vedant</strong><span>Founder</span></div>
            </div>
          </div>
        </header>

        <div className="demo-banner">
          DEMONSTRATION ENVIRONMENT
          <span>All displayed data is fictional. Live integrations are not connected.</span>
        </div>

        {activePage === "Dashboard" ? (
  <Dashboard />
) : activePage === "Calling Workspace" ? (
  <CallingWorkspace />
) : activePage === "Businesses" ? (
  <Businesses />
) : activePage === "Contacts" ? (
  <Contacts />
) : activePage === "Social Intelligence" ? (
  <SocialIntelligence />
) : activePage === "Industry Intelligence" ? (
  <IndustryIntelligence />
) : activePage === "Services" ? (
  <Services />
) : activePage === "Deals & Sales Pipeline" ? (
  <DealsPipeline />
) : activePage === "Activities & Follow-ups" ? (
  <Activities />
) : activePage === "Client Management" ? (
  <ClientManagement />
) : activePage === "Team Management" ? (
  <TeamManagement />
) : activePage === "Reports" ? (
  <Reports />
) : activePage === "Settings" ? (
  <SettingsPage />
) : (
  <div className="page-content placeholder-page">
    <span className="eyebrow">PINBIRDS COMMAND CENTER</span>
    <h1>{activePage}<span>.</span></h1>
    <p>This section is being developed.</p>
    <button
      className="button-primary"
      onClick={() => setActivePage("Dashboard")}
    >
      Return to dashboard
    </button>
  </div>
)}
      </main>
    </div>
  );
}

export default App;
