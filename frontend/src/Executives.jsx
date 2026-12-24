
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Users,
  ShieldCheck,
  Search,
  RefreshCw,
  UserRound,
  UserPlus,
  X,
  CheckCircle2,
  Clock3,
  Ban,
  Eye,
  Crown,
  Building2,
  AlertCircle,
  Filter,
  CalendarDays,
  Mail,
  Phone,
  BriefcaseBusiness,
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./Executives.css";

const EXECUTIVE_POSITIONS = [
  "President",
  "Vice President (Admin)",
  "Vice President (Special)",
  "General Secretary",
  "Assistant General Secretary",
  "Treasurer 1",
  "Treasurer 2",
  "Financial Secretary 1",
  "Financial Secretary 2",
  "PRO 1",
  "PRO 2",
  "Welfare Director",
  "Sports Director",
  "Social Directress",
];

const SENATE_POSITIONS = [
  "Senate President",
  "Deputy Senate President",
  "Clerk",
  "Chief Whip",
];

const clean = (value) =>
  typeof value === "string" ? value.trim() : "";

const getPositionName = (position) =>
  clean(
    position?.position_name ||
    position?.title ||
    position?.name ||
    position?.position
  ) || "Unnamed Position";

const getCouncil = (position) => {
  const explicit =
    clean(
      position?.council ||
      position?.council_name ||
      position?.council_type ||
      position?.category
    ).toLowerCase();

  if (explicit.includes("senate")) return "senate";
  if (explicit.includes("executive")) return "executive";

  const name = getPositionName(position).toLowerCase();

  if (SENATE_POSITIONS.some((item) => item.toLowerCase() === name)) {
    return "senate";
  }

  return "executive";
};

const getFullName = (profile) => {
  if (!profile) return "Member details unavailable";

  const combined = [
    profile.first_name,
    profile.middle_name,
    profile.last_name,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    clean(profile.full_name) ||
    clean(profile.name) ||
    clean(profile.fullname) ||
    clean(combined) ||
    clean(profile.display_name) ||
    "Name not provided"
  );
};

