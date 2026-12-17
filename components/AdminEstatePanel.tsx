"use client";

import { useCallback, useEffect, useState } from "react";
import { getApi, postApi, notify } from "../lib/api";
import {
  Plus,
  RefreshCw,
  Pencil,
  Archive,
  X,
  Building2,
  MapPin,
  Clock,
  CheckCircle,
  XCircle,
  Image as ImageIcon,
} from "lucide-react";

type Project = {
  id: number;
  name: string;
  description: string;
  image?: string | null;
  location?: string | null;
  currency: string;
  min_amount: string | number;
  target_amount?: string | number | null;
  roi_percent: string | number;
  strategy?: string | null;
  duration_months?: number | null;
  status: "open" | "closed" | "archived";
};

type EstateOrder = {
  id: number;
  project_id: number;
  project_name: string;
  user_id: number;
  user_name: string;
  user_email: string;
  total_amount: string | number;
  currency: string;
  status: string;
  account_mode: string;
  notes?: string | null;
  admin_note?: string | null;
  created_at: string;
};

type ApiData = {
  projects: Project[];
  orders: EstateOrder[];
  summary?: {
    total_projects: number;
    pending_orders: number;
    approved_orders: number;
  };
};

const emptyProject = {
  id: 0,
  name: "",
  description: "",
  image: "",
  location: "",
  currency: "USD",
  min_amount: "500",
  target_amount: "",
  roi_percent: "0",
  strategy: "",
  duration_months: "12",
  status: "open" as "open" | "closed" | "archived",
};

