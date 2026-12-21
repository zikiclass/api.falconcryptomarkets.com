import { useCallback, useEffect, useMemo, useState } from "react";
import { getApi, postApi, notify } from "../lib/api";
import { Search } from "lucide-react";
import Swal from "sweetalert2";
type InvestmentOrder = {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  asset_type: "stock" | "real_estate";
  asset_name: string;
  symbol: string | null;
  quantity: number;
  requested_price: number;
  total_amount: number;
  currency: string;
  account_mode: "real" | "demo";
  notes: string | null;
  status: "pending" | "approved" | "rejected" | "cancelled";
  admin_note: string | null;
  created_at: string;
};

type UserInvestment = {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  asset_type: "stock" | "real_estate";
  asset_name: string;
  symbol: string | null;
  quantity: number;
  purchase_price: number;
  current_price: number;
  currency: string;
  account_mode: "real" | "demo";
  status: string;
  created_at: string;
};

type InvestmentData = {
  orders: InvestmentOrder[];
  investments: UserInvestment[];
};

type AdminInvestmentsPanelProps = {
  userId?: number;
};

export function AdminInvestmentsPanel({ userId }: AdminInvestmentsPanelProps) {
  const [orders, setOrders] = useState<InvestmentOrder[]>([]);
  const [investments, setInvestments] = useState<UserInvestment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [assetFilter, setAssetFilter] = useState("all");
  const [modeFilter, setModeFilter] = useState("all");
  const [view, setView] = useState<"orders" | "investments">("orders");

  const [selectedOrder, setSelectedOrder] = useState<InvestmentOrder | null>(
    null,
  );

  const [selectedInvestment, setSelectedInvestment] =
    useState<UserInvestment | null>(null);

  const [adminNote, setAdminNote] = useState("");
  const [currentPrice, setCurrentPrice] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const response: any = await getApi("admin_investment_data");

      const data = response?.data ?? response;

      setOrders(Array.isArray(data?.orders) ? data.orders : []);

      // PHP returns "positions", not "investments".
      setInvestments(
        Array.isArray(data?.positions)
          ? data.positions
          : Array.isArray(data?.investments)
            ? data.investments
            : [],
      );
    } catch (error: any) {
      console.error("Investment data loading failed:", error);
      notify("error", error?.message || "Unable to load investment data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const money = (value: number | string, currency: string) =>
    `${currency} ${Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const pendingOrders = orders.filter(
    (order) => order.status === "pending",
  ).length;

  const approvedOrders = orders.filter(
    (order) => order.status === "approved",
  ).length;

  const rejectedOrders = orders.filter(
    (order) => order.status === "rejected",
  ).length;

  const portfolioValue = investments.reduce(
    (total, item) => total + Number(item.quantity) * Number(item.current_price),
    0,
  );

  const filteredOrders = useMemo(() => {
    const term = search.toLowerCase();

    return orders.filter((order) => {
      const matchesSearch = [
        order.user_name,
        order.user_email,
        order.asset_name,
        order.symbol || "",
        order.currency,
        String(order.id),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);

      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      const matchesAsset =
        assetFilter === "all" || order.asset_type === assetFilter;

      const matchesMode =
        modeFilter === "all" || order.account_mode === modeFilter;

      return matchesSearch && matchesStatus && matchesAsset && matchesMode;
    });
  }, [orders, search, statusFilter, assetFilter, modeFilter]);

  const filteredInvestments = useMemo(() => {
    const term = search.toLowerCase();

    return investments.filter((item) => {
      const matchesSearch = [
        item.user_name,
        item.user_email,
        item.asset_name,
        item.symbol || "",
        item.currency,
        String(item.id),
      ]
        .join(" ")
        .toLowerCase()
        .includes(term);

      const matchesAsset =
        assetFilter === "all" || item.asset_type === assetFilter;

      const matchesMode =
        modeFilter === "all" || item.account_mode === modeFilter;

      return matchesSearch && matchesAsset && matchesMode;
    });
  }, [investments, search, assetFilter, modeFilter]);

  const reviewOrder = async (
    order: InvestmentOrder,
    decision: "approve" | "reject",
  ) => {
    if (saving) return;

    const isApprove = decision === "approve";

    const result = await Swal.fire({
      title: isApprove
        ? "Approve Investment Order?"
        : "Reject Investment Order?",
      html: `
      <div style="text-align:left; padding:8px 4px;">
        <p style="margin-bottom:12px;color:#94a3b8;">
          Please review this investment request.
        </p>
        <div style="background:#f1f5f9;color:#0f172a;padding:16px;border-radius:10px;">
          <p><strong>Customer:</strong> ${order.user_name || `User #${order.user_id}`}</p>
          <p><strong>Investment:</strong> ${order.asset_name}</p>
          <p><strong>Quantity:</strong> ${Number(order.quantity).toLocaleString()}</p>
          <p><strong>Amount:</strong> ${order.currency} ${Number(order.total_amount).toLocaleString()}</p>
          <p><strong>Account:</strong> ${order.account_mode}</p>
        </div>
      </div>
    `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: isApprove ? "Yes, approve order" : "Yes, reject order",
      cancelButtonText: "Go back",
      confirmButtonColor: isApprove ? "#16a34a" : "#dc2626",
      reverseButtons: true,
      focusCancel: true,
    });

    if (!result.isConfirmed) return;

    try {
      setSaving(true);

      Swal.fire({
        title: isApprove ? "Approving order..." : "Rejecting order...",
        text: "Please wait while the request is processed.",
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => Swal.showLoading(),
      });

      const response: any = await postApi("admin_investment_decision", {
        id: order.id,
        decision,
        admin_note: adminNote.trim(),
      });

      setSelectedOrder(null);
      setAdminNote("");

      await loadData();

      await Swal.fire({
        title: isApprove ? "Order Approved!" : "Order Rejected!",
        text:
          response?.message ||
          `The investment order for ${order.user_name} has been ${isApprove ? "approved" : "rejected"}.`,
        icon: "success",
        confirmButtonText: "Done",
        confirmButtonColor: "#16a34a",
      });
    } catch (error: any) {
      console.error("Investment review failed:", error);

      await Swal.fire({
        title: "Unable to Process Request",
        text:
          error?.message ||
          "The server could not process this investment order.",
        icon: "error",
        confirmButtonText: "Close",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setSaving(false);
    }
  };

  const updateInvestmentPrice = async () => {
    if (!selectedInvestment || saving) return;

    const price = Number(currentPrice);

    if (!Number.isFinite(price) || price <= 0) {
      notify("error", "Enter a valid current price greater than zero.");
      return;
    }

    try {
      setSaving(true);

      await postApi("admin_investment_position_action", {
        id: selectedInvestment.id,
        decision: "update_price",
        current_price: price,
      });

      notify("success", "Investment price updated.");

      setSelectedInvestment(null);
      setCurrentPrice("");
      setAdminNote("");
      await loadData();
    } catch (error: any) {
      console.error("Investment price update failed:", error);
      notify("error", error?.message || "Unable to update investment price.");
    } finally {
      setSaving(false);
    }
  };

  const closeInvestment = async (investment: UserInvestment) => {
    if (saving) return;

    if (
      !window.confirm(
        `Close the investment "${investment.asset_name}" for ${investment.user_name}?`,
      )
    ) {
      return;
    }

    try {
      setSaving(true);

      await postApi("admin_investment_position_action", {
        id: investment.id,
        decision: "close",
      });

      notify("success", "Investment position closed.");
      setSelectedInvestment(null);
      setAdminNote("");
      await loadData();
    } catch (error: any) {
      console.error("Investment close failed:", error);
      notify("error", error?.message || "Unable to close investment.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-investments">
      <div className="admin-investment-header">
        <div>
          <span className="admin-investment-eyebrow">
            INVESTMENT CONTROL CENTER
          </span>
          <h2>Investment Management</h2>
          <p>
            Review customer investment requests and manage approved investment
            positions.
          </p>
        </div>

        <button
          type="button"
          className="admin-investment-refresh"
          onClick={() => void loadData()}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="admin-investment-stats">
        <div>
          <span>Total orders</span>
          <strong>{orders.length}</strong>
        </div>
        <div>
          <span>Pending review</span>
          <strong>{pendingOrders}</strong>
        </div>
        <div>
          <span>Approved orders</span>
          <strong>{approvedOrders}</strong>
        </div>
        <div>
          <span>Rejected orders</span>
          <strong>{rejectedOrders}</strong>
        </div>
        <div>
          <span>Active positions</span>
          <strong>{investments.length}</strong>
        </div>
        <div>
          <span>Portfolio value</span>
          <strong>{money(portfolioValue, "USD")}</strong>
        </div>
      </div>

      <div className="admin-investment-tabs">
        <button
          type="button"
          className={view === "orders" ? "active" : ""}
          onClick={() => setView("orders")}
        >
          Investment Orders ({orders.length})
        </button>

        <button
          type="button"
          className={view === "investments" ? "active" : ""}
          onClick={() => setView("investments")}
        >
          Active Investments ({investments.length})
        </button>
      </div>

      <div className="admin-investment-toolbar">
        <div className="admin-investment-search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search customer, investment or email..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={assetFilter}
          onChange={(event) => setAssetFilter(event.target.value)}
        >
          <option value="all">All investment types</option>
          <option value="stock">Stocks</option>
          <option value="real_estate">Real estate</option>
        </select>

        <select
          value={modeFilter}
          onChange={(event) => setModeFilter(event.target.value)}
        >
          <option value="all">All accounts</option>
          <option value="real">Real account</option>
          <option value="demo">Demo account</option>
        </select>

        {view === "orders" && (
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="cancelled">Cancelled</option>
          </select>
        )}
      </div>

      {loading ? (
        <div className="admin-investment-empty">
          Loading investment records...
        </div>
      ) : view === "orders" ? (
        <div className="admin-investment-table-wrap">
          <table className="admin-investment-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Investment</th>
                <th>Quantity</th>
                <th>Requested price</th>
                <th>Total amount</th>
                <th>Account</th>
                <th>Status</th>
                <th>Submitted</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong>
                      {order.user_name || `User #${order.user_id}`}
                    </strong>
                    <small>{order.user_email}</small>
                  </td>

                  <td>
                    <strong>{order.asset_name}</strong>
                    <small>
                      {order.asset_type === "stock"
                        ? `Stock${order.symbol ? ` · ${order.symbol}` : ""}`
                        : "Real estate"}
                    </small>
                  </td>

                  <td>{Number(order.quantity).toLocaleString()}</td>

                  <td>{money(order.requested_price, order.currency)}</td>

                  <td>
                    <strong>{money(order.total_amount, order.currency)}</strong>
                  </td>

                  <td>
                    <span
                      className={`admin-investment-mode ${order.account_mode}`}
                    >
                      {order.account_mode}
                    </span>
                  </td>

                  <td>
                    <span className={`admin-investment-status ${order.status}`}>
                      {order.status}
                    </span>
                  </td>

                  <td>
                    {order.created_at
                      ? new Date(order.created_at).toLocaleString()
                      : "—"}
                  </td>

                  <td>
                    <button
                      type="button"
                      className="admin-investment-view"
                      onClick={() => {
                        setSelectedOrder(order);
                        setAdminNote(order.admin_note || "");
                      }}
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}

              {!filteredOrders.length && (
                <tr>
                  <td colSpan={9} className="admin-investment-empty">
                    No investment orders found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="admin-investment-table-wrap">
          <table className="admin-investment-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Investment</th>
                <th>Quantity</th>
                <th>Purchase price</th>
                <th>Current price</th>
                <th>Market value</th>
                <th>Account</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredInvestments.map((item) => {
                const marketValue =
                  Number(item.quantity) * Number(item.current_price);

                return (
                  <tr key={item.id}>
                    <td>
                      <strong>
                        {item.user_name || `User #${item.user_id}`}
                      </strong>
                      <small>{item.user_email}</small>
                    </td>

                    <td>
                      <strong>{item.asset_name}</strong>
                      <small>
                        {item.asset_type === "stock"
                          ? `Stock${item.symbol ? ` · ${item.symbol}` : ""}`
                          : "Real estate"}
                      </small>
                    </td>

                    <td>{Number(item.quantity).toLocaleString()}</td>

                    <td>{money(item.purchase_price, item.currency)}</td>

                    <td>{money(item.current_price, item.currency)}</td>

                    <td>
                      <strong>{money(marketValue, item.currency)}</strong>
                    </td>

                    <td>
                      <span
                        className={`admin-investment-mode ${item.account_mode}`}
                      >
                        {item.account_mode}
                      </span>
                    </td>

                    <td>
                      <span className="admin-investment-status approved">
                        {item.status}
                      </span>
                    </td>

                    <td>
                      <button
                        type="button"
                        className="admin-investment-view"
                        onClick={() => {
                          setSelectedInvestment(item);
                          setCurrentPrice(String(item.current_price));
                          setAdminNote("");
                        }}
                      >
                        Manage
                      </button>
                    </td>
                  </tr>
                );
              })}

              {!filteredInvestments.length && (
                <tr>
                  <td colSpan={9} className="admin-investment-empty">
                    No active investment positions found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {selectedOrder && (
        <div className="admin-investment-modal-backdrop">
          <div
            className="admin-investment-modal"
            role="dialog"
            aria-modal="true"
          >
            <div className="admin-investment-modal-header">
              <div>
                <h2>Review investment order</h2>
                <p>Order #{selectedOrder.id}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="admin-investment-details">
              <div>
                <span>Customer</span>
                <strong>{selectedOrder.user_name}</strong>
                <small>{selectedOrder.user_email}</small>
              </div>

              <div>
                <span>Investment</span>
                <strong>{selectedOrder.asset_name}</strong>
              </div>

              <div>
                <span>Investment type</span>
                <strong>{selectedOrder.asset_type}</strong>
              </div>

              <div>
                <span>Symbol</span>
                <strong>{selectedOrder.symbol || "—"}</strong>
              </div>

              <div>
                <span>Quantity</span>
                <strong>
                  {Number(selectedOrder.quantity).toLocaleString()}
                </strong>
              </div>

              <div>
                <span>Requested price</span>
                <strong>
                  {money(selectedOrder.requested_price, selectedOrder.currency)}
                </strong>
              </div>

              <div>
                <span>Total amount</span>
                <strong>
                  {money(selectedOrder.total_amount, selectedOrder.currency)}
                </strong>
              </div>

              <div>
                <span>Account mode</span>
                <strong>{selectedOrder.account_mode}</strong>
              </div>

              <div>
                <span>Current status</span>
                <strong>{selectedOrder.status}</strong>
              </div>
            </div>

            {selectedOrder.notes && (
              <div className="admin-investment-customer-notes">
                <span>Customer notes</span>
                <p>{selectedOrder.notes}</p>
              </div>
            )}

            <label className="admin-investment-note">
              Admin review note
              <textarea
                rows={3}
                maxLength={2000}
                value={adminNote}
                onChange={(event) => setAdminNote(event.target.value)}
                placeholder="Enter an optional explanation for this decision..."
              />
            </label>

            <div className="admin-investment-modal-actions">
              {selectedOrder.status === "pending" ? (
                <>
                  <button
                    type="button"
                    className="admin-investment-approve"
                    disabled={saving}
                    onClick={() => void reviewOrder(selectedOrder, "approve")}
                  >
                    {saving ? "Processing..." : "Approve order"}
                  </button>

                  <button
                    type="button"
                    className="admin-investment-reject"
                    disabled={saving}
                    onClick={() => void reviewOrder(selectedOrder, "reject")}
                  >
                    Reject order
                  </button>
                </>
              ) : (
                <span>
                  This order has already been reviewed. Its status is{" "}
                  <strong>{selectedOrder.status}</strong>.
                </span>
              )}
            </div>

            <button
              type="button"
              className="admin-investment-cancel"
              onClick={() => setSelectedOrder(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {selectedInvestment && (
        <div className="admin-investment-modal-backdrop">
          <div
            className="admin-investment-modal"
            role="dialog"
            aria-modal="true"
          >
            <div className="admin-investment-modal-header">
              <div>
                <h2>Manage investment position</h2>
                <p>Position #{selectedInvestment.id}</p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedInvestment(null)}
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="admin-investment-details">
              <div>
                <span>Customer</span>
                <strong>{selectedInvestment.user_name}</strong>
                <small>{selectedInvestment.user_email}</small>
              </div>

              <div>
                <span>Investment</span>
                <strong>{selectedInvestment.asset_name}</strong>
              </div>

              <div>
                <span>Quantity</span>
                <strong>
                  {Number(selectedInvestment.quantity).toLocaleString()}
                </strong>
              </div>

              <div>
                <span>Purchase price</span>
                <strong>
                  {money(
                    selectedInvestment.purchase_price,
                    selectedInvestment.currency,
                  )}
                </strong>
              </div>

              <div>
                <span>Current price</span>
                <strong>
                  {money(
                    selectedInvestment.current_price,
                    selectedInvestment.currency,
                  )}
                </strong>
              </div>

              <div>
                <span>Account</span>
                <strong>{selectedInvestment.account_mode}</strong>
              </div>
            </div>

            <label className="admin-investment-note">
              Update current price ({selectedInvestment.currency})
              <input
                type="number"
                min="0.000001"
                step="0.000001"
                value={currentPrice}
                onChange={(event) => setCurrentPrice(event.target.value)}
              />
            </label>

            <label className="admin-investment-note">
              Admin note
              <textarea
                rows={3}
                maxLength={2000}
                value={adminNote}
                onChange={(event) => setAdminNote(event.target.value)}
                placeholder="Optional internal note..."
              />
            </label>

            <div className="admin-investment-modal-actions">
              <button
                type="button"
                className="admin-investment-approve"
                disabled={saving}
                onClick={() => void updateInvestmentPrice()}
              >
                {saving ? "Saving..." : "Update price"}
              </button>

              <button
                type="button"
                className="admin-investment-reject"
                disabled={saving}
                onClick={() => void closeInvestment(selectedInvestment)}
              >
                Close position
              </button>
            </div>

            <button
              type="button"
              className="admin-investment-cancel"
              onClick={() => setSelectedInvestment(null)}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