const getInitials = (name) =>
  clean(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "NA";

const getPassport = (profile) =>
  profile?.passport_url ||
  profile?.passport_path ||
  profile?.passport ||
  profile?.photo_url ||
  profile?.avatar_url ||
  "";

const getMembershipNumber = (profile) =>
  profile?.membership_id ||
  profile?.membership_number ||
  profile?.matric_number ||
  profile?.member_id ||
  "Not available";

const formatDate = (value) => {
  if (!value) return "Not recorded";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not recorded";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const statusLabel = (status) => {
  const value = clean(status).toLowerCase();

  if (value === "active") return "Active";
  if (value === "suspended") return "Suspended";
  return "Inactive";
};

export default function Executives({ onBack }) {
  const [positions, setPositions] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [activeCouncil, setActiveCouncil] = useState("executive");
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [showAppointment, setShowAppointment] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState(null);
  const [selectedMember, setSelectedMember] = useState("");
  const [academicSession, setAcademicSession] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const [viewOfficer, setViewOfficer] = useState(null);
  const [updatingId, setUpdatingId] = useState("");

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");
    setNotice("");

    try {
      const [
        positionsResult,
        assignmentsResult,
      ] = await Promise.all([
        supabase.from("leadership_positions").select("*"),
        supabase.from("leadership_assignments").select("*"),
      ]);

      if (positionsResult.error) throw positionsResult.error;
      if (assignmentsResult.error) throw assignmentsResult.error;

      const positionRows = positionsResult.data || [];
      const assignmentRows = assignmentsResult.data || [];

      const userIds = [
        ...new Set(
          assignmentRows
            .map((item) => item.user_id)
            .filter(Boolean)
        ),
      ];

      let profileRows = [];

      if (userIds.length) {
        const profileResult = await supabase
          .from("profiles")
          .select("*")
          .in("id", userIds);

        if (profileResult.error) throw profileResult.error;
        profileRows = profileResult.data || [];
      }

      setPositions(positionRows);
      setAssignments(assignmentRows);
      setProfiles(profileRows);
    } catch (err) {
      console.error("Executive module loading error:", err);
      setError(
        err?.message ||
        "Unable to load leadership records. Check your Supabase tables and policies."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const profileMap = useMemo(() => {
    return new Map(profiles.map((profile) => [profile.id, profile]));
  }, [profiles]);

  const positionMap = useMemo(() => {
    return new Map(positions.map((position) => [position.id, position]));
  }, [positions]);

  const latestAssignments = useMemo(() => {
    const sorted = [...assignments].sort((a, b) => {
      const dateA = new Date(a.appointed_at || 0).getTime();
      const dateB = new Date(b.appointed_at || 0).getTime();
      return dateB - dateA;
    });

    const result = new Map();

    sorted.forEach((assignment) => {
      if (!result.has(assignment.position_id)) {
        result.set(assignment.position_id, assignment);
      }
    });

    return result;
  }, [assignments]);

  const enrichedPositions = useMemo(() => {
    return positions
      .map((position) => {
        const assignment = latestAssignments.get(position.id) || null;
        const profile = assignment
          ? profileMap.get(assignment.user_id)
          : null;

        return {
          position,
          assignment,
          profile,
          name: getPositionName(position),
          council: getCouncil(position),
          status: assignment?.appointment_status || "vacant",
        };
      })
      .sort((a, b) => {
        const aOrder =
          Number(a.position.display_order ?? a.position.sort_order ?? 999);
        const bOrder =
          Number(b.position.display_order ?? b.position.sort_order ?? 999);

        return aOrder - bOrder;
      });
  }, [positions, latestAssignments, profileMap]);

  const councilPositions = enrichedPositions.filter(
    (item) => item.council === activeCouncil
  );

  const filteredPositions = councilPositions.filter((item) => {
    const query = search.toLowerCase();

    const matchesSearch =
      !query ||
      item.name.toLowerCase().includes(query) ||
      getFullName(item.profile).toLowerCase().includes(query);

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "vacant" && !item.assignment) ||
      item.status?.toLowerCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const executiveCount = enrichedPositions.filter(
    (item) => item.council === "executive"
  ).length;

  const senateCount = enrichedPositions.filter(
    (item) => item.council === "senate"
  ).length;

  const activeCount = enrichedPositions.filter(
    (item) => item.status === "active"
  ).length;

  const vacantCount = enrichedPositions.filter(
    (item) => !item.assignment
  ).length;

  const suspendedCount = enrichedPositions.filter(
    (item) => item.status === "suspended"
  ).length;

  const availableMembers = profiles.filter((profile) => {
    const name = getFullName(profile).toLowerCase();
    const membership = getMembershipNumber(profile).toLowerCase();
    const query = memberSearch.toLowerCase();

    const matches =
      !query ||
      name.includes(query) ||
      membership.includes(query) ||
      clean(profile.email).toLowerCase().includes(query);

    return matches;
  });

  const openAppointment = (position) => {
    setSelectedPosition(position);
    setSelectedMember("");
    setMemberSearch("");
    setAcademicSession("");
    setShowAppointment(true);
    setNotice("");
  };

  const closeAppointment = () => {
    if (saving) return;
    setShowAppointment(false);
    setSelectedPosition(null);
  };

  const appointMember = async (event) => {
    event.preventDefault();

    if (!selectedPosition?.id || !selectedMember) {
      setError("Please select a position and a member.");
      return;
    }

    if (!academicSession.trim()) {
      setError("Please enter the academic session.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError) throw authError;
      if (!user) throw new Error("Your admin session has expired.");

      const existing = assignments.filter(
        (item) =>
          item.position_id === selectedPosition.id &&
          item.appointment_status === "active"
      );

      if (existing.some((item) => item.user_id === selectedMember)) {
        throw new Error(
          "This member is already actively assigned to this position."
        );
      }

      if (existing.length) {
        const oldIds = existing.map((item) => item.id);

        const { error: deactivateError } = await supabase
          .from("leadership_assignments")
          .update({ appointment_status: "inactive" })
          .in("id", oldIds);

        if (deactivateError) throw deactivateError;
      }

      const { error: insertError } = await supabase
        .from("leadership_assignments")
        .insert({
          user_id: selectedMember,
          position_id: selectedPosition.id,
          academic_session: academicSession.trim(),
          appointment_status: "active",
          appointed_at: new Date().toISOString(),
          appointed_by: user.id,
        });

      if (insertError) throw insertError;

      setShowAppointment(false);
      setSelectedPosition(null);
      setNotice("Leadership appointment saved successfully.");
      await loadData(true);
    } catch (err) {
      console.error("Appointment error:", err);
      setError(
        err?.message ||
        "Unable to save appointment. Check your Supabase permissions."
      );
    } finally {
      setSaving(false);
    }
  };

  const changeAppointmentStatus = async (assignment, nextStatus) => {
    if (!assignment?.id) return;

    const confirmation = window.confirm(
      `Are you sure you want to mark this appointment as ${nextStatus}?`
    );

    if (!confirmation) return;

    setUpdatingId(assignment.id);
    setError("");
    setNotice("");

    try {
      const { error: updateError } = await supabase
        .from("leadership_assignments")
        .update({ appointment_status: nextStatus })
        .eq("id", assignment.id);

      if (updateError) throw updateError;

      setNotice(`Appointment status changed to ${nextStatus}.`);
      setViewOfficer(null);
      await loadData(true);
    } catch (err) {
      console.error("Appointment status error:", err);
      setError(err?.message || "Unable to update appointment status.");
    } finally {
      setUpdatingId("");
    }
  };

  const renderOfficerCard = (item) => {
    const profile = item.profile;
    const name = getFullName(profile);
    const passport = getPassport(profile);
    const isVacant = !item.assignment;

    return (
      <article className="exec-officer-card" key={item.position.id}>
        <div className="exec-card-top">
          <span className="exec-position-number">
            {item.position.display_order ??
              item.position.sort_order ??
              "—"}
          </span>

          <span
            className={`exec-status ${
              isVacant
                ? "vacant"
                : item.status?.toLowerCase() || "inactive"
            }`}
          >
            {isVacant ? "Vacant" : statusLabel(item.status)}
          </span>
        </div>

        <div className="exec-officer-photo">
          {passport ? (
            <img
              src={passport}
              alt={name}
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <span>{isVacant ? <UserRound size={34} /> : getInitials(name)}</span>
          )}
        </div>

        <div className="exec-officer-info">
          <h3>{isVacant ? "Position Vacant" : name}</h3>
          <p className="exec-officer-position">{item.name}</p>

          {profile && (
            <p className="exec-membership-number">
              {getMembershipNumber(profile)}
            </p>
          )}

          {item.assignment?.academic_session && (
            <p className="exec-session">
              <CalendarDays size={13} />
              {item.assignment.academic_session}
            </p>
          )}
        </div>

        <div className="exec-card-actions">
          {item.assignment && (
            <button
              type="button"
              className="exec-button exec-button-light"
              onClick={() => setViewOfficer(item)}
            >
              <Eye size={15} /> View
            </button>
          )}

          <button
            type="button"
            className="exec-button exec-button-primary"
            onClick={() => openAppointment(item.position)}
          >
            <UserPlus size={15} />
            {item.assignment ? "Reassign" : "Appoint"}
          </button>
        </div>
      </article>
    );
  };

  return (
    <main className="executives-page">
      <header className="exec-page-header">
        <div className="exec-header-left">
          {onBack && (
            <button
              className="exec-back-button"
              type="button"
              onClick={onBack}
              aria-label="Go back"
            >
              <ArrowLeft size={19} />
            </button>
          )}

          <div>
            <span className="exec-eyebrow">
              NAKSS KWCOED MANAGEMENT SYSTEM
            </span>
            <h1>Leadership Management</h1>
            <p>
              Manage Executive Council and Senate Council appointments.
            </p>
          </div>
        </div>

        <button
          type="button"
          className="exec-refresh-button"
          onClick={() => loadData(true)}
          disabled={refreshing || loading}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "exec-spin" : ""}
          />
          Refresh
        </button>
      </header>

      {error && (
        <div className="exec-alert exec-alert-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button onClick={() => setError("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      {notice && (
        <div className="exec-alert exec-alert-success">
          <CheckCircle2 size={18} />
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}

      <section className="exec-summary-grid">
        <div className="exec-summary-card">
          <div className="exec-summary-icon blue">
            <Users size={21} />
          </div>
          <div>
            <span>Total Positions</span>
            <strong>{loading ? "—" : positions.length}</strong>
          </div>
        </div>

        <div className="exec-summary-card">
          <div className="exec-summary-icon green">
            <ShieldCheck size={21} />
          </div>
          <div>
            <span>Active Appointments</span>
            <strong>{loading ? "—" : activeCount}</strong>
          </div>
        </div>

        <div className="exec-summary-card">
          <div className="exec-summary-icon gold">
            <Clock3 size={21} />
          </div>
          <div>
            <span>Vacant Positions</span>
            <strong>{loading ? "—" : vacantCount}</strong>
          </div>
        </div>

        <div className="exec-summary-card">
          <div className="exec-summary-icon red">
            <Ban size={21} />
          </div>
          <div>
            <span>Suspended</span>
            <strong>{loading ? "—" : suspendedCount}</strong>
          </div>
        </div>
      </section>

      <section className="exec-management-panel">
        <div className="exec-panel-heading">
          <div>
            <span className="exec-eyebrow">LEADERSHIP STRUCTURE</span>
            <h2>Leadership Directory</h2>
            <p>
              View officeholders, check vacancies and manage appointments.
            </p>
          </div>
        </div>

        <div className="exec-council-tabs">
          <button
            type="button"
            className={activeCouncil === "executive" ? "active" : ""}
            onClick={() => setActiveCouncil("executive")}
          >
            <Crown size={17} />
            Executive Council
            <span>{executiveCount}</span>
          </button>

          <button
            type="button"
            className={activeCouncil === "senate" ? "active" : ""}
            onClick={() => setActiveCouncil("senate")}
          >
            <Building2 size={17} />
            Senate Council
            <span>{senateCount}</span>
          </button>
        </div>

        <div className="exec-toolbar">
          <div className="exec-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search by officer or position..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="exec-filter">
            <Filter size={16} />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="suspended">Suspended</option>
              <option value="vacant">Vacant</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="exec-loading">
            <RefreshCw size={25} className="exec-spin" />
            <p>Loading leadership records...</p>
          </div>
        ) : filteredPositions.length ? (
          <div className="exec-officer-grid">
            {filteredPositions.map(renderOfficerCard)}
          </div>
        ) : (
          <div className="exec-empty">
            <Users size={35} />
            <h3>No leadership records found</h3>
            <p>
              There are no matching positions. Check the selected council,
              search term or Supabase records.
            </p>
          </div>
        )}
      </section>

      <footer className="exec-page-footer">
        <span>
          Executive Council: {executiveCount} positions
        </span>
        <span>
          Senate Council: {senateCount} positions
        </span>
      </footer>

      {showAppointment && selectedPosition && (
        <div
          className="exec-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAppointment();
          }}
        >
          <section className="exec-modal" role="dialog" aria-modal="true">
            <div className="exec-modal-header">
              <div>
                <span className="exec-eyebrow">LEADERSHIP APPOINTMENT</span>
                <h2>
                  {selectedPosition
                    ? getPositionName(selectedPosition)
                    : "Appoint Officer"}
                </h2>
                <p>Select an existing member for this position.</p>
              </div>

              <button
                type="button"
                onClick={closeAppointment}
                disabled={saving}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={appointMember}>
              <label htmlFor="exec-member-search">Find member</label>
              <div className="exec-search exec-modal-search">
                <Search size={17} />
                <input
                  id="exec-member-search"
                  type="search"
                  placeholder="Search name, membership number or email"
                  value={memberSearch}
                  onChange={(event) => setMemberSearch(event.target.value)}
                />
              </div>

              <label htmlFor="exec-member-select">Select member</label>
              <select
                id="exec-member-select"
                className="exec-form-control"
                value={selectedMember}
                onChange={(event) => setSelectedMember(event.target.value)}
                required
              >
                <option value="">Choose an approved member</option>
                {availableMembers.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {getFullName(profile)} — {getMembershipNumber(profile)}
                  </option>
                ))}
              </select>

              <label htmlFor="exec-academic-session">Academic session</label>
              <input
                id="exec-academic-session"
                className="exec-form-control"
                type="text"
                placeholder="Example: 2026/2027"
                value={academicSession}
                onChange={(event) => setAcademicSession(event.target.value)}
                required
              />

              <div className="exec-form-note">
                <AlertCircle size={16} />
                Only select a member whose membership has been approved.
                The current active appointment for this position will be
                marked inactive when a replacement is saved.
              </div>

              <div className="exec-modal-actions">
                <button
                  type="button"
                  className="exec-button exec-button-light"
                  onClick={closeAppointment}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="exec-button exec-button-primary"
                  disabled={saving || !selectedMember}
                >
                  {saving ? "Saving..." : "Save Appointment"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {viewOfficer && (
        <div
          className="exec-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setViewOfficer(null);
          }}
        >
          <section className="exec-modal exec-officer-modal" role="dialog">
            <div className="exec-modal-header">
              <div>
                <span className="exec-eyebrow">OFFICER INFORMATION</span>
                <h2>Appointment Details</h2>
              </div>
              <button
                type="button"
                onClick={() => setViewOfficer(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="exec-detail-profile">
              <div className="exec-detail-avatar">
                {getPassport(viewOfficer.profile) ? (
                  <img
                    src={getPassport(viewOfficer.profile)}
                    alt={getFullName(viewOfficer.profile)}
                  />
                ) : (
                  getInitials(getFullName(viewOfficer.profile))
                )}
              </div>
              <h3>{getFullName(viewOfficer.profile)}</h3>
              <p>{viewOfficer.name}</p>
              <span
                className={`exec-status ${
                  viewOfficer.status?.toLowerCase() || "inactive"
                }`}
              >
                {statusLabel(viewOfficer.status)}
              </span>
            </div>

            <div className="exec-detail-list">
              <div>
                <span><BriefcaseBusiness size={15} /> Position</span>
                <strong>{viewOfficer.name}</strong>
              </div>
              <div>
                <span><Users size={15} /> Membership ID</span>
                <strong>
                  {getMembershipNumber(viewOfficer.profile)}
                </strong>
              </div>
              <div>
                <span><Mail size={15} /> Email</span>
                <strong>
                  {viewOfficer.profile?.email ||
                    viewOfficer.profile?.email_address ||
                    "Not available"}
                </strong>
              </div>
              <div>
                <span><Phone size={15} /> Phone</span>
                <strong>
                  {viewOfficer.profile?.phone ||
                    viewOfficer.profile?.phone_number ||
                    "Not available"}
                </strong>
              </div>
              <div>
                <span><CalendarDays size={15} /> Academic Session</span>
                <strong>
                  {viewOfficer.assignment?.academic_session ||
                    "Not recorded"}
                </strong>
              </div>
              <div>
                <span><CalendarDays size={15} /> Appointment Date</span>
                <strong>
                  {formatDate(viewOfficer.assignment?.appointed_at)}
                </strong>
              </div>
            </div>

            <div className="exec-modal-actions exec-status-actions">
              {viewOfficer.status === "active" && (
                <>
                  <button
                    type="button"
                    className="exec-button exec-button-warning"
                    disabled={updatingId === viewOfficer.assignment?.id}
                    onClick={() =>
                      changeAppointmentStatus(
                        viewOfficer.assignment,
                        "inactive"
                      )
                    }
                  >
                    Mark Inactive
                  </button>
                  <button
                    type="button"
                    className="exec-button exec-button-danger"
                    disabled={updatingId === viewOfficer.assignment?.id}
                    onClick={() =>
                      changeAppointmentStatus(
                        viewOfficer.assignment,
                        "suspended"
                      )
                    }
                  >
                    Suspend
                  </button>
                </>
              )}

              {viewOfficer.status !== "active" && (
                <button
                  type="button"
                  className="exec-button exec-button-primary"
                  disabled={updatingId === viewOfficer.assignment?.id}
                  onClick={() =>
                    changeAppointmentStatus(
                      viewOfficer.assignment,
                      "active"
                    )
                  }
                >
                  Restore Active Status
                </button>
              )}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
