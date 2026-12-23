
import { useMemo, useState } from "react";
import {
  Users, ClipboardList, Search, Filter, Plus, Eye, Pencil,
  X, CheckCircle2, Clock3, AlertCircle, UserRound,
  GraduationCap
} from "lucide-react";
import "./MembershipModules.css";

const sampleApplications = [
  {
    id: "PREVIEW-001",
    full_name: "Sample Applicant One",
    matric_number: "KWCOED/PREVIEW/001",
    email: "applicant@example.com",
    phone: "08000000000",
    department: "Education",
    course_of_study: "Educational Management",
    nce_class: "NCE II",
    academic_session: "2026/2027",
    status: "pending",
    created_at: "2026-12-20",
    state_of_origin: "Kwara",
    lga: "Ilorin",
    hometown: "Ilorin"
  },
  {
    id: "PREVIEW-002",
    full_name: "Sample Applicant Two",
    matric_number: "KWCOED/PREVIEW/002",
    email: "applicant2@example.com",
    phone: "08000000001",
    department: "Science",
    course_of_study: "Biology",
    nce_class: "NCE III",
    academic_session: "2026/2027",
    status: "under_review",
    created_at: "2026-12-19",
    state_of_origin: "Kwara",
    lga: "Edu",
    hometown: "Lafiagi"
  }
];

const sampleMembers = [
  {
    id: "MEM-PREVIEW-001",
    full_name: "Sample Active Member",
    membership_id: "NAKSS/PREVIEW/001",
    matric_number: "KWCOED/PREVIEW/001",
    email: "member@example.com",
    phone: "08000000002",
    department: "Education",
    course_of_study: "Educational Management",
    nce_class: "NCE II",
    academic_session: "2026/2027",
    account_status: "active"
  }
];

const labels = {
  pending: "Pending",
  under_review: "Under review",
  approved: "Approved",
  rejected: "Rejected",
  requires_correction: "Requires correction",
  active: "Active",
  suspended: "Suspended"
};

function Status({ value }) {
  return (
    <span className={`mm-status ${value}`}>
      {labels[value] || value}
    </span>
  );
}

