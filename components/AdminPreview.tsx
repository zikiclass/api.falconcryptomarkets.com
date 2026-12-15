"use client";
import { useCallback, useEffect, useState } from "react";
import { getApi, postApi, notify } from "../lib/api";
import { Search } from "lucide-react";
import { BrandingSettings } from "./Branding";
const tabs = [
  "Users",
  "Payments",
  "Verifications",
  "Withdrawals",
  "Experts",
  "Trades",
  "Signals",
  "Card Requests",
  "Cards",
  "Subscriptions",
  "Copy Trading",
  "Investments",
  "Stakings",
  "Minings",
  "Branding",
];
const definitions: Record<string, { heads: string[]; rows: string[][] }> = {
  Users: {
    heads: [
      "User",
      "ID",
      "Currency",
      "Last login",
      "Registered",
      "Verification",
      "Status",
    ],
    rows: [
      [
        "Alex Morgan|alex.morgan@example.com",
        "u-1001",
        "USD",
        "3 days ago",
        "4 days ago",
        "Unverified",
        "Active",
      ],
      [
        "Jordan Lee|jordan.lee@example.com",
        "u-1002",
        "USD",
        "20 days ago",
        "20 days ago",
        "Unverified",
        "Active",
      ],
      [
        "Taylor Reed|taylor.reed@example.com",
        "u-1003",
        "USD",
        "20 days ago",
        "20 days ago",
        "Unverified",
        "Active",
      ],
      [
        "Casey Parker|casey.parker@example.com",
        "u-1004",
        "USD",
        "20 days ago",
        "20 days ago",
        "Verified",
        "Active",
      ],
      [
        "Morgan James|morgan.james@example.com",
        "u-1005",
        "USD",
        "21 days ago",
        "21 days ago",
        "Unverified",
        "Active",
      ],
      [
        "Drew Ellis|drew.ellis@example.com",
        "u-1006",
        "USD",
        "1 month ago",
        "1 month ago",
        "Verified",
        "Active",
      ],
      [
        "Jamie Miller|jamie.miller@example.com",
        "u-1007",
        "USD",
        "1 month ago",
        "1 month ago",
        "Unverified",
        "Active",
      ],
      [
        "Avery Wilson|avery.wilson@example.com",
        "u-1008",
        "USD",
        "1 month ago",
        "1 month ago",
        "Unverified",
        "Active",
      ],
      [
        "Cameron Brooks|cameron.brooks@example.com",
        "u-1009",
        "USD",
        "2 months ago",
        "2 months ago",
        "Verified",
        "Active",
      ],
      [
        "Reese Taylor|reese.taylor@example.com",
        "u-1010",
        "USD",
        "2 months ago",
        "2 months ago",
        "Unverified",
        "Active",
      ],
    ],
  },
  Payments: {
    heads: ["User", "Reference", "Method", "Amount", "Date", "Status"],
    rows: [
      [
        "Alex Morgan",
        "DEP-1001",
        "Crypto",
        "$2,500.00",
        "12 May 2026",
        "Approved",
      ],
      [
        "Jordan Lee",
        "DEP-1002",
        "Bank Transfer",
        "$5,000.00",
        "20 Apr 2026",
        "Pending",
      ],
    ],
  },
  Verifications: {
    heads: ["User", "Type", "Submitted", "Status"],
    rows: [["Alex Morgan", "Identity", "12 May 2026", "Pending"]],
  },
  Withdrawals: {
    heads: ["User", "Reference", "Method", "Amount", "Date", "Status"],
    rows: [
      [
        "Jordan Lee",
        "WTH-1001",
        "Crypto",
        "$1,000.00",
        "25 Apr 2026",
        "Approved",
      ],
    ],
  },
  Experts: {
    heads: ["Expert", "Username", "Followers", "Win rate", "Profit share"],
    rows: [
      ["John Vasquez", "@Coach Jv", "58.4K", "100%", "10%"],
      ["Alertia Mars", "@alertia_mars", "86.2K", "100%", "15%"],
    ],
  },
  Trades: {
    heads: ["User", "Asset", "Type", "Amount", "Status"],
    rows: [
      ["Alex Morgan", "BTC", "Buy", "$1,000.00", "Closed"],
      ["Jordan Lee", "ETH", "Sell", "$750.00", "Closed"],
    ],
  },
  Signals: {
    heads: ["Plan", "Price", "Duration", "Status"],
    rows: [
      ["Basic", "$100.00", "30 days", "Active"],
      ["Gold", "$1,000.00", "90 days", "Active"],
    ],
  },
  "Card Requests": {
    heads: ["User", "Card type", "Requested", "Status"],
    rows: [["Alex Morgan", "Virtual", "12 May 2026", "Pending"]],
  },
  Cards: {
    heads: ["User", "Card type", "Currency", "Status"],
    rows: [["Jordan Lee", "Virtual", "USD", "Active"]],
  },
  Subscriptions: {
    heads: ["User", "Plan", "Amount", "Status"],
    rows: [["Alex Morgan", "Basic", "$100.00", "Active"]],
  },
  "Copy Trading": {
    heads: ["User", "Expert", "Amount", "Status"],
    rows: [["Jordan Lee", "John Vasquez", "$1,000.00", "Active"]],
  },
  Investments: {
    heads: ["User", "Investment", "Amount", "Status"],
    rows: [["Alex Morgan", "Stocks", "$5,000.00", "Active"]],
  },
  Stakings: {
    heads: ["User", "Plan", "Amount", "Status"],
    rows: [["Jordan Lee", "30-day stake", "$1,000.00", "Active"]],
  },
  Minings: {
    heads: ["User", "Plan", "Amount", "Status"],
    rows: [["Alex Morgan", "Starter Miner", "$100.00", "Active"]],
  },
};

