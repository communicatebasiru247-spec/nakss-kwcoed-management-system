
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  ClipboardList,
  Search,
  Filter,
  Eye,
  Pencil,
  X,
  CheckCircle2,
  Clock3,
  AlertCircle,
  RefreshCw,
  UserRound,
  GraduationCap
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./MembershipModules.css";

const statusLabels = {
  pending: "Pending",
  under_review: "Under Review",
  approved: "Approved",
  rejected: "Rejected",
  requires_correction: "Requires Correction",
  active: "Active",
  suspended: "Suspended"
};

function StatusBadge({ status }) {
  return (
    <span className={`mm-status ${status || "pending"}`}>
      {statusLabels[status] || status || "Unknown"}
    </span>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <article className="mm-stat">
      <div className="mm-stat-icon">
        <Icon size={20} />
      </div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

export default function MembershipModules({ module }) {
  const applicationsMode = module === "applications";

  const [members, setMembers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [reason, setReason] = useState("");
  const [form, setForm] = useState({});
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (applicationsMode) {
        const { data, error: queryError } = await supabase
          .from("membership_applications")
          .select("*")
          .order("created_at", { ascending: false });

        if (queryError) throw queryError;
        setApplications(data || []);
      } else {
        const { data, error: queryError } = await supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false });

        if (queryError) throw queryError;
        setMembers(data || []);
      }
    } catch (err) {
      setError(err.message || "Unable to load membership records.");
    } finally {
      setLoading(false);
    }
  }, [applicationsMode]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const records = applicationsMode ? applications : members;

  const filteredRecords = useMemo(() => {
    const term = search.toLowerCase().trim();

    return records.filter((item) => {
      const matchesSearch = [
        item.full_name,
        item.matric_number,
        item.email,
        item.department,
        item.membership_id
      ].some((value) =>
        String(value || "").toLowerCase().includes(term)
      );

      const status = applicationsMode
        ? item.status
        : item.account_status;

      return (
        matchesSearch &&
        (filter === "all" || status === filter)
      );
    });
  }, [records, search, filter, applicationsMode]);

  const openDetails = (item) => {
    setSelected(item);
    setReason(item.review_reason || "");
    setEditing(false);
    setError("");
  };

  const openEdit = (item) => {
    setSelected(item);
    setForm({
      full_name: item.full_name || "",
      phone: item.phone || "",
      state_of_origin: item.state_of_origin || "",
      lga: item.lga || "",
      hometown: item.hometown || "",
      matric_number: item.matric_number || "",
      department: item.department || "",
      course_of_study: item.course_of_study || "",
      nce_class: item.nce_class || "",
      academic_session: item.academic_session || ""
    });
    setEditing(true);
    setError("");
  };

  const saveMember = async (event) => {
    event.preventDefault();

    if (!selected?.id) return;

    setSaving(true);
    setError("");

    try {
      const { error: updateError } = await supabase
        .from("profiles")
        .update(form)
        .eq("id", selected.id);

      if (updateError) throw updateError;

      setNotice("Member profile updated successfully.");
      setSelected(null);
      setEditing(false);
      await loadRecords();
    } catch (err) {
      setError(err.message || "Unable to update member profile.");
    } finally {
      setSaving(false);
    }
  };

  const reviewApplication = async (status) => {
    if (!selected?.id) return;

    if (
      ["rejected", "requires_correction"].includes(status) &&
      !reason.trim()
    ) {
      setError("Please provide a reason for this decision.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      const { data, error: rpcError } = await supabase.rpc(
        "review_membership_application",
        {
          p_application_id: selected.id,
          p_status: status,
          p_reason: reason.trim() || null
        }
      );

      if (rpcError) throw rpcError;

      if (data === false) {
        throw new Error("The database did not confirm the review.");
      }

      setNotice(
        `Application marked ${status.replaceAll("_", " ")}.`
      );

      setSelected(null);
      await loadRecords();
    } catch (err) {
      setError(err.message || "Application review failed.");
    } finally {
      setSaving(false);
    }
  };

  const countStatus = (status) =>
    applications.filter((item) => item.status === status).length;

  return (
    <section className="mm-page">
      <header className="mm-heading">
        <div>
          <span className="mm-eyebrow">
            NAKSS KWCOED MEMBERSHIP ADMINISTRATION
          </span>
          <h2>
            {applicationsMode
              ? "Membership Applications"
              : "Members Management"}
          </h2>
          <p>
            {applicationsMode
              ? "Review applications and record official decisions."
              : "View and update existing registered member profiles."}
          </p>
        </div>

        <button
          className="mm-primary"
          onClick={loadRecords}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </header>

      {error && (
        <div className="mm-alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="mm-notice">
          <CheckCircle2 size={17} />
          <span>{notice}</span>
          <button onClick={() => setNotice("")}>
            <X size={15} />
          </button>
        </div>
      )}

      <div className="mm-stats">
        {applicationsMode ? (
          <>
            <StatCard
              icon={ClipboardList}
              label="Total Applications"
              value={applications.length}
            />
            <StatCard
              icon={Clock3}
              label="Pending"
              value={countStatus("pending")}
            />
            <StatCard
              icon={Eye}
              label="Under Review"
              value={countStatus("under_review")}
            />
            <StatCard
              icon={CheckCircle2}
              label="Approved"
              value={countStatus("approved")}
            />
          </>
        ) : (
          <>
            <StatCard
              icon={Users}
              label="Total Profiles"
              value={members.length}
            />
            <StatCard
              icon={UserRound}
              label="Active Members"
              value={
                members.filter(
                  (item) => item.account_status === "active"
                ).length
              }
            />
            <StatCard
              icon={AlertCircle}
              label="Suspended"
              value={
                members.filter(
                  (item) => item.account_status === "suspended"
                ).length
              }
            />
            <StatCard
              icon={GraduationCap}
              label="Academic Sessions"
              value={
                new Set(
                  members
                    .map((item) => item.academic_session)
                    .filter(Boolean)
                ).size
              }
            />
          </>
        )}
      </div>

      <div className="mm-panel">
        <div className="mm-toolbar">
          <div>
            <h3>
              {applicationsMode
                ? "Application Register"
                : "Member Directory"}
            </h3>
            <p>{filteredRecords.length} record(s) found</p>
          </div>

          <div className="mm-controls">
            <label className="mm-search">
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search records..."
              />
            </label>

            <label className="mm-filter">
              <Filter size={15} />
              <select
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
              >
                <option value="all">All statuses</option>

                {applicationsMode ? (
                  <>
                    <option value="pending">Pending</option>
                    <option value="under_review">Under Review</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                    <option value="requires_correction">
                      Requires Correction
                    </option>
                  </>
                ) : (
                  <>
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended</option>
                    <option value="rejected">Rejected</option>
                  </>
                )}
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="mm-empty">
            <RefreshCw size={23} />
            Loading records...
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="mm-empty">
            <Users size={30} />
            <strong>No records found</strong>
            <span>
              No matching records are currently available.
            </span>
          </div>
        ) : (
          <div className="mm-table-wrap">
            <table className="mm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Matric Number</th>
                  <th>Department</th>
                  <th>NCE Class</th>
                  <th>
                    {applicationsMode
                      ? "Date Submitted"
                      : "Membership ID"}
                  </th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredRecords.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="mm-person">
                        <span>
                          {item.full_name?.charAt(0) || "?"}
                        </span>
                        <div>
                          <strong>{item.full_name}</strong>
                          <small>{item.email || "—"}</small>
                        </div>
                      </div>
                    </td>

                    <td>{item.matric_number || "—"}</td>
                    <td>{item.department || "—"}</td>
                    <td>{item.nce_class || "—"}</td>

                    <td>
                      {applicationsMode
                        ? item.created_at
                          ? new Date(
                              item.created_at
                            ).toLocaleDateString()
                          : "—"
                        : item.membership_id || "—"}
                    </td>

                    <td>
                      <StatusBadge
                        status={
                          applicationsMode
                            ? item.status
                            : item.account_status
                        }
                      />
                    </td>

                    <td>
                      <div className="mm-actions">
                        <button
                          title="View details"
                          onClick={() => openDetails(item)}
                        >
                          <Eye size={16} />
                        </button>

                        {!applicationsMode && (
                          <button
                            title="Edit profile"
                            onClick={() => openEdit(item)}
                          >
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
        <div
          className="mm-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelected(null);
            }
          }}
        >
          <section className="mm-drawer">
            <div className="mm-drawer-head">
              <div>
                <span className="mm-eyebrow">
                  {applicationsMode
                    ? "APPLICATION REVIEW"
                    : "MEMBER PROFILE"}
                </span>
                <h3>{selected.full_name}</h3>
              </div>

              <button onClick={() => setSelected(null)}>
                <X size={20} />
              </button>
            </div>

            {!editing ? (
              <>
                <div className="mm-details">
                  {[
                    ["Matric Number", selected.matric_number],
                    ["Membership ID", selected.membership_id],
                    ["Email", selected.email],
                    ["Phone", selected.phone],
                    ["Department", selected.department],
                    ["Course", selected.course_of_study],
                    ["NCE Class", selected.nce_class],
                    ["Academic Session", selected.academic_session],
                    ["State of Origin", selected.state_of_origin],
                    ["LGA", selected.lga],
                    ["Hometown", selected.hometown],
                    [
                      "Status",
                      applicationsMode
                        ? selected.status
                        : selected.account_status
                    ]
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
                        rows="4"
                        value={reason}
                        onChange={(event) =>
                          setReason(event.target.value)
                        }
                        placeholder="A reason is required for rejection or correction."
                      />
                    </label>

                    <div className="mm-review-actions">
                      <button
                        disabled={saving}
                        onClick={() =>
                          reviewApplication("under_review")
                        }
                      >
                        Under Review
                      </button>

                      <button
                        className="success"
                        disabled={saving}
                        onClick={() =>
                          reviewApplication("approved")
                        }
                      >
                        Approve
                      </button>

                      <button
                        className="warning"
                        disabled={saving}
                        onClick={() =>
                          reviewApplication("requires_correction")
                        }
                      >
                        Request Correction
                      </button>

                      <button
                        className="danger"
                        disabled={saving}
                        onClick={() =>
                          reviewApplication("rejected")
                        }
                      >
                        Reject
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    className="mm-primary mm-full"
                    onClick={() => openEdit(selected)}
                  >
                    <Pencil size={15} />
                    Edit Member Profile
                  </button>
                )}
              </>
            ) : (
              <form onSubmit={saveMember}>
                <div className="mm-form-grid">
                  {[
                    ["full_name", "Full Name"],
                    ["phone", "Phone"],
                    ["state_of_origin", "State of Origin"],
                    ["lga", "LGA"],
                    ["hometown", "Hometown"],
                    ["matric_number", "Matric Number"],
                    ["department", "Department"],
                    ["course_of_study", "Course of Study"],
                    ["nce_class", "NCE Class"],
                    ["academic_session", "Academic Session"]
                  ].map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <input
                        value={form[key] || ""}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            [key]: event.target.value
                          })
                        }
                        required={key === "full_name"}
                      />
                    </label>
                  ))}
                </div>

                <div className="mm-form-actions">
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </button>

                  <button
                    className="mm-primary"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </form>
            )}

            {error && <p className="mm-error">{error}</p>}
          </section>
        </div>
      )}
    </section>
  );
}