function Stat({ icon: Icon, label, value }) {
  return (
    <article className="mm-stat">
      <span><Icon size={19} /></span>
      <div>
        <small>{label}</small>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

export default function MembershipModules({ module }) {
  const applicationsMode = module === "applications";

  const [members, setMembers] = useState(sampleMembers);
  const [applications, setApplications] = useState(sampleApplications);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState("");

  const blankForm = {
    full_name: "",
    membership_id: "",
    matric_number: "",
    email: "",
    phone: "",
    department: "",
    course_of_study: "",
    nce_class: "",
    academic_session: "2026/2027",
    account_status: "active"
  };

  const [form, setForm] = useState(blankForm);
  const records = applicationsMode ? applications : members;

  const filtered = useMemo(() => {
    return records.filter(item => {
      const term = search.toLowerCase();

      const matchesSearch = [
        item.full_name,
        item.matric_number,
        item.email,
        item.department,
        item.membership_id
      ].some(value => String(value || "").toLowerCase().includes(term));

      const status = applicationsMode ? item.status : item.account_status;
      return matchesSearch && (filter === "all" || status === filter);
    });
  }, [records, search, filter, applicationsMode]);

  const openAdd = () => {
    setEditing(null);
    setForm(blankForm);
    setShowForm(true);
  };

  const openEdit = member => {
    setEditing(member.id);
    setForm({ ...blankForm, ...member });
    setShowForm(true);
  };

  const saveMember = event => {
    event.preventDefault();

    if (editing) {
      setMembers(old =>
        old.map(item =>
          item.id === editing ? { ...item, ...form } : item
        )
      );
      setNotice("Member preview updated.");
    } else {
      setMembers(old => [
        { ...form, id: `LOCAL-${Date.now()}` },
        ...old
      ]);
      setNotice("Member preview added.");
    }

    setShowForm(false);
  };

  const reviewApplication = (id, status) => {
    if (
      ["rejected", "requires_correction"].includes(status) &&
      !reason.trim()
    ) {
      setNotice("Please provide a reason for this decision.");
      return;
    }

    setApplications(old =>
      old.map(item =>
        item.id === id
          ? { ...item, status, review_reason: reason }
          : item
      )
    );

    setSelected(null);
    setReason("");
    setNotice("Application preview updated.");
  };

  const applicationCount = status =>
    applications.filter(item => item.status === status).length;

  return (
    <section className="mm-page">

      <div className="mm-heading">
        <div>
          <span className="mm-eyebrow">MEMBERSHIP ADMINISTRATION</span>
          <h2>
            {applicationsMode
              ? "Membership Applications"
              : "Members Management"}
          </h2>
          <p>
            {applicationsMode
              ? "Review applications and manage admission decisions."
              : "Manage registered members and their account records."}
          </p>
        </div>

        {!applicationsMode && (
          <button className="mm-primary" onClick={openAdd}>
            <Plus size={16} /> Add Member
          </button>
        )}
      </div>

      <div className="mm-preview">
        <AlertCircle size={16} />
        <span>
          Interface preview mode. Changes are temporary and will reset
          when the page refreshes. Supabase integration comes after
          all modules have been built.
        </span>
      </div>

      <div className="mm-stats">
        {applicationsMode ? (
          <>
            <Stat icon={ClipboardList} label="Applications" value={applications.length} />
            <Stat icon={Clock3} label="Pending" value={applicationCount("pending")} />
            <Stat icon={Eye} label="Under review" value={applicationCount("under_review")} />
            <Stat icon={CheckCircle2} label="Approved" value={applicationCount("approved")} />
          </>
        ) : (
          <>
            <Stat icon={Users} label="Total members" value={members.length} />
            <Stat icon={UserRound} label="Active members" value={members.filter(x => x.account_status === "active").length} />
            <Stat icon={AlertCircle} label="Suspended" value={members.filter(x => x.account_status === "suspended").length} />
            <Stat icon={GraduationCap} label="Sessions" value={new Set(members.map(x => x.academic_session)).size} />
          </>
        )}
      </div>

      {notice && (
        <div className="mm-notice">
          <CheckCircle2 size={16} />
          {notice}
          <button onClick={() => setNotice("")}><X size={15} /></button>
        </div>
      )}

      <div className="mm-panel">
        <div className="mm-toolbar">
          <div>
            <h3>{applicationsMode ? "Application Register" : "Member Directory"}</h3>
            <p>{filtered.length} record(s) displayed</p>
          </div>

          <div className="mm-controls">
            <label>
              <Search size={15} />
              <input
                placeholder="Search records..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </label>

            <label>
              <Filter size={15} />
              <select value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="all">All statuses</option>
                {applicationsMode ? (
                  <>
                    <option value="pending">Pending</option>
                    <option value="under_review">Under review</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="requires_correction">Requires correction</option>
                  </>
                ) : (
                  <>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </>
                )}
              </select>
            </label>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="mm-empty">
            <Users size={30} />
            <strong>No records found</strong>
            <span>Try changing your search or filter.</span>
          </div>
        ) : (
          <div className="mm-table-wrap">
            <table className="mm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Matric number</th>
                  <th>Department</th>
                  <th>NCE class</th>
                  {applicationsMode ? (
                    <>
                      <th>Date submitted</th>
                      <th>Status</th>
                    </>
                  ) : (
                    <>
                      <th>Membership ID</th>
                      <th>Account status</th>
                    </>
                  )}
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map(item => (
                  <tr key={item.id}>
                    <td>
                      <div className="mm-person">
                        <span>{item.full_name?.charAt(0)}</span>
                        <div>
                          <strong>{item.full_name}</strong>
                          <small>{item.email}</small>
                        </div>
                      </div>
                    </td>
                    <td>{item.matric_number || "—"}</td>
                    <td>{item.department || "—"}</td>
                    <td>{item.nce_class || "—"}</td>
                    {applicationsMode ? (
                      <>
                        <td>{item.created_at || "—"}</td>
                        <td><Status value={item.status} /></td>
                      </>
                    ) : (
                      <>
                        <td>{item.membership_id || "—"}</td>
                        <td><Status value={item.account_status} /></td>
                      </>
                    )}
                    <td>
                      <div className="mm-actions">
                        <button title="View details" onClick={() => {
                          setSelected(item);
                          setReason(item.review_reason || "");
                        }}>
                          <Eye size={16} />
                        </button>
                        {!applicationsMode && (
                          <button title="Edit member" onClick={() => openEdit(item)}>
                            <Pencil size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <div className="mm-overlay" onClick={e => {
          if (e.target === e.currentTarget) setSelected(null);
        }}>
          <section className="mm-drawer">
            <div className="mm-drawer-head">
              <div>
                <span className="mm-eyebrow">
                  {applicationsMode ? "APPLICATION REVIEW" : "MEMBER PROFILE"}
                </span>
                <h3>{selected.full_name}</h3>
              </div>
              <button onClick={() => setSelected(null)}><X /></button>
            </div>

            <div className="mm-details">
              {[
                ["Matric number", selected.matric_number],
                ["Membership ID", selected.membership_id],
                ["Email", selected.email],
                ["Phone", selected.phone],
                ["Department", selected.department],
                ["Course", selected.course_of_study],
                ["NCE class", selected.nce_class],
                ["Academic session", selected.academic_session],
                ["State of origin", selected.state_of_origin],
                ["LGA", selected.lga],
                ["Hometown", selected.hometown]
              ].map(([label, value]) => (
                <div key={label}>
                  <small>{label}</small>
                  <strong>{value || "—"}</strong>
                </div>
              ))}
            </div>

            {applicationsMode ? (
              <>
                <label className="mm-reason">
                  Review reason / note
                  <textarea
                    rows={3}
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    placeholder="Required for rejection or correction."
                  />
                </label>

                <div className="mm-review-actions">
                  <button onClick={() => reviewApplication(selected.id, "under_review")}>Under review</button>
                  <button className="success" onClick={() => reviewApplication(selected.id, "approved")}>Approve</button>
                  <button className="warning" onClick={() => reviewApplication(selected.id, "requires_correction")}>Request correction</button>
                  <button className="danger" onClick={() => reviewApplication(selected.id, "rejected")}>Reject</button>
                </div>
              </>
            ) : (
              <button className="mm-primary mm-full" onClick={() => {
                setSelected(null);
                openEdit(selected);
              }}>
                <Pencil size={15} /> Edit member
              </button>
            )}
          </section>
        </div>
      )}

      {showForm && (
        <div className="mm-overlay">
          <form className="mm-form" onSubmit={saveMember}>
            <div className="mm-drawer-head">
              <h3>{editing ? "Edit member" : "Add member"}</h3>
              <button type="button" onClick={() => setShowForm(false)}><X /></button>
            </div>

            <div className="mm-form-grid">
              {[
                ["full_name", "Full name"],
                ["membership_id", "Membership ID"],
                ["matric_number", "Matric number"],
                ["email", "Email"],
                ["phone", "Phone"],
                ["department", "Department"],
                ["course_of_study", "Course of study"],
                ["nce_class", "NCE class"],
                ["academic_session", "Academic session"]
              ].map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    required={["full_name", "matric_number"].includes(key)}
                    value={form[key] || ""}
                    onChange={e => setForm(old => ({
                      ...old,
                      [key]: e.target.value
                    }))}
                  />
                </label>
              ))}
            </div>

            <div className="mm-form-actions">
              <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="mm-primary" type="submit">Save preview</button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