type AdminPaymentRecord = {
  id: number;
  user_id: number;
  reference: string;
  request_type: "deposit" | "withdrawal";
  method: string;
  currency: string;
  amount: string;
  status: string;
  email: string;
  first_name: string;
  last_name: string;
  created_at: string;
  reviewed_at?: string | null;
  admin_note?: string | null;
  payment_details: Record<string, any>;
  transaction_reference?: string | null;
  payment_proof?: string | null;
};

type AdminUserRecord = {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin";
  status: "active" | "blocked";
  created_at: string;
  last_login: string | null;
  country_code: string | null;
  phone_e164: string | null;
  currencies: string | null;
  mfa_enabled: number | string;
  real_balance_display?: string | null;
  demo_balance_display?: string | null;
};
type AdminWalletBalance = {
  currency: string;
  balance: string | number;
};
const countryCurrencyMap: Record<string, string> = {
  NG: "NGN",
  US: "USD",
  GB: "GBP",
  UK: "GBP",
  EU: "EUR",
  DE: "EUR",
  FR: "EUR",
  IT: "EUR",
  ES: "EUR",
  NL: "EUR",
  IE: "EUR",
  PT: "EUR",
  BE: "EUR",
  AT: "EUR",
  FI: "EUR",
  GR: "EUR",
  CA: "CAD",
  AU: "AUD",
  NZ: "NZD",
  CH: "CHF",
  JP: "JPY",
  CN: "CNY",
  IN: "INR",
  ZA: "ZAR",
  GH: "GHS",
  KE: "KES",
  UG: "UGX",
  TZ: "TZS",
  RW: "RWF",
  AE: "AED",
  SA: "SAR",
  QA: "QAR",
  KW: "KWD",
  SG: "SGD",
  MY: "MYR",
  HK: "HKD",
  BR: "BRL",
  MX: "MXN",
  TR: "TRY",
  SE: "SEK",
  NO: "NOK",
  DK: "DKK",
  PL: "PLN",
  CZ: "CZK",
};
const walletCurrencyOptions = [
  "USD",
  "NGN",
  "GBP",
  "EUR",
  "CAD",
  "AUD",
  "CHF",
  "JPY",
  "NZD",
  "ZAR",
  "GHS",
  "KES",
  "UGX",
  "TZS",
  "RWF",
  "AED",
  "SAR",
  "QAR",
  "KWD",
  "SGD",
  "MYR",
  "HKD",
  "INR",
  "CNY",
  "BRL",
  "MXN",
  "TRY",
  "SEK",
  "NOK",
  "DKK",
  "PLN",
  "CZK",
];
function getCurrencyFromCountry(countryCode: string | null | undefined) {
  if (!countryCode) return null;

  return countryCurrencyMap[countryCode.trim().toUpperCase()] || null;
}

