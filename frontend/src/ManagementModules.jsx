
import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  X,
  ShieldCheck,
  Users,
  FileText,
  AlertCircle,
  CheckCircle2,
  Download
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./ManagementModules.css";

const TABLES = {
  announcements: "announcements",
  events: "events",
  welfare: "welfare_requests",
  academic_resources: "academic_resources",
  association_documents: "association_documents"
};

const BUCKETS = {
  academic_resources: "academic-resources",
  association_documents: "association-documents"
};

const TITLES = {
  executive: "Executive Council",
  senate: "Senate Council",
  permissions: "Permissions Management",
  announcements: "News & Announcements",
  events: "Events Management",
  welfare: "Welfare Management",
  academic_resources: "Academic Resources",
  association_documents: "Association Documents",
  reports: "Reports & Analytics",
  audit: "Audit Logs",
  settings: "System Settings"
};

const MODULE_PERMISSION_NAMES = [
  "members",
  "applications",
  "executive",
  "senate",
  "announcements",
  "events",
  "welfare",
  "academic_resources",
  "association_documents",
  "reports"
];

const pretty = (value) =>
  String(value || "—").replaceAll("_", " ");

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-NG") : "—";

function Field({ label, children }) {
  return (
    <label className="mg-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

function Status({ value }) {
  return (
    <span className={`mg-status ${value || ""}`}>
      {pretty(value)}
    </span>
  );
}

export default function ManagementModules({ module, accessMode = "admin", permission = null }) {
  const [rows, setRows] = useState([]);
  const [members, setMembers] = useState([]);
  const [positions, setPositions] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [permissions, setPermissions] = useState([]);
  const [report, setReport] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const isLeadership = accessMode === "leadership";
  const can = action => !isLeadership || permission?.[`can_${action}`] === true;

  const assertPermission = useCallback(async action => {
    if (!isLeadership) return;

    const { data, error: permissionError } = await supabase.rpc(
      "has_module_permission",
      { p_module: module, p_action: action }
    );

    if (permissionError) throw permissionError;
    if (data !== true) {
      throw new Error(`Your assigned permission does not allow ${action} in this module.`);
    }
  }, [isLeadership, module]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await assertPermission("read");

      if (isLeadership && module === "reports") {
        throw new Error("Reports require a separately authorized reporting workflow. Please contact the administrator.");
      }

      if (module === "executive" || module === "senate") {
        const council = module;

        const [positionResult, assignmentResult, memberResult] =
          await Promise.all([
            supabase
              .from("leadership_positions")
              .select("*")
              .eq("council", council)
              .eq("is_active", true)
              .order("display_order"),

            supabase
              .from("leadership_assignments")
              .select(
                "id,user_id,position_id,academic_session,appointment_status,profiles(full_name,email,matric_number)"
              )
              .eq("appointment_status", "active"),

            supabase
              .from("profiles")
              .select("id,full_name,email,matric_number")
              .eq("account_status", "active")
              .order("full_name")
          ]);

        for (const result of [
          positionResult,
          assignmentResult,
          memberResult
        ]) {
          if (result.error) throw result.error;
        }

        setPositions(positionResult.data || []);
        setAssignments(assignmentResult.data || []);
        setMembers(memberResult.data || []);
      } else if (module === "permissions") {
        const [assignmentResult, memberResult, permissionResult] =
          await Promise.all([
            supabase
              .from("leadership_assignments")
              .select(
                "user_id,profiles(full_name,email),leadership_positions(position_name,council)"
              )
              .eq("appointment_status", "active"),

            supabase
              .from("profiles")
              .select("id,full_name,email")
              .eq("account_status", "active")
              .order("full_name"),

            supabase
              .from("executive_permissions")
              .select("*")
              .order("module_name")
          ]);

        for (const result of [
          assignmentResult,
          memberResult,
          permissionResult
        ]) {
          if (result.error) throw result.error;
        }

        setAssignments(assignmentResult.data || []);
        setMembers(memberResult.data || []);
        setPermissions(permissionResult.data || []);
      } else if (module === "reports") {
        const tables = [
          "profiles",
          "membership_applications",
          "leadership_assignments",
          "welfare_requests",
          "announcements",
          "events",
          "academic_resources",
          "association_documents"
        ];

        const results = await Promise.all(
          tables.map((table) =>
            supabase
              .from(table)
              .select("id", { count: "exact", head: true })
          )
        );

        const failed = results.find((result) => result.error);
        if (failed) throw failed.error;

        const counts = {};

        tables.forEach((table, index) => {
          counts[table] = results[index].count || 0;
        });

        setReport(counts);
      } else {
        const table =
          TABLES[module] ||
          (module === "audit" ? "audit_logs" : null);

        if (table) {
          let query = supabase
            .from(table)
            .select("*")
            .order("created_at", { ascending: false });

          if (module === "audit") {
            query = query.limit(300);
          }

          const { data, error: queryError } = await query;

          if (queryError) throw queryError;

          setRows(data || []);
        }

        if (module === "welfare") {
          const { data, error: memberError } = await supabase
            .from("profiles")
            .select("id,full_name,membership_id");

          if (memberError) throw memberError;

          setMembers(data || []);
        }
      }
    } catch (err) {
      setError(err.message || "Unable to load module records.");
    } finally {
      setLoading(false);
    }
  }, [module, isLeadership, assertPermission]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredRows = rows.filter((row) =>
    JSON.stringify(row)
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const createForm = () => {
    const defaults = {
      announcements: {
        title: "",
        content: "",
        category: "general",
        is_published: false
      },
      events: {
        title: "",
        description: "",
        venue: "",
        event_date: "",
        event_end_date: "",
        status: "upcoming"
      },
      academic_resources: {
        title: "",
        description: "",
        resource_type: "general",
        course_of_study: "",
        nce_class: "",
        is_published: false
      },
      association_documents: {
        title: "",
        description: "",
        document_category: "general",
        is_public: false
      }
    };

    setForm({
      id: null,
      ...(defaults[module] || {})
    });
    setFile(null);
    setError("");
  };

  const editRecord = (row) => {
    setForm({ ...row });
    setFile(null);
    setError("");
  };

  const saveRecord = async (event) => {
    event.preventDefault();

    if (!form) return;

    setSaving(true);
    setError("");

    try {
      await assertPermission(form.id ? "update" : "create");

      const userResult = await supabase.auth.getUser();
      const userId = userResult.data.user?.id;

      const payload = { ...form };

      delete payload.id;
      delete payload.created_at;
      delete payload.updated_at;
      delete payload.created_by;
      delete payload.uploaded_by;
      delete payload.reviewed_by;
      delete payload.reviewed_at;
      delete payload.user_id;

      if (module === "announcements") {
        payload.created_by = userId;

        if (payload.is_published && !payload.published_at) {
          payload.published_at = new Date().toISOString();
        }
      }

      if (module === "events") {
        payload.created_by = userId;
      }

      const bucket = BUCKETS[module];

      if (bucket && file) {
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(
            "This file exceeds the current 5 MB storage limit."
          );
        }

        const safeName = file.name.replace(
          /[^a-zA-Z0-9._-]/g,
          "_"
        );

        const path = `${Date.now()}-${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .upload(path, file, { upsert: false });

        if (uploadError) throw uploadError;

        payload.file_name = file.name;
        payload.file_path = path;
        payload.file_url = null;
        payload.uploaded_by = userId;
      }

      const table = TABLES[module];

      const result = form.id
        ? await supabase
            .from(table)
            .update(payload)
            .eq("id", form.id)
        : await supabase.from(table).insert(payload);

      if (result.error) throw result.error;

      setNotice(
        form.id
          ? "Record updated successfully."
          : "Record created successfully."
      );

      setForm(null);
      setFile(null);
      await load();
    } catch (err) {
      setError(err.message || "Unable to save record.");
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (row) => {
    if (!window.confirm("Are you sure you want to delete this record?")) {
      return;
    }

    setSaving(true);
    setError("");

    try {
      await assertPermission("delete");

      const table = TABLES[module];

      const { error: deleteError } = await supabase
        .from(table)
        .delete()
        .eq("id", row.id);

      if (deleteError) throw deleteError;

      if (BUCKETS[module] && row.file_path) {
        const { error: storageError } = await supabase.storage
          .from(BUCKETS[module])
          .remove([row.file_path]);

        if (storageError) {
          setNotice(
            "Database record deleted, but its stored file could not be removed."
          );
        } else {
          setNotice("Record and stored file deleted.");
        }
      } else {
        setNotice("Record deleted successfully.");
      }

      await load();
    } catch (err) {
      setError(err.message || "Unable to delete record.");
    } finally {
      setSaving(false);
    }
  };

  const appointMember = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");

    try {
      const data = new FormData(event.currentTarget);
      const user = (await supabase.auth.getUser()).data.user;

      const { error: insertError } = await supabase
        .from("leadership_assignments")
        .insert({
          user_id: data.get("user_id"),
          position_id: data.get("position_id"),
          academic_session: data.get("academic_session"),
          appointment_status: "active",
          appointed_by: user?.id
        });

      if (insertError) throw insertError;

      setNotice("Leadership appointment saved.");
      await load();
    } catch (err) {
      setError(err.message || "Unable to create appointment.");
    } finally {
      setSaving(false);
    }
  };

  const updateAppointment = async (assignmentId, status) => {
    setSaving(true);
    setError("");

    try {
      const { error: updateError } = await supabase
        .from("leadership_assignments")
        .update({ appointment_status: status })
        .eq("id", assignmentId);

      if (updateError) throw updateError;

      setNotice("Appointment status updated.");
      await load();
    } catch (err) {
      setError(err.message || "Unable to update appointment.");
    } finally {
      setSaving(false);
    }
  };

  const savePermission = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");

    try {
      const data = new FormData(event.currentTarget);

      const permission = {
        user_id: data.get("user_id"),
        module_name: data.get("module_name"),
        can_read: data.has("can_read"),
        can_create: data.has("can_create"),
        can_update: data.has("can_update"),
        can_delete: data.has("can_delete")
      };

      if (!permission.user_id) {
        throw new Error("Select an assigned officer.");
      }

      const { error: permissionError } = await supabase
        .from("executive_permissions")
        .upsert(permission, {
          onConflict: "user_id,module_name"
        });

      if (permissionError) throw permissionError;

      setNotice("Officer permissions saved.");
      await load();
    } catch (err) {
      setError(err.message || "Unable to save permissions.");
    } finally {
      setSaving(false);
    }
  };

  const reviewWelfare = async (event) => {
    event.preventDefault();

    setSaving(true);
    setError("");

    try {
      await assertPermission("update");

      const user = (await supabase.auth.getUser()).data.user;

      const { error: updateError } = await supabase
        .from("welfare_requests")
        .update({
          status: form.status,
          response: form.response || null,
          reviewed_by: user?.id,
          reviewed_at: new Date().toISOString()
        })
        .eq("id", form.id);

      if (updateError) throw updateError;

      setForm(null);
      setNotice("Welfare request reviewed successfully.");
      await load();
    } catch (err) {
      setError(err.message || "Unable to review welfare request.");
    } finally {
      setSaving(false);
    }
  };

  const exportReport = () => {
    const csv = [
      "Database Table,Record Count",
      ...Object.entries(report).map(
        ([key, value]) => `${key},${value}`
      )
    ].join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "nakss-kwcoed-report.csv";
    link.click();

    URL.revokeObjectURL(url);
  };

  const heading = TITLES[module] || "Management";

  return (
    <section className="mg-page">
      <header className="mg-heading">
        <div>
          <span className="mg-eyebrow">
            {isLeadership ? "NAKSS KWCOED LEADERSHIP" : "NAKSS KWCOED ADMINISTRATION"}
          </span>
          <h2>{heading}</h2>
          <p>
            Manage official association information and records.
          </p>
        </div>

        <button
          className="mg-secondary"
          onClick={load}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </header>

      {error && (
        <div className="mg-alert">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {notice && (
        <div className="mg-notice">
          <CheckCircle2 size={16} />
          {notice}
          <button onClick={() => setNotice("")}>
            <X size={14} />
          </button>
        </div>
      )}

      {loading && (
        <div className="mg-panel mg-empty">
          <RefreshCw size={22} />
          Loading records...
        </div>
      )}

      {!loading &&
        (module === "executive" || module === "senate") && (
          <>
            {!isLeadership && <div className="mg-panel">
              <h3>Make a leadership appointment</h3>
              <p className="mg-muted">
                Only existing active member profiles can be appointed.
              </p>

              <form
                className="mg-form"
                onSubmit={appointMember}
              >
                <Field label="Active member">
                  <select name="user_id" required>
                    <option value="">Select member</option>
                    {members.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.full_name} —{" "}
                        {member.matric_number || member.email}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Position">
                  <select name="position_id" required>
                    <option value="">Select position</option>
                    {positions.map((position) => (
                      <option
                        key={position.id}
                        value={position.id}
                      >
                        {position.position_name}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Academic session">
                  <input
                    name="academic_session"
                    defaultValue="2026/2027"
                    required
                  />
                </Field>

                <button
                  className="mg-primary"
                  disabled={saving || !members.length || !positions.length}
                >
                  Appoint Member
                </button>
              </form>

              {!members.length && (
                <p className="mg-muted">
                  No active member profiles are currently available.
                </p>
              )}
            </div>}

            <div className="mg-panel">
              <h3>Configured positions and appointments</h3>

              <div className="mg-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Position</th>
                      <th>Officer</th>
                      <th>Session</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {positions.map((position) => {
                      const appointment = assignments.find(
                        (item) =>
                          item.position_id === position.id
                      );

                      return (
                        <tr key={position.id}>
                          <td>{position.position_name}</td>
                          <td>
                            {appointment?.profiles?.full_name ||
                              "Vacant"}
                          </td>
                          <td>
                            {appointment?.academic_session || "—"}
                          </td>
                          <td>
                            <Status
                              value={
                                appointment?.appointment_status ||
                                "vacant"
                              }
                            />
                          </td>
                          <td>
                            {!isLeadership && appointment && (
                              <button
                                className="mg-small-button"
                                disabled={saving}
                                onClick={() =>
                                  updateAppointment(
                                    appointment.id,
                                    "inactive"
                                  )
                                }
                              >
                                End appointment
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

      {!isLeadership && !loading && module === "permissions" && (
        <>
          <div className="mg-panel">
            <h3>Assign module permissions</h3>
            <p className="mg-muted">
              Select an officer who already has an active leadership appointment.
            </p>

            <form
              className="mg-form"
              onSubmit={savePermission}
            >
              <Field label="Assigned officer">
                <select name="user_id" required>
                  <option value="">Select officer</option>
                  {assignments.map((item) => (
                    <option
                      key={`${item.user_id}-${item.leadership_positions?.council}`}
                      value={item.user_id}
                    >
                      {item.profiles?.full_name || item.user_id}
                      {" — "}
                      {item.leadership_positions?.position_name || ""}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Module">
                <select name="module_name">
                  {MODULE_PERMISSION_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {pretty(name)}
                    </option>
                  ))}
                </select>
              </Field>

              <div className="mg-checks">
                {[
                  "can_read",
                  "can_create",
                  "can_update",
                  "can_delete"
                ].map((name) => (
                  <label key={name}>
                    <input type="checkbox" name={name} />
                    {pretty(name)}
                  </label>
                ))}
              </div>

              <button
                className="mg-primary"
                disabled={saving || !assignments.length}
              >
                Save Permissions
              </button>
            </form>
          </div>

          <div className="mg-panel">
            <h3>Existing permissions</h3>

            <div className="mg-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>User ID</th>
                    <th>Module</th>
                    <th>Read</th>
                    <th>Create</th>
                    <th>Update</th>
                    <th>Delete</th>
                  </tr>
                </thead>

                <tbody>
                  {permissions.map((permission) => (
                    <tr key={permission.id}>
                      <td>{permission.user_id}</td>
                      <td>{pretty(permission.module_name)}</td>
                      <td>{permission.can_read ? "Yes" : "No"}</td>
                      <td>{permission.can_create ? "Yes" : "No"}</td>
                      <td>{permission.can_update ? "Yes" : "No"}</td>
                      <td>{permission.can_delete ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!loading &&
        ["announcements", "events", "welfare", "academic_resources", "association_documents", "audit"].includes(module) && (
          <div className="mg-panel">
            <div className="mg-toolbar">
              <div>
                <h3>{heading} Register</h3>
                <p>{filteredRows.length} record(s)</p>
              </div>

              <div className="mg-tools">
                <input
                  placeholder="Search records..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />

                {module !== "audit" && module !== "welfare" && can("create") && (
                  <button
                    className="mg-primary"
                    onClick={createForm}
                  >
                    <Plus size={15} />
                    Add New
                  </button>
                )}
              </div>
            </div>

            <div className="mg-table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Record</th>
                    <th>Category / Details</th>
                    <th>Status / Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredRows.map((row) => (
                    <tr key={row.id}>
                      <td>
                        <strong>
                          {row.title || row.subject || row.action}
                        </strong>
                        <small>
                          {row.description || row.content || ""}
                        </small>
                      </td>

                      <td>
                        {pretty(
                          row.category ||
                            row.document_category ||
                            row.resource_type ||
                            row.module_name
                        )}
                        {row.file_name && (
                          <small>{row.file_name}</small>
                        )}
                      </td>

                      <td>
                        {module === "audit"
                          ? formatDate(row.created_at)
                          : row.status || formatDate(row.created_at)}
                      </td>

                      <td>
                        {module === "audit" ? (
                          "Read only"
                        ) : module === "welfare" ? (
                          can("update") ? <button
                            className="mg-small-button"
                            onClick={() => setForm({ ...row })}
                          >
                            <Pencil size={14} />
                            Review
                          </button> : "Read only"
                        ) : (
                          <>
                            {can("update") && <button
                              className="mg-icon"
                              onClick={() => editRecord(row)}
                            >
                              <Pencil size={14} />
                            </button>}

                            {can("delete") && <button
                              className="mg-icon danger"
                              onClick={() => deleteRecord(row)}
                            >
                              <Trash2 size={14} />
                            </button>}
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!filteredRows.length && (
                <div className="mg-empty">
                  No records are available.
                </div>
              )}
            </div>
          </div>
        )}

      {!loading && module === "welfare" && form && (
        <div className="mg-modal">
          <form
            className="mg-dialog"
            onSubmit={reviewWelfare}
          >
            <div className="mg-dialog-head">
              <h3>Review Welfare Request</h3>
              <button
                type="button"
                className="mg-icon"
                onClick={() => setForm(null)}
              >
                <X size={17} />
              </button>
            </div>

            <p>
              <strong>{form.subject}</strong>
            </p>
            <p>{form.description}</p>

            <Field label="Decision">
              <select
                value={form.status || "under_review"}
                onChange={(event) =>
                  setForm({
                    ...form,
                    status: event.target.value
                  })
                }
              >
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="resolved">Resolved</option>
                <option value="rejected">Rejected</option>
              </select>
            </Field>

            <Field label="Response to member">
              <textarea
                rows="4"
                value={form.response || ""}
                onChange={(event) =>
                  setForm({
                    ...form,
                    response: event.target.value
                  })
                }
              />
            </Field>

            <button
              className="mg-primary"
              disabled={saving}
            >
              Save Review
            </button>
          </form>
        </div>
      )}

      {!loading &&
        ["announcements", "events", "academic_resources", "association_documents"].includes(module) &&
        form && (
          <div className="mg-modal">
            <form className="mg-dialog" onSubmit={saveRecord}>
              <div className="mg-dialog-head">
                <h3>
                  {form.id ? "Edit" : "Create"} {heading}
                </h3>

                <button
                  type="button"
                  className="mg-icon"
                  onClick={() => setForm(null)}
                >
                  <X size={17} />
                </button>
              </div>

              <Field label="Title">
                <input
                  required
                  value={form.title || ""}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      title: event.target.value
                    })
                  }
                />
              </Field>

              <Field
                label={
                  module === "announcements"
                    ? "Announcement content"
                    : "Description"
                }
              >
                <textarea
                  rows="5"
                  value={
                    module === "announcements"
                      ? form.content || ""
                      : form.description || ""
                  }
                  onChange={(event) =>
                    setForm({
                      ...form,
                      [module === "announcements"
                        ? "content"
                        : "description"]: event.target.value
                    })
                  }
                />
              </Field>

              {module === "announcements" && (
                <>
                  <Field label="Category">
                    <input
                      value={form.category || "general"}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          category: event.target.value
                        })
                      }
                    />
                  </Field>

                  <Field label="Publish announcement">
                    <input
                      type="checkbox"
                      checked={!!form.is_published}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          is_published: event.target.checked
                        })
                      }
                    />
                  </Field>
                </>
              )}

              {module === "events" && (
                <>
                  <Field label="Venue">
                    <input
                      value={form.venue || ""}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          venue: event.target.value
                        })
                      }
                    />
                  </Field>

                  <Field label="Event date">
                    <input
                      type="datetime-local"
                      value={
                        form.event_date
                          ? form.event_date.slice(0, 16)
                          : ""
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          event_date: event.target.value
                            ? new Date(
                                event.target.value
                              ).toISOString()
                            : null
                        })
                      }
                    />
                  </Field>

                  <Field label="Event end date">
                    <input
                      type="datetime-local"
                      value={
                        form.event_end_date
                          ? form.event_end_date.slice(0, 16)
                          : ""
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          event_end_date: event.target.value
                            ? new Date(
                                event.target.value
                              ).toISOString()
                            : null
                        })
                      }
                    />
                  </Field>

                  <Field label="Event status">
                    <select
                      value={form.status || "upcoming"}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          status: event.target.value
                        })
                      }
                    >
                      <option value="upcoming">Upcoming</option>
                      <option value="ongoing">Ongoing</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </Field>
                </>
              )}

              {["academic_resources", "association_documents"].includes(module) && (
                <>
                  <Field label="Category">
                    <input
                      value={
                        form.resource_type ||
                        form.document_category ||
                        "general"
                      }
                      onChange={(event) =>
                        setForm({
                          ...form,
                          [module === "academic_resources"
                            ? "resource_type"
                            : "document_category"]: event.target.value
                        })
                      }
                    />
                  </Field>

                  {module === "academic_resources" && (
                    <>
                      <Field label="Course of study">
                        <input
                          value={form.course_of_study || ""}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              course_of_study: event.target.value
                            })
                          }
                        />
                      </Field>

                      <Field label="NCE class">
                        <input
                          value={form.nce_class || ""}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              nce_class: event.target.value
                            })
                          }
                        />
                      </Field>

                      <Field label="Publish resource">
                        <input
                          type="checkbox"
                          checked={!!form.is_published}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              is_published: event.target.checked
                            })
                          }
                        />
                      </Field>
                    </>
                  )}

                  {module === "association_documents" && (
                    <Field label="Publicly accessible">
                      <input
                        type="checkbox"
                        checked={!!form.is_public}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            is_public: event.target.checked
                          })
                        }
                      />
                    </Field>
                  )}

                  <Field label="Upload file (maximum 5 MB)">
                    <input
                      type="file"
                      onChange={(event) =>
                        setFile(event.target.files?.[0] || null)
                      }
                    />
                  </Field>
                </>
              )}

              <div className="mg-dialog-actions">
                <button
                  type="button"
                  className="mg-secondary"
                  onClick={() => setForm(null)}
                >
                  Cancel
                </button>

                <button
                  className="mg-primary"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        )}

      {!loading && module === "reports" && (
        <div className="mg-panel">
          <div className="mg-toolbar">
            <div>
              <h3>Live System Summary</h3>
              <p>Counts retrieved directly from Supabase.</p>
            </div>

            <button
              className="mg-primary"
              onClick={exportReport}
            >
              <Download size={15} />
              Export CSV
            </button>
          </div>

          <div className="mg-report-grid">
            {Object.entries(report).map(([key, value]) => (
              <article key={key}>
                <span>{pretty(key)}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </div>
        </div>
      )}

      {!loading && module === "settings" && (
        <div className="mg-panel">
          <div className="mg-setting">
            <ShieldCheck size={25} />
            <div>
              <strong>Administrator Access</strong>
              <p>
                Administrator access is checked through the authenticated
                Supabase role function.
              </p>
            </div>
          </div>

          <div className="mg-setting">
            <Users size={25} />
            <div>
              <strong>Leadership Structure</strong>
              <p>
                The database contains 18 configured positions: 14
                Executive Council positions and 4 Senate Council positions.
              </p>
            </div>
          </div>

          <div className="mg-setting">
            <FileText size={25} />
            <div>
              <strong>Document Storage</strong>
              <p>
                Academic resources and association documents use their
                dedicated Supabase Storage buckets.
              </p>
            </div>
          </div>

          <div className="mg-setting">
            <ShieldCheck size={25} />
            <div>
              <strong>Payment Features</strong>
              <p>
                Payment gateways, dues, wallets and payment processing
                are not included in this system.
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
