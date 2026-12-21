"use client";

import { useCallback, useEffect, useState } from "react";
import { getApi, postApi, notify } from "../lib/api";
import Swal from "sweetalert2";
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

type EstateHolding = {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  asset_name: string;
  purchase_price: string | number;
  current_price: string | number;
  profit_loss: string | number;
  currency: string;
  account_mode: string;
  status: string;
  created_at: string;
};

type ApiData = {
  projects: Project[];
  orders: EstateOrder[];
  holdings: EstateHolding[];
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

type AdminEstatePanelProps = {
  userId?: number;
};

export function AdminEstatePanel({ userId }: AdminEstatePanelProps) {
  const [tab, setTab] = useState<"properties" | "requests" | "portfolio">(
    "properties",
  );
  const [data, setData] = useState<ApiData>({
    projects: [],
    orders: [],
    holdings: [],
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(emptyProject);
  const [reviewing, setReviewing] = useState<number | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const load = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getApi<ApiData>("admin_estate_data");
      setData({
        projects: result.projects || [],
        orders: result.orders || [],
        holdings: result.holdings || [],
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
    setImageFile(null);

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

  async function saveProject(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (saving) return;

    const payload = new FormData();

    payload.append("id", String(form.id || ""));
    payload.append("name", form.name.trim());
    payload.append("description", form.description.trim());
    payload.append("location", form.location.trim());
    payload.append("image", form.image || "");
    payload.append("currency", form.currency);
    payload.append("min_amount", form.min_amount);
    payload.append("target_amount", form.target_amount || "");
    payload.append("roi_percent", form.roi_percent || "0");
    payload.append("strategy", form.strategy || "");
    payload.append("duration_months", form.duration_months || "");
    payload.append("status", form.status);

    if (imageFile) {
      payload.append("image_file", imageFile);
    }

    try {
      setSaving(true);

      const response = (await postApi(
        "admin_estate_project_save",
        payload,
      )) as { message?: string };

      await Swal.fire({
        title: "Success!",
        text: response.message || "Property saved successfully.",
        icon: "success",
        confirmButtonColor: "#1688da",
      });

      setEditing(false);
      setImageFile(null);

      await load();
    } catch (error) {
      await Swal.fire({
        title: "Unable to Save Property",
        text:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred.",
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setSaving(false);
    }
  }
  async function changeStatus(project: Project, status: Project["status"]) {
    const result = await Swal.fire({
      title: "Confirm Status Change",
      text: `Are you sure you want to change "${project.name}" to ${status}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, change status",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#1688da",
      cancelButtonColor: "#6b7280",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      Swal.fire({
        title: "Updating...",
        text: "Please wait while the listing status is updated.",
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      await postApi("admin_estate_project_status", {
        project_id: project.id,
        status,
      });

      await load();

      await Swal.fire({
        title: "Status Updated!",
        text: `"${project.name}" has been changed to ${status}.`,
        icon: "success",
        confirmButtonColor: "#1688da",
      });
    } catch (error) {
      Swal.fire({
        title: "Update Failed",
        text:
          error instanceof Error
            ? error.message
            : "Unable to update listing status.",
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
    }
  }

  async function reviewOrder(
    order: EstateOrder,
    decision: "approve" | "reject",
  ) {
    const isApprove = decision === "approve";

    const result = await Swal.fire({
      title: isApprove ? "Approve Investment?" : "Reject Investment?",

      html: `
      <div style="text-align:left">
        <p><strong>Customer:</strong> ${order.user_name}</p>
        <p><strong>Project:</strong> ${order.project_name}</p>
        <p><strong>Amount:</strong>
          ${money(order.total_amount, order.currency)}
        </p>
        <p><strong>Account:</strong> ${order.account_mode}</p>
        <p style="margin-top:15px">
          ${
            isApprove
              ? "Confirm that funding has been verified before approving."
              : "Please provide a reason for rejecting this request."
          }
        </p>
      </div>
    `,

      input: "textarea",
      inputPlaceholder: isApprove
        ? "Optional admin note..."
        : "Enter rejection reason...",

      inputValidator: (value) => {
        if (!isApprove && !value?.trim()) {
          return "A rejection reason is required.";
        }

        return null;
      },

      icon: isApprove ? "question" : "warning",
      showCancelButton: true,
      confirmButtonText: isApprove ? "Yes, approve" : "Yes, reject",
      cancelButtonText: "Cancel",
      confirmButtonColor: isApprove ? "#16a34a" : "#dc2626",
      cancelButtonColor: "#6b7280",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    setReviewing(order.id);

    try {
      Swal.fire({
        title: isApprove ? "Approving..." : "Rejecting...",
        text: "Please wait.",
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => Swal.showLoading(),
      });

      const response = (await postApi("admin_estate_order_review", {
        order_id: order.id,
        decision,
        admin_note: result.value?.trim() || "",
      })) as { message?: string };

      setAdminNote("");

      await load();

      await Swal.fire({
        title: isApprove ? "Investment Approved!" : "Investment Rejected!",
        text:
          response.message ||
          (isApprove
            ? "The investment has been added to the customer's portfolio."
            : "The investment request has been rejected."),
        icon: isApprove ? "success" : "info",
        confirmButtonColor: "#1688da",
      });
    } catch (error) {
      await Swal.fire({
        title: "Action Failed",
        text:
          error instanceof Error
            ? error.message
            : "Unable to process investment request.",
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setReviewing(null);
    }
  }

  async function adjustEstateProfit(holding: EstateHolding) {
    const result = await Swal.fire({
      title: "Update Investment Performance",

      text:
        `${holding.user_name} — ${holding.asset_name}\n` +
        `Original Investment: ${money(holding.purchase_price, holding.currency)}\n` +
        `Current Value: ${money(holding.current_price, holding.currency)}\n` +
        `Current Profit/Loss: ${money(holding.profit_loss, holding.currency)}`,

      input: "number",
      inputPlaceholder: "Enter profit or loss amount",
      inputAttributes: {
        step: "0.01",
      },

      showCancelButton: true,
      confirmButtonText: "Continue",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#1688da",

      inputValidator: (value) => {
        if (!value || !Number.isFinite(Number(value))) {
          return "Enter a valid amount.";
        }

        if (Number(value) === 0) {
          return "Amount cannot be zero.";
        }

        return null;
      },
    });

    if (!result.isConfirmed) return;

    const amount = Number(result.value);

    const noteResult = await Swal.fire({
      title: amount > 0 ? "Confirm Profit" : "Confirm Loss",
      input: "textarea",
      inputPlaceholder: "Explain this investment adjustment...",
      showCancelButton: true,
      confirmButtonText: "Review Adjustment",
      confirmButtonColor: amount > 0 ? "#16a34a" : "#dc2626",
      inputValidator: (value) =>
        !value?.trim() ? "An adjustment explanation is required." : null,
    });

    if (!noteResult.isConfirmed) return;

    const confirmation = await Swal.fire({
      title: "Confirm Investment Adjustment",
      html: `
      <p>Adjustment:
        <strong>${money(amount, holding.currency)}</strong>
      </p>
      <p>New investment value:
        <strong>${money(
          Number(holding.purchase_price) + Number(holding.profit_loss) + amount,
          holding.currency,
        )}</strong>
      </p>
      <p>This action will update the customer's portfolio.</p>
    `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, update investment",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#1688da",
    });

    if (!confirmation.isConfirmed) return;

    try {
      Swal.fire({
        title: "Updating Investment...",
        text: "Please wait.",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      const response = (await postApi("admin_estate_profit_adjust", {
        investment_id: holding.id,
        adjustment_amount: amount,
        admin_note: noteResult.value.trim(),
      })) as { message?: string };

      await load();

      await Swal.fire({
        title: "Investment Updated!",
        text:
          response.message || "Investment performance updated successfully.",
        icon: "success",
        confirmButtonColor: "#1688da",
      });
    } catch (error) {
      await Swal.fire({
        title: "Update Failed",
        text:
          error instanceof Error
            ? error.message
            : "Unable to update investment.",
        icon: "error",
        confirmButtonColor: "#dc2626",
      });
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
        <button
          className={tab === "portfolio" ? "active" : ""}
          onClick={() => setTab("portfolio")}
        >
          Portfolio & Profit ({data.holdings.length})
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

      {tab === "portfolio" && (
        <div className="admin-estate-requests">
          <h3>Approved Investment Portfolio</h3>

          <p>Review customer investments and manage recorded profit or loss.</p>

          {loading ? (
            <p className="ref-empty">Loading investments...</p>
          ) : data.holdings.length === 0 ? (
            <p className="ref-empty">No approved estate investments found.</p>
          ) : (
            <div className="admin-estate-table-wrap">
              <table className="admin-estate-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Property</th>
                    <th>Account</th>
                    <th>Original Amount</th>
                    <th>Profit / Loss</th>
                    <th>Current Value</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {data.holdings.map((holding) => (
                    <tr key={holding.id}>
                      <td>
                        <strong>
                          {holding.user_name || `User #${holding.user_id}`}
                        </strong>
                        <small>{holding.user_email}</small>
                      </td>

                      <td>{holding.asset_name}</td>

                      <td>{holding.account_mode}</td>

                      <td>{money(holding.purchase_price, holding.currency)}</td>

                      <td>
                        <strong
                          style={{
                            color:
                              Number(holding.profit_loss) >= 0
                                ? "#16a34a"
                                : "#dc2626",
                          }}
                        >
                          {money(holding.profit_loss, holding.currency)}
                        </strong>
                      </td>

                      <td>
                        <strong>
                          {money(holding.current_price, holding.currency)}
                        </strong>
                      </td>

                      <td>
                        <button
                          className="ref-blue"
                          onClick={() => void adjustEstateProfit(holding)}
                        >
                          Manage Profit / Loss
                        </button>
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
              Property image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] || null;

                  if (file && file.size > 5 * 1024 * 1024) {
                    notify("error", "Image must not exceed 5MB.");
                    e.target.value = "";
                    setImageFile(null);
                    return;
                  }

                  setImageFile(file);
                }}
              />
              {imageFile && <small>Selected: {imageFile.name}</small>}
              {!imageFile && form.image && (
                <small>
                  Current image is saved. Select another image to replace it.
                </small>
              )}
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