function formatWalletBalances(wallets?: AdminWalletBalance[]) {
  if (!wallets || wallets.length === 0) {
    return "No balance";
  }

  return wallets
    .map((wallet) => {
      const amount = Number(wallet.balance || 0);

      return `${wallet.currency} ${amount.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    })
    .join(" / ");
}
function AdminUsersPanel() {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [processingId, setProcessingId] = useState<number | null>(null);
  const [demoAmount, setDemoAmount] = useState("");
  const [demoCurrency, setDemoCurrency] = useState("USD");
  const [demoNote, setDemoNote] = useState("");
  const [fundingDemo, setFundingDemo] = useState(false);
  const [demoFundingResult, setDemoFundingResult] = useState("");
  const [selectedUser, setSelectedUser] = useState<AdminUserRecord | null>(
    null,
  );

  const [deposits, setDeposits] = useState<AdminPaymentRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<AdminPaymentRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTab, setHistoryTab] = useState<"deposits" | "withdrawals">(
    "deposits",
  );
  const [adminNote, setAdminNote] = useState("");

  const [realAction, setRealAction] = useState<"credit" | "debit">("credit");
  const [realAmount, setRealAmount] = useState("");
  const [realCurrency, setRealCurrency] = useState("USD");
  const [realNote, setRealNote] = useState("");
  const [fundingReal, setFundingReal] = useState(false);
  const [realFundingResult, setRealFundingResult] = useState("");

  const [demoAction, setDemoAction] = useState<"credit" | "debit">("credit");
  const availableWalletCurrencies = Array.from(
    new Set([
      ...walletCurrencyOptions,
      ...(selectedUser?.currencies || "")
        .split(",")
        .map((currency) => currency.trim().toUpperCase())
        .filter((currency) => /^[A-Z]{3}$/.test(currency)),
    ]),
  );
  const loadUsers = async () => {
    setLoading(true);
    try {
      const result = await getApi<{ users: AdminUserRecord[] }>("admin_users");
      setUsers(result.users || []);
    } catch (error) {
      console.error("Could not load users:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openUser = async (user: AdminUserRecord) => {
    setSelectedUser(user);
    setHistoryTab("deposits");
    setAdminNote("");
    setLoadingHistory(true);
    setDeposits([]);
    setWithdrawals([]);

    try {
      const result = await getApi<{
        deposits: AdminPaymentRecord[];
        withdrawals: AdminPaymentRecord[];
      }>("admin_payment_requests");

      setDeposits(
        (result.deposits || []).filter(
          (item) => Number(item.user_id) === Number(user.id),
        ),
      );

      setWithdrawals(
        (result.withdrawals || []).filter(
          (item) => Number(item.user_id) === Number(user.id),
        ),
      );
    } catch (error) {
      console.error("Could not load user's payment history:", error);
      notify("error", "Unable to load this user's payment history.");
    } finally {
      setLoadingHistory(false);
    }
  };
  const refreshSelectedUserBalances = async () => {
    try {
      const refreshed = await getApi<{ users: AdminUserRecord[] }>(
        "admin_users",
      );

      const updatedUsers = refreshed.users || [];
      setUsers(updatedUsers);

      const updatedUser = updatedUsers.find(
        (user) => Number(user.id) === Number(selectedUser?.id),
      );

      if (updatedUser) {
        setSelectedUser(updatedUser);
      }
    } catch (error) {
      console.error("Could not refresh wallet balances:", error);
    }

    window.dispatchEvent(new Event("wallet:refresh"));
  };

  async function fundUserRealAccount() {
    if (!realAmount.trim()) {
      notify("error", "Please enter an amount before proceeding.");
      return;
    }

    const amount = realAmount.trim();

    if (
      !/^(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,8})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      notify("error", "Enter a valid amount greater than zero.");
      return;
    }

    if (!selectedUser) {
      notify("error", "Please select a user.");
      return;
    }

    if (!/^[A-Z]{3}$/.test(realCurrency)) {
      notify("error", "Select a valid currency.");
      return;
    }

    if (fundingReal) return;

    const actionLabel = realAction === "credit" ? "credit" : "debit";

    if (
      !window.confirm(
        `Are you sure you want to ${actionLabel} ${realCurrency} ${amount} ${
          realAction === "credit" ? "to" : "from"
        } ${selectedUser.name}'s REAL account?`,
      )
    ) {
      return;
    }

    setFundingReal(true);
    setRealFundingResult("");

    try {
      const result = await postApi<{
        message: string;
        user_id: number;
        currency: string;
        amount: string | number;
        balance: string | number;
      }>("admin_real_wallet_action", {
        user_id: selectedUser.id,
        decision: realAction,
        currency: realCurrency,
        amount,
        note: realNote.trim(),
      });

      setRealFundingResult(
        `${result.currency} ${Number(result.balance).toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 8,
        })}`,
      );

      setRealAmount("");
      setRealNote("");

      notify(
        "success",
        result.message ||
          `Real account ${realAction === "credit" ? "credited" : "debited"} successfully.`,
      );

      await refreshSelectedUserBalances();
    } catch (error: any) {
      console.error("Real wallet action failed:", error);

      setRealFundingResult(
        error?.message ||
          "Insufficient funds. The user does not have enough balance.",
      );

      notify(
        "error",
        error?.message ||
          "Insufficient funds. The user does not have enough balance.",
      );
    } finally {
      setFundingReal(false);
    }
  }

  async function fundUserDemoAccount() {
    if (!demoAmount.trim()) {
      notify("error", "Please enter an amount before proceeding.");
      return;
    }

    const amount = demoAmount.trim();

    if (
      !/^(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,8})?$/.test(amount) ||
      Number(amount) <= 0
    ) {
      notify("error", "Enter a valid amount greater than zero.");
      return;
    }

    if (!selectedUser) {
      notify("error", "Please select a user.");
      return;
    }

    if (!/^[A-Z]{3}$/.test(demoCurrency)) {
      notify("error", "Select a valid currency.");
      return;
    }

    if (fundingDemo) return;

    const actionLabel = demoAction === "credit" ? "credit" : "debit";

    if (
      !window.confirm(
        `Are you sure you want to ${actionLabel} ${demoCurrency} ${amount} ${
          demoAction === "credit" ? "to" : "from"
        } ${selectedUser.name}'s DEMO account?`,
      )
    ) {
      return;
    }

    setFundingDemo(true);
    setDemoFundingResult("");

    try {
      const result = await postApi<{
        message: string;
        user_id: number;
        currency: string;
        balance: string | number;
      }>("admin_demo_wallet_action", {
        user_id: selectedUser.id,
        decision: demoAction,
        currency: demoCurrency,
        amount,
        note: demoNote.trim(),
      });

      setDemoFundingResult(
        `${result.currency} ${Number(result.balance).toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 8,
        })}`,
      );

      setDemoAmount("");
      setDemoNote("");

      notify(
        "success",
        result.message ||
          `Demo account ${demoAction === "credit" ? "credited" : "debited"} successfully.`,
      );

      await refreshSelectedUserBalances();
    } catch (error: any) {
      console.error("Demo wallet action failed:", error);

      setDemoFundingResult(
        error?.message ||
          "Insufficient funds. The user does not have enough balance.",
      );

      notify(
        "error",
        error?.message ||
          "Insufficient funds. The user does not have enough balance.",
      );
    } finally {
      setFundingDemo(false);
    }
  }

  const performUserPaymentAction = async (
    record: AdminPaymentRecord,
    decision: "approve" | "decline" | "paid",
    type: "deposit" | "withdrawal",
  ) => {
    const actionText =
      decision === "approve"
        ? "approve"
        : decision === "decline"
          ? "decline"
          : "mark as paid";

    if (
      !window.confirm(`Are you sure you want to ${actionText} this ${type}?`)
    ) {
      return;
    }

    setProcessingId(record.id);

    try {
      if (type === "deposit") {
        await postApi("admin_deposit_action", {
          id: record.id,
          decision,
          admin_note: adminNote.trim(),
        });
      } else {
        await postApi("admin_withdrawal_action", {
          id: record.id,
          decision,
          admin_note: adminNote.trim(),
        });
      }

      notify("success", `${type} action completed successfully.`);

      // Reload this user's payment history.
      const result = await getApi<{
        deposits: AdminPaymentRecord[];
        withdrawals: AdminPaymentRecord[];
      }>("admin_payment_requests");

      setDeposits(
        (result.deposits || []).filter(
          (item) => Number(item.user_id) === Number(selectedUser?.id),
        ),
      );

      setWithdrawals(
        (result.withdrawals || []).filter(
          (item) => Number(item.user_id) === Number(selectedUser?.id),
        ),
      );

      setAdminNote("");
    } catch (error) {
      console.error("Payment action failed:", error);
    } finally {
      setProcessingId(null);
    }
  };

  const filteredUsers = users.filter((user) => {
    const query = search.toLowerCase();

    const matchesSearch =
      user.name?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      String(user.id).includes(query);

    const matchesStatus =
      statusFilter === "All" || user.status === statusFilter.toLowerCase();

    return matchesSearch && matchesStatus;
  });

  const formatDate = (date?: string | null) => {
    if (!date) return "Never";
    const parsed = new Date(date.replace(" ", "T"));
    return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleString();
  };

  const formatMoney = (amount: string | number, currency: string) => {
    const value = Number(amount);
    return `${currency} ${
      Number.isFinite(value)
        ? value.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 8,
          })
        : amount
    }`;
  };

  const renderPaymentRows = (
    records: AdminPaymentRecord[],
    type: "deposit" | "withdrawal",
  ) => {
    if (!records.length) {
      return (
        <div className="ref-empty">
          No {type} records found for {selectedUser?.email}.
        </div>
      );
    }

    return (
      <div className="admin-user-payment-list">
        {records.map((item) => (
          <div className="admin-user-payment-item" key={`${type}-${item.id}`}>
            <div className="admin-user-payment-main">
              <div>
                <strong>{item.reference}</strong>
                <p>{formatDate(item.created_at)}</p>
              </div>

              <div className="admin-user-payment-amount">
                <strong>{formatMoney(item.amount, item.currency)}</strong>
                <span className={`status-pill ${item.status}`}>
                  {item.status.replaceAll("_", " ")}
                </span>
              </div>
            </div>

            <div className="admin-user-payment-meta">
              <span>Request ID: #{item.id}</span>
              <span>User ID: #{item.user_id}</span>
              <span>Method: {item.method || type}</span>
              {item.transaction_reference && (
                <span>Transaction: {item.transaction_reference}</span>
              )}
            </div>

            {item.payment_proof && (
              <p>
                <a href={item.payment_proof} target="_blank" rel="noreferrer">
                  View payment proof
                </a>
              </p>
            )}

            {item.admin_note && (
              <p className="admin-user-payment-note">
                Admin note: {item.admin_note}
              </p>
            )}

            <div className="admin-user-payment-actions">
              {type === "deposit" &&
                ["pending", "awaiting_approval"].includes(item.status) && (
                  <>
                    <button
                      type="button"
                      disabled={processingId === item.id}
                      onClick={() =>
                        performUserPaymentAction(item, "approve", "deposit")
                      }
                    >
                      Approve deposit
                    </button>

                    <button
                      type="button"
                      className="danger"
                      disabled={processingId === item.id}
                      onClick={() =>
                        performUserPaymentAction(item, "decline", "deposit")
                      }
                    >
                      Decline
                    </button>
                  </>
                )}

              {type === "withdrawal" && item.status === "pending" && (
                <>
                  <button
                    type="button"
                    disabled={processingId === item.id}
                    onClick={() =>
                      performUserPaymentAction(item, "approve", "withdrawal")
                    }
                  >
                    Approve withdrawal
                  </button>

                  <button
                    type="button"
                    className="danger"
                    disabled={processingId === item.id}
                    onClick={() =>
                      performUserPaymentAction(item, "decline", "withdrawal")
                    }
                  >
                    Decline
                  </button>
                </>
              )}

              {type === "withdrawal" &&
                ["processing", "approved"].includes(item.status) && (
                  <button
                    type="button"
                    disabled={processingId === item.id}
                    onClick={() =>
                      performUserPaymentAction(item, "paid", "withdrawal")
                    }
                  >
                    Mark as paid
                  </button>
                )}

              {processingId === item.id && <span>Processing...</span>}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="admin-users-panel">
      <div className="admin-users-toolbar">
        <input
          type="search"
          placeholder="Search name, email or user ID..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="All">All users</option>
          <option value="Active">Active</option>
          <option value="Blocked">Blocked</option>
        </select>

        <button type="button" onClick={loadUsers}>
          Refresh
        </button>
      </div>

      <div className="admin-users-count">
        Showing {filteredUsers.length} of {users.length} users
      </div>

      {loading ? (
        <div className="ref-empty">Loading users...</div>
      ) : filteredUsers.length === 0 ? (
        <div className="ref-empty">No users found.</div>
      ) : (
        <div className="admin-users-table-wrap">
          <table className="admin-users-table">
            <thead>
              <tr>
                <th>User</th>
                <th>User ID</th>
                <th>Role</th>
                <th>Wallet currencies</th>
                <th>Last login</th>
                <th>Registered</th>
                <th>2FA</th>
                <th>Status</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.map((user) => (
                <tr
                  key={user.id}
                  onClick={() => openUser(user)}
                  className="admin-user-clickable"
                >
                  <td>
                    <strong>{user.name}</strong>
                    <span>{user.email}</span>
                  </td>
                  <td>#{user.id}</td>
                  <td>
                    <span className={`status-pill ${user.role}`}>
                      {user.role === "admin" ? "Admin" : "User"}
                    </span>
                  </td>
                  <td>{user.currencies || "No wallet"}</td>
                  <td>{formatDate(user.last_login)}</td>
                  <td>{formatDate(user.created_at)}</td>
                  <td>
                    {Number(user.mfa_enabled) > 0 ? "Enabled" : "Disabled"}
                  </td>
                  <td>
                    <span className={`status-pill ${user.status}`}>
                      {user.status}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        openUser(user);
                      }}
                    >
                      View user
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedUser && (
        <div
          className="admin-user-modal-backdrop"
          onClick={() => setSelectedUser(null)}
        >
          <div
            className="admin-user-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="admin-user-modal-header">
              <div>
                <span>User account</span>
                <h2>{selectedUser.name}</h2>
                <p>{selectedUser.email}</p>
              </div>

              <button
                type="button"
                className="admin-user-close"
                onClick={() => setSelectedUser(null)}
              >
                ×
              </button>
            </div>
            <div className="admin-user-wallet-summary">
              <div className="admin-wallet-card real-wallet-card">
                <span className="admin-wallet-label">REAL ACCOUNT BALANCE</span>
                <strong className="admin-wallet-amount">
                  {selectedUser.real_balance_display || "USD 0.00"}
                </strong>
                <span className="admin-wallet-caption">
                  Live wallet balance
                </span>
              </div>

              <div className="admin-wallet-card demo-wallet-card">
                <span className="admin-wallet-label">DEMO ACCOUNT BALANCE</span>
                <strong className="admin-wallet-amount">
                  {selectedUser.demo_balance_display || "USD 0.00"}
                </strong>
                <span className="admin-wallet-caption">
                  Simulated wallet balance
                </span>
              </div>
            </div>
            <div className="admin-user-overview">
              <div>
                <span>User ID</span>
                <strong>#{selectedUser.id}</strong>
              </div>
              <div>
                <span>Account status</span>
                <strong>{selectedUser.status}</strong>
              </div>
              <div>
                <span>Phone</span>
                <strong>{selectedUser.phone_e164 || "Not provided"}</strong>
              </div>
              <div>
                <span>Country code</span>
                <strong>{selectedUser.country_code || "Not provided"}</strong>
              </div>
              <div>
                <span>Wallet currencies</span>
                <strong>{selectedUser.currencies || "None"}</strong>
              </div>
              <div>
                <span>2FA</span>
                <strong>
                  {Number(selectedUser.mfa_enabled) > 0
                    ? "Enabled"
                    : "Disabled"}
                </strong>
              </div>
              <div>
                <span>Registered</span>
                <strong>{formatDate(selectedUser.created_at)}</strong>
              </div>
              <div>
                <span>Last login</span>
                <strong>{formatDate(selectedUser.last_login)}</strong>
              </div>
            </div>

            <div className="admin-real-funding">
              <div className="admin-real-funding-heading">
                <div>
                  <strong>Real Account Management</strong>
                  <p>
                    Credit or debit funds from the user's live trading wallets.
                  </p>
                </div>
                <span>REAL</span>
              </div>

              <div className="admin-wallet-action-switch">
                <button
                  type="button"
                  className={realAction === "credit" ? "active credit" : ""}
                  onClick={() => setRealAction("credit")}
                  disabled={fundingReal}
                >
                  + Credit
                </button>

                <button
                  type="button"
                  className={realAction === "debit" ? "active debit" : ""}
                  onClick={() => setRealAction("debit")}
                  disabled={fundingReal}
                >
                  − Debit
                </button>
              </div>

              {realAction === "debit" && (
                <div className="admin-wallet-debit-warning">
                  You are about to deduct funds from this user's real account.
                  Make sure you select the correct currency.
                </div>
              )}

              <div className="admin-real-funding-fields">
                <label>
                  Currency
                  <select
                    value={realCurrency}
                    onChange={(e) => setRealCurrency(e.target.value)}
                    disabled={fundingReal}
                  >
                    {availableWalletCurrencies.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Amount
                  <input
                    type="number"
                    min="0.00000001"
                    step="0.00000001"
                    placeholder="Enter amount"
                    value={realAmount}
                    onChange={(e) => setRealAmount(e.target.value)}
                    disabled={fundingReal}
                  />
                </label>

                <label>
                  Admin Note
                  <textarea
                    rows={2}
                    maxLength={255}
                    placeholder="Reason for this adjustment..."
                    value={realNote}
                    onChange={(e) => setRealNote(e.target.value)}
                    disabled={fundingReal}
                  />
                </label>
              </div>

              <button
                type="button"
                className={
                  realAction === "debit"
                    ? "admin-wallet-submit debit-submit"
                    : "admin-wallet-submit credit-submit"
                }
                onClick={() => void fundUserRealAccount()}
                disabled={fundingReal}
              >
                {fundingReal
                  ? "Processing..."
                  : realAction === "credit"
                    ? `Credit ${realCurrency} to Real Account`
                    : `Debit ${realCurrency} from Real Account`}
              </button>

              {realFundingResult && (
                <p
                  className={
                    realFundingResult.toLowerCase().includes("insufficient") ||
                    realFundingResult.toLowerCase().includes("unable")
                      ? "admin-real-funding-error"
                      : "admin-real-funding-result"
                  }
                >
                  {realFundingResult.toLowerCase().includes("insufficient") ||
                  realFundingResult.toLowerCase().includes("unable")
                    ? realFundingResult
                    : `Latest ${realCurrency} wallet balance: ${realFundingResult}`}
                </p>
              )}
            </div>

            <div className="admin-demo-funding">
              <div className="admin-demo-funding-heading">
                <div>
                  <h3>Demo Account Management</h3>
                  <p>
                    Credit or debit simulated funds in the user's demo wallets.
                  </p>
                </div>
                <span>DEMO</span>
              </div>

              <div className="admin-wallet-action-switch">
                <button
                  type="button"
                  className={demoAction === "credit" ? "active credit" : ""}
                  onClick={() => setDemoAction("credit")}
                  disabled={fundingDemo}
                >
                  + Credit
                </button>

                <button
                  type="button"
                  className={demoAction === "debit" ? "active debit" : ""}
                  onClick={() => setDemoAction("debit")}
                  disabled={fundingDemo}
                >
                  − Debit
                </button>
              </div>

              {demoAction === "debit" && (
                <div className="admin-wallet-debit-warning">
                  You are about to deduct funds from this user's demo account.
                  Only the selected currency will be affected.
                </div>
              )}

              <div className="admin-demo-funding-form">
                <label>
                  Currency
                  <select
                    value={demoCurrency}
                    onChange={(e) => setDemoCurrency(e.target.value)}
                    disabled={fundingDemo}
                  >
                    {availableWalletCurrencies.map((currency) => (
                      <option key={currency} value={currency}>
                        {currency}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Amount
                  <input
                    type="number"
                    min="0.00000001"
                    step="0.00000001"
                    placeholder="Enter amount"
                    value={demoAmount}
                    onChange={(e) => setDemoAmount(e.target.value)}
                    disabled={fundingDemo}
                  />
                </label>

                <label className="admin-demo-funding-note">
                  Admin Note
                  <textarea
                    rows={2}
                    maxLength={255}
                    placeholder="Reason for this adjustment..."
                    value={demoNote}
                    onChange={(e) => setDemoNote(e.target.value)}
                    disabled={fundingDemo}
                  />
                </label>

                <button
                  type="button"
                  className={
                    demoAction === "debit"
                      ? "admin-wallet-submit debit-submit"
                      : "admin-wallet-submit credit-submit"
                  }
                  onClick={() => void fundUserDemoAccount()}
                  disabled={fundingDemo}
                >
                  {fundingDemo
                    ? "Processing..."
                    : demoAction === "credit"
                      ? `Credit ${demoCurrency} to Demo Account`
                      : `Debit ${demoCurrency} from Demo Account`}
                </button>

                {demoFundingResult && (
                  <p
                    className={
                      demoFundingResult
                        .toLowerCase()
                        .includes("insufficient") ||
                      demoFundingResult.toLowerCase().includes("unable")
                        ? "admin-real-funding-error"
                        : "admin-real-funding-result"
                    }
                  >
                    {demoFundingResult.toLowerCase().includes("insufficient") ||
                    demoFundingResult.toLowerCase().includes("unable")
                      ? demoFundingResult
                      : `Latest ${demoCurrency} wallet balance: ${demoFundingResult}`}
                  </p>
                )}
              </div>
            </div>

            <div className="admin-user-history">
              <h3>Financial activity</h3>

              <div className="admin-user-history-tabs">
                <button
                  type="button"
                  className={historyTab === "deposits" ? "active" : ""}
                  onClick={() => setHistoryTab("deposits")}
                >
                  Deposits ({deposits.length})
                </button>

                <button
                  type="button"
                  className={historyTab === "withdrawals" ? "active" : ""}
                  onClick={() => setHistoryTab("withdrawals")}
                >
                  Withdrawals ({withdrawals.length})
                </button>
              </div>

              <label className="admin-user-note-label">
                Admin note for your next action
                <textarea
                  value={adminNote}
                  onChange={(event) => setAdminNote(event.target.value)}
                  placeholder="Optional note..."
                  rows={2}
                />
              </label>

              {loadingHistory ? (
                <div className="ref-empty">Loading financial history...</div>
              ) : historyTab === "deposits" ? (
                renderPaymentRows(deposits, "deposit")
              ) : (
                renderPaymentRows(withdrawals, "withdrawal")
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminPaymentsPanel({
  initialView = "all",
}: {
  initialView?: "all" | "withdrawals";
}) {
  const [view, setView] = useState<"all" | "deposits" | "withdrawals">(
    initialView,
  );
  const [deposits, setDeposits] = useState<AdminPaymentRecord[]>([]);
  const [withdrawals, setWithdrawals] = useState<AdminPaymentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<AdminPaymentRecord | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);

    try {
      const response = await getApi<{
        deposits: AdminPaymentRecord[];
        withdrawals: AdminPaymentRecord[];
      }>("admin_payment_requests");

      setDeposits(response.deposits || []);
      setWithdrawals(response.withdrawals || []);
    } catch {
      // getApi displays the error notification.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  const allRecords =
    view === "deposits"
      ? deposits
      : view === "withdrawals"
        ? withdrawals
        : [...deposits, ...withdrawals];

  const filteredRecords = allRecords.filter((item) => {
    const userName = `${item.first_name || ""} ${item.last_name || ""}`;

    const matchesSearch = [
      item.reference,
      item.email,
      userName,
      item.currency,
      item.amount,
      item.method,
      item.status,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" ||
      item.status.toLowerCase() === filter.toLowerCase() ||
      (filter === "Processing" && item.status === "processing");

    return matchesSearch && matchesFilter;
  });

  const performAction = async (
    record: AdminPaymentRecord,
    decision: "approve" | "decline" | "paid",
  ) => {
    const actionLabel = {
      approve:
        record.request_type === "deposit"
          ? "approve this deposit"
          : "approve this withdrawal for processing",
      decline: "decline this request",
      paid: "mark this withdrawal as paid",
    }[decision];

    if (!window.confirm(`Are you sure you want to ${actionLabel}?`)) {
      return;
    }

    setSaving(true);

    try {
      if (record.request_type === "deposit") {
        await postApi("admin_deposit_action", {
          id: record.id,
          decision,
          admin_note: adminNote.trim(),
        });
      } else {
        await postApi("admin_withdrawal_action", {
          id: record.id,
          decision,
          admin_note: adminNote.trim(),
        });
      }

      setSelected(null);
      setAdminNote("");
      await loadPayments();
    } catch {
      // postApi displays the API error notification.
    } finally {
      setSaving(false);
    }
  };

  const formatAmount = (item: AdminPaymentRecord) =>
    `${item.currency} ${Number(item.amount).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const statusLabel = (item: AdminPaymentRecord) => {
    if (item.request_type === "withdrawal" && item.status === "pending") {
      return "Pending";
    }

    return item.status.charAt(0).toUpperCase() + item.status.slice(1);
  };

  return (
    <>
      <div className="admin-payment-toolbar">
        <div className="admin-payment-tabs">
          {initialView !== "withdrawals" && (
            <button
              type="button"
              className={view === "all" ? "active" : ""}
              onClick={() => setView("all")}
            >
              All payments
            </button>
          )}

          <button
            type="button"
            className={view === "deposits" ? "active" : ""}
            onClick={() => setView("deposits")}
          >
            Deposits ({deposits.length})
          </button>

          <button
            type="button"
            className={view === "withdrawals" ? "active" : ""}
            onClick={() => setView("withdrawals")}
          >
            Withdrawals ({withdrawals.length})
          </button>
        </div>

        <button
          type="button"
          className="admin-payment-refresh"
          onClick={() => void loadPayments()}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="ref-tools admin-payment-search">
        <label>
          <Search size={18} />
          <input
            aria-label="Search payment requests"
            placeholder="Search user, email, reference or currency"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>

        <select
          aria-label="Filter payment status"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="All">All statuses</option>
          <option value="pending">Pending</option>
          <option value="awaiting_approval">Awaiting approval</option>
          <option value="processing">Processing</option>
          <option value="approved">Approved</option>
          <option value="paid">Paid</option>
          <option value="declined">Declined</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="admin-payment-summary">
        <div>
          <span>Total deposits</span>
          <strong>{deposits.length}</strong>
        </div>
        <div>
          <span>Total withdrawals</span>
          <strong>{withdrawals.length}</strong>
        </div>
        <div>
          <span>Pending deposits</span>
          <strong>
            {
              deposits.filter((x) =>
                ["pending", "awaiting_approval"].includes(x.status),
              ).length
            }
          </strong>
        </div>
        <div>
          <span>Pending withdrawals</span>
          <strong>
            {
              withdrawals.filter((x) =>
                ["pending", "processing"].includes(x.status),
              ).length
            }
          </strong>
        </div>
      </div>

      <div className="ref-table-wrap">
        <table className="ref-table admin-payment-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Reference</th>
              <th>Type</th>
              <th>Method</th>
              <th>Amount</th>
              <th>Date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredRecords.map((item) => {
              const pendingDeposit =
                item.request_type === "deposit" &&
                ["pending", "awaiting_approval"].includes(item.status);

              const pendingWithdrawal =
                item.request_type === "withdrawal" && item.status === "pending";

              const processingWithdrawal =
                item.request_type === "withdrawal" &&
                item.status === "processing";

              return (
                <tr
                  key={`${item.request_type}-${item.id}`}
                  className="admin-payment-row"
                  onClick={() => {
                    setSelected(item);
                    setAdminNote(item.admin_note || "");
                  }}
                >
                  <td>
                    <div className="admin-payment-user">
                      <strong>
                        {item.first_name} {item.last_name}
                      </strong>
                      <small>{item.email}</small>
                    </div>
                  </td>

                  <td>{item.reference}</td>

                  <td>
                    <span className={`admin-payment-type ${item.request_type}`}>
                      {item.request_type}
                    </span>
                  </td>

                  <td>{item.method === "bank" ? "Bank transfer" : "Crypto"}</td>

                  <td>{formatAmount(item)}</td>
                  <td>{item.created_at}</td>

                  <td>
                    <span
                      className={`admin-badge ${item.status.toLowerCase()}`}
                    >
                      {statusLabel(item)}
                    </span>
                  </td>

                  <td>
                    <div
                      className="admin-payment-actions"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelected(item);
                          setAdminNote(item.admin_note || "");
                        }}
                      >
                        View
                      </button>

                      {pendingDeposit && (
                        <>
                          <button
                            type="button"
                            className="payment-approve"
                            disabled={saving}
                            onClick={() => void performAction(item, "approve")}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="payment-decline"
                            disabled={saving}
                            onClick={() => void performAction(item, "decline")}
                          >
                            Decline
                          </button>
                        </>
                      )}

                      {pendingWithdrawal && (
                        <>
                          <button
                            type="button"
                            className="payment-approve"
                            disabled={saving}
                            onClick={() => void performAction(item, "approve")}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="payment-decline"
                            disabled={saving}
                            onClick={() => void performAction(item, "decline")}
                          >
                            Decline
                          </button>
                        </>
                      )}

                      {processingWithdrawal && (
                        <button
                          type="button"
                          className="payment-approve"
                          disabled={saving}
                          onClick={() => void performAction(item, "paid")}
                        >
                          Mark paid
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}

            {!filteredRecords.length && (
              <tr>
                <td colSpan={8} className="admin-payment-empty">
                  {loading
                    ? "Loading payment requests..."
                    : "No payment requests found."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div
          className="admin-payment-overlay"
          onClick={() => setSelected(null)}
        >
          <section
            className="admin-payment-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-payment-modal-header">
              <div>
                <small>PAYMENT REQUEST DETAILS</small>
                <h2>
                  {selected.request_type === "deposit"
                    ? "Deposit request"
                    : "Withdrawal request"}
                </h2>
              </div>

              <button type="button" onClick={() => setSelected(null)}>
                ×
              </button>
            </div>

            <div className="admin-payment-amount">
              <span>Request amount</span>
              <strong>{formatAmount(selected)}</strong>
              <span className={`admin-badge ${selected.status}`}>
                {statusLabel(selected)}
              </span>
            </div>

            <div className="admin-payment-details">
              <h3>User information</h3>
              <p>
                <span>Name</span>
                <strong>
                  {selected.first_name} {selected.last_name}
                </strong>
              </p>
              <p>
                <span>Email</span>
                <strong>{selected.email}</strong>
              </p>
              <p>
                <span>User ID</span>
                <strong>{selected.user_id}</strong>
              </p>

              <h3>Transaction information</h3>
              <p>
                <span>Reference</span>
                <strong>{selected.reference}</strong>
              </p>
              <p>
                <span>Type</span>
                <strong>{selected.request_type}</strong>
              </p>
              <p>
                <span>Method</span>
                <strong>{selected.method}</strong>
              </p>
              <p>
                <span>Currency</span>
                <strong>{selected.currency}</strong>
              </p>
              <p>
                <span>Date submitted</span>
                <strong>{selected.created_at}</strong>
              </p>

              {selected.transaction_reference && (
                <p>
                  <span>Transaction reference</span>
                  <strong>{selected.transaction_reference}</strong>
                </p>
              )}

              {selected.payment_proof && (
                <p>
                  <span>Payment proof</span>
                  <a
                    href={selected.payment_proof}
                    target="_blank"
                    rel="noreferrer"
                  >
                    View proof
                  </a>
                </p>
              )}

              <h3>
                {selected.request_type === "deposit"
                  ? "Payment details"
                  : "Receiving details"}
              </h3>

              {Object.entries(selected.payment_details || {}).map(
                ([key, value]) => (
                  <p key={key}>
                    <span>{key.replaceAll("_", " ")}</span>
                    <strong>
                      {typeof value === "string" || typeof value === "number"
                        ? String(value)
                        : JSON.stringify(value)}
                    </strong>
                  </p>
                ),
              )}

              {selected.admin_note && (
                <>
                  <h3>Previous admin note</h3>
                  <p className="admin-payment-note">{selected.admin_note}</p>
                </>
              )}
            </div>

            <label className="admin-payment-note-label">
              Message / note to user
              <textarea
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Add an optional message. This will be included in the user's email."
                rows={3}
              />
            </label>

            <div className="admin-payment-modal-actions">
              {selected.request_type === "deposit" &&
                ["pending", "awaiting_approval"].includes(selected.status) && (
                  <>
                    <button
                      type="button"
                      className="payment-approve"
                      disabled={saving}
                      onClick={() => void performAction(selected, "approve")}
                    >
                      {saving ? "Processing..." : "Approve deposit"}
                    </button>
                    <button
                      type="button"
                      className="payment-decline"
                      disabled={saving}
                      onClick={() => void performAction(selected, "decline")}
                    >
                      Decline deposit
                    </button>
                  </>
                )}

              {selected.request_type === "withdrawal" &&
                selected.status === "pending" && (
                  <>
                    <button
                      type="button"
                      className="payment-approve"
                      disabled={saving}
                      onClick={() => void performAction(selected, "approve")}
                    >
                      Approve for processing
                    </button>
                    <button
                      type="button"
                      className="payment-decline"
                      disabled={saving}
                      onClick={() => void performAction(selected, "decline")}
                    >
                      Decline withdrawal
                    </button>
                  </>
                )}

              {selected.request_type === "withdrawal" &&
                selected.status === "processing" && (
                  <button
                    type="button"
                    className="payment-approve"
                    disabled={saving}
                    onClick={() => void performAction(selected, "paid")}
                  >
                    Mark withdrawal as paid
                  </button>
                )}

              <button
                type="button"
                className="admin-payment-close"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

export default function AdminPreview() {
  const [tab, setTab] = useState("Users"),
    [filter, setFilter] = useState("All"),
    [search, setSearch] = useState("");
  const def = definitions[tab];
  return (
    <>
      <div className="admin-tabs" aria-label="Administration sections">
        {tabs.map((x) => (
          <button
            key={x}
            onClick={() => {
              setTab(x);
              setFilter("All");
              setSearch("");
            }}
            className={tab === x ? "active" : ""}
          >
            {x}
          </button>
        ))}
      </div>
      {tab === "Users" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <div className="ref-header">
            <h1>Users</h1>
          </div>

          <AdminUsersPanel />
        </section>
      ) : tab === "Branding" ? (
        <section className="section-card">
          <BrandingSettings />
        </section>
      ) : tab === "Payments" || tab === "Withdrawals" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <div className="ref-header">
            <h1>{tab}</h1>
          </div>

          <AdminPaymentsPanel
            initialView={tab === "Withdrawals" ? "withdrawals" : "all"}
          />
        </section>
      ) : (
        <section className="ref-panel ref-full admin-ref-panel">
          <div className="ref-header">
            <h1>{tab}</h1>
            <div className="ref-tools">
              <label>
                <Search size={18} />
                <input
                  aria-label={`Search ${tab}`}
                  placeholder={`Search for ${tab.toLowerCase()}`}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <select
                aria-label="Filter admin records"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                {[
                  "All",
                  "Active",
                  "Blocked",
                  "Verified",
                  "Unverified",
                  "Pending",
                  "Approved",
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="ref-table-wrap">
            <table className="ref-table">
              <thead>
                <tr>
                  {def.heads.map((x) => (
                    <th key={x}>{x}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {def.rows
                  .filter(
                    (r) =>
                      (filter === "All" ||
                        r.some(
                          (x) => x.toLowerCase() === filter.toLowerCase(),
                        )) &&
                      r.join(" ").toLowerCase().includes(search.toLowerCase()),
                  )
                  .map((row, i) => (
                    <tr key={i}>
                      {row.map((x, j) => (
                        <td key={j}>
                          {tab === "Users" && j === 0 ? (
                            <div className="admin-person">
                              <span>
                                {x
                                  .split("|")[0]
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")}
                              </span>
                              <div>
                                <strong>{x.split("|")[0]}</strong>
                                <small>{x.split("|")[1]}</small>
                              </div>
                            </div>
                          ) : [
                              "Active",
                              "Verified",
                              "Unverified",
                              "Pending",
                              "Approved",
                              "Blocked",
                            ].includes(x) ? (
                            <span className={"admin-badge " + x.toLowerCase()}>
                              {x}
                            </span>
                          ) : (
                            x
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
