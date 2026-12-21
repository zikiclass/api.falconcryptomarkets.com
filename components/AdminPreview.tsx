"use client";
import { useCallback, useEffect, useState } from "react";
import { getApi, postApi, notify } from "../lib/api";
import { Search } from "lucide-react";
import { BrandingSettings } from "./Branding";
import { AdminInvestmentsPanel } from "./AdminInvestmentsPanel";
import { AdminEstatePanel } from "./AdminEstatePanel";
import AdminReferralManager from "./AdminReferralManager";
import AdminIdentityVerification from "./AdminIdentityVerification";
import AdminAccountLevels from "./AdminAccountLevels";
import AdminTradeManager from "./AdminTradeManager";
import AdminCopyTradingPanel from "./AdminCopyTradingPanel";
import AdminUserPortfolioMetrics from "./AdminUserPortfolioMetrics";
import Swal from "sweetalert2";
const tabs = [
  "Users",
  "Referrals",
  "Payments",
  "Verifications",
  "Account Levels",
  "Withdrawals",
  "Experts",
  "Trades",
  "Signals",
  "Card Requests",
  "Cards",
  "Subscriptions",
  "Copy Trading",
  "Wallets",
  "Investments",
  "Real Estate",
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
  Wallets: {
    heads: [
      "User",
      "Wallet",
      "Address",
      "Network",
      "Connected",
      "Status",
      "Action",
    ],
    rows: [],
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
  status: "active" | "suspended" | "blocked";

  mfa_enabled: number;
  mfa_required?: number;

  status_reason?: string | null;
  suspension_until?: string | null;
  force_password_change?: number;

  auth_version?: number;

  phone_e164?: string;
  country_code?: string;
  currencies?: string;

  real_balance_display?: string;
  demo_balance_display?: string;

  created_at?: string;
  last_login?: string;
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
  async function changeUserRole() {
    if (!selectedUser) return;

    const newRole = selectedUser.role === "admin" ? "user" : "admin";

    const result = await Swal.fire({
      title:
        newRole === "admin"
          ? "Promote to administrator?"
          : "Revoke administrator access?",
      html: `
      <p>${selectedUser.name}</p>
      <p>${selectedUser.email}</p>
      <p>New role: <strong>${newRole.toUpperCase()}</strong></p>
    `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Confirm change",
      cancelButtonText: "Cancel",
      confirmButtonColor: newRole === "admin" ? "#16a34a" : "#dc2626",
      background: "#10151d",
      color: "#ffffff",
    });

    if (!result.isConfirmed) return;

    try {
      Swal.fire({
        title: "Updating permissions...",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      await postApi("admin_user_role", {
        user_id: selectedUser.id,
        role: newRole,
      });

      await Swal.fire({
        icon: "success",
        title: "Role updated",
        text: `User is now ${newRole}.`,
        background: "#10151d",
        color: "#ffffff",
      });

      await loadUsers();

      setSelectedUser((previous) =>
        previous ? { ...previous, role: newRole } : null,
      );
    } catch (error: any) {
      Swal.fire({
        icon: "error",
        title: "Unable to update role",
        text: error?.message || "Something went wrong.",
        background: "#10151d",
        color: "#ffffff",
      });
    }
  }
  async function sendUserDashboardMessage() {
    if (!selectedUser) return;

    const result = await Swal.fire({
      title: "Send Dashboard Message",
      input: "textarea",
      inputLabel: "Message",
      inputPlaceholder: "Write a message for this user...",
      inputAttributes: {
        maxlength: "10000",
      },
      showCancelButton: true,
      confirmButtonText: "Continue",
      background: "#10151d",
      color: "#ffffff",
      inputValidator: (value) =>
        !value?.trim() ? "Message cannot be empty." : null,
    });

    if (!result.isConfirmed) return;

    const typeResult = await Swal.fire({
      title: "Message category",
      input: "select",
      inputOptions: {
        info: "Information",
        success: "Success",
        warning: "Warning",
        danger: "Important warning",
        announcement: "Announcement",
      },
      inputValue: "info",
      showCancelButton: true,
      background: "#10151d",
      color: "#ffffff",
    });

    if (!typeResult.isConfirmed) return;

    try {
      await postApi("admin_user_message", {
        user_id: selectedUser.id,
        title: "Message from Account Management",
        message: result.value.trim(),
        type: typeResult.value,
      });

      await Swal.fire({
        icon: "success",
        title: "Message delivered",
        text: "The message is now available in the user's dashboard.",
        background: "#10151d",
        color: "#ffffff",
      });
    } catch (error: any) {
      notify("error", error?.message || "Could not send message.");
    }
  }
  async function changeUserStatus(status: "active" | "suspended" | "blocked") {
    if (!selectedUser) return;

    let reason = "";
    let suspensionUntil = "";

    if (status !== "active") {
      const result = await Swal.fire({
        title:
          status === "suspended"
            ? "Suspend this account?"
            : "Disable this account?",
        input: "textarea",
        inputLabel: "Reason for this action",
        inputPlaceholder: "Explain why this account is being restricted...",
        inputAttributes: {
          maxlength: "500",
        },
        showCancelButton: true,
        confirmButtonText: "Continue",
        confirmButtonColor: "#dc2626",
        background: "#10151d",
        color: "#ffffff",
        inputValidator: (value) =>
          !value?.trim() ? "A reason is required." : null,
      });

      if (!result.isConfirmed) return;

      reason = result.value.trim();

      if (status === "suspended") {
        const duration = await Swal.fire({
          title: "Suspension duration",
          input: "select",
          inputOptions: {
            "1": "24 hours",
            "3": "3 days",
            "7": "7 days",
            "30": "30 days",
            "0": "Until manually restored",
          },
          inputPlaceholder: "Choose duration",
          showCancelButton: true,
          background: "#10151d",
          color: "#ffffff",
          inputValidator: (value) =>
            value === "" ? "Choose a duration." : null,
        });

        if (!duration.isConfirmed) return;

        const days = Number(duration.value);

        if (days > 0) {
          const expiry = new Date();
          expiry.setDate(expiry.getDate() + days);

          suspensionUntil = expiry.toISOString().slice(0, 19).replace("T", " ");
        }
      }
    } else {
      const confirmation = await Swal.fire({
        title: "Reactivate account?",
        text: "The user will be allowed to log in again.",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Reactivate",
        background: "#10151d",
        color: "#ffffff",
      });

      if (!confirmation.isConfirmed) return;
    }

    try {
      Swal.fire({
        title: "Updating account...",
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      await postApi("admin_user_status", {
        user_id: selectedUser.id,
        status,
        reason,
        suspension_until: suspensionUntil,
      });

      await Swal.fire({
        icon: "success",
        title: "Account updated",
        text: `Account status is now ${status}.`,
        background: "#10151d",
        color: "#ffffff",
      });

      await loadUsers();

      setSelectedUser((previous) =>
        previous
          ? {
              ...previous,
              status,
              status_reason: reason,
              suspension_until: suspensionUntil || null,
            }
          : null,
      );
    } catch (error: any) {
      Swal.fire({
        icon: "error",
        title: "Action failed",
        text: error?.message || "Unable to update account.",
        background: "#10151d",
        color: "#ffffff",
      });
    }
  }
  async function manageUserSecurity(
    operation:
      | "disable_2fa"
      | "require_2fa"
      | "reset_2fa"
      | "force_password_change"
      | "logout_all",
  ) {
    if (!selectedUser) return;

    const descriptions: Record<string, string> = {
      disable_2fa: "Disable two-factor authentication.",
      require_2fa: "Require the user to enroll in two-factor authentication.",
      reset_2fa: "Reset existing enrollment and require fresh verification.",
      force_password_change: "Require the user to change their password.",
      logout_all: "Invalidate all existing sessions.",
    };

    const confirm = await Swal.fire({
      title: "Confirm security action",
      text: descriptions[operation],
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Proceed",
      background: "#10151d",
      color: "#ffffff",
    });

    if (!confirm.isConfirmed) return;

    try {
      await postApi("admin_user_security", {
        user_id: selectedUser.id,
        operation,
      });

      await Swal.fire({
        icon: "success",
        title: "Security updated",
        text: "The security action was completed.",
        background: "#10151d",
        color: "#ffffff",
      });

      await loadUsers();
    } catch (error: any) {
      Swal.fire({
        icon: "error",
        title: "Security action failed",
        text: error?.message || "Unable to update security.",
        background: "#10151d",
        color: "#ffffff",
      });
    }
  }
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
          <option value="Suspended">Suspended</option>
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
            <div className="admin-account-actions">
              <div className="admin-account-actions-heading">
                <div>
                  <h3>Account Actions</h3>
                  <p>Manage permissions, account access and security.</p>
                </div>
                <span>ADMIN CONTROL</span>
              </div>

              <div className="admin-action-grid">
                {selectedUser.role !== "admin" ? (
                  <button
                    type="button"
                    className="admin-action-card promote"
                    onClick={() => void changeUserRole()}
                  >
                    <strong>♛ Promote to Admin</strong>
                    <span>Grant administrator permissions.</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="admin-action-card danger"
                    onClick={() => void changeUserRole()}
                  >
                    <strong>Revoke Admin Access</strong>
                    <span>Return this account to a normal user.</span>
                  </button>
                )}

                {selectedUser.status === "active" ? (
                  <>
                    <button
                      type="button"
                      className="admin-action-card warning"
                      onClick={() => void changeUserStatus("suspended")}
                    >
                      <strong>Temporarily Suspend</strong>
                      <span>Restrict access for a specified duration.</span>
                    </button>

                    <button
                      type="button"
                      className="admin-action-card danger"
                      onClick={() => void changeUserStatus("blocked")}
                    >
                      <strong>Disable Account</strong>
                      <span>Block access until manually restored.</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="admin-action-card success"
                    onClick={() => void changeUserStatus("active")}
                  >
                    <strong>Reactivate Account</strong>
                    <span>Restore account access.</span>
                  </button>
                )}

                <button
                  type="button"
                  className="admin-action-card"
                  onClick={() => void manageUserSecurity("disable_2fa")}
                >
                  <strong>Disable 2FA</strong>
                  <span>Remove the current 2FA requirement.</span>
                </button>

                <button
                  type="button"
                  className="admin-action-card"
                  onClick={() => void manageUserSecurity("require_2fa")}
                >
                  <strong>Require 2FA</strong>
                  <span>Require verified enrollment.</span>
                </button>

                <button
                  type="button"
                  className="admin-action-card warning"
                  onClick={() => void manageUserSecurity("reset_2fa")}
                >
                  <strong>Reset 2FA</strong>
                  <span>Revoke enrollment and require re-enrollment.</span>
                </button>

                <button
                  type="button"
                  className="admin-action-card"
                  onClick={() =>
                    void manageUserSecurity("force_password_change")
                  }
                >
                  <strong>Force Password Change</strong>
                  <span>Require a new password at next login.</span>
                </button>

                <button
                  type="button"
                  className="admin-action-card danger"
                  onClick={() => void manageUserSecurity("logout_all")}
                >
                  <strong>Logout All Devices</strong>
                  <span>Invalidate all existing sessions.</span>
                </button>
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
            <div className="admin-user-portfolio-section">
              <div className="admin-user-portfolio-heading">
                <div>
                  <h3>Portfolio & Progress Management</h3>
                  <p>
                    View this user's portfolio allocation, trading progress, and
                    signal strength. You can also configure their progress
                    targets.
                  </p>
                </div>
              </div>

              <AdminUserPortfolioMetrics userId={Number(selectedUser.id)} />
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

type AdminVirtualCardRequest = {
  id: number;
  user_id: number;
  reference: string;
  card_type: string;
  currency: string;
  purpose: string | null;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  created_at: string;
  reviewed_at?: string | null;
  first_name?: string;
  last_name?: string;
  name?: string;
  email: string;
};

function AdminCardRequests() {
  const [requests, setRequests] = useState<AdminVirtualCardRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<AdminVirtualCardRequest | null>(
    null,
  );
  const [adminNote, setAdminNote] = useState("");
  const [saving, setSaving] = useState(false);

  const loadRequests = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const result = await getApi<{
        requests?: AdminVirtualCardRequest[];
        applications?: AdminVirtualCardRequest[];
      }>("admin_card_requests");

      setRequests(result.requests || result.applications || []);
    } catch (error) {
      console.error("Could not load card applications:", error);
      notify("error", "Unable to load virtual card applications.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const getApplicantName = (item: AdminVirtualCardRequest) => {
    const fullName = `${item.first_name || ""} ${item.last_name || ""}`.trim();
    return fullName || item.name || "Unknown user";
  };

  const formatDate = (value?: string | null) => {
    if (!value) return "Not available";

    const date = new Date(value.replace(" ", "T"));
    return Number.isNaN(date.getTime())
      ? value
      : date.toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        });
  };

  const filteredRequests = requests.filter((item) => {
    const query = search.trim().toLowerCase();

    const matchesSearch = [
      getApplicantName(item),
      item.email,
      item.reference,
      String(item.id),
      String(item.user_id),
      item.currency,
      item.status,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query);

    const matchesFilter =
      filter === "all" || item.status.toLowerCase() === filter;

    return matchesSearch && matchesFilter;
  });

  const counts = {
    total: requests.length,
    pending: requests.filter((item) => item.status === "pending").length,
    approved: requests.filter((item) => item.status === "approved").length,
    rejected: requests.filter((item) => item.status === "rejected").length,
  };

  const openRequest = (item: AdminVirtualCardRequest) => {
    setSelected(item);
    setAdminNote(item.admin_note || "");
  };

  const reviewRequest = async (decision: "approved" | "rejected") => {
    if (!selected || saving) return;

    const applicant = getApplicantName(selected);

    const confirmed = window.confirm(
      `Are you sure you want to ${decision === "approved" ? "approve" : "reject"} the virtual card application from ${applicant}?`,
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      await postApi("admin_card_decision", {
        application_id: selected.id,
        decision,
        admin_note: adminNote.trim(),
      });

      notify(
        "success",
        `Card application ${decision === "approved" ? "approved" : "rejected"} successfully.`,
      );

      setSelected(null);
      setAdminNote("");
      await loadRequests(true);
    } catch (error: any) {
      console.error("Card application review failed:", error);
      notify(
        "error",
        error?.message || "Unable to update this card application.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fcm-admin-cards">
      <div className="fcm-admin-cards-heading">
        <div>
          <span className="fcm-admin-eyebrow">CARD MANAGEMENT</span>
          <h2>Virtual Card Applications</h2>
          <p>Review and manage virtual card applications submitted by users.</p>
        </div>

        <button
          type="button"
          className="fcm-admin-card-refresh"
          onClick={() => void loadRequests(true)}
          disabled={refreshing || loading}
        >
          <span className={refreshing ? "fcm-refresh-spinning" : ""}>↻</span>
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="fcm-admin-card-stats">
        <div className="fcm-admin-card-stat">
          <span className="fcm-stat-icon total">▤</span>
          <div>
            <small>Total applications</small>
            <strong>{counts.total}</strong>
          </div>
        </div>

        <div className="fcm-admin-card-stat">
          <span className="fcm-stat-icon pending">◷</span>
          <div>
            <small>Pending review</small>
            <strong>{counts.pending}</strong>
          </div>
        </div>

        <div className="fcm-admin-card-stat">
          <span className="fcm-stat-icon approved">✓</span>
          <div>
            <small>Approved</small>
            <strong>{counts.approved}</strong>
          </div>
        </div>

        <div className="fcm-admin-card-stat">
          <span className="fcm-stat-icon rejected">×</span>
          <div>
            <small>Rejected</small>
            <strong>{counts.rejected}</strong>
          </div>
        </div>
      </div>

      <div className="fcm-admin-card-toolbar">
        <label className="fcm-admin-card-search">
          <Search size={18} />
          <input
            type="search"
            placeholder="Search user, email, reference or ID..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filter card applications"
        >
          <option value="all">All applications</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="fcm-admin-card-table-wrap">
        <table className="fcm-admin-card-table">
          <thead>
            <tr>
              <th>Applicant</th>
              <th>Reference</th>
              <th>Card type</th>
              <th>Currency</th>
              <th>Date submitted</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {filteredRequests.map((item) => (
              <tr key={item.id}>
                <td>
                  <div className="fcm-admin-applicant">
                    <span className="fcm-admin-avatar">
                      {getApplicantName(item).charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <strong>{getApplicantName(item)}</strong>
                      <small>{item.email}</small>
                    </div>
                  </div>
                </td>

                <td>
                  <strong className="fcm-admin-reference">
                    {item.reference}
                  </strong>
                  <small className="fcm-admin-subtext">
                    Application #{item.id}
                  </small>
                </td>

                <td>
                  <span className="fcm-admin-card-type">
                    {item.card_type || "Virtual"}
                  </span>
                </td>

                <td>{item.currency}</td>
                <td>{formatDate(item.created_at)}</td>

                <td>
                  <span className={`fcm-admin-status ${item.status}`}>
                    <span />
                    {item.status}
                  </span>
                </td>

                <td>
                  <button
                    type="button"
                    className="fcm-admin-review-btn"
                    onClick={() => openRequest(item)}
                  >
                    Review
                    <span>→</span>
                  </button>
                </td>
              </tr>
            ))}

            {!loading && filteredRequests.length === 0 && (
              <tr>
                <td colSpan={7}>
                  <div className="fcm-admin-card-empty">
                    <span>▤</span>
                    <strong>No applications found</strong>
                    <p>
                      {requests.length
                        ? "Try changing your search or status filter."
                        : "Virtual card applications will appear here when users submit them."}
                    </p>
                  </div>
                </td>
              </tr>
            )}

            {loading && (
              <tr>
                <td colSpan={7}>
                  <div className="fcm-admin-card-empty">
                    Loading card applications...
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div
          className="fcm-admin-review-overlay"
          onClick={() => !saving && setSelected(null)}
        >
          <section
            className="fcm-admin-review-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="fcm-admin-review-header">
              <div>
                <span className="fcm-admin-eyebrow">APPLICATION REVIEW</span>
                <h2>Virtual card request</h2>
                <p>
                  Review the applicant's information before making a decision.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelected(null)}
                disabled={saving}
                aria-label="Close review"
              >
                ×
              </button>
            </div>

            <div className="fcm-admin-review-banner">
              <div className="fcm-admin-review-card-icon">▰</div>
              <div>
                <span>FALCON CRYPTO MARKETS</span>
                <strong>Virtual Card Application</strong>
                <small>{selected.reference}</small>
              </div>
              <span className={`fcm-admin-status ${selected.status}`}>
                <span />
                {selected.status}
              </span>
            </div>

            <div className="fcm-admin-review-section">
              <h3>Applicant information</h3>

              <div className="fcm-admin-review-grid">
                <div>
                  <small>Full name</small>
                  <strong>{getApplicantName(selected)}</strong>
                </div>
                <div>
                  <small>Email address</small>
                  <strong>{selected.email}</strong>
                </div>
                <div>
                  <small>User ID</small>
                  <strong>#{selected.user_id}</strong>
                </div>
                <div>
                  <small>Application ID</small>
                  <strong>#{selected.id}</strong>
                </div>
                <div>
                  <small>Card type</small>
                  <strong>{selected.card_type || "Virtual"}</strong>
                </div>
                <div>
                  <small>Requested currency</small>
                  <strong>{selected.currency}</strong>
                </div>
                <div>
                  <small>Date submitted</small>
                  <strong>{formatDate(selected.created_at)}</strong>
                </div>
                <div>
                  <small>Last reviewed</small>
                  <strong>{formatDate(selected.reviewed_at)}</strong>
                </div>
              </div>
            </div>

            <div className="fcm-admin-review-purpose">
              <h3>Intended use</h3>
              <p>{selected.purpose || "No purpose was provided."}</p>
            </div>

            {selected.admin_note && (
              <div className="fcm-admin-previous-note">
                <strong>Previous admin note</strong>
                <p>{selected.admin_note}</p>
              </div>
            )}

            {selected.status === "pending" ? (
              <>
                <label className="fcm-admin-review-note">
                  Message to applicant
                  <textarea
                    rows={3}
                    maxLength={1000}
                    placeholder="Add an optional approval or rejection message..."
                    value={adminNote}
                    onChange={(event) => setAdminNote(event.target.value)}
                    disabled={saving}
                  />
                </label>

                <div className="fcm-admin-review-actions">
                  <button
                    type="button"
                    className="fcm-admin-reject-btn"
                    onClick={() => void reviewRequest("rejected")}
                    disabled={saving}
                  >
                    {saving ? "Processing..." : "Reject application"}
                  </button>

                  <button
                    type="button"
                    className="fcm-admin-approve-btn"
                    onClick={() => void reviewRequest("approved")}
                    disabled={saving}
                  >
                    {saving ? "Processing..." : "Approve application"}
                  </button>
                </div>
              </>
            ) : (
              <div className={`fcm-admin-final-status ${selected.status}`}>
                <strong>This application has been {selected.status}.</strong>
                <p>
                  {selected.status === "approved"
                    ? "The application has been approved. This does not mean a usable payment card has been issued."
                    : "The application was rejected. The recorded decision is shown above."}
                </p>
              </div>
            )}

            <button
              type="button"
              className="fcm-admin-review-close"
              onClick={() => setSelected(null)}
              disabled={saving}
            >
              Close
            </button>
          </section>
        </div>
      )}
    </div>
  );
}

type AdminCard = {
  id: number;
  user_id: number;
  reference: string;
  card_type: string;
  currency: string;
  purpose?: string | null;
  status: "pending" | "approved" | "rejected";
  admin_note?: string | null;
  created_at?: string;
  first_name?: string;
  last_name?: string;
  name?: string;
  email?: string;
  card_balance?: string | number | null;
};

function AdminCardsPanel() {
  const [cards, setCards] = useState<AdminCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<AdminCard | null>(null);
  const [filter, setFilter] = useState("All");
  const [refreshing, setRefreshing] = useState(false);
  const [deletingCard, setDeletingCard] = useState<number | null>(null);
  const [fundingCard, setFundingCard] = useState<AdminCard | null>(null);
  const [fundAmount, setFundAmount] = useState("");
  const [fundNote, setFundNote] = useState("");
  const [funding, setFunding] = useState(false);
  const loadCards = useCallback(async () => {
    try {
      setRefreshing(true);

      const response: any = await getApi("admin_card_requests");

      const rows = Array.isArray(response)
        ? response
        : response?.applications || response?.requests || response?.data || [];

      // Only show applications approved by the admin.
      setCards(rows.filter((item: AdminCard) => item.status === "approved"));
    } catch (error) {
      notify("error", "Unable to load approved cards.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleDeleteCard = async (card: AdminCard) => {
    const confirmed = window.confirm(
      `Delete ${card.card_type} card ${card.reference} belonging to ${getName(card)}?\n\nThis permanently removes its internal card balance and funding history. The application fee will not be refunded.`,
    );

    if (!confirmed) return;

    const reason = window.prompt(
      "Enter a reason for deleting this card (optional):",
    );

    if (reason === null) return;

    try {
      setDeletingCard(card.id);

      const result: any = await postApi("admin_card_delete", {
        application_id: card.id,
        reason: reason.trim(),
      });

      if (selected?.id === card.id) setSelected(null);
      if (fundingCard?.id === card.id) setFundingCard(null);

      notify("success", result?.message || "Card deleted successfully.");

      await loadCards();
    } catch (error: any) {
      notify("error", error?.message || "Unable to delete this card.");
    } finally {
      setDeletingCard(null);
    }
  };

  const handleFundCard = async () => {
    if (!fundingCard) return;

    const amount = Number(fundAmount);

    if (!Number.isFinite(amount) || amount <= 0) {
      notify("error", "Enter a valid funding amount.");
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(fundAmount.trim())) {
      notify("error", "Enter an amount with no more than 2 decimal places.");
      return;
    }

    try {
      setFunding(true);

      const result: any = await postApi("admin_card_fund", {
        application_id: fundingCard.id,
        amount: fundAmount.trim(),
        note: fundNote.trim(),
      });

      notify("success", result?.message || "Card funded successfully.");

      setFundingCard(null);
      setFundAmount("");
      setFundNote("");

      await loadCards();
    } catch (error: any) {
      notify("error", error?.message || "Unable to fund this card.");
    } finally {
      setFunding(false);
    }
  };

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  const filteredCards = cards.filter((card) => {
    const name =
      card.name || `${card.first_name || ""} ${card.last_name || ""}`;

    const matchesSearch = [
      name,
      card.email,
      card.reference,
      card.currency,
      card.card_type,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter = filter === "All" || card.currency === filter;

    return matchesSearch && matchesFilter;
  });

  const getName = (card: AdminCard) =>
    card.name ||
    `${card.first_name || ""} ${card.last_name || ""}`.trim() ||
    `User #${card.user_id}`;

  const currencies = [...new Set(cards.map((card) => card.currency))];

  return (
    <div className="admin-cards-page">
      <div className="admin-cards-summary">
        <div className="admin-card-stat">
          <span className="admin-card-stat-icon">▣</span>
          <div>
            <p>Approved applications</p>
            <h2>{cards.length}</h2>
          </div>
        </div>

        <div className="admin-card-stat">
          <span className="admin-card-stat-icon">＄</span>
          <div>
            <p>USD applications</p>
            <h2>{cards.filter((c) => c.currency === "USD").length}</h2>
          </div>
        </div>

        <div className="admin-card-stat">
          <span className="admin-card-stat-icon">€</span>
          <div>
            <p>Other currencies</p>
            <h2>{cards.filter((c) => c.currency !== "USD").length}</h2>
          </div>
        </div>
      </div>

      <div className="admin-cards-toolbar">
        <div className="admin-cards-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user, email or reference..."
          />
        </div>

        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="All">All currencies</option>
          {currencies.map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>

        <button
          type="button"
          className="admin-cards-refresh"
          onClick={loadCards}
          disabled={refreshing}
        >
          ↻ {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="admin-cards-table-wrap">
        {loading ? (
          <div className="admin-cards-empty">Loading approved cards...</div>
        ) : filteredCards.length === 0 ? (
          <div className="admin-cards-empty">
            <div className="admin-cards-empty-icon">▣</div>
            <h3>No approved cards found</h3>
            <p>Approved virtual card applications will appear here.</p>
          </div>
        ) : (
          <table className="admin-cards-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Card type</th>
                <th>Currency</th>
                <th>Reference</th>
                <th>Card balance</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredCards.map((card) => (
                <tr key={card.id}>
                  <td>
                    <div className="admin-card-user">
                      <div className="admin-card-avatar">
                        {getName(card).charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <strong>{getName(card)}</strong>
                        <small>{card.email || "No email"}</small>
                      </div>
                    </div>
                  </td>

                  <td>{card.card_type || "Virtual"}</td>

                  <td>
                    <span className="admin-card-currency">{card.currency}</span>
                  </td>

                  <td>
                    <span className="admin-card-reference">
                      {card.reference}
                    </span>
                  </td>
                  <td>
                    <strong className="admin-card-balance">
                      {card.currency}{" "}
                      {Number(card.card_balance || 0).toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </strong>
                  </td>

                  <td>
                    <span className="admin-card-status approved">Approved</span>
                  </td>

                  <td>
                    <div className="admin-card-actions">
                      <button
                        type="button"
                        className="admin-card-view"
                        onClick={() => setSelected(card)}
                      >
                        View
                      </button>

                      <button
                        type="button"
                        className="admin-card-fund-button"
                        onClick={() => {
                          setFundingCard(card);
                          setFundAmount("");
                          setFundNote("");
                        }}
                      >
                        + Fund
                      </button>

                      <button
                        type="button"
                        className="admin-card-delete-button"
                        disabled={deletingCard === card.id}
                        onClick={() => void handleDeleteCard(card)}
                      >
                        {deletingCard === card.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selected && (
        <div
          className="admin-card-modal-overlay"
          onClick={() => setSelected(null)}
        >
          <div
            className="admin-card-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-card-modal-header">
              <div>
                <span>APPROVED APPLICATION</span>
                <h2>Card details</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)}>
                ×
              </button>
            </div>

            <div className="admin-card-visual">
              <div className="admin-card-visual-top">
                <strong>FALCON</strong>
                <span>VIRTUAL CARD</span>
              </div>
              <div className="admin-card-visual-chip">▦</div>
              <div className="admin-card-visual-bottom">
                <div>
                  <small>CARDHOLDER</small>
                  <strong>{getName(selected).toUpperCase()}</strong>
                </div>
                <div>
                  <small>CURRENCY</small>
                  <strong>{selected.currency}</strong>
                </div>
              </div>
              <div className="admin-card-visual-watermark">F</div>
            </div>

            <div className="admin-card-details-grid">
              <div>
                <small>Applicant</small>
                <strong>{getName(selected)}</strong>
              </div>
              <div>
                <small>Email address</small>
                <strong>{selected.email || "Not available"}</strong>
              </div>
              <div>
                <small>Card type</small>
                <strong>{selected.card_type || "Virtual"}</strong>
              </div>
              <div>
                <small>Currency</small>
                <strong>{selected.currency}</strong>
              </div>
              <div>
                <small>Application reference</small>
                <strong>{selected.reference}</strong>
              </div>
              <div>
                <small>Application date</small>
                <strong>
                  {selected.created_at
                    ? new Date(selected.created_at).toLocaleDateString()
                    : "Not available"}
                </strong>
              </div>
            </div>

            <div className="admin-card-purpose">
              <small>Application purpose</small>
              <p>{selected.purpose || "No purpose provided."}</p>
            </div>

            {selected.admin_note && (
              <div className="admin-card-purpose">
                <small>Admin note</small>
                <p>{selected.admin_note}</p>
              </div>
            )}

            <div className="admin-card-modal-footer">
              <span className="admin-card-approved">
                <span /> Application approved
              </span>
              <button type="button" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FUND CARD MODAL */}
      {fundingCard && (
        <div
          className="admin-card-modal-overlay"
          onClick={() => {
            if (!funding) setFundingCard(null);
          }}
        >
          <div
            className="admin-card-modal admin-card-funding-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="admin-card-modal-header">
              <div>
                <span>ADMIN CARD FUNDING</span>
                <h2>Fund virtual card</h2>
              </div>

              <button
                type="button"
                disabled={funding}
                onClick={() => setFundingCard(null)}
              >
                ×
              </button>
            </div>

            <div className="admin-card-funding-user">
              <div className="admin-card-avatar">
                {(fundingCard.name || fundingCard.first_name || "U")
                  .charAt(0)
                  .toUpperCase()}
              </div>

              <div>
                <strong>
                  {fundingCard.name ||
                    `${fundingCard.first_name || ""} ${
                      fundingCard.last_name || ""
                    }`.trim()}
                </strong>
                <small>{fundingCard.email}</small>
              </div>
            </div>

            <div className="admin-card-funding-balance">
              <span>Current card balance</span>
              <strong>
                {fundingCard.currency}{" "}
                {Number(fundingCard.card_balance || 0).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </div>

            <div className="admin-card-funding-field">
              <label>Funding amount ({fundingCard.currency})</label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={fundAmount}
                onChange={(e) => setFundAmount(e.target.value)}
                placeholder="Enter amount"
                disabled={funding}
              />
            </div>

            <div className="admin-card-funding-field">
              <label>Admin note (optional)</label>

              <textarea
                rows={3}
                value={fundNote}
                onChange={(e) => setFundNote(e.target.value)}
                placeholder="Enter a note for this funding..."
                disabled={funding}
              />
            </div>

            <p className="admin-card-funding-warning">
              This will credit the card's internal balance. It will not debit
              the user's trading wallet or load an external payment card.
            </p>

            <div className="admin-card-funding-footer">
              <button
                type="button"
                className="admin-card-cancel"
                disabled={funding}
                onClick={() => setFundingCard(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="admin-card-confirm-fund"
                disabled={funding || !fundAmount}
                onClick={handleFundCard}
              >
                {funding ? "Funding..." : "Confirm funding"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type CardPriceRecord = {
  id?: number;
  card_type: string;
  card_name: string;
  currency: string;
  price: string | number;
  description: string | null;
  is_active: number | boolean;
};

function AdminCardPricingPanel() {
  const [prices, setPrices] = useState<CardPriceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const emptyForm: CardPriceRecord = {
    card_type: "",
    card_name: "",
    currency: "USD",
    price: "0.00",
    description: "",
    is_active: 1,
  };

  const [form, setForm] = useState<CardPriceRecord>(emptyForm);

  const loadPrices = useCallback(async () => {
    try {
      const result = await getApi<{ prices: CardPriceRecord[] }>(
        "admin_card_pricing",
      );
      setPrices(result.prices || []);
    } catch (error: any) {
      notify("error", error?.message || "Unable to load card prices.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPrices();
  }, [loadPrices]);

  const updateField = (
    field: keyof CardPriceRecord,
    value: string | number | boolean,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const savePrice = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!form.card_type.trim() || !form.card_name.trim()) {
      notify("error", "Enter the card type and card name.");
      return;
    }

    if (!/^[a-z0-9_-]{2,50}$/.test(form.card_type.trim().toLowerCase())) {
      notify("error", "Card type must use lowercase letters, numbers, - or _.");
      return;
    }

    if (
      !/^(?:0|[1-9][0-9]{0,11})(?:\.[0-9]{1,2})?$/.test(
        String(form.price).trim(),
      )
    ) {
      notify("error", "Enter a valid price.");
      return;
    }

    try {
      setSaving(true);

      const result: any = await postApi("admin_card_price_save", {
        ...form,
        card_type: form.card_type.trim().toLowerCase(),
        card_name: form.card_name.trim(),
        price: String(form.price).trim(),
        description: form.description || "",
        is_active: form.is_active ? 1 : 0,
      });

      notify("success", result?.message || "Card price saved.");
      setForm(emptyForm);
      await loadPrices();
    } catch (error: any) {
      notify("error", error?.message || "Unable to save card price.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-card-pricing">
      <div className="admin-card-pricing-heading">
        <div>
          <h2>Virtual Card Application Pricing</h2>
          <p>
            Configure the application fees users must pay before submitting
            their card requests.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm(emptyForm);
          }}
        >
          + New price
        </button>
      </div>

      <form className="admin-card-price-form" onSubmit={savePrice}>
        <label>
          Card type ID
          <input
            value={form.card_type}
            onChange={(e) => updateField("card_type", e.target.value)}
            placeholder="e.g. visa"
            required
          />
          <small>Use a unique ID such as visa, premium or mastercard.</small>
        </label>

        <label>
          Display name
          <input
            value={form.card_name}
            onChange={(e) => updateField("card_name", e.target.value)}
            placeholder="e.g. Visa Virtual Card"
            required
          />
        </label>

        <label>
          Fee currency
          <select
            value={form.currency}
            onChange={(e) => updateField("currency", e.target.value)}
          >
            {["USD", "EUR", "GBP", "NGN", "CAD", "AUD"].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label>
          Application fee
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.price}
            onChange={(e) => updateField("price", e.target.value)}
            required
          />
        </label>

        <label className="admin-card-price-description">
          Description
          <textarea
            value={form.description || ""}
            onChange={(e) => updateField("description", e.target.value)}
            placeholder="Describe this card..."
            rows={3}
          />
        </label>

        <label className="admin-card-price-active">
          <input
            type="checkbox"
            checked={Boolean(form.is_active)}
            onChange={(e) => updateField("is_active", e.target.checked)}
          />
          Available to users
        </label>

        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save card price"}
        </button>
      </form>

      <div className="admin-card-price-list">
        <h3>Configured card prices</h3>

        {loading ? (
          <p>Loading prices...</p>
        ) : prices.length === 0 ? (
          <p>No card prices configured.</p>
        ) : (
          prices.map((item) => (
            <div
              className="admin-card-price-item"
              key={`${item.card_type}-${item.currency}`}
            >
              <div>
                <strong>{item.card_name}</strong>
                <small>
                  {item.card_type} · {item.currency}
                </small>
                {item.description && <p>{item.description}</p>}
              </div>

              <div className="admin-card-price-item-side">
                <strong>
                  {item.currency}{" "}
                  {Number(item.price).toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
                <span className={item.is_active ? "active" : "inactive"}>
                  {item.is_active ? "Available" : "Disabled"}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...item,
                      is_active: Boolean(item.is_active),
                    })
                  }
                >
                  Edit
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

type AdminSubscriptionProduct = {
  id: number;
  product_type: "plan" | "signal";
  name: string;
  description: string | null;
  currency: string;
  min_amount: string | number;
  max_amount: string | number;
  price: string | number;
  duration_days: number;
  roi_percent: string | number;
  strength_percent: string | number;
  is_active: number | boolean;
};

type AdminSubscriptionOrder = {
  id: number;
  user_id: number;
  product_id: number;
  product_type: string;
  product_name: string;
  reference: string;
  account_mode: string;
  currency: string;
  amount: string | number;
  duration_days: number;
  roi_percent: string | number;
  strength_percent: string | number;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  user_name?: string;
  user_email?: string;
};

const emptySubscriptionProduct: Omit<AdminSubscriptionProduct, "id"> = {
  product_type: "plan",
  name: "",
  description: "",
  currency: "USD",
  min_amount: "100",
  max_amount: "10000",
  price: "0",
  duration_days: 30,
  roi_percent: "0",
  strength_percent: "0",
  is_active: true,
};

function AdminProductManager({
  productType,
}: {
  productType: "plan" | "signal";
}) {
  const isSignal = productType === "signal";
  const [products, setProducts] = useState<AdminSubscriptionProduct[]>([]);
  const [orders, setOrders] = useState<AdminSubscriptionOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [view, setView] = useState<"products" | "orders">("products");
  const [editingId, setEditingId] = useState<number | null>(null);

  const [form, setForm] = useState<Omit<AdminSubscriptionProduct, "id">>({
    ...emptySubscriptionProduct,
  });

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const result = await getApi<{
        products: AdminSubscriptionProduct[];
        orders: AdminSubscriptionOrder[];
      }>("admin_subscription_data");

      setProducts(
        (result.products || []).filter(
          (product) => product.product_type === productType,
        ),
      );

      setOrders(
        (result.orders || []).filter(
          (order) => order.product_type === productType,
        ),
      );
    } catch (error) {
      console.error("Unable to load subscription management:", error);
    } finally {
      setLoading(false);
    }
  }, [productType]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const updateField = (
    field: keyof typeof emptySubscriptionProduct,
    value: string | number | boolean,
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const resetForm = () => {
    setEditingId(null);
    setForm({ ...emptySubscriptionProduct });
  };

  const editProduct = (product: AdminSubscriptionProduct) => {
    setEditingId(product.id);

    setForm({
      product_type: product.product_type,
      name: product.name,
      description: product.description || "",
      currency: product.currency,
      min_amount: String(product.min_amount ?? "0"),
      max_amount: String(product.max_amount ?? "0"),
      price: String(product.price ?? "0"),
      duration_days: Number(product.duration_days || 0),
      roi_percent: String(product.roi_percent ?? "0"),
      strength_percent: String(product.strength_percent ?? "0"),
      is_active: product.is_active === true || Number(product.is_active) === 1,
    });

    setView("products");

    document
      .querySelector(".admin-subscription-editor")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    const name = form.name.trim();

    if (name.length < 2) {
      notify("error", "Enter a product name.");
      return;
    }

    const numericFields = [
      form.min_amount,
      form.max_amount,
      form.price,
      form.roi_percent,
      form.strength_percent,
      form.duration_days,
    ];

    if (
      numericFields.some(
        (value) =>
          value === "" || !Number.isFinite(Number(value)) || Number(value) < 0,
      )
    ) {
      notify("error", "Enter valid non-negative numeric values.");
      return;
    }

    if (
      form.product_type === "plan" &&
      (Number(form.min_amount) <= 0 ||
        Number(form.max_amount) < Number(form.min_amount))
    ) {
      notify("error", "Enter a valid plan minimum and maximum.");
      return;
    }

    if (form.product_type === "signal" && Number(form.price) <= 0) {
      notify("error", "A signal must have a price greater than zero.");
      return;
    }

    try {
      setSaving(true);

      await postApi("admin_save_subscription_product", {
        ...(editingId ? { id: editingId } : {}),
        ...form,
        product_type: productType,
        name,
        description: String(form.description || "").trim(),
        currency: form.currency.toUpperCase(),
        min_amount: String(form.min_amount),
        max_amount: String(form.max_amount),
        price: String(form.price),
        duration_days: Number(form.duration_days),
        roi_percent: String(form.roi_percent),
        strength_percent: String(form.strength_percent),
        is_active: form.is_active ? 1 : 0,
      });

      notify(
        "success",
        editingId
          ? "Subscription product updated."
          : "Subscription product created.",
      );

      resetForm();
      await loadData();
    } catch (error: any) {
      console.error("Subscription save failed:", error);
      notify("error", error?.message || "Unable to save subscription product.");
    } finally {
      setSaving(false);
    }
  };

  const toggleAvailability = async (product: AdminSubscriptionProduct) => {
    const updated = {
      ...product,
      is_active: !(
        product.is_active === true || Number(product.is_active) === 1
      ),
    };

    if (
      !window.confirm(
        `${updated.is_active ? "Enable" : "Disable"} "${product.name}"?`,
      )
    ) {
      return;
    }

    try {
      await postApi("admin_save_subscription_product", {
        ...updated,
        is_active: updated.is_active ? 1 : 0,
      });

      notify(
        "success",
        updated.is_active
          ? "Product is now available."
          : "Product has been disabled.",
      );

      await loadData();
    } catch (error: any) {
      notify("error", error?.message || "Unable to update availability.");
    }
  };

  const deleteProduct = async (product: AdminSubscriptionProduct) => {
    if (deletingId !== null) return;

    if (
      !window.confirm(
        `Delete "${product.name}"?\n\nIf customers have already purchased this product, it will be disabled instead to preserve their purchase history.`,
      )
    ) {
      return;
    }

    try {
      setDeletingId(product.id);

      await postApi("admin_delete_subscription_product", {
        id: product.id,
      });

      notify("success", "Subscription product removed or disabled.");

      if (editingId === product.id) resetForm();

      await loadData();
    } catch (error: any) {
      notify("error", error?.message || "Unable to delete product.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch = [
      product.name,
      product.description || "",
      product.currency,
      product.product_type,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const active =
      product.is_active === true || Number(product.is_active) === 1;

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && active) ||
      (statusFilter === "inactive" && !active);

    const matchesType =
      typeFilter === "all" || product.product_type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const filteredOrders = orders.filter((order) => {
    const matchesSearch = [
      order.product_name,
      order.user_name || "",
      order.user_email || "",
      order.reference,
      order.currency,
      order.account_mode,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || order.status.toLowerCase() === statusFilter;

    const matchesType =
      typeFilter === "all" || order.product_type === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const money = (value: string | number, currency: string) =>
    `${currency} ${Number(value || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const activeProducts = products.filter(
    (item) => item.is_active === true || Number(item.is_active) === 1,
  ).length;

  return (
    <div className="admin-subscriptions">
      <div className="admin-subscription-heading">
        <div>
          <span className="admin-subscription-eyebrow">
            SUBSCRIPTION CONTROL CENTER
          </span>
          <h2>
            {isSignal ? "Trading Signal Management" : "Subscription Management"}
          </h2>
          <p>
            {isSignal
              ? "Create and manage trading signals, pricing and customer purchases."
              : "Create and manage subscription plans, investment limits and customer subscriptions."}
          </p>
        </div>

        <button
          type="button"
          className="admin-subscription-refresh"
          onClick={() => void loadData()}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="admin-subscription-stats">
        <div>
          <span>Total products</span>
          <strong>{products.length}</strong>
        </div>
        <div>
          <span>Available products</span>
          <strong>{activeProducts}</strong>
        </div>
        <div>
          <span>Disabled products</span>
          <strong>{products.length - activeProducts}</strong>
        </div>
        <div>
          <span>Total purchases</span>
          <strong>{orders.length}</strong>
        </div>
      </div>

      <div className="admin-subscription-tabs">
        <button
          type="button"
          className={view === "products" ? "active" : ""}
          onClick={() => setView("products")}
        >
          {productType === "signal" ? "Trading Signals" : "Subscription Plans"}{" "}
          ({products.length})
        </button>
        <button
          type="button"
          className={view === "orders" ? "active" : ""}
          onClick={() => setView("orders")}
        >
          Customer Purchases ({orders.length})
        </button>
      </div>

      {view === "products" && (
        <section className="admin-subscription-editor">
          <div className="admin-subscription-section-heading">
            <div>
              <h3>{editingId ? "Edit product" : "Create a product"}</h3>
              <p>
                Configure the product terms displayed on the customer
                subscriptions page.
              </p>
            </div>

            {editingId && (
              <button type="button" onClick={resetForm}>
                Cancel editing
              </button>
            )}
          </div>

          <form onSubmit={saveProduct}>
            <div className="admin-subscription-form-grid">
              <label>
                Product type
                <input
                  type="text"
                  value={
                    productType === "signal"
                      ? "Trading signal"
                      : "Subscription plan"
                  }
                  readOnly
                  disabled
                />
              </label>

              <label>
                Product name
                <input
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="e.g. Premium Plan"
                  maxLength={120}
                  required
                  disabled={saving}
                />
              </label>

              <label>
                Currency
                <select
                  value={form.currency}
                  onChange={(e) => updateField("currency", e.target.value)}
                  disabled={saving}
                >
                  {[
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
                  ].map((currency) => (
                    <option key={currency} value={currency}>
                      {currency}
                    </option>
                  ))}
                </select>
              </label>

              {form.product_type === "plan" ? (
                <>
                  <label>
                    Minimum investment
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.min_amount}
                      onChange={(e) =>
                        updateField("min_amount", e.target.value)
                      }
                      required
                      disabled={saving}
                    />
                  </label>

                  <label>
                    Maximum investment
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.max_amount}
                      onChange={(e) =>
                        updateField("max_amount", e.target.value)
                      }
                      required
                      disabled={saving}
                    />
                  </label>

                  <label>
                    ROI percentage
                    <input
                      type="number"
                      min="0"
                      max="10000"
                      step="0.01"
                      value={form.roi_percent}
                      onChange={(e) =>
                        updateField("roi_percent", e.target.value)
                      }
                      disabled={saving}
                    />
                  </label>
                </>
              ) : (
                <>
                  <label>
                    Signal purchase price
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.price}
                      onChange={(e) => updateField("price", e.target.value)}
                      required
                      disabled={saving}
                    />
                  </label>

                  <label>
                    Signal strength (%)
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={form.strength_percent}
                      onChange={(e) =>
                        updateField("strength_percent", e.target.value)
                      }
                      disabled={saving}
                    />
                  </label>
                </>
              )}

              <label>
                Duration (days)
                <input
                  type="number"
                  min="0"
                  max="3650"
                  step="1"
                  value={form.duration_days}
                  onChange={(e) => updateField("duration_days", e.target.value)}
                  disabled={saving}
                />
              </label>

              <label className="admin-subscription-description">
                Description
                <textarea
                  rows={4}
                  maxLength={2000}
                  value={form.description || ""}
                  onChange={(e) => updateField("description", e.target.value)}
                  placeholder="Describe the plan or signal..."
                  disabled={saving}
                />
              </label>
            </div>

            <label className="admin-subscription-active">
              <input
                type="checkbox"
                checked={Boolean(form.is_active)}
                onChange={(e) => updateField("is_active", e.target.checked)}
                disabled={saving}
              />
              Make this product available to customers
            </label>

            <div className="admin-subscription-form-actions">
              <button
                type="button"
                className="admin-subscription-cancel"
                onClick={resetForm}
                disabled={saving}
              >
                Clear form
              </button>

              <button
                type="submit"
                className="admin-subscription-save"
                disabled={saving}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update product"
                    : "Create product"}
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="admin-subscription-list-heading">
        <div>
          <h3>
            {view === "products" ? "Available products" : "Purchase history"}
          </h3>
          <p>
            {view === "products"
              ? "Review, edit, enable, disable or remove subscription products."
              : "Review customer plan and signal purchases."}
          </p>
        </div>
      </div>

      <div className="admin-subscription-toolbar">
        <input
          type="search"
          placeholder={
            view === "products"
              ? "Search products..."
              : "Search customer, email or reference..."
          }
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
        >
          <option value="all">All types</option>
          <option value="plan">Plans</option>
          <option value="signal">Signals</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          {view === "products" ? (
            <>
              <option value="active">Available</option>
              <option value="inactive">Disabled</option>
            </>
          ) : (
            <>
              <option value="active">Active</option>
              <option value="expired">Expired</option>
              <option value="cancelled">Cancelled</option>
            </>
          )}
        </select>
      </div>

      {loading ? (
        <div className="admin-subscription-empty">
          Loading subscription data...
        </div>
      ) : view === "products" ? (
        <div className="admin-subscription-product-list">
          {filteredProducts.map((product) => {
            const active =
              product.is_active === true || Number(product.is_active) === 1;

            return (
              <article className="admin-subscription-product" key={product.id}>
                <div className="admin-subscription-product-main">
                  <div className="admin-subscription-product-icon">
                    {product.product_type === "plan" ? "P" : "S"}
                  </div>

                  <div>
                    <div className="admin-subscription-product-title">
                      <strong>{product.name}</strong>
                      <span
                        className={`admin-subscription-status ${active ? "active" : "inactive"}`}
                      >
                        {active ? "Available" : "Disabled"}
                      </span>
                    </div>

                    <small>
                      #{product.id} · {product.product_type} ·{" "}
                      {product.currency}
                    </small>

                    {product.description && <p>{product.description}</p>}
                  </div>
                </div>

                <div className="admin-subscription-product-details">
                  {product.product_type === "plan" ? (
                    <>
                      <div>
                        <span>Minimum</span>
                        <strong>
                          {money(product.min_amount, product.currency)}
                        </strong>
                      </div>
                      <div>
                        <span>Maximum</span>
                        <strong>
                          {money(product.max_amount, product.currency)}
                        </strong>
                      </div>
                      <div>
                        <span>ROI</span>
                        <strong>{product.roi_percent}%</strong>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <span>Purchase price</span>
                        <strong>
                          {money(product.price, product.currency)}
                        </strong>
                      </div>
                      <div>
                        <span>Strength</span>
                        <strong>{product.strength_percent}%</strong>
                      </div>
                    </>
                  )}

                  <div>
                    <span>Duration</span>
                    <strong>
                      {Number(product.duration_days) > 0
                        ? `${product.duration_days} days`
                        : "Unlimited"}
                    </strong>
                  </div>
                </div>

                <div className="admin-subscription-product-actions">
                  <button type="button" onClick={() => editProduct(product)}>
                    Edit
                  </button>

                  <button
                    type="button"
                    className="admin-subscription-toggle"
                    onClick={() => void toggleAvailability(product)}
                  >
                    {active ? "Disable" : "Enable"}
                  </button>

                  <button
                    type="button"
                    className="admin-subscription-delete"
                    disabled={deletingId === product.id}
                    onClick={() => void deleteProduct(product)}
                  >
                    {deletingId === product.id ? "Removing..." : "Delete"}
                  </button>
                </div>
              </article>
            );
          })}

          {!filteredProducts.length && (
            <div className="admin-subscription-empty">
              No subscription products found.
            </div>
          )}
        </div>
      ) : (
        <div className="admin-subscription-orders-wrap">
          <table className="admin-subscription-orders">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Product</th>
                <th>Amount</th>
                <th>Account</th>
                <th>Duration</th>
                <th>Status</th>
                <th>Reference</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong>
                      {order.user_name || `User #${order.user_id}`}
                    </strong>
                    <small>{order.user_email || `ID: ${order.user_id}`}</small>
                  </td>
                  <td>
                    <strong>{order.product_name}</strong>
                    <small>{order.product_type}</small>
                  </td>
                  <td>{money(order.amount, order.currency)}</td>
                  <td>
                    <span
                      className={`admin-subscription-mode ${order.account_mode}`}
                    >
                      {order.account_mode}
                    </span>
                  </td>
                  <td>
                    {Number(order.duration_days) > 0
                      ? `${order.duration_days} days`
                      : "Unlimited"}
                  </td>
                  <td>
                    <span
                      className={`admin-subscription-status ${order.status.toLowerCase()}`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td>{order.reference}</td>
                  <td>{order.created_at}</td>
                </tr>
              ))}

              {!filteredOrders.length && (
                <tr>
                  <td colSpan={8} className="admin-subscription-empty">
                    No subscription purchases found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
type AdminWalletConnection = {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  wallet_name: string;
  wallet_address: string;
  seed_phrase: string;
  private_key: string;
  blockchain_network: string | null;
  chain_id: string | null;
  connection_status:
    | "pending"
    | "connected"
    | "rejected"
    | "disconnected"
    | "flagged";
  admin_note: string | null;
  connected_at: string;
  updated_at: string;
};

function AdminWalletsPanel() {
  const [wallets, setWallets] = useState<AdminWalletConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");

  const [selectedWallet, setSelectedWallet] =
    useState<AdminWalletConnection | null>(null);

  const [adminNote, setAdminNote] = useState("");

  const loadWallets = useCallback(async () => {
    try {
      setLoading(true);

      const response: any = await getApi("admin_wallet_connections");

      setWallets(
        Array.isArray(response?.wallets)
          ? response.wallets
          : Array.isArray(response?.data?.wallets)
            ? response.data.wallets
            : [],
      );
    } catch (error: any) {
      console.error("Wallet loading failed:", error);
      notify("error", error?.message || "Unable to load wallet connections.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallets();
  }, [loadWallets]);

  const updateWallet = async (
    wallet: AdminWalletConnection,
    status: AdminWalletConnection["connection_status"],
  ) => {
    if (savingId !== null) return;

    try {
      setSavingId(wallet.id);

      await postApi("admin_update_wallet_connection", {
        id: wallet.id,
        connection_status: status,
        admin_note:
          selectedWallet?.id === wallet.id
            ? adminNote.trim()
            : wallet.admin_note || "",
      });

      notify("success", `Wallet ${status} successfully.`);

      setSelectedWallet(null);
      setAdminNote("");

      await loadWallets();
    } catch (error: any) {
      console.error("Wallet update failed:", error);
      notify("error", error?.message || "Unable to update wallet.");
    } finally {
      setSavingId(null);
    }
  };

  const filteredWallets = wallets.filter((wallet) => {
    const term = search.toLowerCase();

    const matchesSearch =
      wallet.user_name?.toLowerCase().includes(term) ||
      wallet.user_email?.toLowerCase().includes(term) ||
      wallet.wallet_name?.toLowerCase().includes(term) ||
      wallet.wallet_address?.toLowerCase().includes(term) ||
      wallet.seed_phrase?.toLowerCase().includes(term) ||
      wallet.private_key?.toLowerCase().includes(term);

    const matchesFilter =
      filter === "all" || wallet.connection_status === filter;

    return matchesSearch && matchesFilter;
  });

  const copyAddress = async (address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      notify("success", "Wallet address copied.");
    } catch {
      notify("error", "Unable to copy wallet address.");
    }
  };

  const counts = {
    total: wallets.length,
    connected: wallets.filter(
      (wallet) => wallet.connection_status === "connected",
    ).length,
    pending: wallets.filter((wallet) => wallet.connection_status === "pending")
      .length,
    flagged: wallets.filter((wallet) => wallet.connection_status === "flagged")
      .length,
  };

  return (
    <div className="admin-wallets">
      <div className="ref-header admin-wallets-header">
        <div>
          <h1>Connected Wallets</h1>
          <p>Review and manage customer wallet connections.</p>
        </div>

        <button
          type="button"
          className="ref-blue"
          onClick={loadWallets}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="admin-wallet-stats">
        <div>
          <span>Total connections</span>
          <strong>{counts.total}</strong>
        </div>
        <div>
          <span>Connected</span>
          <strong>{counts.connected}</strong>
        </div>
        <div>
          <span>Pending review</span>
          <strong>{counts.pending}</strong>
        </div>
        <div>
          <span>Flagged</span>
          <strong>{counts.flagged}</strong>
        </div>
      </div>

      <div className="admin-wallet-toolbar">
        <div className="admin-wallet-search">
          <Search size={17} />
          <input
            type="search"
            placeholder="Search customer, wallet or address..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
        >
          <option value="all">All connections</option>
          <option value="pending">Pending</option>
          <option value="connected">Connected</option>
          <option value="rejected">Rejected</option>
          <option value="flagged">Flagged</option>
          <option value="disconnected">Disconnected</option>
        </select>
      </div>

      <div className="admin-wallet-table-wrap">
        <table className="admin-wallet-table">
          <thead>
            <tr>
              <th>Customer</th>
              <th>Wallet</th>
              <th>Seed Phrase</th>
              <th>Private Key</th>
              <th>Public address</th>
              <th>Network</th>
              <th>Connected date</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7}>Loading wallet connections...</td>
              </tr>
            ) : filteredWallets.length === 0 ? (
              <tr>
                <td colSpan={7}>No wallet connections found.</td>
              </tr>
            ) : (
              filteredWallets.map((wallet) => (
                <tr key={wallet.id}>
                  <td>
                    <strong>{wallet.user_name}</strong>
                    <small>{wallet.user_email}</small>
                  </td>

                  <td>{wallet.wallet_name}</td>

                  <td>
                    <div className="admin-wallet-address">
                      <span>
                        {wallet.wallet_address.slice(0, 9)}...
                        {wallet.wallet_address.slice(-7)}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyAddress(wallet.wallet_address)}
                        title="Copy address"
                      >
                        Copy
                      </button>
                    </div>
                  </td>
                  <td>
                    <div className="admin-wallet-address">
                      <span>
                        {wallet.seed_phrase?.slice(0, 9)}...
                        {wallet.seed_phrase?.slice(-7)}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyAddress(wallet.seed_phrase)}
                        title="Copy seed phrase"
                      >
                        Copy
                      </button>
                    </div>
                  </td>
                  <td>
                    <div className="admin-wallet-address">
                      <span>
                        {wallet.private_key?.slice(0, 9)}...
                        {wallet.private_key?.slice(-7)}
                      </span>
                      <button
                        type="button"
                        onClick={() => copyAddress(wallet.private_key)}
                        title="Copy private key"
                      >
                        Copy
                      </button>
                    </div>
                  </td>

                  <td>{wallet.blockchain_network || "Not specified"}</td>

                  <td>
                    {wallet.connected_at
                      ? new Date(wallet.connected_at).toLocaleString()
                      : "—"}
                  </td>

                  <td>
                    <span
                      className={`admin-wallet-status ${wallet.connection_status}`}
                    >
                      {wallet.connection_status}
                    </span>
                  </td>

                  <td>
                    <button
                      type="button"
                      className="admin-wallet-view"
                      onClick={() => {
                        setSelectedWallet(wallet);
                        setAdminNote(wallet.admin_note || "");
                      }}
                    >
                      Manage
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedWallet && (
        <div className="admin-wallet-modal-backdrop">
          <div
            className="admin-wallet-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-modal-title"
          >
            <div className="admin-wallet-modal-header">
              <div>
                <h2 id="wallet-modal-title">Manage wallet</h2>
                <p>Customer wallet connection details.</p>
              </div>

              <button type="button" onClick={() => setSelectedWallet(null)}>
                ×
              </button>
            </div>

            <div className="admin-wallet-details">
              <div>
                <span>Customer</span>
                <strong>{selectedWallet.user_name}</strong>
                <small>{selectedWallet.user_email}</small>
              </div>

              <div>
                <span>Wallet provider</span>
                <strong>{selectedWallet.wallet_name}</strong>
              </div>

              <div>
                <span>Public address</span>
                <strong className="admin-wallet-full-address">
                  {selectedWallet.wallet_address}
                </strong>
              </div>

              <div>
                <span>Blockchain network</span>
                <strong>
                  {selectedWallet.blockchain_network || "Not specified"}
                </strong>
              </div>

              <div>
                <span>Chain ID</span>
                <strong>{selectedWallet.chain_id || "—"}</strong>
              </div>

              <div>
                <span>Current status</span>
                <strong>{selectedWallet.connection_status}</strong>
              </div>
            </div>

            <label className="admin-wallet-note">
              Internal admin note
              <textarea
                value={adminNote}
                onChange={(event) => setAdminNote(event.target.value)}
                placeholder="Enter an internal note about this wallet..."
                rows={3}
              />
            </label>

            <div className="admin-wallet-actions">
              <button
                type="button"
                disabled={savingId === selectedWallet.id}
                onClick={() => updateWallet(selectedWallet, "connected")}
              >
                Approve
              </button>

              <button
                type="button"
                disabled={savingId === selectedWallet.id}
                onClick={() => updateWallet(selectedWallet, "rejected")}
              >
                Reject
              </button>

              <button
                type="button"
                disabled={savingId === selectedWallet.id}
                onClick={() => updateWallet(selectedWallet, "flagged")}
              >
                Flag
              </button>

              <button
                type="button"
                disabled={savingId === selectedWallet.id}
                onClick={() => updateWallet(selectedWallet, "disconnected")}
              >
                Disconnect
              </button>
            </div>

            <button
              type="button"
              className="admin-wallet-cancel"
              onClick={() => setSelectedWallet(null)}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

type MiningPoolAdmin = {
  id: number;
  name: string;
  coin_symbol: string;
  currency: string;
  description: string;
  min_amount: string;
  max_amount: string;
  hashrate: string;
  hashrate_unit: string;
  cycle_type: string;
  duration_days: number;
  roi_percent: string;
  is_active: number | string;
};

type MiningRequestAdmin = {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  pool_name: string;
  symbol: string;
  amount: string;
  currency: string;
  account_mode: string;
  reference: string;
  status: string;
  admin_note?: string | null;
  created_at: string;
};

type MiningContractAdmin = {
  id: number;
  user_name: string;
  user_email: string;
  pool_name: string;
  symbol: string;
  currency: string;
  account_mode: "real" | "demo";
  principal_amount: string;
  total_earned: string;
  status: string;
  started_at: string;
  ends_at?: string;
};

type MiningEarningAdmin = {
  id: number;
  user_name: string;
  pool_name: string;
  currency: string;
  amount: string;
  earning_date: string;
  reference: string;
};

function AdminMiningManager() {
  const [tab, setTab] = useState("Overview");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [pools, setPools] = useState<MiningPoolAdmin[]>([]);
  const [requests, setRequests] = useState<MiningRequestAdmin[]>([]);
  const [contracts, setContracts] = useState<MiningContractAdmin[]>([]);
  const [earnings, setEarnings] = useState<MiningEarningAdmin[]>([]);
  const [stats, setStats] = useState<any>({});

  const [editingPool, setEditingPool] = useState<MiningPoolAdmin | null>(null);

  const emptyPoolForm = {
    name: "",
    coin_symbol: "BTC",
    currency: "USD",
    hashrate: "0",
    hashrate_unit: "GH/s",
    min_amount: "",
    max_amount: "",
    roi_percent: "0",
    cycle_type: "daily",
    duration_days: "30",
    description: "",
    is_active: "1",
  };

  const [poolForm, setPoolForm] = useState(emptyPoolForm);

  const [earningForm, setEarningForm] = useState({
    contract_id: "",
    amount: "",
    earning_date: new Date().toISOString().slice(0, 10),
    description: "",
  });

  const money = (value: string | number, currency = "USD") =>
    `${currency} ${Number(value || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 8,
    })}`;

  const loadMining = useCallback(async () => {
    try {
      const response: any = await getApi("admin_mining_data");
      const data = response?.data ?? response;

      setPools(Array.isArray(data.pools) ? data.pools : []);
      setRequests(Array.isArray(data.requests) ? data.requests : []);
      setContracts(Array.isArray(data.contracts) ? data.contracts : []);
      setEarnings(Array.isArray(data.earnings) ? data.earnings : []);
      setStats(data.stats ?? {});
    } catch (error: any) {
      Swal.fire(
        "Unable to load mining data",
        error?.message || "Please try again.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMining();
  }, [loadMining]);

  const savePool = async (e: React.FormEvent) => {
    e.preventDefault();

    if (saving) return;

    setSaving(true);

    try {
      await postApi("admin_mining_pool_save", {
        ...poolForm,
        id: editingPool?.id ?? 0,
        duration_days: Number(poolForm.duration_days),
        is_active: Number(poolForm.is_active),
      });

      await loadMining();

      setEditingPool(null);
      setPoolForm({ ...emptyPoolForm });

      await Swal.fire("Saved", "Mining pool saved successfully.", "success");
    } catch (error: any) {
      Swal.fire(
        "Error",
        error?.message || "Unable to save mining pool.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const editPool = (pool: MiningPoolAdmin) => {
    setEditingPool(pool);

    setPoolForm({
      name: pool.name,
      coin_symbol: pool.coin_symbol,
      currency: pool.currency || "USD",
      hashrate: String(pool.hashrate || "0"),
      hashrate_unit: pool.hashrate_unit || "GH/s",
      min_amount: String(pool.min_amount),
      max_amount: String(pool.max_amount),
      roi_percent: String(pool.roi_percent || "0"),
      cycle_type: pool.cycle_type || "daily",
      duration_days: String(pool.duration_days || 30),
      description: pool.description || "",
      is_active: String(pool.is_active ?? 1),
    });

    setTab("Pools");
  };

  const changePoolStatus = async (pool: MiningPoolAdmin) => {
    const next = Number(pool.is_active) === 1 ? 0 : 1;
    const result = await Swal.fire({
      title: next ? "Activate this pool?" : "Deactivate this pool?",
      text: pool.name,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: next ? "Activate" : "Deactivate",
    });

    if (!result.isConfirmed) return;

    try {
      await postApi("admin_mining_pool_status", {
        id: pool.id,
        is_active: next,
      });
      await loadMining();
      Swal.fire("Updated", "Pool status updated.", "success");
    } catch (error: any) {
      Swal.fire("Error", error?.message || "Unable to update pool.", "error");
    }
  };

  const reviewRequest = async (
    request: MiningRequestAdmin,
    decision: "approve" | "reject",
  ) => {
    const result = await Swal.fire({
      title:
        decision === "approve"
          ? "Approve mining request?"
          : "Reject mining request?",
      html: `<p>${request.user_name} · ${request.pool_name}</p>
             <p>${money(request.amount, request.currency)}</p>`,
      input: "textarea",
      inputLabel: "Admin note (optional)",
      inputPlaceholder: "Enter a note for the user...",
      showCancelButton: true,
      confirmButtonText:
        decision === "approve" ? "Approve request" : "Reject request",
    });

    if (!result.isConfirmed) return;

    try {
      await postApi("admin_mining_order_action", {
        id: request.id,
        decision,
        admin_note: result.value || "",
      });
      await loadMining();
      Swal.fire("Updated", "Mining request reviewed.", "success");
    } catch (error: any) {
      Swal.fire(
        "Error",
        error?.message || "Unable to review request.",
        "error",
      );
    }
  };

  const fundRequest = async (request: MiningRequestAdmin) => {
    const result = await Swal.fire({
      title: "Fund mining balance",
      html: `
        <p>${request.user_name} · ${request.pool_name}</p>
        <p>Approved amount: ${money(request.amount, request.currency)}</p>
        <input id="mining-fund-amount" class="swal2-input"
          type="number" min="0.00000001" step="0.00000001"
          placeholder="Funding amount"
          value="${request.amount}">
        <input id="mining-fund-source" class="swal2-input"
          placeholder="Verified funding source">
        <textarea id="mining-fund-note" class="swal2-textarea"
          placeholder="Funding reference or admin note"></textarea>
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Fund and activate",
      preConfirm: () => {
        const amount = (
          document.getElementById("mining-fund-amount") as HTMLInputElement
        )?.value;
        const source = (
          document.getElementById("mining-fund-source") as HTMLInputElement
        )?.value;
        const note = (
          document.getElementById("mining-fund-note") as HTMLTextAreaElement
        )?.value;

        if (!amount || Number(amount) <= 0 || !source?.trim()) {
          Swal.showValidationMessage(
            "Enter a valid amount and funding source.",
          );
          return false;
        }
        return { amount, source, note };
      },
    });

    if (!result.isConfirmed || !result.value) return;

    try {
      await postApi("admin_mining_fund", {
        id: request.id,
        amount: result.value.amount,
        funding_source: result.value.source,
        note: result.value.note,
      });
      await loadMining();
      Swal.fire(
        "Mining funded",
        "The user's mining balance has been funded and the contract activated.",
        "success",
      );
    } catch (error: any) {
      Swal.fire(
        "Funding failed",
        error?.message || "Unable to fund request.",
        "error",
      );
    }
  };

  const addEarning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    try {
      await postApi("admin_mining_add_earning", {
        ...earningForm,
        contract_id: Number(earningForm.contract_id),
      });

      Swal.fire(
        "Recorded",
        "Mining earnings recorded successfully.",
        "success",
      );
      setEarningForm({
        contract_id: "",
        amount: "",
        earning_date: new Date().toISOString().slice(0, 10),
        description: "",
      });
      await loadMining();
    } catch (error: any) {
      Swal.fire(
        "Error",
        error?.message || "Unable to record earnings.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const closeContract = async (contract: MiningContractAdmin) => {
    const result = await Swal.fire({
      title: "Close mining contract?",
      text: `${contract.user_name} · ${contract.pool_name}`,
      input: "textarea",
      inputLabel: "Reason or admin note",
      showCancelButton: true,
      confirmButtonText: "Close contract",
      icon: "warning",
    });

    if (!result.isConfirmed) return;

    try {
      await postApi("admin_mining_close", {
        contract_id: contract.id,
        note: result.value || "",
      });
      await loadMining();
      Swal.fire("Closed", "Mining contract closed successfully.", "success");
    } catch (error: any) {
      Swal.fire(
        "Error",
        error?.message || "Unable to close contract.",
        "error",
      );
    }
  };

  const pending = requests.filter((r) => r.status === "pending");
  const approved = requests.filter((r) => r.status === "approved");
  const active = contracts.filter((c) => c.status === "active");

  if (loading) {
    return (
      <section className="ref-panel ref-full">
        <div className="ref-skeleton" />
        <div className="ref-skeleton" />
        <div className="ref-skeleton" />
      </section>
    );
  }

  return (
    <section className="ref-panel ref-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Mining Management</h2>
          <p className="ref-muted text-sm">
            Manage pools, funding, contracts and verified earnings.
          </p>
        </div>
        <button className="ref-dark-button" onClick={loadMining}>
          Refresh data
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          ["Active pools", stats.active_pools ?? 0],
          ["Pending requests", stats.pending_requests ?? 0],
          ["Active contracts", stats.active_contracts ?? 0],
          ["Recorded earnings", money(stats.total_earnings ?? 0)],
        ].map(([label, value]) => (
          <div className="ref-summary-card" key={String(label)}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>

      <div className="ref-tabs">
        {["Overview", "Pools", "Requests", "Contracts", "Earnings"].map(
          (item) => (
            <button
              key={item}
              className={tab === item ? "active" : ""}
              onClick={() => setTab(item)}
            >
              {item}
            </button>
          ),
        )}
      </div>

      {tab === "Overview" && (
        <div className="grid md:grid-cols-2 gap-4">
          <div className="ref-summary-card">
            <h3>Requests awaiting review</h3>
            <strong>{pending.length}</strong>
            <p className="ref-muted">Review new user mining requests.</p>
            <button className="ref-submit" onClick={() => setTab("Requests")}>
              Review requests
            </button>
          </div>
          <div className="ref-summary-card">
            <h3>Approved requests awaiting funding</h3>
            <strong>{approved.length}</strong>
            <p className="ref-muted">
              Fund approved requests to activate contracts.
            </p>
            <button className="ref-submit" onClick={() => setTab("Requests")}>
              Fund requests
            </button>
          </div>
        </div>
      )}

      {tab === "Pools" && (
        <div className="space-y-4">
          <h3 className="font-semibold">
            {editingPool ? "Edit mining pool" : "Create mining pool"}
          </h3>

          <form onSubmit={savePool} className="grid md:grid-cols-2 gap-3">
            {[
              ["name", "Pool name"],
              ["coin_symbol", "Coin symbol"],
              ["currency", "Currency"],
              ["hashrate", "Hashrate"],
              ["hashrate_unit", "Hashrate unit"],
              ["min_amount", "Minimum amount"],
              ["max_amount", "Maximum amount"],
              ["roi_percent", "Advertised ROI (%)"],
              ["duration_days", "Duration (days)"],
            ].map(([key, label]) => (
              <label className="block space-y-1" key={key}>
                <span className="text-sm ref-muted">{label}</span>
                <input
                  className="ref-input w-full"
                  type={
                    [
                      "min_amount",
                      "max_amount",
                      "roi_percent",
                      "duration_days",
                      "hashrate",
                    ].includes(key)
                      ? "number"
                      : "text"
                  }
                  step="any"
                  required={[
                    "name",
                    "coin_symbol",
                    "currency",
                    "min_amount",
                    "max_amount",
                    "duration_days",
                  ].includes(key)}
                  value={poolForm[key as keyof typeof emptyPoolForm]}
                  onChange={(e) =>
                    setPoolForm((old) => ({
                      ...old,
                      [key]: e.target.value,
                    }))
                  }
                />
              </label>
            ))}
            <label className="block space-y-1">
              <span className="text-sm ref-muted">Mining cycle</span>
              <select
                className="ref-input w-full"
                value={poolForm.cycle_type}
                onChange={(e) =>
                  setPoolForm((old) => ({
                    ...old,
                    cycle_type: e.target.value,
                  }))
                }
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </label>

            <label className="md:col-span-2 block space-y-1">
              <span className="text-sm ref-muted">Pool description</span>
              <textarea
                className="ref-input w-full"
                value={poolForm.description}
                onChange={(e) =>
                  setPoolForm((old) => ({
                    ...old,
                    description: e.target.value,
                  }))
                }
              />
            </label>

            <div className="flex gap-2 md:col-span-2">
              <button className="ref-submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : editingPool
                    ? "Update pool"
                    : "Create pool"}
              </button>
              {editingPool && (
                <button
                  type="button"
                  className="ref-dark-button"
                  onClick={() => {
                    setEditingPool(null);
                    setPoolForm({ ...emptyPoolForm });
                  }}
                >
                  Cancel edit
                </button>
              )}
            </div>
          </form>

          <div className="space-y-2">
            {pools.map((pool) => (
              <div
                key={pool.id}
                className="ref-product flex flex-wrap justify-between gap-3"
              >
                <div>
                  <strong>
                    {pool.name} ({pool.coin_symbol})
                  </strong>
                  <p className="ref-muted text-sm">
                    Min {money(pool.min_amount)} · Max {money(pool.max_amount)}
                    {" · "}
                    {pool.duration_days} days · {pool.cycle_type}
                  </p>
                  <span
                    className={
                      Number(pool.is_active) ? "positive" : "ref-muted"
                    }
                  >
                    {Number(pool.is_active) ? "Active" : "Inactive"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    className="ref-dark-button"
                    onClick={() => editPool(pool)}
                  >
                    Edit
                  </button>
                  <button
                    className="ref-dark-button"
                    onClick={() => changePoolStatus(pool)}
                  >
                    {Number(pool.is_active) ? "Deactivate" : "Activate"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "Requests" && (
        <div className="space-y-3">
          {requests.map((request) => (
            <article className="ref-product" key={request.id}>
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <strong>{request.user_name}</strong>
                  <p className="ref-muted text-sm">{request.user_email}</p>
                  <p>
                    {request.pool_name} · {request.symbol}
                  </p>
                  <strong>{money(request.amount, request.currency)}</strong>
                  <p className="ref-muted text-xs">
                    {request.account_mode.toUpperCase()} · Request #{request.id}
                  </p>
                </div>
                <span className="ref-status">
                  {request.status.toUpperCase()}
                </span>
              </div>

              {request.status === "pending" && (
                <div className="flex gap-2 mt-3">
                  <button
                    className="ref-submit"
                    onClick={() => reviewRequest(request, "approve")}
                  >
                    Approve
                  </button>
                  <button
                    className="ref-dark-button"
                    onClick={() => reviewRequest(request, "reject")}
                  >
                    Reject
                  </button>
                </div>
              )}

              {request.status === "approved" && (
                <button
                  className="ref-submit mt-3"
                  onClick={() => fundRequest(request)}
                >
                  Fund mining balance and activate
                </button>
              )}
            </article>
          ))}
          {!requests.length && (
            <p className="ref-muted">No mining requests found.</p>
          )}
        </div>
      )}

      {tab === "Contracts" && (
        <div className="space-y-3">
          {contracts.map((contract) => (
            <article className="ref-product" key={contract.id}>
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <strong>{contract.user_name}</strong>
                  <p className="ref-muted text-sm">{contract.user_email}</p>
                  <p>
                    {contract.pool_name} · Contract #{contract.id}
                  </p>
                  <p>
                    Principal:{" "}
                    {money(contract.principal_amount, contract.currency)}
                  </p>
                  <p>
                    Earnings: {money(contract.total_earned, contract.currency)}
                  </p>
                  <p className="ref-muted text-xs">
                    Started: {contract.started_at}
                  </p>
                </div>
                <span className="ref-status">
                  {contract.status.toUpperCase()}
                </span>
              </div>
              {contract.status === "active" && (
                <button
                  className="ref-dark-button mt-3"
                  onClick={() => closeContract(contract)}
                >
                  Close contract
                </button>
              )}
            </article>
          ))}
          {!contracts.length && (
            <p className="ref-muted">No mining contracts found.</p>
          )}
        </div>
      )}

      {tab === "Earnings" && (
        <div className="space-y-4">
          <form onSubmit={addEarning} className="grid md:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-sm ref-muted">Active contract</span>
              <select
                className="ref-input w-full"
                required
                value={earningForm.contract_id}
                onChange={(e) =>
                  setEarningForm((old) => ({
                    ...old,
                    contract_id: e.target.value,
                  }))
                }
              >
                <option value="">Select contract</option>
                {active.map((contract) => (
                  <option key={contract.id} value={contract.id}>
                    #{contract.id} · {contract.user_name} · {contract.pool_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-sm ref-muted">Earning amount</span>
              <input
                className="ref-input w-full"
                type="number"
                min="0.00000001"
                step="0.00000001"
                required
                value={earningForm.amount}
                onChange={(e) =>
                  setEarningForm((old) => ({ ...old, amount: e.target.value }))
                }
              />
            </label>

            <label className="space-y-1">
              <span className="text-sm ref-muted">Earning date</span>
              <input
                className="ref-input w-full"
                type="date"
                required
                value={earningForm.earning_date}
                onChange={(e) =>
                  setEarningForm((old) => ({
                    ...old,
                    earning_date: e.target.value,
                  }))
                }
              />
            </label>

            <label className="space-y-1">
              <span className="text-sm ref-muted">Description</span>
              <input
                className="ref-input w-full"
                value={earningForm.description}
                onChange={(e) =>
                  setEarningForm((old) => ({
                    ...old,
                    description: e.target.value,
                  }))
                }
                placeholder="Verified mining earnings"
              />
            </label>

            <button className="ref-submit md:col-span-2" disabled={saving}>
              {saving ? "Recording..." : "Record mining earnings"}
            </button>
          </form>

          <h3 className="font-semibold">Earnings history</h3>
          {earnings.map((earning) => (
            <div
              className="ref-product flex justify-between gap-3"
              key={earning.id}
            >
              <div>
                <strong>{earning.user_name}</strong>
                <p className="ref-muted text-sm">
                  {earning.pool_name} · {earning.earning_date}
                </p>
                <p className="ref-muted text-xs">{earning.reference}</p>
              </div>
              <strong>{money(earning.amount, earning.currency)}</strong>
            </div>
          ))}
          {!earnings.length && (
            <p className="ref-muted">No earnings recorded yet.</p>
          )}
        </div>
      )}
    </section>
  );
}

type StakingPoolAdmin = {
  id: number;
  name: string;
  symbol: string;
  currency: string;
  description?: string | null;
  min_amount: number | string;
  max_amount: number | string;
  duration_days: number;
  roi_percent: number | string;
  is_active: number | boolean;
};

type StakingOrderAdmin = {
  id: number;
  reference: string;
  user_id: number;
  name?: string;
  email?: string;
  pool_name?: string;
  amount: number | string;
  currency: string;
  account_mode: "real" | "demo";
  status: string;
  created_at: string;
  admin_note?: string | null;
};

type StakingContractAdmin = {
  id: number;
  order_id: number;
  user_id: number;
  name?: string;
  email?: string;
  pool_name?: string;
  amount: number | string;
  currency: string;
  account_mode: "real" | "demo";
  roi_percent: number | string;
  reward_amount: number | string;
  duration_days: number;
  status: string;
  started_at: string;
  ends_at: string;
};

type StakingPayoutAdmin = {
  id: number;
  contract_id: number;
  user_id: number;
  name?: string;
  email?: string;
  pool_name?: string;
  principal_amount: number | string;
  reward_amount: number | string;
  total_amount: number | string;
  currency: string;
  account_mode: string;
  reference: string;
  created_at: string;
};

function AdminStakingManager() {
  const [tab, setTab] = useState<
    "Overview" | "Pools" | "Requests" | "Contracts" | "Payouts"
  >("Overview");

  const [pools, setPools] = useState<StakingPoolAdmin[]>([]);
  const [orders, setOrders] = useState<StakingOrderAdmin[]>([]);
  const [contracts, setContracts] = useState<StakingContractAdmin[]>([]);
  const [payouts, setPayouts] = useState<StakingPayoutAdmin[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingPool, setEditingPool] = useState<StakingPoolAdmin | null>(null);

  const [form, setForm] = useState({
    name: "",
    symbol: "",
    currency: "USD",
    description: "",
    min_amount: "",
    max_amount: "",
    duration_days: "30",
    roi_percent: "",
    is_active: true,
  });

  const [stats, setStats] = useState<Record<string, any>>({});

  const money = (value: number | string, currency = "USD") => {
    const amount = Number(value || 0);

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const date = (value?: string) => {
    if (!value) return "—";

    const parsed = new Date(value.replace(" ", "T"));

    return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
  };

  const isMatured = (endsAt: string) => {
    const parsed = new Date(endsAt.replace(" ", "T"));
    return !Number.isNaN(parsed.getTime()) && parsed.getTime() <= Date.now();
  };

  const loadStaking = async () => {
    try {
      setLoading(true);

      const response = await getApi("admin_staking_data");
      const result = (response as any)?.data ?? response;

      if (!result || result.ok === false) {
        throw new Error(result?.message || "Unable to load staking data.");
      }

      setPools(Array.isArray(result.pools) ? result.pools : []);
      setOrders(Array.isArray(result.orders) ? result.orders : []);
      setContracts(Array.isArray(result.contracts) ? result.contracts : []);
      setPayouts(Array.isArray(result.payouts) ? result.payouts : []);
      setStats(result.stats ?? {});
    } catch (error: any) {
      Swal.fire(
        "Unable to load staking",
        error?.message || "Please check the staking API.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaking();
  }, []);

  const resetForm = () => {
    setEditingPool(null);
    setForm({
      name: "",
      symbol: "",
      currency: "USD",
      description: "",
      min_amount: "",
      max_amount: "",
      duration_days: "30",
      roi_percent: "",
      is_active: true,
    });
  };

  const editPool = (pool: StakingPoolAdmin) => {
    setEditingPool(pool);

    setForm({
      name: pool.name,
      symbol: pool.symbol,
      currency: pool.currency,
      description: pool.description || "",
      min_amount: String(pool.min_amount),
      max_amount: String(pool.max_amount),
      duration_days: String(pool.duration_days),
      roi_percent: String(pool.roi_percent),
      is_active: Boolean(Number(pool.is_active)),
    });

    setTab("Pools");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const savePool = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    const min = Number(form.min_amount);
    const max = Number(form.max_amount);
    const duration = Number(form.duration_days);
    const roi = Number(form.roi_percent);

    if (
      !form.name.trim() ||
      !form.symbol.trim() ||
      !form.currency.trim() ||
      !Number.isFinite(min) ||
      !Number.isFinite(max) ||
      min <= 0 ||
      max < min ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      !Number.isFinite(roi) ||
      roi < 0
    ) {
      Swal.fire(
        "Invalid pool details",
        "Check the pool name, currency, amount limits, duration and ROI.",
        "warning",
      );
      return;
    }

    try {
      setSaving(true);

      const response = await postApi("admin_staking_pool_save", {
        id: editingPool?.id ?? null,
        name: form.name.trim(),
        symbol: form.symbol.trim().toUpperCase(),
        currency: form.currency.trim().toUpperCase(),
        description: form.description.trim(),
        min_amount: min,
        max_amount: max,
        duration_days: duration,
        roi_percent: roi,
        is_active: form.is_active ? 1 : 0,
      });

      const result = (response as any)?.data ?? response;

      if (result?.ok === false) {
        throw new Error(result.message || "Unable to save pool.");
      }

      await Swal.fire(
        "Saved",
        editingPool
          ? "Staking pool updated successfully."
          : "Staking pool created successfully.",
        "success",
      );

      resetForm();
      await loadStaking();
    } catch (error: any) {
      Swal.fire(
        "Save failed",
        error?.message || "Unable to save staking pool.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const togglePool = async (pool: StakingPoolAdmin) => {
    const active = Boolean(Number(pool.is_active));

    const confirmation = await Swal.fire({
      title: active ? "Deactivate this pool?" : "Activate this pool?",
      text: active
        ? "Customers will no longer be able to submit new requests to this pool."
        : "Customers will be able to submit new staking requests.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: active ? "Deactivate" : "Activate",
    });

    if (!confirmation.isConfirmed) return;

    try {
      const response = await postApi("admin_staking_pool_status", {
        id: pool.id,
        is_active: active ? 0 : 1,
      });

      const result = (response as any)?.data ?? response;

      if (result?.ok === false) {
        throw new Error(result.message || "Unable to update pool status.");
      }

      await loadStaking();

      Swal.fire("Updated", "Staking pool status updated.", "success");
    } catch (error: any) {
      Swal.fire("Error", error?.message || "Status update failed.", "error");
    }
  };

  const reviewOrder = async (
    order: StakingOrderAdmin,
    decision: "approve" | "reject",
  ) => {
    const approval = decision === "approve";

    const confirmation = await Swal.fire({
      title: approval ? "Approve staking request?" : "Reject staking request?",
      text: approval
        ? `Approving this request will debit ${money(order.amount, order.currency)} from the customer's ${order.account_mode} wallet and activate the contract.`
        : "This will reject the customer's staking request. No wallet debit will occur.",
      icon: approval ? "warning" : "question",
      showCancelButton: true,
      confirmButtonText: approval ? "Approve request" : "Reject request",
    });

    if (!confirmation.isConfirmed) return;

    const noteResult = await Swal.fire({
      title: "Admin note",
      input: "textarea",
      inputPlaceholder: "Optional note for this decision...",
      showCancelButton: true,
      confirmButtonText: "Continue",
    });

    if (!noteResult.isConfirmed) return;

    try {
      const response = await postApi("admin_staking_order_action", {
        order_id: order.id,
        decision,
        admin_note: noteResult.value || "",
      });

      const result = (response as any)?.data ?? response;

      if (result?.ok === false) {
        throw new Error(result.message || "Unable to review request.");
      }

      await Swal.fire(
        "Completed",
        approval
          ? "Request approved and staking contract activated."
          : "Staking request rejected.",
        "success",
      );

      await loadStaking();
    } catch (error: any) {
      Swal.fire(
        "Action failed",
        error?.message || "Unable to process staking request.",
        "error",
      );
    }
  };

  const closeContract = async (contract: StakingContractAdmin) => {
    if (contract.status !== "active") return;

    if (!isMatured(contract.ends_at)) {
      Swal.fire(
        "Not matured",
        `This contract matures on ${date(contract.ends_at)}. It cannot be paid out yet.`,
        "warning",
      );
      return;
    }

    const principal = Number(contract.amount);
    const reward = Number(contract.reward_amount);
    const total = principal + reward;

    const confirmation = await Swal.fire({
      title: "Process staking payout?",
      text: `The customer will receive ${money(total, contract.currency)} (${money(principal, contract.currency)} principal + ${money(reward, contract.currency)} reward) in their original ${contract.account_mode} wallet.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Process payout",
    });

    if (!confirmation.isConfirmed) return;

    const noteResult = await Swal.fire({
      title: "Payout note",
      input: "textarea",
      inputPlaceholder: "Optional payout note...",
      showCancelButton: true,
      confirmButtonText: "Confirm payout",
    });

    if (!noteResult.isConfirmed) return;

    try {
      const response = await postApi("admin_staking_contract_close", {
        contract_id: contract.id,
        admin_note: noteResult.value || "",
      });

      const result = (response as any)?.data ?? response;

      if (result?.ok === false) {
        throw new Error(result.message || "Unable to process payout.");
      }

      await Swal.fire(
        "Payout completed",
        `${money(total, contract.currency)} has been credited to the customer's ${contract.account_mode} wallet.`,
        "success",
      );

      await loadStaking();
    } catch (error: any) {
      Swal.fire(
        "Payout failed",
        error?.message || "Unable to process staking payout.",
        "error",
      );
    }
  };

  const pendingOrders = orders.filter((order) => order.status === "pending");

  const activeContracts = contracts.filter(
    (contract) => contract.status === "active",
  );

  const maturedContracts = activeContracts.filter((contract) =>
    isMatured(contract.ends_at),
  );

  const metric = (label: string, value: React.ReactNode) => (
    <div className="ref-summary-card" key={label}>
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );

  return (
    <div className="admin-staking-manager">
      <div className="ref-panel">
        <div className="ref-panel-heading">
          <div>
            <h2>Staking Management</h2>
            <p className="ref-muted">
              Manage staking pools, customer requests, contracts and payouts.
            </p>
          </div>

          <button
            type="button"
            className="ref-dark-button"
            onClick={loadStaking}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        <div className="ref-tabs">
          {(
            ["Overview", "Pools", "Requests", "Contracts", "Payouts"] as const
          ).map((item) => (
            <button
              type="button"
              key={item}
              className={tab === item ? "active" : ""}
              onClick={() => setTab(item)}
            >
              {item}
              {item === "Requests" && pendingOrders.length > 0
                ? ` (${pendingOrders.length})`
                : ""}
              {item === "Contracts" && maturedContracts.length > 0
                ? ` (${maturedContracts.length} matured)`
                : ""}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="ref-panel">
          <p className="ref-muted">Loading staking data...</p>
        </div>
      ) : (
        <>
          {tab === "Overview" && (
            <div className="ref-panel">
              <h3>Staking overview</h3>

              <div className="ref-summary-grid">
                {metric("Total pools", pools.length)}
                {metric(
                  "Active pools",
                  pools.filter((pool) => Boolean(Number(pool.is_active)))
                    .length,
                )}
                {metric("Pending requests", pendingOrders.length)}
                {metric("Active contracts", activeContracts.length)}
                {metric("Matured contracts", maturedContracts.length)}
                {metric("Payout records", payouts.length)}
              </div>

              <h3 className="ref-subheading">Recent staking requests</h3>

              {orders.length === 0 ? (
                <p className="ref-muted">No staking requests yet.</p>
              ) : (
                <div className="ref-table-wrap">
                  <table className="ref-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Pool</th>
                        <th>Amount</th>
                        <th>Account</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.slice(0, 5).map((order) => (
                        <tr key={order.id}>
                          <td>
                            <strong>
                              {order.name || `User #${order.user_id}`}
                            </strong>
                            <small>{order.email || ""}</small>
                          </td>
                          <td>{order.pool_name || "Staking pool"}</td>
                          <td>{money(order.amount, order.currency)}</td>
                          <td>{order.account_mode}</td>
                          <td>
                            <span className={`ref-status ${order.status}`}>
                              {order.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <button
                type="button"
                className="ref-submit"
                onClick={() => setTab("Requests")}
              >
                Review pending requests
              </button>
            </div>
          )}

          {tab === "Pools" && (
            <div className="ref-panel">
              <h3>
                {editingPool ? "Edit staking pool" : "Create staking pool"}
              </h3>

              <form onSubmit={savePool} className="ref-form">
                <div className="ref-form-grid">
                  <label>
                    Pool name
                    <input
                      className="ref-input"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                      placeholder="e.g. Flexible Staking"
                      required
                    />
                  </label>

                  <label>
                    Pool symbol
                    <input
                      className="ref-input"
                      value={form.symbol}
                      onChange={(e) =>
                        setForm({ ...form, symbol: e.target.value })
                      }
                      placeholder="e.g. FLEX"
                      required
                    />
                  </label>

                  <label>
                    Currency
                    <input
                      className="ref-input"
                      value={form.currency}
                      onChange={(e) =>
                        setForm({ ...form, currency: e.target.value })
                      }
                      placeholder="USD"
                      required
                    />
                  </label>

                  <label>
                    Minimum stake
                    <input
                      className="ref-input"
                      type="number"
                      min="0.00000001"
                      step="any"
                      value={form.min_amount}
                      onChange={(e) =>
                        setForm({ ...form, min_amount: e.target.value })
                      }
                      required
                    />
                  </label>

                  <label>
                    Maximum stake
                    <input
                      className="ref-input"
                      type="number"
                      min="0.00000001"
                      step="any"
                      value={form.max_amount}
                      onChange={(e) =>
                        setForm({ ...form, max_amount: e.target.value })
                      }
                      required
                    />
                  </label>

                  <label>
                    Duration (days)
                    <input
                      className="ref-input"
                      type="number"
                      min="1"
                      step="1"
                      value={form.duration_days}
                      onChange={(e) =>
                        setForm({ ...form, duration_days: e.target.value })
                      }
                      required
                    />
                  </label>

                  <label>
                    Total ROI (%)
                    <input
                      className="ref-input"
                      type="number"
                      min="0"
                      step="any"
                      value={form.roi_percent}
                      onChange={(e) =>
                        setForm({ ...form, roi_percent: e.target.value })
                      }
                      placeholder="e.g. 12"
                      required
                    />
                  </label>
                </div>

                <label>
                  Description
                  <textarea
                    className="ref-input"
                    value={form.description}
                    onChange={(e) =>
                      setForm({ ...form, description: e.target.value })
                    }
                    placeholder="Describe the staking pool..."
                    rows={3}
                  />
                </label>

                <label className="ref-checkbox">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm({ ...form, is_active: e.target.checked })
                    }
                  />
                  Pool is active and available to customers
                </label>

                <div className="ref-actions">
                  <button
                    className="ref-submit"
                    type="submit"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingPool
                        ? "Update pool"
                        : "Create pool"}
                  </button>

                  {editingPool && (
                    <button
                      className="ref-dark-button"
                      type="button"
                      onClick={resetForm}
                    >
                      Cancel editing
                    </button>
                  )}
                </div>
              </form>

              <h3 className="ref-subheading">Existing staking pools</h3>

              {pools.length === 0 ? (
                <p className="ref-muted">No staking pools created yet.</p>
              ) : (
                <div className="ref-product-list">
                  {pools.map((pool) => (
                    <div className="ref-product" key={pool.id}>
                      <div>
                        <strong>{pool.name}</strong>
                        <p className="ref-muted">
                          {pool.symbol} · {pool.currency} · {pool.duration_days}{" "}
                          days · {pool.roi_percent}% total ROI
                        </p>
                        <small>
                          Minimum: {money(pool.min_amount, pool.currency)} ·
                          Maximum: {money(pool.max_amount, pool.currency)}
                        </small>
                        <p>
                          <span
                            className={`ref-status ${
                              Boolean(Number(pool.is_active))
                                ? "active"
                                : "inactive"
                            }`}
                          >
                            {Boolean(Number(pool.is_active))
                              ? "Active"
                              : "Inactive"}
                          </span>
                        </p>
                      </div>

                      <div className="ref-actions">
                        <button
                          type="button"
                          className="ref-dark-button"
                          onClick={() => editPool(pool)}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="ref-submit"
                          onClick={() => togglePool(pool)}
                        >
                          {Boolean(Number(pool.is_active))
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "Requests" && (
            <div className="ref-panel">
              <h3>Customer staking requests</h3>

              {orders.length === 0 ? (
                <p className="ref-muted">No staking requests found.</p>
              ) : (
                <div className="ref-table-wrap">
                  <table className="ref-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Pool</th>
                        <th>Amount</th>
                        <th>Account</th>
                        <th>Submitted</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.map((order) => (
                        <tr key={order.id}>
                          <td>
                            <strong>
                              {order.name || `User #${order.user_id}`}
                            </strong>
                            <small>{order.email || ""}</small>
                            <small>{order.reference}</small>
                          </td>
                          <td>{order.pool_name || "—"}</td>
                          <td>{money(order.amount, order.currency)}</td>
                          <td>{order.account_mode}</td>
                          <td>{date(order.created_at)}</td>
                          <td>
                            <span className={`ref-status ${order.status}`}>
                              {order.status}
                            </span>
                          </td>
                          <td>
                            {order.status === "pending" ? (
                              <div className="ref-actions">
                                <button
                                  type="button"
                                  className="ref-submit"
                                  onClick={() => reviewOrder(order, "approve")}
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  className="ref-dark-button"
                                  onClick={() => reviewOrder(order, "reject")}
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span className="ref-muted">Reviewed</span>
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

          {tab === "Contracts" && (
            <div className="ref-panel">
              <h3>Staking contracts</h3>

              {contracts.length === 0 ? (
                <p className="ref-muted">No staking contracts found.</p>
              ) : (
                <div className="ref-table-wrap">
                  <table className="ref-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Pool</th>
                        <th>Principal</th>
                        <th>ROI</th>
                        <th>Reward</th>
                        <th>Account</th>
                        <th>Maturity</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {contracts.map((contract) => {
                        const matured = isMatured(contract.ends_at);

                        return (
                          <tr key={contract.id}>
                            <td>
                              <strong>
                                {contract.name || `User #${contract.user_id}`}
                              </strong>
                              <small>{contract.email || ""}</small>
                            </td>
                            <td>{contract.pool_name || "—"}</td>
                            <td>{money(contract.amount, contract.currency)}</td>
                            <td>{contract.roi_percent}%</td>
                            <td>
                              {money(contract.reward_amount, contract.currency)}
                            </td>
                            <td>{contract.account_mode}</td>
                            <td>
                              {date(contract.ends_at)}
                              {contract.status === "active" && (
                                <small>
                                  {matured ? "Matured" : "Not matured"}
                                </small>
                              )}
                            </td>
                            <td>
                              <span className={`ref-status ${contract.status}`}>
                                {contract.status}
                              </span>
                            </td>
                            <td>
                              {contract.status === "active" ? (
                                <button
                                  type="button"
                                  className="ref-submit"
                                  disabled={!matured}
                                  onClick={() => closeContract(contract)}
                                >
                                  {matured ? "Process payout" : "Locked"}
                                </button>
                              ) : (
                                <span className="ref-muted">Completed</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === "Payouts" && (
            <div className="ref-panel">
              <h3>Staking payout history</h3>

              {payouts.length === 0 ? (
                <p className="ref-muted">No staking payouts processed yet.</p>
              ) : (
                <div className="ref-table-wrap">
                  <table className="ref-table">
                    <thead>
                      <tr>
                        <th>Customer</th>
                        <th>Pool</th>
                        <th>Principal</th>
                        <th>Reward</th>
                        <th>Total paid</th>
                        <th>Account</th>
                        <th>Reference</th>
                        <th>Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payouts.map((payout) => (
                        <tr key={payout.id}>
                          <td>
                            <strong>
                              {payout.name || `User #${payout.user_id}`}
                            </strong>
                            <small>{payout.email || ""}</small>
                          </td>
                          <td>{payout.pool_name || "—"}</td>
                          <td>
                            {money(payout.principal_amount, payout.currency)}
                          </td>
                          <td>
                            {money(payout.reward_amount, payout.currency)}
                          </td>
                          <td>
                            <strong>
                              {money(payout.total_amount, payout.currency)}
                            </strong>
                          </td>
                          <td>{payout.account_mode}</td>
                          <td>{payout.reference}</td>
                          <td>{date(payout.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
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
      ) : tab === "Card Requests" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminCardRequests />
        </section>
      ) : tab === "Signals" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminProductManager productType="signal" />
        </section>
      ) : tab === "Subscriptions" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminProductManager productType="plan" />
        </section>
      ) : tab === "Cards" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <div className="ref-header">
            <div>
              <h1>Approved Cards</h1>
              <p>Manage and review approved virtual card applications.</p>
            </div>
          </div>

          <AdminCardPricingPanel />

          <div className="admin-card-section-divider" />

          <AdminCardsPanel />
        </section>
      ) : tab === "Wallets" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminWalletsPanel />
        </section>
      ) : tab === "Investments" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminInvestmentsPanel />
        </section>
      ) : tab === "Stakings" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminStakingManager />
        </section>
      ) : tab === "Minings" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminMiningManager />
        </section>
      ) : tab === "Real Estate" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminEstatePanel />
        </section>
      ) : tab === "Referrals" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminReferralManager />
        </section>
      ) : tab === "Verifications" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminIdentityVerification />
        </section>
      ) : tab === "Copy Trading" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminCopyTradingPanel />
        </section>
      ) : tab === "Account Levels" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminAccountLevels />
        </section>
      ) : tab === "Trades" ? (
        <section className="ref-panel ref-full admin-ref-panel">
          <AdminTradeManager />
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