const money = (amount: string | number, currency: string) =>
  `${currency} ${Number(amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export function AdminEstatePanel() {
  const [tab, setTab] = useState<"properties" | "requests">("properties");
  const [data, setData] = useState<ApiData>({
    projects: [],
    orders: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(emptyProject);
  const [reviewing, setReviewing] = useState<number | null>(null);
  const [adminNote, setAdminNote] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getApi<ApiData>("admin_estate_data");
      setData({
        projects: result.projects || [],
        orders: result.orders || [],
        summary: result.summary,
      });
    } catch (error) {
      console.error("Admin estate load:", error);
      notify(
        "error",
        error instanceof Error
          ? error.message
          : "Unable to load real estate data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function startEdit(project?: Project) {
    if (!project) {
      setForm(emptyProject);
    } else {
      setForm({
        id: project.id,
        name: project.name || "",
        description: project.description || "",
        image: project.image || "",
        location: project.location || "",
        currency: project.currency || "USD",
        min_amount: String(project.min_amount ?? ""),
        target_amount: String(project.target_amount ?? ""),
        roi_percent: String(project.roi_percent ?? "0"),
        strategy: project.strategy || "",
        duration_months: String(project.duration_months ?? ""),
        status: project.status,
      });
    }
    setEditing(true);
  }

  async function saveProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      !form.name.trim() ||
      !form.description.trim() ||
      !form.location.trim()
    ) {
      notify("error", "Enter the property name, description and location.");
      return;
    }

    setSaving(true);
    try {
      await postApi("admin_estate_project_save", {
        ...form,
        min_amount: Number(form.min_amount),
        target_amount: form.target_amount ? Number(form.target_amount) : null,
        roi_percent: Number(form.roi_percent),
        duration_months: form.duration_months
          ? Number(form.duration_months)
          : null,
      });
      setEditing(false);
      setForm(emptyProject);
      await load();
    } catch (error) {
      console.error("Save property:", error);
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(project: Project, status: Project["status"]) {
    if (!window.confirm(`Change "${project.name}" to ${status}?`)) return;

    try {
      await postApi("admin_estate_project_status", {
        project_id: project.id,
        status,
      });
      await load();
    } catch (error) {
      console.error(error);
    }
  }

  async function reviewOrder(
    order: EstateOrder,
    decision: "approve" | "reject",
  ) {
    const note = adminNote.trim();
    if (decision === "reject" && !note) {
      notify("error", "Please provide a reason for rejecting this request.");
      return;
    }

    const confirmed = window.confirm(
      `${decision === "approve" ? "Approve" : "Reject"} this investment request?`,
    );
    if (!confirmed) return;

    setReviewing(order.id);
    try {
      await postApi("admin_estate_order_review", {
        order_id: order.id,
        decision,
        admin_note: note,
      });
      setAdminNote("");
      await load();
    } catch (error) {
      console.error("Review estate order:", error);
    } finally {
      setReviewing(null);
    }
  }

  const pendingOrders = data.orders.filter(
    (order) => order.status.toLowerCase() === "pending",
  );

  return (
    <section className="ref-panel ref-full admin-estate">
      <div className="admin-estate-heading">
        <div>
          <h2>Real Estate Management</h2>
          <p>Manage property listings and review user investment requests.</p>
        </div>
        <button
          className="ref-blue"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="admin-estate-metrics">
        <article>
          <Building2 />
          <strong>{data.projects.length}</strong>
          <span>Properties</span>
        </article>
        <article>
          <Clock />
          <strong>{pendingOrders.length}</strong>
          <span>Pending requests</span>
        </article>
        <article>
          <CheckCircle />
          <strong>
            {
              data.orders.filter((o) => o.status.toLowerCase() === "approved")
                .length
            }
          </strong>
          <span>Approved requests</span>
        </article>
      </div>

      <div className="ref-tabs">
        <button
          className={tab === "properties" ? "active" : ""}
          onClick={() => setTab("properties")}
        >
          Properties
        </button>
        <button
          className={tab === "requests" ? "active" : ""}
          onClick={() => setTab("requests")}
        >
          Investment requests ({pendingOrders.length})
        </button>
      </div>

      {tab === "properties" && (
        <>
          <div className="admin-estate-toolbar">
            <div>
              <h3>Property listings</h3>
              <p>Create and manage the properties displayed to users.</p>
            </div>
            <button className="ref-blue" onClick={() => startEdit()}>
              <Plus size={16} /> Add property
            </button>
          </div>

          {loading ? (
            <p className="ref-empty">Loading properties...</p>
          ) : data.projects.length === 0 ? (
            <div className="ref-empty">
              <Building2 size={28} />
              <p>No properties have been added yet.</p>
              <button className="ref-blue" onClick={() => startEdit()}>
                <Plus size={15} /> Add your first property
              </button>
            </div>
          ) : (
            <div className="admin-estate-grid">
              {data.projects.map((project) => (
                <article className="admin-estate-card" key={project.id}>
                  <div className="admin-estate-image">
                    {project.image ? (
                      <img src={project.image} alt={project.name} />
                    ) : (
                      <ImageIcon size={32} />
                    )}
                    <span className={`estate-status ${project.status}`}>
                      {project.status}
                    </span>
                  </div>
                  <div className="admin-estate-card-body">
                    <h3>{project.name}</h3>
                    <p>
                      <MapPin size={14} />{" "}
                      {project.location || "Location not specified"}
                    </p>
                    <div className="admin-estate-facts">
                      <span>
                        Minimum
                        <strong>
                          {money(project.min_amount, project.currency)}
                        </strong>
                      </span>
                      <span>
                        Target
                        <strong>
                          {project.target_amount
                            ? money(project.target_amount, project.currency)
                            : "Not set"}
                        </strong>
                      </span>
                      <span>
                        Displayed ROI
                        <strong>{Number(project.roi_percent)}%</strong>
                      </span>
                      <span>
                        Duration
                        <strong>
                          {project.duration_months
                            ? `${project.duration_months} months`
                            : "Flexible"}
                        </strong>
                      </span>
                    </div>
                    <div className="admin-estate-actions">
                      <button onClick={() => startEdit(project)}>
                        <Pencil size={14} /> Edit
                      </button>
                      {project.status === "open" ? (
                        <button
                          onClick={() => void changeStatus(project, "closed")}
                        >
                          Close listing
                        </button>
                      ) : (
                        <button
                          onClick={() => void changeStatus(project, "open")}
                        >
                          Reopen listing
                        </button>
                      )}
                      <button
                        className="danger"
                        onClick={() => void changeStatus(project, "archived")}
                      >
                        <Archive size={14} /> Archive
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "requests" && (
        <div className="admin-estate-requests">
          <h3>Investment requests</h3>
          {loading ? (
            <p className="ref-empty">Loading requests...</p>
          ) : data.orders.length === 0 ? (
            <p className="ref-empty">
              No investment requests have been submitted.
            </p>
          ) : (
            <div className="admin-estate-table-wrap">
              <table className="admin-estate-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Property</th>
                    <th>Amount</th>
                    <th>Mode</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Review</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map((order) => (
                    <tr key={order.id}>
                      <td>
                        <strong>
                          {order.user_name || `User #${order.user_id}`}
                        </strong>
                        <small>{order.user_email}</small>
                      </td>
                      <td>{order.project_name || "Property"}</td>
                      <td>{money(order.total_amount, order.currency)}</td>
                      <td>{order.account_mode}</td>
                      <td>
                        <span className={`estate-status ${order.status}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>{new Date(order.created_at).toLocaleDateString()}</td>
                      <td>
                        {order.status.toLowerCase() === "pending" ? (
                          <div className="estate-review-actions">
                            <input
                              aria-label="Admin review note"
                              placeholder="Note (required for rejection)"
                              value={reviewing === order.id ? adminNote : ""}
                              onChange={(e) => {
                                setReviewing(order.id);
                                setAdminNote(e.target.value);
                              }}
                            />
                            <button
                              disabled={
                                reviewing !== null && reviewing !== order.id
                              }
                              onClick={() => void reviewOrder(order, "approve")}
                              title="Approve"
                            >
                              <CheckCircle size={16} />
                            </button>
                            <button
                              className="danger"
                              disabled={
                                reviewing !== null && reviewing !== order.id
                              }
                              onClick={() => void reviewOrder(order, "reject")}
                              title="Reject"
                            >
                              <XCircle size={16} />
                            </button>
                          </div>
                        ) : (
                          <small>{order.admin_note || "Reviewed"}</small>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {editing && (
        <div className="ref-modal-backdrop" onClick={() => setEditing(false)}>
          <form
            className="admin-estate-form"
            onSubmit={saveProject}
            onClick={(e) => e.stopPropagation()}
          >
            <header>
              <div>
                <h2>{form.id ? "Edit property" : "Add a property"}</h2>
                <p>Enter the property information shown to users.</p>
              </div>
              <button
                type="button"
                className="ref-modal-close"
                onClick={() => setEditing(false)}
              >
                <X />
              </button>
            </header>

            <label>
              Property name
              <input
                required
                maxLength={180}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <label>
              Description
              <textarea
                required
                rows={4}
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
            </label>

            <label>
              Property image URL
              <input
                type="url"
                placeholder="https://example.com/property.jpg"
                value={form.image}
                onChange={(e) => setForm({ ...form, image: e.target.value })}
              />
            </label>

            <label>
              Location
              <input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </label>

            <div className="admin-estate-form-grid">
              <label>
                Currency
                <select
                  value={form.currency}
                  onChange={(e) =>
                    setForm({ ...form, currency: e.target.value })
                  }
                >
                  {[
                    "USD",
                    "EUR",
                    "GBP",
                    "NGN",
                    "CAD",
                    "AUD",
                    "ZAR",
                    "GHS",
                    "KES",
                  ].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Minimum investment
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.min_amount}
                  onChange={(e) =>
                    setForm({ ...form, min_amount: e.target.value })
                  }
                />
              </label>
              <label>
                Target amount (optional)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.target_amount}
                  onChange={(e) =>
                    setForm({ ...form, target_amount: e.target.value })
                  }
                />
              </label>
              <label>
                Displayed ROI (%)
                <input
                  type="number"
                  min="0"
                  max="1000"
                  step="0.01"
                  value={form.roi_percent}
                  onChange={(e) =>
                    setForm({ ...form, roi_percent: e.target.value })
                  }
                />
              </label>
              <label>
                Duration (months)
                <input
                  type="number"
                  min="1"
                  max="600"
                  value={form.duration_months}
                  onChange={(e) =>
                    setForm({ ...form, duration_months: e.target.value })
                  }
                />
              </label>
              <label>
                Strategy / property type
                <input
                  value={form.strategy}
                  onChange={(e) =>
                    setForm({ ...form, strategy: e.target.value })
                  }
                />
              </label>
              <label>
                Listing status
                <select
                  value={form.status}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      status: e.target.value as Project["status"],
                    })
                  }
                >
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                  <option value="archived">Archived</option>
                </select>
              </label>
            </div>

            <footer>
              <button type="button" onClick={() => setEditing(false)}>
                Cancel
              </button>
              <button className="ref-blue" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save property"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}
