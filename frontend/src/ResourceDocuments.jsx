
import { useCallback, useEffect, useState } from "react";
import {
  Upload, Plus, Search, Download, Pencil, Trash2, X,
  FileText, RefreshCw, Eye, EyeOff, AlertCircle, CheckCircle2
} from "lucide-react";
import { supabase } from "./lib/supabase";
import "./ResourceDocuments.css";

const CONFIG = {
  resources: {
    table: "academic_resources",
    bucket: "academic-resources",
    category: "resource_type",
    visibility: "is_published",
    categories: ["general", "lecture_note", "past_question", "textbook", "assignment", "other"]
  },
  documents: {
    table: "association_documents",
    bucket: "association-documents",
    category: "document_category",
    visibility: "is_public",
    categories: ["general", "constitution", "minutes", "circular", "report", "policy", "other"]
  }
};

const MAX_SIZE = 5 * 1024 * 1024;

const emptyForm = {
  title: "",
  description: "",
  category: "general",
  course_of_study: "",
  nce_class: "",
  visible: false
};

export default function ResourceDocuments({ type }) {
  const config = CONFIG[type];

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState(null);

  const loadRecords = useCallback(async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from(config.table)
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      setMessage({ type: "error", text: error.message });
    } else {
      setRecords(data || []);
    }

    setLoading(false);
  }, [config.table]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const notify = (type, text) => setMessage({ type, text });

  const openNew = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setFile(null);
    setMessage(null);
    setShowForm(true);
  };

  const openEdit = (record) => {
    setEditingId(record.id);
    setForm({
      title: record.title || "",
      description: record.description || "",
      category: record[config.category] || "general",
      course_of_study: record.course_of_study || "",
      nce_class: record.nce_class || "",
      visible: Boolean(record[config.visibility])
    });
    setFile(null);
    setMessage(null);
    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setEditingId(null);
    setFile(null);
  };

  const selectFile = (event) => {
    const selected = event.target.files?.[0];

    if (!selected) {
      setFile(null);
      return;
    }

    if (selected.size > MAX_SIZE) {
      notify("error", "The selected file exceeds the 5 MB limit.");
      event.target.value = "";
      setFile(null);
      return;
    }

    const allowed = /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|jpg|jpeg|png)$/i;

    if (!allowed.test(selected.name)) {
      notify("error", "Choose a PDF, Word, Excel, PowerPoint, JPG or PNG file.");
      event.target.value = "";
      setFile(null);
      return;
    }

    setMessage(null);
    setFile(selected);
  };

  const saveRecord = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      notify("error", "Please enter a title.");
      return;
    }

    if (!editingId && !file) {
      notify("error", "Please select a file.");
      return;
    }

    setSaving(true);
    setMessage(null);

    let uploadedPath = null;

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      const user = authData.user;

      if (!user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      let fileDetails = {};

      if (file) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        uploadedPath = `${user.id}/${Date.now()}_${safeName}`;

        const { error: uploadError } = await supabase.storage
          .from(config.bucket)
          .upload(uploadedPath, file, {
            cacheControl: "3600",
            contentType: file.type || undefined,
            upsert: false
          });

        if (uploadError) throw uploadError;

        fileDetails = {
          file_name: file.name,
          file_path: uploadedPath,
          file_url: null
        };
      }

      const payload = {
        title: form.title.trim(),
        description: form.description.trim() || null,
        [config.category]: form.category,
        [config.visibility]: form.visible,
        ...(type === "resources" ? {
          course_of_study: form.course_of_study.trim() || null,
          nce_class: form.nce_class.trim() || null
        } : {}),
        ...fileDetails
      };

      const result = editingId
        ? await supabase
            .from(config.table)
            .update(payload)
            .eq("id", editingId)
            .select("id")
            .single()
        : await supabase
            .from(config.table)
            .insert({
              ...payload,
              uploaded_by: user.id
            })
            .select("id")
            .single();

      if (result.error) throw result.error;

      // Remove the previous file only after the database update succeeds.
      if (editingId && file) {
        const previous = records.find((item) => item.id === editingId);

        if (previous?.file_path) {
          const { error } = await supabase.storage
            .from(config.bucket)
            .remove([previous.file_path]);

          if (error) {
            console.warn("Previous file cleanup failed:", error);
          }
        }
      }

      setShowForm(false);
      setEditingId(null);
      setFile(null);

      await loadRecords();

      notify(
        "success",
        editingId ? "Record updated successfully." : "File uploaded successfully."
      );

    } catch (error) {
      if (uploadedPath) {
        await supabase.storage
          .from(config.bucket)
          .remove([uploadedPath]);
      }

      console.error("File management error:", error);
      notify("error", error.message || "Unable to save this record.");
    } finally {
      setSaving(false);
    }
  };

  const downloadFile = async (record) => {
    if (!record.file_path) {
      notify("error", "No file path is attached to this record.");
      return;
    }

    const { data, error } = await supabase.storage
      .from(config.bucket)
      .createSignedUrl(record.file_path, 120, {
        download: record.file_name || true
      });

    if (error || !data?.signedUrl) {
      notify("error", error?.message || "Unable to download this file.");
      return;
    }

    window.open(data.signedUrl, "_blank", "noopener,noreferrer");
  };

  const deleteRecord = async (record) => {
    const confirmed = window.confirm(
      `Delete "${record.title}" and its uploaded file?`
    );

    if (!confirmed) return;

    const { error } = await supabase
      .from(config.table)
      .delete()
      .eq("id", record.id);

    if (error) {
      notify("error", error.message);
      return;
    }

    if (record.file_path) {
      const { error: storageError } = await supabase.storage
        .from(config.bucket)
        .remove([record.file_path]);

      if (storageError) {
        console.error(storageError);
        await loadRecords();
        notify(
          "error",
          "The record was deleted, but the stored file could not be removed."
        );
        return;
      }
    }

    await loadRecords();
    notify("success", "Record and uploaded file deleted.");
  };

  const filtered = records.filter((record) =>
    [
      record.title,
      record.description,
      record.file_name,
      record[config.category]
    ].some((value) =>
      String(value || "").toLowerCase().includes(search.toLowerCase())
    )
  );

  const visibleCount = records.filter(
    (record) => record[config.visibility]
  ).length;

  return (
    <section className="rd-module">

      <div className="rd-heading">
        <div>
          <span className="rd-eyebrow">CONTENT MANAGEMENT</span>
          <h2>
            {type === "resources"
              ? "Academic Resources"
              : "Association Documents"}
          </h2>
          <p>
            {type === "resources"
              ? "Manage learning materials and academic support."
              : "Manage official association records and documents."}
          </p>
        </div>

        <button className="rd-primary" onClick={openNew}>
          <Plus size={17} /> Add New
        </button>
      </div>

      <div className="rd-summary">
        <div>
          <span>Total records</span>
          <strong>{records.length}</strong>
        </div>
        <div>
          <span>{type === "resources" ? "Published" : "Public"}</span>
          <strong>{visibleCount}</strong>
        </div>
        <div>
          <span>Private / Draft</span>
          <strong>{records.length - visibleCount}</strong>
        </div>
      </div>

      {message && (
        <div className={`rd-message ${message.type}`}>
          {message.type === "success"
            ? <CheckCircle2 size={18} />
            : <AlertCircle size={18} />}
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)}>
            <X size={16} />
          </button>
        </div>
      )}

      {showForm && (
        <form className="rd-form" onSubmit={saveRecord}>
          <div className="rd-form-heading">
            <div>
              <h3>{editingId ? "Edit record" : "Add new record"}</h3>
              <p>Maximum upload size: 5 MB.</p>
            </div>
            <button type="button" onClick={closeForm}>
              <X size={18} />
            </button>
          </div>

          <label>
            Title *
            <input
              required
              maxLength={150}
              value={form.title}
              onChange={(e) =>
                setForm({ ...form, title: e.target.value })
              }
              placeholder="Enter title"
            />
          </label>

          <label>
            Description
            <textarea
              rows={3}
              maxLength={1000}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              placeholder="Describe this file"
            />
          </label>

          <label>
            Category
            <select
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value })
              }
            >
              {config.categories.map((category) => (
                <option key={category} value={category}>
                  {category.replaceAll("_", " ")}
                </option>
              ))}
            </select>
          </label>

          {type === "resources" && (
            <div className="rd-form-grid">
              <label>
                Course of study
                <input
                  value={form.course_of_study}
                  onChange={(e) =>
                    setForm({ ...form, course_of_study: e.target.value })
                  }
                  placeholder="Optional"
                />
              </label>

              <label>
                NCE class
                <input
                  value={form.nce_class}
                  onChange={(e) =>
                    setForm({ ...form, nce_class: e.target.value })
                  }
                  placeholder="Optional"
                />
              </label>
            </div>
          )}

          <label>
            {editingId ? "Replace file (optional)" : "Choose file *"}
            <input
              type="file"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
              required={!editingId}
              onChange={selectFile}
            />
            <small>
              PDF, Word, Excel, PowerPoint, JPG or PNG. Maximum 5 MB.
            </small>
          </label>

          {file && (
            <p className="rd-file-selected">
              Selected: {file.name} ({(file.size / 1024 / 1024).toFixed(2)} MB)
            </p>
          )}

          <label className="rd-toggle">
            <input
              type="checkbox"
              checked={form.visible}
              onChange={(e) =>
                setForm({ ...form, visible: e.target.checked })
              }
            />
            <span>
              {type === "resources" ? "Publish this resource" : "Make document public"}
            </span>
          </label>

          <div className="rd-form-actions">
            <button
              type="button"
              className="rd-secondary"
              onClick={closeForm}
              disabled={saving}
            >
              Cancel
            </button>

            <button className="rd-primary" type="submit" disabled={saving}>
              {saving
                ? <><RefreshCw size={16} className="rd-spin" /> Saving...</>
                : <><Upload size={16} /> {editingId ? "Save changes" : "Upload file"}</>}
            </button>
          </div>
        </form>
      )}

      <div className="rd-list">
        <div className="rd-list-heading">
          <div>
            <h3>Uploaded records</h3>
            <p>Files are stored in the private Supabase bucket.</p>
          </div>

          <div className="rd-search">
            <Search size={16} />
            <input
              placeholder="Search records..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="rd-empty">
            <RefreshCw className="rd-spin" size={22} />
            Loading records...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rd-empty">
            <FileText size={28} />
            <strong>No records found</strong>
            <span>Uploaded files will appear here.</span>
          </div>
        ) : (
          <div className="rd-table-wrap">
            <table className="rd-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Category</th>
                  {type === "resources" && <th>Class / Course</th>}
                  <th>Visibility</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <div className="rd-file">
                        <FileText size={19} />
                        <span>
                          <strong>{record.title}</strong>
                          <small>{record.file_name || "No filename"}</small>
                        </span>
                      </div>
                    </td>

                    <td>
                      {String(record[config.category] || "general")
                        .replaceAll("_", " ")}
                    </td>

                    {type === "resources" && (
                      <td>
                        {[record.nce_class, record.course_of_study]
                          .filter(Boolean).join(" · ") || "All members"}
                      </td>
                    )}

                    <td>
                      <span className={`rd-status ${record[config.visibility] ? "public" : "private"}`}>
                        {record[config.visibility]
                          ? <><Eye size={13} /> {type === "resources" ? "Published" : "Public"}</>
                          : <><EyeOff size={13} /> Private</>}
                      </span>
                    </td>

                    <td>
                      {record.created_at
                        ? new Date(record.created_at).toLocaleDateString("en-NG")
                        : "—"}
                    </td>

                    <td>
                      <div className="rd-actions">
                        <button title="Download" onClick={() => downloadFile(record)}>
                          <Download size={16} />
                        </button>
                        <button title="Edit" onClick={() => openEdit(record)}>
                          <Pencil size={16} />
                        </button>
                        <button
                          className="rd-danger"
                          title="Delete"
                          onClick={() => deleteRecord(record)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
