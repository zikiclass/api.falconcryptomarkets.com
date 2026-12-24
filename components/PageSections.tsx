"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import VirtualCardBalances from "./VirtualCardBalances";
import { getApi, postApi } from "../lib/api";
import ReferralProgram from "./ReferralProgram";
import Swal from "sweetalert2";
import {
  Search,
  ChevronDown,
  Eye,
  EyeOff,
  Plus,
  ArrowRight,
  Star,
  Calculator,
  Copy,
  CheckCircle,
  CreditCard,
  ShieldCheck,
  Clock,
  AlertCircle,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Building2,
  ChartNoAxesCombined,
  MapPin,
  X,
} from "lucide-react";

import Chart from "./Chart";
import TradePanel from "./TradePanel";
import TradesTable from "./TradesTable";
import { useSandbox } from "./SandboxContext";
import markets from "../lib/reference-markets.json";
import rawTables from "../lib/reference-tables.json";
import experts from "../lib/reference-experts.json";
import { projects, plans, signals, pools } from "../lib/reference-products";
import Mining from "./Mining";
type NotificationType = "success" | "error" | "warning" | "info";
type PortfolioMetrics = {
  mode: "real" | "demo";
  categories: {
    name: string;
    value_usd: number;
    percentage: number;
  }[];
  portfolio_total_usd: number;
  unpriced_currencies: string[];
  trading: {
    closed_trades: number;
    target_trades: number;
    progress: number;
  };
  signals: {
    active_count: number;
    strength: number;
    is_admin_override: boolean;
  };
  settings: {
    trading_target: number;
    signal_strength_override: number | null;
  };
};
const notify = (type: NotificationType, message: string) => {
  void Swal.fire({
    toast: true,
    position: "top-end",
    icon: type,
    title: message,
    showConfirmButton: false,
    timer: 3500,
    timerProgressBar: true,
  });
};

type WalletBalance = {
  currency: string;
  balance: string | number;
};
const currency = (value: string) => {
  let n = Number(value.replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

function Icon({ symbol }: { symbol: string }) {
  const [fail, setFail] = useState(false);
  return fail ? (
    <span className="ref-icon-fallback">{symbol.slice(0, 1)}</span>
  ) : (
    <img
      className="ref-icon"
      src={"/assets/icons/" + symbol + ".svg"}
      alt=""
      onError={() => setFail(true)}
    />
  );
}
function Tabs({
  items,
  value,
  onChange,
}: {
  items: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="ref-tabs">
      {items.map((x) => (
        <button
          key={x}
          className={x === value ? "active" : ""}
          onClick={() => onChange(x)}
        >
          {x}
        </button>
      ))}
    </div>
  );
}
function ToolBar({
  query,
  setQuery,
  filter,
  setFilter,
  options,
  placeholder,
}: {
  query: string;
  setQuery: (s: string) => void;
  filter: string;
  setFilter: (s: string) => void;
  options: string[];
  placeholder: string;
}) {
  return (
    <div className="ref-tools">
      <label>
        <Search size={18} />
        <input
          placeholder={placeholder}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <select
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        aria-label="Filter"
      >
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </div>
  );
}
function Action({ children }: { children: React.ReactNode }) {
  return (
    <button className="ref-blue static-action" disabled>
      {children}
    </button>
  );
}
function DataTable({
  heads,
  rows,
  empty,
  onRowClick,
}: {
  heads: string[];
  rows: any[][];
  empty?: string;
  onRowClick?: (index: number) => void;
}) {
  return (
    <div className="ref-table-wrap">
      <table className="ref-table">
        <thead>
          <tr>
            {heads.map((x, i) => (
              <th key={i}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr
              key={i}
              onClick={() => onRowClick?.(i)}
              className={onRowClick ? "ref-clickable-row" : ""}
              tabIndex={onRowClick ? 0 : undefined}
              onKeyDown={(e) => {
                if (onRowClick && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onRowClick(i);
                }
              }}
            >
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="ref-empty">{empty || "No records found"}</p>
      )}
    </div>
  );
}

function Transactions({ kind }: { kind: "deposit" | "withdraw" }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  const [demoFundingOpen, setDemoFundingOpen] = useState(false);
  const [deposits, setDeposits] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [demoFundings, setDemoFundings] = useState<any[]>([]);
  const [selectedDeposit, setSelectedDeposit] = useState<any | null>(null);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<any | null>(
    null,
  );

  const { mode } = useSandbox();

  const t = rawTables[kind][0];
  const title = kind === "deposit" ? "Deposits" : "Withdrawals";

  const loadTransactions = useCallback(async () => {
    setLoading(true);

    try {
      if (mode === "demo") {
        if (kind === "deposit") {
          const response = await getApi<{ fundings: any[] }>(
            "my_demo_fundings",
          );

          setDemoFundings(response.fundings || []);
        }

        return;
      }

      if (kind === "deposit") {
        const response = await getApi<{ deposits: any[] }>("my_deposits");
        setDeposits(response.deposits || []);
      } else {
        const response = await getApi<{ withdrawals: any[] }>("my_withdrawals");
        setWithdrawals(response.withdrawals || []);
      }
    } catch {
      // getApi displays the error notification.
    } finally {
      setLoading(false);
    }
  }, [kind, mode]);
  useEffect(() => {
    void loadTransactions();
  }, [loadTransactions]);

  const sourceItems =
    mode === "demo"
      ? kind === "deposit"
        ? demoFundings
        : []
      : kind === "deposit"
        ? deposits
        : withdrawals;

  const sourceRows =
    mode === "demo"
      ? kind === "deposit"
        ? demoFundings.map((d) => [
            d.reference,
            "Demo funding",
            d.currency,
            `${d.currency} ${Number(d.amount).toLocaleString()}`,
            d.created_at,
            d.status || "Completed",
          ])
        : []
      : kind === "deposit"
        ? deposits.map((d) => [
            d.reference,
            d.payment_type === "bank" ? "Bank transfer" : "Crypto",
            d.currency,
            `${d.currency} ${Number(d.amount).toLocaleString()}`,
            d.created_at,
            d.status,
          ])
        : withdrawals.map((w) => [
            w.reference,
            w.withdrawal_type === "bank" ? "Bank transfer" : "Crypto",
            w.currency,
            `${w.currency} ${Number(w.amount).toLocaleString()}`,
            w.created_at,
            w.status === "pending" ? "Processing" : w.status,
          ]);
  const options = [
    "All",
    "Pending",
    "Processing",
    "Approved",
    "Declined",
    "Paid",
    "Bank transfer",
    "Crypto",
  ];

  const rows = sourceRows.filter((r) => {
    const matchesFilter =
      filter === "All" ||
      r.some((x) => String(x).toLowerCase().includes(filter.toLowerCase()));

    const matchesSearch = r
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const heads =
    kind === "deposit"
      ? ["Reference", "Method", "Currency", "Amount", "Date", "Status"]
      : ["Reference", "Method", "Currency", "Amount", "Date", "Status"];

  return (
    <>
      <section className="ref-panel ref-full">
        <div className="ref-header">
          <div className="ref-heading">
            <h1>{title}</h1>

            <button
              type="button"
              className="deposit-now-btn"
              onClick={() => {
                if (kind === "deposit") {
                  if (mode === "demo") {
                    setDemoFundingOpen(true);
                  } else {
                    setDepositOpen(true);
                  }
                } else {
                  setWithdrawalOpen(true);
                }
              }}
            >
              ▱ &nbsp;
              {kind === "deposit" && mode === "demo"
                ? "Fund demo account"
                : kind === "deposit"
                  ? "Deposit now"
                  : "Withdraw money"}
            </button>
          </div>

          <ToolBar
            query={query}
            setQuery={setQuery}
            filter={filter}
            setFilter={setFilter}
            options={options}
            placeholder={"Search for " + title.toLowerCase()}
          />
        </div>
        {mode !== "demo" && (
          <div className="deposit-history-refresh">
            <button
              type="button"
              onClick={() => void loadTransactions()}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "↻ Refresh " + title.toLowerCase()}
            </button>
          </div>
        )}

        <DataTable
          heads={heads}
          rows={rows.map((row) =>
            row.map((v, j) => {
              if (j !== row.length - 1) return String(v);

              const status = String(v).toLowerCase().trim();

              const statusClass = ["pending", "processing"].includes(status)
                ? "deposit-status-pending"
                : [
                      "declined",
                      "rejected",
                      "failed",
                      "cancelled",
                      "canceled",
                    ].includes(status)
                  ? "deposit-status-declined"
                  : ["approved", "completed", "successful", "success"].includes(
                        status,
                      )
                    ? "deposit-status-approved"
                    : "";

              return (
                <span className={`ref-status ${statusClass}`} key={j}>
                  {String(v)}
                </span>
              );
            }),
          )}
          empty={
            mode === "demo"
              ? kind === "deposit"
                ? "No demo funding history available."
                : "Withdrawals are unavailable in demo mode."
              : loading
                ? "Loading " + title.toLowerCase() + "..."
                : "No " + title.toLowerCase() + " found"
          }
          onRowClick={(index: number) => {
            const clickedRow = rows[index];
            if (!clickedRow) return;

            const item = sourceItems.find(
              (entry) => entry.reference === String(clickedRow[0]),
            );

            if (!item) return;

            if (kind === "deposit") setSelectedDeposit(item);
            else setSelectedWithdrawal(item);
          }}
        />
      </section>

      {kind === "deposit" && depositOpen && (
        <DepositModal
          onClose={() => {
            setDepositOpen(false);
            void loadTransactions();
          }}
        />
      )}

      {kind === "withdraw" && withdrawalOpen && (
        <WithdrawalModal
          onClose={() => {
            setWithdrawalOpen(false);
            void loadTransactions();
          }}
        />
      )}
      {kind === "deposit" && mode === "demo" && demoFundingOpen && (
        <DemoFundingModal
          onClose={() => setDemoFundingOpen(false)}
          onFunded={() => {
            void loadTransactions();
            window.dispatchEvent(new Event("wallet:refresh"));
          }}
        />
      )}
      {kind === "deposit" && selectedDeposit && (
        <DepositDetailsModal
          deposit={selectedDeposit}
          onClose={() => setSelectedDeposit(null)}
        />
      )}

      {kind === "withdraw" && selectedWithdrawal && (
        <WithdrawalDetailsModal
          withdrawal={selectedWithdrawal}
          onClose={() => setSelectedWithdrawal(null)}
        />
      )}
    </>
  );
}

function DemoFundingModal({
  onClose,
  onFunded,
}: {
  onClose: () => void;
  onFunded: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid amount.");
      return;
    }

    if (value > 100000000000) {
      setError("The amount is too large.");
      return;
    }

    setSubmitting(true);

    try {
      await postApi("demo_fund", {
        amount: amount,
        currency,
      });

      window.dispatchEvent(new Event("wallet:refresh"));

      onFunded();
      onClose();
    } catch (err: any) {
      setError(err?.message || "Unable to fund demo account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="ref-modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="ref-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-funding-title"
      >
        <div className="ref-modal-header">
          <div>
            <h2 id="demo-funding-title">Fund Demo Account</h2>
            <p> Add simulated funds to your demo trading balance.</p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="ref-modal-body">
            <div className="form-group">
              <label htmlFor="demo-currency">Currency</label>

              <select
                id="demo-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                disabled={submitting}
              >
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
                <option value="CAD">CAD - Canadian Dollar</option>
                <option value="AUD">AUD - Australian Dollar</option>
                <option value="CHF">CHF - Swiss Franc</option>
                <option value="JPY">JPY - Japanese Yen</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="demo-amount">Funding Amount</label>

              <input
                id="demo-amount"
                type="number"
                min="0.00000001"
                step="0.00000001"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                disabled={submitting}
                required
              />
            </div>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <div className="demo-funding-notice">
              <strong>Demo account only</strong>
              <p>
                These are simulated trading funds. No real payment will be
                processed, and your real wallet balance will not change.
              </p>
            </div>
          </div>

          <div className="ref-modal-footer">
            <button type="button" onClick={onClose} disabled={submitting}>
              Cancel
            </button>

            <button type="submit" disabled={submitting}>
              {submitting ? "Funding..." : "Add Demo Funds"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
function DepositDetailsModal({
  deposit,
  onClose,
}: {
  deposit: any;
  onClose: () => void;
}) {
  let paymentDetails: any = deposit.payment_details || {};

  // Handle payment_details whether the API returns JSON text or an object.
  if (typeof paymentDetails === "string") {
    try {
      paymentDetails = JSON.parse(paymentDetails);
    } catch {
      paymentDetails = {};
    }
  }

  const isCrypto = deposit.payment_type === "crypto";

  const copyValue = (value: string) => {
    void navigator.clipboard.writeText(value);
  };

  const Detail = ({
    label,
    value,
    copy,
  }: {
    label: string;
    value?: string | null;
    copy?: boolean;
  }) => {
    if (!value) return null;

    return (
      <div className="deposit-detail-item">
        <span>{label}</span>
        <div>
          <strong>{value}</strong>
          {copy && (
            <button type="button" onClick={() => copyValue(value)}>
              Copy
            </button>
          )}
        </div>
      </div>
    );
  };

  const status = String(deposit.status || "pending").toLowerCase();

  return (
    <div
      className="deposit-details-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="deposit-details-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="deposit-details-title"
      >
        <div className="deposit-details-header">
          <div>
            <span>TRANSACTION INFORMATION</span>
            <h2 id="deposit-details-title">Deposit details</h2>
            <p>Review your payment information and transaction status.</p>
          </div>

          <button type="button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className="deposit-details-amount">
          <small>DEPOSIT AMOUNT</small>
          <h3>
            {deposit.currency}{" "}
            {Number(deposit.amount || 0).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </h3>

          <span className={`deposit-detail-status ${status}`}>
            {status.replace("_", " ")}
          </span>
        </div>

        <div className="deposit-details-section">
          <h4>Transaction information</h4>

          <Detail label="Deposit reference" value={deposit.reference} copy />
          <Detail
            label="Payment method"
            value={
              paymentDetails.name ||
              deposit.payment_method_name ||
              (isCrypto ? "Cryptocurrency" : "Bank transfer")
            }
          />
          <Detail
            label="Payment type"
            value={isCrypto ? "Cryptocurrency" : "Bank transfer"}
          />
          <Detail label="Currency" value={deposit.currency} />
          <Detail
            label="Date submitted"
            value={
              deposit.created_at
                ? new Date(deposit.created_at).toLocaleString()
                : undefined
            }
          />
          <Detail
            label="Transaction reference / TXID"
            value={deposit.transaction_reference}
            copy
          />
        </div>

        <div className="deposit-details-section">
          <h4>
            {isCrypto ? "Crypto payment details" : "Bank payment details"}
          </h4>

          {isCrypto ? (
            <>
              <Detail label="Network" value={paymentDetails.network} />
              <Detail
                label="Wallet address"
                value={paymentDetails.wallet_address}
                copy
              />
            </>
          ) : (
            <>
              <Detail label="Bank name" value={paymentDetails.bank_name} />
              <Detail
                label="Account name"
                value={paymentDetails.account_name}
              />
              <Detail
                label="Account number"
                value={paymentDetails.account_number}
                copy
              />
            </>
          )}

          <Detail
            label="Payment instructions"
            value={paymentDetails.instructions}
          />
        </div>

        {deposit.admin_note && (
          <div className="deposit-admin-note">
            <strong>Administrator's note</strong>
            <p>{deposit.admin_note}</p>
          </div>
        )}

        <div className="deposit-details-footer">
          <button type="button" onClick={onClose}>
            Close details
          </button>
        </div>
      </div>
    </div>
  );
}
type DepositPaymentMethod = {
  id: number;
  method_type: "bank" | "crypto";
  name: string;
  currency: string;
  network: string | null;
  bank_name: string | null;
  account_name: string | null;
  account_number: string | null;
  wallet_address: string | null;
  instructions: string | null;
};

type DepositResult = {
  ok: boolean;
  message: string;
  deposit: {
    id: number;
    reference: string;
    amount: string;
    currency: string;
    payment_type: "bank" | "crypto";
    status: string;
  };
};

function DepositModal({ onClose }: { onClose: () => void }) {
  const [methods, setMethods] = useState<DepositPaymentMethod[]>([]);
  const [loadingMethods, setLoadingMethods] = useState(true);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [paymentType, setPaymentType] = useState<"bank" | "crypto">("bank");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [transactionReference, setTransactionReference] = useState("");
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DepositResult["deposit"] | null>(null);

  useEffect(() => {
    let active = true;

    async function loadMethods() {
      setLoadingMethods(true);

      try {
        const response = await getApi<{
          methods: DepositPaymentMethod[];
        }>("deposit_methods");

        if (active) {
          setMethods(response.methods || []);
        }
      } catch {
        // getApi already displays the error notification.
      } finally {
        if (active) setLoadingMethods(false);
      }
    }

    void loadMethods();

    return () => {
      active = false;
    };
  }, []);

  const currencies = useMemo(
    () => [
      "USD", // US Dollar
      "EUR", // Euro
      "GBP", // British Pound
      // "NGN", // Nigerian Naira
      "CAD", // Canadian Dollar
      "AUD", // Australian Dollar
      "CHF", // Swiss Franc
      "JPY", // Japanese Yen
      "CNY", // Chinese Yuan
      "INR", // Indian Rupee
      "ZAR", // South African Rand
      "AED", // UAE Dirham
      "SAR", // Saudi Riyal
      "SGD", // Singapore Dollar
      "HKD", // Hong Kong Dollar
      "NZD", // New Zealand Dollar
      "SEK", // Swedish Krona
      "NOK", // Norwegian Krone
      "DKK", // Danish Krone
      "BRL", // Brazilian Real
      "MXN", // Mexican Peso
      "KES", // Kenyan Shilling
      "GHS", // Ghanaian Cedi
      "UGX", // Ugandan Shilling
      "XOF", // West African CFA Franc
      "XAF", // Central African CFA Franc
    ],
    [],
  );

  const availableMethods = useMemo(
    () =>
      methods.filter((m) => {
        if (paymentType === "bank") {
          return m.method_type === "bank" && m.currency === currency;
        }

        // Crypto methods can accept deposits in USD, EUR, GBP, etc.
        return m.method_type === "crypto";
      }),
    [methods, currency, paymentType],
  );

  const selectedMethod = methods.find((m) => m.id === selectedId) || null;

  function changeCurrency(value: string) {
    setCurrency(value);
    setSelectedId(null);
    setError("");
  }

  function continueToPayment() {
    const value = Number(amount);

    if (!Number.isFinite(value) || value < 10) {
      setError("The minimum deposit amount is 10.");
      return;
    }

    if (!selectedMethod) {
      setError("Please select a payment method.");
      return;
    }

    setError("");
    setStep(2);
  }

  async function submitDeposit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!selectedMethod || saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await postApi<DepositResult>("deposit_create", {
        payment_method_id: selectedMethod.id,
        amount,
        transaction_reference: transactionReference.trim(),
      });

      setResult(response.deposit);
      setStep(3);
    } catch {
      // postApi already displays the API error.
    } finally {
      setSaving(false);
    }
  }

  const formattedAmount = Number(amount || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div
      className="deposit-modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        className="deposit-modal deposit-flow-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="deposit-modal-title"
      >
        <div className="deposit-modal-header">
          <div>
            <span className="deposit-modal-eyebrow">ACCOUNT FUNDING</span>

            <h2 id="deposit-modal-title">
              {step === 1
                ? "Make a deposit"
                : step === 2
                  ? "Complete your payment"
                  : "Request submitted"}
            </h2>

            <p>
              {step === 1
                ? "Choose an amount and your preferred payment method."
                : step === 2
                  ? "Use the payment details below to make your payment."
                  : "Your deposit request has been recorded."}
            </p>
          </div>

          {step !== 3 && (
            <button
              type="button"
              className="deposit-modal-close"
              onClick={onClose}
              disabled={saving}
              aria-label="Close deposit modal"
            >
              ×
            </button>
          )}
        </div>

        <div className="deposit-progress">
          {[1, 2, 3].map((number) => (
            <div
              key={number}
              className={`deposit-progress-step ${
                step >= number ? "active" : ""
              }`}
            >
              <span>{number}</span>
              <small>
                {number === 1
                  ? "Amount"
                  : number === 2
                    ? "Payment"
                    : "Confirmation"}
              </small>
            </div>
          ))}
        </div>

        {step === 1 && (
          <>
            <div className="deposit-modal-body">
              <div className="deposit-form-group">
                <label htmlFor="deposit-amount">Deposit amount</label>

                <div className="deposit-amount-field">
                  <input
                    id="deposit-amount"
                    type="number"
                    min="10"
                    step="0.01"
                    placeholder="Enter amount"
                    value={amount}
                    onChange={(e) => {
                      setAmount(e.target.value);
                      setError("");
                    }}
                    required
                  />

                  <select
                    value={currency}
                    onChange={(e) => changeCurrency(e.target.value)}
                    aria-label="Deposit currency"
                    disabled={currencies.length === 0}
                  >
                    {currencies.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <small>Minimum deposit: 10 {currency}</small>
              </div>

              <div className="deposit-form-group">
                <label>Choose payment type</label>

                <div className="deposit-type-options">
                  <button
                    type="button"
                    className={`deposit-type-option ${
                      paymentType === "bank" ? "active" : ""
                    }`}
                    onClick={() => {
                      setPaymentType("bank");
                      setSelectedId(null);
                      setError("");
                    }}
                  >
                    <span>▤</span>
                    <strong>Bank Transfer</strong>
                    <small>Pay through bank transfer</small>
                  </button>

                  <button
                    type="button"
                    className={`deposit-type-option ${
                      paymentType === "crypto" ? "active" : ""
                    }`}
                    onClick={() => {
                      setPaymentType("crypto");
                      setSelectedId(null);
                      setError("");
                    }}
                  >
                    <span>₿</span>
                    <strong>Cryptocurrency</strong>
                    <small>Pay using a crypto wallet</small>
                  </button>
                </div>
              </div>

              <div className="deposit-form-group">
                <label>
                  Choose{" "}
                  {paymentType === "bank" ? "bank account" : "crypto network"}
                </label>

                {loadingMethods ? (
                  <div className="deposit-loading">
                    Loading available payment methods...
                  </div>
                ) : availableMethods.length === 0 ? (
                  <div className="deposit-empty">
                    No payment methods are currently available for {currency}.
                    Please contact support.
                  </div>
                ) : (
                  <div className="deposit-methods deposit-method-options">
                    {availableMethods.map((item) => (
                      <button
                        type="button"
                        key={item.id}
                        className={`deposit-method ${
                          selectedId === item.id ? "active" : ""
                        }`}
                        onClick={() => {
                          setSelectedId(item.id);
                          setError("");
                        }}
                      >
                        <span className="deposit-method-icon">
                          {item.method_type === "bank" ? "▤" : "₿"}
                        </span>

                        <span>
                          <strong>{item.name}</strong>
                          <small>
                            {item.method_type === "bank"
                              ? "Bank transfer"
                              : item.network || "Cryptocurrency"}
                          </small>
                        </span>

                        <span className="deposit-radio" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="deposit-summary">
                <div>
                  <span>Deposit amount</span>
                  <strong>
                    {currency} {formattedAmount}
                  </strong>
                </div>

                <div>
                  <span>Payment method</span>
                  <strong>{selectedMethod?.name || "Not selected"}</strong>
                </div>

                <div className="deposit-summary-total">
                  <span>Total to deposit</span>
                  <strong>
                    {currency} {formattedAmount}
                  </strong>
                </div>
              </div>

              {error && (
                <div className="deposit-message" role="alert">
                  {error}
                </div>
              )}
            </div>

            <div className="deposit-modal-footer">
              <button
                type="button"
                className="deposit-cancel-btn"
                onClick={onClose}
              >
                Cancel
              </button>

              <button
                type="button"
                className="deposit-submit-btn"
                onClick={continueToPayment}
                disabled={loadingMethods || !selectedMethod}
              >
                Continue <span>→</span>
              </button>
            </div>
          </>
        )}

        {step === 2 && selectedMethod && (
          <form onSubmit={submitDeposit}>
            <div className="deposit-modal-body">
              <div className="deposit-payment-amount">
                <small>YOU ARE DEPOSITING</small>
                <strong>
                  {currency} {formattedAmount}
                </strong>
                <span>{selectedMethod.name}</span>
              </div>

              {selectedMethod.method_type === "bank" ? (
                <div className="deposit-instruction-card">
                  <div className="deposit-instruction-heading">
                    <span>▤</span>
                    <div>
                      <strong>Bank transfer details</strong>
                      <small>Transfer the exact amount below.</small>
                    </div>
                  </div>

                  {[
                    ["Bank name", selectedMethod.bank_name],
                    ["Account name", selectedMethod.account_name],
                    ["Account number", selectedMethod.account_number],
                    ["Currency", selectedMethod.currency],
                  ].map(([label, value]) => (
                    <div className="deposit-detail-row" key={label}>
                      <span>{label}</span>
                      <strong>{value || "—"}</strong>
                      {label === "Account number" && value && (
                        <button
                          type="button"
                          onClick={() =>
                            void navigator.clipboard.writeText(value)
                          }
                        >
                          Copy
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="deposit-instruction-card">
                  <div className="deposit-instruction-heading">
                    <span>₿</span>
                    <div>
                      <strong>Crypto wallet details</strong>
                      <small>
                        Confirm the network before sending cryptocurrency.
                      </small>
                    </div>
                  </div>

                  {selectedMethod.wallet_address && (
                    <div className="deposit-qr">
                      <QRCodeSVG
                        value={selectedMethod.wallet_address}
                        size={180}
                        level="M"
                        includeMargin
                      />
                    </div>
                  )}

                  <div className="deposit-wallet-network">
                    Network: <strong>{selectedMethod.network}</strong>
                  </div>

                  <div className="deposit-wallet-address">
                    <span>{selectedMethod.wallet_address}</span>
                    <button
                      type="button"
                      onClick={() =>
                        void navigator.clipboard.writeText(
                          selectedMethod.wallet_address || "",
                        )
                      }
                    >
                      Copy address
                    </button>
                  </div>
                </div>
              )}

              {selectedMethod.instructions && (
                <div className="deposit-custom-instructions">
                  <strong>Additional instructions</strong>
                  <p>{selectedMethod.instructions}</p>
                </div>
              )}

              <div className="deposit-form-group">
                <label htmlFor="deposit-transaction-reference">
                  Transaction reference / TXID
                </label>

                <input
                  id="deposit-transaction-reference"
                  type="text"
                  className="deposit-input"
                  placeholder="Enter transaction reference if available"
                  maxLength={255}
                  value={transactionReference}
                  onChange={(e) => setTransactionReference(e.target.value)}
                />

                <small>
                  You can provide this now or leave it blank and contact support
                  with your deposit reference.
                </small>
              </div>

              <div className="deposit-security-note">
                <span>ⓘ</span>
                <p>
                  Only submit after you have initiated your payment. Your
                  account balance will not be credited until the payment has
                  been verified and approved.
                </p>
              </div>

              {error && (
                <div className="deposit-message" role="alert">
                  {error}
                </div>
              )}
            </div>

            <div className="deposit-modal-footer">
              <button
                type="button"
                className="deposit-cancel-btn"
                disabled={saving}
                onClick={() => setStep(1)}
              >
                Back
              </button>

              <button
                type="submit"
                className="deposit-submit-btn"
                disabled={saving}
              >
                {saving ? "Submitting..." : "I have made payment"}
                {!saving && <span> →</span>}
              </button>
            </div>
          </form>
        )}

        {step === 3 && result && (
          <div className="deposit-success">
            <div className="deposit-success-icon">✓</div>

            <h3>Deposit request submitted!</h3>

            <p>
              Your payment request has been saved successfully. It is now
              waiting for administrator verification.
            </p>

            <div className="deposit-pending-card">
              <span>Deposit reference</span>
              <strong>{result.reference}</strong>

              <div>
                <span>Amount</span>
                <strong>
                  {result.currency}{" "}
                  {Number(result.amount).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
              </div>

              <div>
                <span>Payment method</span>
                <strong>
                  {result.payment_type === "bank"
                    ? "Bank transfer"
                    : "Cryptocurrency"}
                </strong>
              </div>

              <div>
                <span>Status</span>
                <strong className="deposit-pending-status">
                  ● Pending approval
                </strong>
              </div>
            </div>

            <div className="deposit-success-note">
              We will review your payment. Your wallet balance will update only
              after approval.
            </div>

            <button
              type="button"
              className="deposit-submit-btn deposit-done-btn"
              onClick={onClose}
            >
              Return to dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

type WithdrawalResult = {
  id: number;
  reference: string;
  withdrawal_type: "bank" | "crypto";
  currency: string;
  amount: string;
  status: string;
  payment_details: Record<string, string>;
};

function WithdrawalModal({ onClose }: { onClose: () => void }) {
  const [currency, setCurrency] = useState("USD");
  const [withdrawalType, setWithdrawalType] = useState<"bank" | "crypto">(
    "bank",
  );
  const [amount, setAmount] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountName, setAccountName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [network, setNetwork] = useState("USDT TRC20");
  const [walletAddress, setWalletAddress] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<WithdrawalResult | null>(null);

  const submitWithdrawal = async () => {
    setError("");

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount < 10) {
      setError("The minimum withdrawal amount is 10.");
      return;
    }

    const paymentDetails =
      withdrawalType === "bank"
        ? {
            bank_name: bankName.trim(),
            account_name: accountName.trim(),
            account_number: accountNumber.trim(),
          }
        : {
            network: network.trim(),
            wallet_address: walletAddress.trim(),
          };

    if (withdrawalType === "bank") {
      if (!bankName.trim() || !accountName.trim() || !accountNumber.trim()) {
        setError("Please complete all bank details.");
        return;
      }
    } else if (!network.trim() || !walletAddress.trim()) {
      setError("Please enter your crypto network and wallet address.");
      return;
    }

    setSaving(true);

    try {
      const response = await postApi<{ withdrawal: WithdrawalResult }>(
        "withdrawal_create",
        {
          amount: numericAmount,
          currency,
          withdrawal_type: withdrawalType,
          payment_details: paymentDetails,
        },
      );

      setResult(response.withdrawal);
    } catch (err: any) {
      const message = String(err?.message || "");

      setError(
        message.toLowerCase().includes("insufficient")
          ? "Insufficient funds. Your available balance is not enough for this withdrawal."
          : message || "Unable to submit withdrawal. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="withdraw-modal-overlay" onClick={onClose}>
      <div className="withdraw-modal" onClick={(e) => e.stopPropagation()}>
        <div className="withdraw-modal-header">
          <div>
            <span className="withdraw-eyebrow">ACCOUNT WITHDRAWAL</span>
            <h2>{result ? "Request submitted" : "Withdraw funds"}</h2>
          </div>

          <button type="button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        {result ? (
          <div className="withdraw-success">
            <div className="withdraw-success-icon">✓</div>
            <h3>Your request is processing</h3>
            <p>
              Your withdrawal request has been submitted successfully. It is
              awaiting review by our support team.
            </p>

            <div className="withdraw-result-card">
              <span>Withdrawal amount</span>
              <strong>
                {result.currency}{" "}
                {Number(result.amount).toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>

              <div>
                <span>Reference</span>
                <b>{result.reference}</b>
              </div>

              <div>
                <span>Status</span>
                <b className="withdraw-processing">Processing</b>
              </div>
            </div>

            <button type="button" className="withdraw-submit" onClick={onClose}>
              Done
            </button>
          </div>
        ) : (
          <>
            <p className="withdraw-description">
              Enter the amount and the account where you want to receive your
              withdrawal.
            </p>

            {error && <div className="withdraw-error">{error}</div>}

            <label>Withdrawal currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="GBP">GBP - British Pound</option>
            </select>

            <label>Withdrawal amount</label>
            <div className="withdraw-amount-input">
              <span>{currency}</span>
              <input
                type="number"
                min="10"
                step="0.01"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            {error && (
              <div className="withdraw-error" role="alert">
                {error}
              </div>
            )}
            <label>Withdrawal method</label>
            <div className="withdraw-method-options">
              <button
                type="button"
                className={withdrawalType === "bank" ? "active" : ""}
                onClick={() => setWithdrawalType("bank")}
              >
                <span>▤</span>
                <strong>Bank transfer</strong>
                <small>Receive into your bank account</small>
              </button>

              <button
                type="button"
                className={withdrawalType === "crypto" ? "active" : ""}
                onClick={() => setWithdrawalType("crypto")}
              >
                <span>₿</span>
                <strong>Cryptocurrency</strong>
                <small>Receive at your wallet address</small>
              </button>
            </div>

            {withdrawalType === "bank" ? (
              <div className="withdraw-payment-fields">
                <label>Bank name</label>
                <input
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Enter bank name"
                />

                <label>Account name</label>
                <input
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                  placeholder="Enter account holder name"
                />

                <label>Account number</label>
                <input
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="Enter account number"
                />
              </div>
            ) : (
              <div className="withdraw-payment-fields">
                <label>Network / asset</label>
                <select
                  value={network}
                  onChange={(e) => setNetwork(e.target.value)}
                >
                  <option value="USDT TRC20">USDT TRC20</option>
                  <option value="USDT ERC20">USDT ERC20</option>
                  <option value="BTC">Bitcoin (BTC)</option>
                  <option value="ETH">Ethereum (ETH)</option>
                </select>

                <label>Receiving wallet address</label>
                <input
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder="Paste your wallet address"
                />
              </div>
            )}

            <div className="withdraw-notice">
              <strong>Processing notice</strong>
              <p>
                Your request will be reviewed before payment is made. Submitting
                this form does not mean the funds have been sent.
              </p>
            </div>

            <button
              type="button"
              className="withdraw-submit"
              onClick={submitWithdrawal}
              disabled={saving}
            >
              {saving ? "Submitting request..." : "Submit withdrawal request"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function WithdrawalDetailsModal({
  withdrawal,
  onClose,
}: {
  withdrawal: any;
  onClose: () => void;
}) {
  const details =
    typeof withdrawal.payment_details === "string"
      ? (() => {
          try {
            return JSON.parse(withdrawal.payment_details);
          } catch {
            return {};
          }
        })()
      : withdrawal.payment_details || {};

  const status = String(withdrawal.status || "pending").toLowerCase();

  const displayStatus = status === "pending" ? "Processing" : status;

  const copyValue = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard access may be unavailable in some browsers.
    }
  };

  return (
    <div className="withdraw-modal-overlay" onClick={onClose}>
      <div
        className="withdraw-details-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="withdraw-modal-header">
          <div>
            <span className="withdraw-eyebrow">WITHDRAWAL DETAILS</span>
            <h2>Transaction details</h2>
          </div>
          <button type="button" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="withdraw-detail-amount">
          <span>Withdrawal amount</span>
          <strong>
            {withdrawal.currency}{" "}
            {Number(withdrawal.amount).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </strong>
          <span className={`withdraw-detail-status status-${status}`}>
            {displayStatus}
          </span>
        </div>

        <div className="withdraw-detail-section">
          <h3>Transaction information</h3>

          <div className="withdraw-detail-row">
            <span>Reference</span>
            <strong>{withdrawal.reference}</strong>
            <button onClick={() => copyValue(withdrawal.reference)}>
              Copy
            </button>
          </div>

          <div className="withdraw-detail-row">
            <span>Method</span>
            <strong>
              {withdrawal.withdrawal_type === "bank"
                ? "Bank transfer"
                : "Cryptocurrency"}
            </strong>
          </div>

          <div className="withdraw-detail-row">
            <span>Currency</span>
            <strong>{withdrawal.currency}</strong>
          </div>

          <div className="withdraw-detail-row">
            <span>Date submitted</span>
            <strong>{withdrawal.created_at}</strong>
          </div>
        </div>

        <div className="withdraw-detail-section">
          <h3>Receiving details</h3>

          {withdrawal.withdrawal_type === "bank" ? (
            <>
              <div className="withdraw-detail-row">
                <span>Bank</span>
                <strong>{details.bank_name || "—"}</strong>
              </div>
              <div className="withdraw-detail-row">
                <span>Account name</span>
                <strong>{details.account_name || "—"}</strong>
              </div>
              <div className="withdraw-detail-row">
                <span>Account number</span>
                <strong>{details.account_number || "—"}</strong>
                {details.account_number && (
                  <button onClick={() => copyValue(details.account_number)}>
                    Copy
                  </button>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="withdraw-detail-row">
                <span>Network / asset</span>
                <strong>{details.network || "—"}</strong>
              </div>
              <div className="withdraw-detail-row">
                <span>Wallet address</span>
                <strong className="withdraw-wallet-address">
                  {details.wallet_address || "—"}
                </strong>
                {details.wallet_address && (
                  <button onClick={() => copyValue(details.wallet_address)}>
                    Copy
                  </button>
                )}
              </div>
            </>
          )}
        </div>

        {withdrawal.admin_note && (
          <div className="withdraw-admin-note">
            <strong>Support note</strong>
            <p>{withdrawal.admin_note}</p>
          </div>
        )}

        <button className="withdraw-submit" onClick={onClose}>
          Close details
        </button>
      </div>
    </div>
  );
}

function Allocation({
  metrics,
  loading,
}: {
  metrics: PortfolioMetrics | null;
  loading: boolean;
}) {
  const colors: Record<string, string> = {
    Crypto: "#4389f6",
    Stocks: "#91d2fa",
    Fiat: "#5b5ad5",
    "Real Estate": "#ff3150",
  };

  const data = ["Crypto", "Stocks", "Fiat", "Real Estate"].map((name) => {
    const category = metrics?.categories.find((item) => item.name === name);

    return {
      name,
      value: category?.percentage ?? 0,
      color: colors[name],
    };
  });

  return (
    <>
      <div className="ref-allocation">
        {loading ? (
          <div className="ref-empty">Loading allocations...</div>
        ) : (
          data.map((category) => (
            <span
              key={category.name}
              style={{
                width: `${category.value}%`,
                background: category.color,
              }}
            />
          ))
        )}
      </div>

      <div className="ref-allocation-key">
        {data.map((category) => (
          <div key={category.name}>
            <span>
              <i style={{ background: category.color }} />
              {category.name}
            </span>

            <strong>{loading ? "—" : `${category.value.toFixed(1)}%`}</strong>
          </div>
        ))}
      </div>
    </>
  );
}
type RecentActivityItem = {
  id: number;
  activity_type: string;
  title: string;
  reference: string | null;
  currency: string | null;
  amount: string | number | null;
  status: string | null;
  created_at: string;
};

function RecentActivity({ mode }: { mode: string }) {
  const [items, setItems] = useState<RecentActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);

  const loadActivity = useCallback(async () => {
    if (mode === "demo") {
      setItems([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const response = await getApi<{
        activities: RecentActivityItem[];
      }>("my_recent_activity");

      setItems(response.activities || []);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void loadActivity();

    const refresh = () => void loadActivity();

    window.addEventListener("wallet:refresh", refresh);

    return () => {
      window.removeEventListener("wallet:refresh", refresh);
    };
  }, [loadActivity]);
  const displayedItems = showAll ? items : items.slice(0, 3);
  return (
    <div className="ref-summary-card ref-activity">
      <div className="ref-activity-heading">
        <span>Recent Activity</span>

        <button
          type="button"
          onClick={() => void loadActivity()}
          disabled={loading}
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {mode === "demo" ? (
        <p>No recent activity in demo mode.</p>
      ) : loading ? (
        <p>Loading recent activity...</p>
      ) : items.length === 0 ? (
        <p>No recent activity yet.</p>
      ) : (
        <>
          <div className="ref-activity-list">
            {(showAll ? items : items.slice(0, 3)).map((item) => (
              <div
                className="ref-activity-item"
                key={`${item.activity_type}-${item.id}`}
              >
                <div className="ref-activity-icon">
                  {item.activity_type === "deposit"
                    ? "↓"
                    : item.activity_type === "withdrawal"
                      ? "↑"
                      : item.activity_type === "wallet"
                        ? "◈"
                        : "•"}
                </div>

                <div className="ref-activity-content">
                  <p>{item.title || "Account activity"}</p>
                  <time>{new Date(item.created_at).toLocaleString()}</time>
                  {item.reference && <small>Ref: {item.reference}</small>}
                </div>

                <div className="ref-activity-value">
                  {item.amount !== null && item.currency && (
                    <strong>
                      {item.currency}{" "}
                      {Number(item.amount).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </strong>
                  )}

                  {item.status && (
                    <small>{item.status.replaceAll("_", " ")}</small>
                  )}
                </div>
              </div>
            ))}
          </div>

          {items.length > 3 && (
            <button
              type="button"
              className="ref-activity-toggle"
              onClick={() => setShowAll((prev) => !prev)}
            >
              {showAll
                ? "Show less ↑"
                : `View all activity (${items.length}) ↓`}
            </button>
          )}
        </>
      )}
    </div>
  );
}
type MarketAsset = {
  name: string;
  symbol: string;
  type: string;
  price: string;
  wallet?: string;
};

type WalletAsset = {
  name: string;
  symbol: string;
  type: string;
  price: string;
  wallet: string;
  balance: number;
};
function Assets({ isMarket = false }: { isMarket?: boolean }) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All assets"),
    [favs, setFavs] = useState<string[]>([]);
  const { mode } = useSandbox();
  const [showBalances, setShowBalances] = useState(true);
  const [realWallets, setRealWallets] = useState<WalletBalance[]>([]);
  const [demoWallets, setDemoWallets] = useState<WalletBalance[]>([]);
  const [walletLoading, setWalletLoading] = useState(true);
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawalOpen, setWithdrawalOpen] = useState(false);
  const [demoFundingOpen, setDemoFundingOpen] = useState(false);
  const loadWalletBalances = useCallback(async () => {
    setWalletLoading(true);

    try {
      const [realResult, demoResult] = await Promise.all([
        getApi<{ wallets: WalletBalance[] }>("my_wallets"),
        getApi<{ wallets: WalletBalance[] }>("my_demo_wallets"),
      ]);

      setRealWallets(realResult.wallets || []);
      setDemoWallets(demoResult.wallets || []);
    } catch (error) {
      console.error("Unable to load wallet balances:", error);
    } finally {
      setWalletLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWalletBalances();

    const refresh = () => void loadWalletBalances();

    window.addEventListener("wallet:refresh", refresh);

    return () => {
      window.removeEventListener("wallet:refresh", refresh);
    };
  }, [loadWalletBalances]);

  const activeWallets = mode === "real" ? realWallets : demoWallets;

  const currencySymbols: Record<string, string> = {
    USD: "$",
    EUR: "€",
    GBP: "£",
    NGN: "₦",
    CAD: "C$",
    AUD: "A$",
    CHF: "CHF ",
    JPY: "¥",
  };

  const formattedWallets = activeWallets.map((wallet) => {
    const currency = wallet.currency.toUpperCase();
    const symbol = currencySymbols[currency] || `${currency} `;

    const amount = Number(wallet.balance || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return {
      currency,
      display: `${symbol}${amount}`,
    };
  });

  const walletAssets: Array<{
    name: string;
    symbol: string;
    type: string;
    price: string;
    wallet: string;
    balance: number;
  }> = activeWallets.map((wallet) => {
    const symbol = wallet.currency.toUpperCase();

    const market = markets.find((item) => item.symbol.toUpperCase() === symbol);

    return {
      name: market?.name || symbol,
      symbol,
      type: market?.type || "Currency",
      price: market?.price || "—",
      wallet: `${Number(wallet.balance || 0).toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 8,
      })} ${symbol}`,
      balance: Number(wallet.balance || 0),
    };
  });

  const list: Array<MarketAsset | WalletAsset> = (
    isMarket ? (markets as MarketAsset[]) : walletAssets
  ).filter(
    (item) =>
      (filter === "All assets" ||
        (filter === "Watchlist" && isMarket && favs.includes(item.symbol)) ||
        item.type.toLowerCase() === filter.split(" ")[0].toLowerCase()) &&
      [item.name, item.symbol]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );

  const [portfolioMetrics, setPortfolioMetrics] =
    useState<PortfolioMetrics | null>(null);

  const [metricsLoading, setMetricsLoading] = useState(true);

  const loadPortfolioMetrics = useCallback(async () => {
    setMetricsLoading(true);

    try {
      const response = await getApi<any>("my_portfolio_metrics", { mode });

      setPortfolioMetrics(response.data?.metrics ?? response.metrics ?? null);
    } catch (error) {
      console.error("Unable to load portfolio metrics:", error);
      setPortfolioMetrics(null);
    } finally {
      setMetricsLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void loadPortfolioMetrics();
  }, [loadPortfolioMetrics]);
  return (
    <>
      {!isMarket && (
        <div className="ref-summary-grid">
          <div className="ref-summary-card">
            <span>
              Total Balance
              <button
                type="button"
                onClick={() => setShowBalances((prev) => !prev)}
                className="balance-visibility-btn"
                aria-label={showBalances ? "Hide balances" : "Show balances"}
                title={showBalances ? "Hide balances" : "Show balances"}
              >
                {showBalances ? <Eye size={14} /> : <EyeOff size={14} />}
              </button>
            </span>

            {walletLoading ? (
              <strong>Loading...</strong>
            ) : formattedWallets.length ? (
              <div className="ref-wallet-balances">
                <strong className="ref-main-wallet-balance">
                  {showBalances ? formattedWallets[0].display : "••••••••"}
                </strong>

                {formattedWallets.length > 1 && (
                  <div className="ref-secondary-wallet-balances">
                    {formattedWallets.slice(1).map((wallet) => (
                      <span key={wallet.currency}>
                        / {showBalances ? wallet.display : "••••••"}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <strong className="portfolio-main-balance">
                {showBalances ? "$0.00" : "••••••"}
              </strong>
            )}

            <Allocation metrics={portfolioMetrics} loading={metricsLoading} />
          </div>

          <RecentActivity mode={mode} />
        </div>
      )}
      <section className="ref-panel ref-full">
        <div className="ref-header">
          <h1>{isMarket ? "Markets" : "All your assets"}</h1>
          <ToolBar
            query={query}
            setQuery={setQuery}
            filter={filter}
            setFilter={setFilter}
            options={[
              "All assets",
              "Crypto assets",
              "Fiat assets",
              "Stocks assets",
              ...(isMarket ? ["Watchlist"] : []),
            ]}
            placeholder="Search for assets"
          />
        </div>
        <DataTable
          heads={[
            "Asset",
            "Type",
            "Current price (USD)",
            "In your wallet",
            isMarket ? "Action" : "Actions",
          ]}
          rows={list.map((m) => {
            const wallet = isMarket
              ? mode === "demo"
                ? "0.00 " + m.symbol
                : m.wallet
              : m.wallet;

            const priceText = String(m.price || "");
            const price = currency(priceText.split("/")[0]);

            const balance = isMarket
              ? currency(String(wallet || "0"))
              : "balance" in m
                ? Number(m.balance || 0)
                : 0;

            const value = balance * price;

            return [
              <div className="ref-asset-cell" key={m.symbol}>
                {isMarket && (
                  <button
                    aria-label={"Watch " + m.name}
                    onClick={() =>
                      setFavs((f) =>
                        f.includes(m.symbol)
                          ? f.filter((x) => x !== m.symbol)
                          : [...f, m.symbol],
                      )
                    }
                  >
                    <Star
                      size={14}
                      fill={favs.includes(m.symbol) ? "#daba52" : "none"}
                    />
                  </button>
                )}

                <Icon symbol={m.symbol} />
                <strong>{m.name}</strong>
              </div>,

              m.type,

              m.price || "—",

              <>
                {wallet}

                {!isMarket && value > 0 && (
                  <small className="ref-muted">
                    $
                    {value >= 1000
                      ? (value / 1000).toFixed(2) + "K"
                      : value.toFixed(2)}
                  </small>
                )}
              </>,

              <div className="ref-row-actions" key={`actions-${m.symbol}`}>
                {(isMarket ? ["Trade"] : ["Deposit", "Withdraw"]).map(
                  (action) => (
                    <button
                      type="button"
                      key={action}
                      onClick={() => {
                        if (action === "Deposit") {
                          if (mode === "demo") {
                            setDemoFundingOpen(true);
                          } else {
                            setDepositOpen(true);
                          }
                        }

                        if (action === "Withdraw") {
                          if (mode === "demo") {
                            return;
                          }

                          setWithdrawalOpen(true);
                        }

                        if (action === "Trade") {
                          // Trading action can be connected separately.
                        }
                      }}
                    >
                      {mode === "demo" && action === "Withdraw"
                        ? "Unavailable"
                        : action}
                    </button>
                  ),
                )}
              </div>,
            ];
          })}
        />
      </section>
      {/* REAL ACCOUNT DEPOSIT */}
      {depositOpen && mode === "real" && (
        <DepositModal
          onClose={() => {
            setDepositOpen(false);
            window.dispatchEvent(new Event("wallet:refresh"));
            void loadWalletBalances();
          }}
        />
      )}

      {/* REAL ACCOUNT WITHDRAWAL */}
      {withdrawalOpen && mode === "real" && (
        <WithdrawalModal
          onClose={() => {
            setWithdrawalOpen(false);
            window.dispatchEvent(new Event("wallet:refresh"));
            void loadWalletBalances();
          }}
        />
      )}

      {/* DEMO ACCOUNT FUNDING */}
      {demoFundingOpen && mode === "demo" && (
        <DemoFundingModal
          onClose={() => {
            setDemoFundingOpen(false);
            void loadWalletBalances();
          }}
          onFunded={() => {
            window.dispatchEvent(new Event("wallet:refresh"));
            void loadWalletBalances();
          }}
        />
      )}
    </>
  );
}
function TabBody({
  kind,
  children,
}: {
  kind: string;
  children: React.ReactNode;
}) {
  return kind === "Your history" ? (
    <p className="ref-empty">No history yet.</p>
  ) : kind === "How it works" ? (
    <div className="ref-info">
      <h3>How it works</h3>
      <p>
        Explore the available options and review the details. Financial actions
        are unavailable in this illustrative interface.
      </p>
    </div>
  ) : (
    <>{children}</>
  );
}
function StatRows({ rows }: { rows: string[][] }) {
  return (
    <div className="ref-stat-rows">
      {rows.map(([key, value]) => (
        <div key={key}>
          <span>{key}</span>
          <strong
            className={
              key === "ROI" || key === "Signal strength" ? "positive" : ""
            }
          >
            {value}
          </strong>
        </div>
      ))}
    </div>
  );
}
type SubscriptionProduct = {
  id: number;
  product_type: "plan" | "signal";
  name: string;
  description: string | null;
  currency: string;
  min_amount: string;
  max_amount: string;
  price: string;
  duration_days: number;
  roi_percent: string;
  strength_percent: string;
};

type SubscriptionWallet = {
  currency: string;
  balance: string | number;
};

type SubscriptionOrder = {
  id: number;
  product_type: "plan" | "signal";
  product_name: string;
  reference: string;
  account_mode: "real" | "demo";
  currency: string;
  amount: string;
  duration_days: number;
  roi_percent: string;
  strength_percent: string;
  status: string;
  starts_at: string;
  ends_at: string | null;
  created_at: string;
};

function Subscriptions({ signal = false }: { signal?: boolean }) {
  const { mode } = useSandbox();

  const [tab, setTab] = useState(signal ? "Signals" : "Plans");
  const [products, setProducts] = useState<SubscriptionProduct[]>([]);
  const [realWallets, setRealWallets] = useState<SubscriptionWallet[]>([]);
  const [demoWallets, setDemoWallets] = useState<SubscriptionWallet[]>([]);
  const [history, setHistory] = useState<SubscriptionOrder[]>([]);
  const [amounts, setAmounts] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const currentType = signal ? "signal" : "plan";
  const currentWallets = mode === "demo" ? demoWallets : realWallets;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [catalog, orders] = await Promise.all([
        getApi<{
          products: SubscriptionProduct[];
          real_wallets: SubscriptionWallet[];
          demo_wallets: SubscriptionWallet[];
        }>("subscription_catalog", { type: currentType }),

        getApi<{ orders: SubscriptionOrder[] }>("my_subscription_history"),
      ]);

      setProducts(catalog.products || []);
      setRealWallets(catalog.real_wallets || []);
      setDemoWallets(catalog.demo_wallets || []);
      setHistory(orders.orders || []);

      setAmounts((previous) => {
        const next = { ...previous };

        (catalog.products || []).forEach((product) => {
          if (next[product.id] === undefined) {
            next[product.id] =
              product.product_type === "plan"
                ? String(product.min_amount)
                : String(product.price);
          }
        });

        return next;
      });
    } catch (err: any) {
      setError(err?.message || "Unable to load subscriptions.");
    } finally {
      setLoading(false);
    }
  }, [currentType]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const money = (value: string | number, code: string) => {
    const amount = Number(value || 0);

    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency: code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${code} ${amount.toFixed(2)}`;
    }
  };

  const getBalance = (code: string) => {
    const wallet = currentWallets.find((item) => item.currency === code);

    return Number(wallet?.balance || 0);
  };

  async function purchase(product: SubscriptionProduct) {
    if (savingId !== null) return;

    setError("");
    setSuccess("");

    const amount = amounts[product.id] || "";

    // Validate subscription amount
    if (
      product.product_type === "plan" &&
      (!Number.isFinite(Number(amount)) ||
        Number(amount) < Number(product.min_amount) ||
        Number(amount) > Number(product.max_amount))
    ) {
      const message = `Enter an amount between ${money(
        product.min_amount,
        product.currency,
      )} and ${money(product.max_amount, product.currency)}.`;

      setError(message);

      await Swal.fire({
        icon: "warning",
        title: "Invalid Amount",
        text: message,
        confirmButtonText: "Okay",
      });

      return;
    }

    // Check wallet balance
    const requiredAmount =
      product.product_type === "signal"
        ? Number(product.price)
        : Number(amount);

    const balance = getBalance(product.currency);

    if (balance < requiredAmount) {
      const message = `Insufficient ${mode} balance in ${product.currency}. Your available balance is ${money(
        balance,
        product.currency,
      )}, but you need ${money(requiredAmount, product.currency)}. Please fund your wallet first.`;

      setError(message);

      await Swal.fire({
        icon: "error",
        title: "Insufficient Funds",
        html: `
        <div style="text-align:left">
          <p>${message}</p>
          <div style="
            display:flex;
            justify-content:space-between;
            margin-top:18px;
            padding:12px;
            border-radius:10px;
            background:rgba(255,255,255,0.06);
          ">
            <span>Available balance</span>
            <strong>${money(balance, product.currency)}</strong>
          </div>
          <div style="
            display:flex;
            justify-content:space-between;
            margin-top:8px;
            padding:12px;
            border-radius:10px;
            background:rgba(255,255,255,0.06);
          ">
            <span>Required amount</span>
            <strong>${money(requiredAmount, product.currency)}</strong>
          </div>
        </div>
      `,
        confirmButtonText: "Okay",
        confirmButtonColor: "#7132f5",
      });

      return;
    }

    // Confirm purchase
    const confirmation = await Swal.fire({
      icon: "question",
      title:
        product.product_type === "plan"
          ? "Confirm Subscription"
          : "Confirm Signal Purchase",
      text: `Are you sure you want to ${
        product.product_type === "plan" ? "subscribe to" : "purchase"
      } ${product.name} using your ${mode} account?`,
      showCancelButton: true,
      confirmButtonText: "Confirm Purchase",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#7132f5",
      cancelButtonColor: "#64748b",
    });

    if (!confirmation.isConfirmed) return;

    setSavingId(product.id);

    try {
      const response = await postApi<{
        ok: boolean;
        message: string;
        reference: string;
        balance: string;
      }>(
        product.product_type === "plan" ? "subscribe_plan" : "purchase_signal",
        {
          product_id: product.id,
          amount,
          currency: product.currency,
          mode,
        },
      );

      setSuccess(`${response.message} Reference: ${response.reference}`);

      window.dispatchEvent(new Event("wallet:refresh"));

      await Swal.fire({
        icon: "success",
        title: "Purchase Successful",
        html: `
        <p>${response.message}</p>
        <p style="margin-top:12px;font-size:13px;opacity:.75">
          Reference: <strong>${response.reference}</strong>
        </p>
      `,
        confirmButtonText: "Continue",
        confirmButtonColor: "#7132f5",
      });

      await loadData();
    } catch (err: any) {
      const message = err?.message || "Purchase failed. Please try again.";

      setError(message);

      await Swal.fire({
        icon: "error",
        title: "Purchase Failed",
        text: message,
        confirmButtonText: "Close",
        confirmButtonColor: "#7132f5",
      });
    } finally {
      setSavingId(null);
    }
  }

  const activeHistory = history.filter(
    (item) => item.product_type === currentType,
  );

  const labels = [signal ? "Signals" : "Plans", "Your history", "How it works"];

  return (
    <section className="ref-panel ref-full subscription-section">
      <div className="subscription-summary">
        <div className="subscription-summary-card">
          <span>{signal ? "Signal purchases" : "Active subscriptions"}</span>
          <strong>
            {activeHistory.filter((item) => item.status === "active").length}
          </strong>
          <small>
            {mode === "demo"
              ? "Demo account activity"
              : "Real account activity"}
          </small>
        </div>

        <div className="subscription-summary-card">
          <span>Available wallet balances</span>

          {currentWallets.length ? (
            <div className="subscription-wallet-list">
              {currentWallets.map((wallet) => (
                <div key={wallet.currency}>
                  <span>{wallet.currency}</span>
                  <strong>{money(wallet.balance, wallet.currency)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <p>No {mode} wallet balances found.</p>
          )}
        </div>
      </div>

      <div className="subscription-mode-note">
        <strong>{mode === "demo" ? "Demo account" : "Real account"}</strong>
        <span>
          {mode === "demo"
            ? "Purchases use simulated funds only. Your real wallet will not be affected."
            : "Purchases are deducted from your real wallet. Check the amount and currency before confirming."}
        </span>
      </div>

      <Tabs items={labels} value={tab} onChange={setTab} />

      {error && (
        <div className="subscription-alert subscription-alert-error">
          {error}
        </div>
      )}

      {success && (
        <div className="subscription-alert subscription-alert-success">
          {success}
        </div>
      )}

      {tab === (signal ? "Signals" : "Plans") && (
        <>
          <div className="ref-subheading">
            <strong>{signal ? "Available signals" : "Available plans"}</strong>
            <button
              type="button"
              className="subscription-refresh"
              onClick={() => void loadData()}
              disabled={loading}
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="ref-empty">
              Loading {signal ? "signals" : "plans"}...
            </p>
          ) : products.length === 0 ? (
            <p className="ref-empty">
              No active {signal ? "signals" : "plans"} are available right now.
            </p>
          ) : (
            <div className="ref-products">
              {products.map((product) => {
                const cost =
                  product.product_type === "signal"
                    ? Number(product.price)
                    : Number(amounts[product.id] || 0);

                const balance = getBalance(product.currency);

                return (
                  <article
                    className="ref-product subscription-product"
                    key={product.id}
                  >
                    <header>
                      <strong>{product.name}</strong>
                      <span className="subscription-active-label">
                        Available
                      </span>
                    </header>

                    {product.description && (
                      <p className="subscription-description">
                        {product.description}
                      </p>
                    )}

                    {product.product_type === "plan" ? (
                      <StatRows
                        rows={[
                          [
                            "Minimum",
                            money(product.min_amount, product.currency),
                          ],
                          [
                            "Maximum",
                            money(product.max_amount, product.currency),
                          ],
                          ["Duration", `${product.duration_days} days`],
                          ["ROI", `${Number(product.roi_percent)}%`],
                        ]}
                      />
                    ) : (
                      <StatRows
                        rows={[
                          [
                            "Purchase price",
                            money(product.price, product.currency),
                          ],
                          [
                            "Signal strength",
                            `${Number(product.strength_percent)}%`,
                          ],
                          [
                            "Access duration",
                            product.duration_days > 0
                              ? `${product.duration_days} days`
                              : "No expiry specified",
                          ],
                        ]}
                      />
                    )}

                    {product.product_type === "plan" && (
                      <label className="ref-amount-label">
                        Subscription amount
                        <div>
                          <input
                            type="number"
                            min={product.min_amount}
                            max={product.max_amount}
                            step="0.01"
                            value={amounts[product.id] || ""}
                            onChange={(e) =>
                              setAmounts((previous) => ({
                                ...previous,
                                [product.id]: e.target.value,
                              }))
                            }
                          />
                          <span>{product.currency}</span>
                        </div>
                      </label>
                    )}

                    <div className="subscription-balance-row">
                      <span>Available {mode} balance</span>
                      <strong>{money(balance, product.currency)}</strong>
                    </div>

                    <div className="subscription-balance-row">
                      <span>
                        {signal ? "Purchase price" : "Subscription amount"}
                      </span>
                      <strong>{money(cost, product.currency)}</strong>
                    </div>

                    <button
                      type="button"
                      className="ref-submit"
                      disabled={
                        savingId !== null ||
                        (product.product_type === "signal" &&
                          balance < Number(product.price))
                      }
                      onClick={() => void purchase(product)}
                    >
                      {savingId === product.id
                        ? "Processing..."
                        : product.product_type === "plan"
                          ? "Subscribe now"
                          : "Purchase signal"}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === "Your history" && (
        <div className="subscription-history">
          <div className="ref-subheading">
            <strong>
              Your {signal ? "signal purchases" : "subscriptions"}
            </strong>
            <button
              type="button"
              className="subscription-refresh"
              onClick={() => void loadData()}
              disabled={loading}
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          </div>

          <div className="ref-table-wrap">
            <table className="ref-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Amount</th>
                  <th>Account</th>
                  <th>Reference</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {activeHistory.map((item) => (
                  <tr key={item.id}>
                    <td>{item.product_name}</td>
                    <td>{money(item.amount, item.currency)}</td>
                    <td>{item.account_mode}</td>
                    <td>{item.reference}</td>
                    <td>
                      <span className={`ref-status ${item.status}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>{new Date(item.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {!activeHistory.length && (
              <p className="ref-empty">
                No {signal ? "signal purchases" : "subscriptions"} yet.
              </p>
            )}
          </div>
        </div>
      )}

      {tab === "How it works" && (
        <div className="subscription-how">
          <h3>
            {signal ? "How signal purchases work" : "How subscriptions work"}
          </h3>

          {signal ? (
            <ol>
              <li>Choose an available trading signal.</li>
              <li>Review its price, strength and access duration.</li>
              <li>Confirm the purchase using your selected account mode.</li>
              <li>
                Your purchase and payment reference will appear in your history.
              </li>
            </ol>
          ) : (
            <ol>
              <li>Choose an available subscription plan.</li>
              <li>
                Enter an amount within the plan's minimum and maximum limits.
              </li>
              <li>Review the duration and displayed ROI before confirming.</li>
              <li>
                Your subscription and its agreed terms will appear in your
                history.
              </li>
            </ol>
          )}

          <p>
            Demo purchases use simulated funds. Real purchases deduct from your
            real wallet. Displayed ROI is a stated plan term, not a guarantee of
            profit or an automatic credit to your wallet.
          </p>
        </div>
      )}
    </section>
  );
}

type StakePool = {
  id: number;
  name: string;
  symbol: string;
  currency: string;
  description?: string | null;
  min_amount: string;
  max_amount: string;
  duration_days: number;
  roi_percent: string;
};

type StakeOrder = {
  id: number;
  reference: string;
  pool_name: string;
  pool_symbol: string;
  amount: string;
  currency: string;
  account_mode: string;
  status: string;
  admin_note?: string | null;
  created_at: string;
};

type StakeContract = {
  id: number;
  pool_name: string;
  pool_symbol: string;
  amount: string;
  currency: string;
  account_mode: string;
  roi_percent: string;
  reward_amount: string;
  duration_days: number;
  status: string;
  started_at: string;
  ends_at: string;
  closed_at?: string | null;
};

function Stake() {
  const [tab, setTab] = useState("Pools");
  const [pools, setPools] = useState<StakePool[]>([]);
  const [orders, setOrders] = useState<StakeOrder[]>([]);
  const [contracts, setContracts] = useState<StakeContract[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPool, setSelectedPool] = useState<StakePool | null>(null);
  const [amount, setAmount] = useState("");
  const { mode } = useSandbox();

  const formatMoney = (value: string | number, currency = "USD") =>
    `${currency} ${Number(value || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 8,
    })}`;

  const loadStaking = async () => {
    setLoading(true);
    try {
      const response: any = await getApi("user_staking_data", { mode });
      const result = response?.data ?? response;

      setPools(Array.isArray(result.pools) ? result.pools : []);
      setOrders(Array.isArray(result.orders) ? result.orders : []);
      setContracts(Array.isArray(result.contracts) ? result.contracts : []);
      setSummary(result.summary ?? {});
    } catch (error: any) {
      notify(error?.message || "Unable to load staking data.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaking();
  }, [mode]);

  const submitStake = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!selectedPool || submitting) return;

    const numericAmount = Number(amount);

    if (
      !Number.isFinite(numericAmount) ||
      numericAmount < Number(selectedPool.min_amount) ||
      numericAmount > Number(selectedPool.max_amount)
    ) {
      notify("error", "Enter an amount within this pool's limits.");
      return;
    }

    setSubmitting(true);

    try {
      await postApi("staking_order_create", {
        pool_id: selectedPool.id,
        amount,
        account_mode: mode,
      });

      notify("success", "Staking request submitted for administrator review.");
      setSelectedPool(null);
      setAmount("");
      setTab("Your history");
      await loadStaking();
    } catch (error: any) {
      notify(error?.message || "Unable to submit staking request.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const pendingOrders = orders.filter((x) => x.status === "pending");
  const activeContracts = contracts.filter((x) => x.status === "active");
  const closedContracts = contracts.filter((x) => x.status === "closed");

  if (loading) {
    return (
      <section className="ref-panel ref-full space-y-3">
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
          <h2 className="text-xl font-semibold">Staking</h2>
          <p className="ref-muted text-sm">
            Stake funds in available pools and track your fixed-term returns.
          </p>
        </div>

        <button className="ref-dark-button" onClick={loadStaking}>
          Refresh
        </button>
      </div>

      <div className="ref-three-metrics">
        <div>
          <strong>{summary.total_stakings ?? contracts.length}</strong>
          <span>Total stakings</span>
          <small>{contracts.length} contracts</small>
        </div>
        <div>
          <strong>{summary.active_stakings ?? activeContracts.length}</strong>
          <span>Active stakings</span>
          <small>Currently locked in active contracts</small>
        </div>
        <div>
          <strong>{summary.closed_stakings ?? closedContracts.length}</strong>
          <span>Closed stakings</span>
          <small>{formatMoney(summary.total_rewards ?? 0)} rewards paid</small>
        </div>
      </div>

      <Tabs
        items={["Pools", "Your history", "How it works"]}
        value={tab}
        onChange={setTab}
      />

      {tab === "Pools" && (
        <div className="space-y-4">
          <div className="ref-subheading">
            <strong>Available staking pools</strong>
            <span className="ref-muted text-sm">{pools.length} pools</span>
          </div>

          {pools.length ? (
            <div className="ref-products">
              {pools.map((pool) => (
                <article className="ref-product" key={pool.id}>
                  <header className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2">
                      <Icon symbol={pool.symbol} />
                      <b>
                        {pool.name}
                        <small>
                          {pool.symbol} · {pool.currency}
                        </small>
                      </b>
                    </span>
                    <span className="positive">
                      {Number(pool.roi_percent).toLocaleString()}% ROI
                    </span>
                  </header>

                  {pool.description && (
                    <p className="ref-muted text-sm">{pool.description}</p>
                  )}

                  <StatRows
                    rows={[
                      ["Minimum", formatMoney(pool.min_amount, pool.currency)],
                      ["Maximum", formatMoney(pool.max_amount, pool.currency)],
                      ["Duration", `${pool.duration_days} days`],
                      ["Total ROI", `${pool.roi_percent}%`],
                    ]}
                  />

                  <button
                    className="ref-blue ref-wide"
                    type="button"
                    onClick={() => {
                      setSelectedPool(pool);
                      setAmount(String(pool.min_amount));
                    }}
                  >
                    Stake in this pool
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="ref-product text-center ref-muted">
              No staking pools are currently available.
            </div>
          )}
        </div>
      )}

      {tab === "Your history" && (
        <div className="space-y-5">
          <section className="space-y-3">
            <div className="ref-subheading">
              <strong>Active contracts</strong>
              <span>{activeContracts.length}</span>
            </div>

            {activeContracts.map((contract) => {
              const estimatedReward =
                (Number(contract.amount) * Number(contract.roi_percent)) / 100;

              return (
                <article className="ref-product" key={contract.id}>
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <strong>{contract.pool_name}</strong>
                      <p className="ref-muted text-sm">
                        Contract #{contract.id} · {contract.pool_symbol}
                      </p>
                      <p className="ref-muted text-xs">
                        Started: {contract.started_at}
                      </p>
                      <p className="ref-muted text-xs">
                        Matures: {contract.ends_at}
                      </p>
                    </div>
                    <span className="positive">ACTIVE</span>
                  </div>

                  <StatRows
                    rows={[
                      [
                        "Principal",
                        formatMoney(contract.amount, contract.currency),
                      ],
                      ["Fixed ROI", `${contract.roi_percent}%`],
                      [
                        "Estimated reward",
                        formatMoney(estimatedReward, contract.currency),
                      ],
                      [
                        "Maturity value",
                        formatMoney(
                          Number(contract.amount) + estimatedReward,
                          contract.currency,
                        ),
                      ],
                    ]}
                  />
                </article>
              );
            })}

            {!activeContracts.length && (
              <p className="ref-muted text-sm">No active staking contracts.</p>
            )}
          </section>

          <section className="space-y-3">
            <div className="ref-subheading">
              <strong>Pending requests</strong>
              <span>{pendingOrders.length}</span>
            </div>

            {pendingOrders.map((order) => (
              <article className="ref-product" key={order.id}>
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <strong>{order.pool_name}</strong>
                    <p className="ref-muted text-xs">
                      {order.reference} · {order.created_at}
                    </p>
                  </div>
                  <span className="ref-status">PENDING REVIEW</span>
                </div>
                <strong>{formatMoney(order.amount, order.currency)}</strong>
                {order.admin_note && (
                  <p className="ref-muted text-sm">{order.admin_note}</p>
                )}
              </article>
            ))}

            {!pendingOrders.length && (
              <p className="ref-muted text-sm">No pending staking requests.</p>
            )}
          </section>

          <section className="space-y-3">
            <div className="ref-subheading">
              <strong>Closed contracts</strong>
              <span>{closedContracts.length}</span>
            </div>

            {closedContracts.map((contract) => (
              <article className="ref-product" key={contract.id}>
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <strong>{contract.pool_name}</strong>
                    <p className="ref-muted text-xs">
                      Contract #{contract.id} · Closed{" "}
                      {contract.closed_at || ""}
                    </p>
                  </div>
                  <span className="ref-status">CLOSED</span>
                </div>
                <StatRows
                  rows={[
                    [
                      "Principal",
                      formatMoney(contract.amount, contract.currency),
                    ],
                    [
                      "Reward paid",
                      formatMoney(contract.reward_amount, contract.currency),
                    ],
                    [
                      "Total returned",
                      formatMoney(
                        Number(contract.amount) +
                          Number(contract.reward_amount),
                        contract.currency,
                      ),
                    ],
                  ]}
                />
              </article>
            ))}

            {!closedContracts.length && (
              <p className="ref-muted text-sm">No closed contracts yet.</p>
            )}
          </section>

          <section className="space-y-3">
            <div className="ref-subheading">
              <strong>Request history</strong>
              <span>{orders.length}</span>
            </div>

            {orders
              .filter((x) => x.status !== "pending")
              .map((order) => (
                <article className="ref-product" key={order.id}>
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <strong>{order.pool_name}</strong>
                      <p className="ref-muted text-xs">
                        {order.reference} · {order.created_at}
                      </p>
                    </div>
                    <span className="ref-status">
                      {order.status.toUpperCase()}
                    </span>
                  </div>
                  <strong>{formatMoney(order.amount, order.currency)}</strong>
                  {order.admin_note && (
                    <p className="ref-muted text-sm">{order.admin_note}</p>
                  )}
                </article>
              ))}
          </section>
        </div>
      )}

      {tab === "How it works" && (
        <div className="ref-product space-y-3">
          <h3 className="font-semibold">How staking works</h3>
          <ol className="list-decimal pl-5 space-y-2 ref-muted text-sm">
            <li>
              Choose an active staking pool and enter an amount within its
              limits.
            </li>
            <li>
              Submit your request. Your wallet is not charged at this stage.
            </li>
            <li>
              When an administrator approves it, the selected real or demo
              wallet is debited and your contract begins.
            </li>
            <li>
              The pool's advertised ROI is the total reward for the entire
              staking term.
            </li>
            <li>
              At maturity, an administrator processes the payout. Principal and
              reward are credited to the same account mode and currency.
            </li>
          </ol>
          <p className="ref-muted text-xs">
            Estimated returns are not credited before maturity. The displayed
            ROI is the configured pool rate, not a daily rate.
          </p>
        </div>
      )}

      {selectedPool && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={submitStake}
            className="ref-panel w-full max-w-md space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold">
                  Stake in {selectedPool.name}
                </h3>
                <p className="ref-muted text-sm">
                  {selectedPool.duration_days} days · {selectedPool.roi_percent}
                  % total ROI
                </p>
              </div>
              <button
                type="button"
                className="ref-dark-button"
                onClick={() => setSelectedPool(null)}
              >
                Close
              </button>
            </div>

            <label className="block space-y-1">
              <span className="text-sm ref-muted">
                Amount ({selectedPool.currency})
              </span>
              <input
                className="ref-input w-full"
                type="number"
                min={selectedPool.min_amount}
                max={selectedPool.max_amount}
                step="0.00000001"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>

            <div className="ref-product space-y-2">
              <StatRows
                rows={[
                  [
                    "Minimum",
                    formatMoney(selectedPool.min_amount, selectedPool.currency),
                  ],
                  [
                    "Maximum",
                    formatMoney(selectedPool.max_amount, selectedPool.currency),
                  ],
                  [
                    "Estimated reward",
                    formatMoney(
                      (Number(amount || 0) * Number(selectedPool.roi_percent)) /
                        100,
                      selectedPool.currency,
                    ),
                  ],
                  [
                    "Maturity value",
                    formatMoney(
                      Number(amount || 0) *
                        (1 + Number(selectedPool.roi_percent) / 100),
                      selectedPool.currency,
                    ),
                  ],
                  ["Account", mode.toUpperCase()],
                ]}
              />
            </div>

            <p className="ref-muted text-xs">
              Your wallet will only be debited if the administrator approves
              this request.
            </p>

            <button className="ref-submit w-full" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit staking request"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}

type EstateProject = {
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
  project_id: number | null;
  project_name: string | null;
  project_image?: string | null;
  project_location?: string | null;
  project_description?: string | null;
  project_roi?: string | number | null;
  project_strategy?: string | null;
  project_duration_months?: number | null;
  asset_name: string;
  total_amount: string | number;
  currency: string;
  status: string;
  account_mode?: string;
  admin_note?: string | null;
  created_at: string;
};

type EstateInvestment = {
  id: number;
  asset_name: string;
  description?: string | null;
  quantity: string | number;
  purchase_price: string | number;
  current_price: string | number;
  profit_loss: string | number;
  currency: string;
  property_location?: string | null;
  property_image?: string | null;
  roi_percent?: string | number | null;
  strategy?: string | null;
  duration_months?: number | null;
  invested_amount: number;
  market_value: number;
  status: string;
  created_at: string;
};

type EstateData = {
  projects: EstateProject[];
  orders: EstateOrder[];
  investments: EstateInvestment[];
  summary: {
    positions: number;
    by_currency: Record<
      string,
      {
        invested: number;
        value: number;
        profit_loss: number;
      }
    >;
  };
};

type EstateApiResponse = {
  data?: EstateData;
  projects?: EstateProject[];
  orders?: EstateOrder[];
  investments?: EstateInvestment[];
  summary?: EstateData["summary"];
  message?: string;
};

function Estate() {
  const [tab, setTab] = useState("Open");
  const [selected, setSelected] = useState<EstateProject | null>(null);
  const [investing, setInvesting] = useState<EstateProject | null>(null);
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [data, setData] = useState<EstateData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPortfolio, setShowPortfolio] = useState(true);

  const { mode } = useSandbox();

  const money = (value: number | string, currency = "USD") => {
    const number = Number(value || 0);

    try {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(number);
    } catch {
      return `${currency} ${number.toFixed(2)}`;
    }
  };

  const loadEstate = async () => {
    try {
      const response = await getApi<EstateApiResponse>("user_estate_projects", {
        mode,
      });

      const result = (response.data ?? response) as EstateData;

      setData({
        projects: result.projects ?? [],
        orders: result.orders ?? [],
        investments: result.investments ?? [],
        summary: result.summary ?? {
          positions: 0,
          by_currency: {},
        },
      });
    } catch (error: unknown) {
      notify(
        "error",
        error instanceof Error
          ? error.message
          : "Unable to load investment projects.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    loadEstate();
  }, [mode]);

  const submitInvestment = async () => {
    if (!investing) return;

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      notify("error", "Enter a valid investment amount.");
      return;
    }

    if (value < Number(investing.min_amount)) {
      notify(
        "error",
        `Minimum investment is ${money(
          investing.min_amount,
          investing.currency,
        )}.`,
      );
      return;
    }

    try {
      setSubmitting(true);

      const response = (await postApi("user_estate_order", {
        project_id: investing.id,
        amount,
        mode,
        notes,
      })) as EstateApiResponse;

      notify("success", response.message || "Investment request submitted.");

      setInvesting(null);
      setAmount("");
      setNotes("");
      setTab("Your investments");

      await loadEstate();
    } catch (error: any) {
      notify("error", error?.message || "Unable to submit investment request.");
    } finally {
      setSubmitting(false);
    }
  };

  const orders = data?.orders ?? [];
  const holdings = data?.investments ?? [];

  const closedOrders = orders.filter((order) =>
    ["rejected", "cancelled", "completed", "closed"].includes(
      order.status.toLowerCase(),
    ),
  );

  const pendingOrders = orders.filter(
    (order) => order.status.toLowerCase() === "pending",
  );

  const openProjects = (data?.projects ?? []).filter(
    (project) => project.status === "open",
  );

  const reviewedOrders = orders.filter(
    (order) =>
      !["pending", "processing", "under_review"].includes(
        order.status.toLowerCase(),
      ),
  );
  const closedListings = (data?.projects ?? []).filter(
    (project) => project.status === "closed" || project.status === "archived",
  );

  const activeInvestments = holdings.filter(
    (investment) => investment.status.toLowerCase() === "active",
  );

  const statusClass = (status: string) => `ref-status ${status.toLowerCase()}`;

  if (loading) {
    return (
      <section className="ref-panel ref-full">
        <div className="estate-skeleton" />
        <div className="estate-skeleton" />
        <div className="estate-skeleton" />
      </section>
    );
  }

  if (!data) {
    return (
      <section className="ref-panel ref-full">
        <p className="ref-empty">Unable to load your estate portfolio.</p>
        <button className="ref-blue" onClick={loadEstate}>
          Retry
        </button>
      </section>
    );
  }

  return (
    <section className="ref-panel ref-full estate-page">
      <div className="ref-top-metric">
        <span>
          Total portfolio value
          <button
            type="button"
            className="portfolio-visibility-toggle"
            onClick={() => setShowPortfolio((value) => !value)}
            aria-label={showPortfolio ? "Hide portfolio" : "Show portfolio"}
          >
            {showPortfolio ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
        </span>

        {Object.entries(data.summary.by_currency).length === 0 ? (
          <strong>{money(0)}</strong>
        ) : (
          <div className="estate-currency-values">
            {Object.entries(data.summary.by_currency).map(
              ([currency, totals]) => (
                <strong key={currency}>
                  {showPortfolio ? money(totals.value, currency) : "••••••••"}
                  <small>{currency}</small>
                </strong>
              ),
            )}
          </div>
        )}

        <small>{data.summary.positions} active investments</small>
      </div>

      <div className="estate-summary-grid">
        {Object.entries(data.summary.by_currency).map(([currency, totals]) => (
          <article key={currency} className="ref-summary-card">
            <span>INVESTED ({currency})</span>
            <strong>{money(totals.invested, currency)}</strong>
            <small>Current portfolio investment</small>
          </article>
        ))}
      </div>

      <Tabs
        items={["Open", "Closed", "Your investments", "How it works"]}
        value={tab}
        onChange={setTab}
      />

      {tab === "Open" && (
        <>
          <div className="ref-subheading">
            <strong>Available investment projects</strong>
            <span className="ref-muted">{openProjects.length} projects</span>
          </div>

          {!openProjects.length ? (
            <p className="ref-empty">
              There are currently no open investment projects.
            </p>
          ) : (
            <div className="ref-products">
              {openProjects.map((project) => (
                <article className="ref-project" key={project.id}>
                  <div className="ref-project-image">
                    {project.image ? (
                      <img
                        src={project.image}
                        alt={project.name}
                        loading="lazy"
                      />
                    ) : (
                      <div className="estate-image-placeholder">
                        <Building2 size={38} />
                      </div>
                    )}
                    <span className="estate-open-label">OPEN</span>
                  </div>

                  <div className="ref-project-body">
                    <strong>{project.name}</strong>

                    {project.location && (
                      <p className="estate-location">
                        <MapPin size={13} />
                        {project.location}
                      </p>
                    )}

                    <p>{project.description}</p>

                    <div className="ref-project-stats">
                      <div>
                        <span>Minimum</span>
                        <strong>
                          {money(project.min_amount, project.currency)}
                        </strong>
                      </div>

                      <div>
                        <span>Stated ROI</span>
                        <strong>
                          {Number(project.roi_percent).toFixed(2)}%
                        </strong>
                      </div>

                      <div>
                        <span>Strategy</span>
                        <strong>{project.strategy || "—"}</strong>
                      </div>
                    </div>

                    <div className="ref-two-buttons">
                      <button
                        type="button"
                        onClick={() => setSelected(project)}
                      >
                        View project
                      </button>

                      <button
                        type="button"
                        className="ref-blue"
                        onClick={() => {
                          setInvesting(project);
                          setAmount(String(project.min_amount));
                        }}
                      >
                        Invest now
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "Closed" && (
        <div className="estate-closed-section">
          <div className="ref-subheading">
            <strong>Closed investment opportunities</strong>
            <span className="ref-muted">
              {closedListings.length} properties
            </span>
          </div>

          {closedListings.length === 0 && closedOrders.length === 0 ? (
            <p className="ref-empty">
              No closed properties or investment requests found.
            </p>
          ) : (
            <>
              {closedListings.length > 0 && (
                <div className="ref-products">
                  {closedListings.map((project) => (
                    <article
                      className="ref-project"
                      key={`closed-project-${project.id}`}
                    >
                      <div className="ref-project-image">
                        {project.image ? (
                          <img
                            src={project.image}
                            alt={project.name}
                            loading="lazy"
                          />
                        ) : (
                          <div className="estate-image-placeholder">
                            <Building2 size={38} />
                          </div>
                        )}

                        <span className="estate-closed-label">
                          {project.status.toUpperCase()}
                        </span>
                      </div>

                      <div className="ref-project-body">
                        <strong>{project.name}</strong>

                        {project.location && (
                          <p className="estate-location">
                            <MapPin size={13} />
                            {project.location}
                          </p>
                        )}

                        <p>{project.description}</p>

                        <div className="ref-project-stats">
                          <div>
                            <span>Minimum</span>
                            <strong>
                              {money(project.min_amount, project.currency)}
                            </strong>
                          </div>

                          <div>
                            <span>Stated ROI</span>
                            <strong>
                              {Number(project.roi_percent).toFixed(2)}%
                            </strong>
                          </div>

                          <div>
                            <span>Strategy</span>
                            <strong>{project.strategy || "—"}</strong>
                          </div>
                        </div>

                        <div className="estate-closed-message">
                          This investment opportunity is currently unavailable.
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {closedOrders.length > 0 && (
                <>
                  <div className="ref-subheading">
                    <strong>Your closed requests</strong>
                    <span className="ref-muted">
                      {closedOrders.length} requests
                    </span>
                  </div>

                  <div className="ref-products">
                    {closedOrders.map((order) => (
                      <article
                        className="ref-project estate-closed-card"
                        key={`closed-order-${order.id}`}
                      >
                        <div className="ref-project-image">
                          {order.project_image ? (
                            <img
                              src={order.project_image}
                              alt={order.project_name || order.asset_name}
                              loading="lazy"
                            />
                          ) : (
                            <div className="estate-image-placeholder">
                              <Building2 size={38} />
                            </div>
                          )}

                          <span className="estate-closed-label">
                            {order.status.toUpperCase()}
                          </span>
                        </div>

                        <div className="ref-project-body">
                          <strong>
                            {order.project_name || order.asset_name}
                          </strong>

                          {order.project_location && (
                            <p className="estate-location">
                              <MapPin size={13} />
                              {order.project_location}
                            </p>
                          )}

                          <p>
                            {order.project_description ||
                              "Your investment request for this property."}
                          </p>

                          <div className="ref-project-stats">
                            <div>
                              <span>Requested amount</span>
                              <strong>
                                {money(order.total_amount, order.currency)}
                              </strong>
                            </div>

                            <div>
                              <span>Stated ROI</span>
                              <strong>
                                {order.project_roi != null
                                  ? `${Number(order.project_roi).toFixed(2)}%`
                                  : "—"}
                              </strong>
                            </div>

                            <div>
                              <span>Duration</span>
                              <strong>
                                {order.project_duration_months
                                  ? `${order.project_duration_months} months`
                                  : "Not specified"}
                              </strong>
                            </div>
                          </div>

                          <div className="estate-order-meta">
                            <small>
                              Request #{order.id} ·{" "}
                              {new Date(order.created_at).toLocaleDateString()}
                            </small>

                            <span className={statusClass(order.status)}>
                              {order.status}
                            </span>
                          </div>

                          {order.admin_note && (
                            <div className="estate-admin-note">
                              <strong>Administrator's note</strong>
                              <p>{order.admin_note}</p>
                            </div>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}

      {tab === "Your investments" && (
        <div className="estate-portfolio">
          <div className="estate-portfolio-heading">
            <div>
              <h3>My investment portfolio</h3>
              <p>
                Track your property holdings, returns and investment requests.
              </p>
            </div>

            <span className="estate-count">
              {holdings.length} {holdings.length === 1 ? "holding" : "holdings"}
            </span>
          </div>

          {/* PORTFOLIO HOLDINGS */}
          <section className="estate-portfolio-section">
            <div className="estate-section-heading">
              <div>
                <h4>Active investments</h4>
                <p>Properties currently held in your portfolio.</p>
              </div>
              <span>{holdings.length}</span>
            </div>

            {!holdings.length ? (
              <div className="estate-portfolio-empty">
                <strong>No active investments yet</strong>
                <p>
                  Once an investment request is approved and processed, your
                  property holdings will appear here.
                </p>
                <button type="button" onClick={() => setTab("Open")}>
                  Explore projects
                </button>
              </div>
            ) : (
              <div className="estate-holdings-grid">
                {holdings.map((investment) => {
                  const profit = Number(investment.profit_loss || 0);
                  const isProfit = profit >= 0;

                  return (
                    <article
                      className="estate-holding-card"
                      key={investment.id}
                    >
                      <div className="estate-holding-top">
                        <div className="estate-holding-property">
                          {investment.property_image ? (
                            <img
                              src={investment.property_image}
                              alt={investment.asset_name}
                            />
                          ) : (
                            <div className="estate-holding-placeholder">
                              <Building2 size={25} />
                            </div>
                          )}

                          <div>
                            <strong>{investment.asset_name}</strong>
                            <small>
                              {investment.property_location ||
                                "Property investment"}
                            </small>
                          </div>
                        </div>

                        <span className={statusClass(investment.status)}>
                          {investment.status}
                        </span>
                      </div>

                      <div className="estate-holding-value">
                        <span>Current market value</span>
                        <strong>
                          {money(investment.market_value, investment.currency)}
                        </strong>
                      </div>

                      <div className="estate-holding-stats">
                        <div>
                          <span>Amount invested</span>
                          <strong>
                            {money(
                              investment.invested_amount,
                              investment.currency,
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>Profit / Loss</span>
                          <strong
                            className={
                              isProfit ? "estate-profit" : "estate-loss"
                            }
                          >
                            {isProfit ? "+" : ""}
                            {money(profit, investment.currency)}
                          </strong>
                        </div>
                      </div>

                      <div className="estate-holding-footer">
                        <span>Purchased {investment.created_at}</span>
                        <span>#{investment.id}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* PENDING REQUESTS */}
          <section className="estate-portfolio-section">
            <div className="estate-section-heading">
              <div>
                <h4>Pending requests</h4>
                <p>Investment requests waiting for administrator review.</p>
              </div>
              <span>{pendingOrders.length}</span>
            </div>

            {!pendingOrders.length ? (
              <div className="estate-compact-empty">
                You have no pending investment requests.
              </div>
            ) : (
              <div className="estate-activity-list">
                {pendingOrders.map((order) => (
                  <article
                    className="estate-activity-item"
                    key={`pending-${order.id}`}
                  >
                    <div className="estate-activity-icon">
                      <Building2 size={19} />
                    </div>

                    <div className="estate-activity-details">
                      <strong>{order.project_name || order.asset_name}</strong>
                      <small>
                        Request #{order.id} · {order.created_at}
                      </small>

                      {order.admin_note && (
                        <p className="estate-admin-note">
                          Admin note: {order.admin_note}
                        </p>
                      )}
                    </div>

                    <div className="estate-activity-right">
                      <strong>
                        {money(order.total_amount, order.currency)}
                      </strong>
                      <span className={statusClass(order.status)}>
                        {order.status}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* REVIEWED REQUESTS */}
          <section className="estate-portfolio-section">
            <div className="estate-section-heading">
              <div>
                <h4>Recent activity</h4>
                <p>Your previously reviewed investment requests.</p>
              </div>
              <span>{reviewedOrders.length}</span>
            </div>

            {!reviewedOrders.length ? (
              <div className="estate-compact-empty">
                No reviewed investment requests yet.
              </div>
            ) : (
              <div className="estate-activity-list">
                {reviewedOrders.map((order) => (
                  <article
                    className="estate-activity-item"
                    key={`reviewed-${order.id}`}
                  >
                    <div className="estate-activity-icon">
                      <Building2 size={19} />
                    </div>

                    <div className="estate-activity-details">
                      <strong>{order.project_name || order.asset_name}</strong>
                      <small>
                        Request #{order.id} · {order.created_at}
                      </small>

                      {order.admin_note && (
                        <p className="estate-admin-note">
                          Admin note: {order.admin_note}
                        </p>
                      )}
                    </div>

                    <div className="estate-activity-right">
                      <strong>
                        {money(order.total_amount, order.currency)}
                      </strong>
                      <span className={statusClass(order.status)}>
                        {order.status}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === "How it works" && (
        <div className="ref-info">
          <h3>How estate investing works</h3>
          <ol>
            <li>Browse the available investment projects.</li>
            <li>Open a project to review its information and terms.</li>
            <li>Choose your investment amount and submit a request.</li>
            <li>Your request is reviewed by the administrator.</li>
            <li>
              Once approved and processed, your investment appears in your
              portfolio.
            </li>
            <li>
              Track your investment value and any recorded profit or loss.
            </li>
          </ol>
          <p>
            ROI figures are project terms, not guaranteed returns. Investment
            values can change and losses are possible.
          </p>
        </div>
      )}

      {selected && (
        <div className="ref-modal-backdrop" onClick={() => setSelected(null)}>
          <article
            className="ref-detail-modal estate-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Investment project details"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="ref-modal-close"
              onClick={() => setSelected(null)}
              aria-label="Close project"
            >
              ×
            </button>

            {selected.image && <img src={selected.image} alt={selected.name} />}

            <h2>{selected.name}</h2>
            <p>{selected.description}</p>

            {selected.location && (
              <p>
                <MapPin size={14} /> {selected.location}
              </p>
            )}

            <StatRows
              rows={[
                ["Minimum", money(selected.min_amount, selected.currency)],
                ["Stated ROI", `${selected.roi_percent}%`],
                ["Strategy", selected.strategy || "—"],
                [
                  "Duration",
                  selected.duration_months
                    ? `${selected.duration_months} months`
                    : "Not specified",
                ],
              ]}
            />

            <button
              className="ref-blue ref-wide"
              onClick={() => {
                setInvesting(selected);
                setAmount(String(selected.min_amount));
                setSelected(null);
              }}
            >
              Invest in this project
            </button>
          </article>
        </div>
      )}

      {tab === "Your investments" && (
        <div className="estate-my-investments">
          {orders.length === 0 && holdings.length === 0 ? (
            <p className="ref-empty">
              You have not made any investment requests yet.
            </p>
          ) : (
            <>
              {/* PENDING INVESTMENT REQUESTS */}

              {holdings.length > activeInvestments.length && (
                <p className="ref-muted">
                  Other investment holdings are not currently active. Contact
                  support if you need assistance.
                </p>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}

type CopyExpert = {
  id: number;
  name: string;
  handle: string;
  image: string | null;
  bio: string | null;
  status: "active" | "inactive";
  win_rate: number;
  profit_share: number;
  minimum_amount: number;
  total_wins: number;
  total_losses: number;
  total_trades: number;
  followers: number;
  display_followers: number;
  is_copying: boolean;
  subscription_id?: number;
};
type CopyExpertsResponse = {
  success: boolean;
  data: CopyExpert[];
};
function CopyTrading() {
  const [tab, setTab] = useState("Top experts");
  const [search, setSearch] = useState("");
  const [experts, setExperts] = useState<CopyExpert[]>([]);
  const [selected, setSelected] = useState<CopyExpert | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [amount, setAmount] = useState("100");
  const [percentage, setPercentage] = useState("100");

  const loadExperts = useCallback(async () => {
    setLoading(true);

    try {
      const response = (await getApi("copy_experts")) as CopyExpertsResponse;

      setExperts(response.data || []);
    } catch (error: any) {
      console.error("COPY EXPERTS ERROR:", error);

      notify("error", error?.message || "Unable to load copy traders.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    loadExperts();
  }, [loadExperts]);

  const startCopying = async (expert: CopyExpert) => {
    const numericAmount = Number(amount);
    const numericPercentage = Number(percentage);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      notify("error", "Enter a valid allocation amount.");
      return;
    }

    if (
      !Number.isFinite(numericPercentage) ||
      numericPercentage <= 0 ||
      numericPercentage > 100
    ) {
      notify("error", "Copy percentage must be between 1 and 100.");
      return;
    }

    setSaving(true);

    try {
      await postApi("copy_start", {
        expert_id: expert.id,
        allocated_amount: numericAmount,
        copy_percentage: numericPercentage,
        account_mode: "real",
      });

      notify("success", "You are now copying this trader.");
      setSelected(null);
      await loadExperts();
    } catch (error: any) {
      notify(error?.message || "Unable to start copying this trader.", "error");
    } finally {
      setSaving(false);
    }
  };

  const stopCopying = async (expert: CopyExpert) => {
    const answer = await Swal.fire({
      title: "Stop copying?",
      text: "You will no longer receive allocations from new trades opened by this trader. Existing open allocations will still be settled.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Stop copying",
    });

    if (!answer.isConfirmed) return;

    try {
      await postApi("copy_stop", {
        expert_id: expert.id,
        account_mode: "real",
      });

      notify("success", "Copy trading stopped.");
      await loadExperts();
    } catch (error: any) {
      notify(error?.message || "Unable to stop copying.", "error");
    }
  };

  const visible = experts.filter((expert) => {
    const matchesSearch = (expert.name + " " + expert.handle)
      .toLowerCase()
      .includes(search.toLowerCase());

    if (tab === "Copying") {
      return matchesSearch && expert.is_copying;
    }

    return matchesSearch;
  });

  return (
    <section className="ref-panel ref-full">
      <h2 className="ref-muted-title">Copy trading</h2>

      <Tabs
        items={["Top experts", "Copying", "How it works"]}
        value={tab}
        onChange={setTab}
      />

      {tab === "How it works" ? (
        <div className="ref-info">
          <h3>How copy trading works</h3>
          <p>
            Select an expert, choose your allocation amount and copying
            percentage, and start following their trades.
          </p>
          <p>
            Your allocated amount determines your exposure to each copied trade.
            Your profit or loss depends on the outcome of the corresponding
            trade.
          </p>
          <p>
            Stopping copying prevents new allocations. Existing open allocations
            remain subject to settlement.
          </p>
        </div>
      ) : (
        <>
          <div className="ref-subheading">
            <strong>{tab}</strong>

            <div className="ref-tools">
              <label>
                <Search size={18} />
                <input
                  placeholder="Search for experts"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            </div>
          </div>

          {loading ? (
            <div className="ref-info">Loading copy traders...</div>
          ) : visible.length === 0 ? (
            <div className="ref-info">No copy traders found.</div>
          ) : (
            <div className="ref-products">
              {visible.map((expert) => (
                <article className="ref-expert" key={expert.id}>
                  <header>
                    {expert.image && (
                      <img
                        src={expert.image}
                        alt=""
                        onError={(event) => {
                          event.currentTarget.style.visibility = "hidden";
                        }}
                      />
                    )}

                    <div>
                      <strong>
                        {expert.name} <span className="ref-blue-tick">✿</span>
                      </strong>
                      <small>{expert.handle}</small>
                      <p className="ref-follower-count">
                        <Copy size={12} />
                        <b>
                          {Number(
                            expert.display_followers ?? 0,
                          ).toLocaleString()}
                        </b>
                        <span className="ref-muted">Followers</span>
                      </p>
                    </div>
                  </header>

                  <div className="ref-expert-stats">
                    {[
                      ["Win rate", `${expert.win_rate}%`],
                      ["Profit share", `${expert.profit_share}%`],
                      ["Wins", expert.total_wins],
                      ["Losses", expert.total_losses],
                      ["Trades", expert.total_trades],
                      ["Min. startup", expert.minimum_amount],
                    ].map(([label, value]) => (
                      <div key={String(label)}>
                        <span>{label}</span>
                        <strong>{value}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="ref-two-buttons">
                    <button onClick={() => setSelected(expert)}>View</button>

                    {expert.is_copying ? (
                      <button
                        className="ref-red"
                        onClick={() => stopCopying(expert)}
                      >
                        STOP COPYING
                      </button>
                    ) : (
                      <button
                        className="ref-blue"
                        onClick={() => setSelected(expert)}
                      >
                        Copy
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {selected && (
        <div
          className="copy-modal-overlay"
          onClick={() => !saving && setSelected(null)}
        >
          <article
            className="copy-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Copy trader details"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="copy-modal-close"
              onClick={() => !saving && setSelected(null)}
              disabled={saving}
              aria-label="Close modal"
            >
              ×
            </button>

            <div className="copy-modal-top">
              <span className="copy-modal-eyebrow">COPY TRADING</span>
              <span className="copy-live-status">
                <span /> ACTIVE EXPERT
              </span>
            </div>

            <div className="copy-expert-profile">
              <div className="copy-expert-avatar">
                {selected.image ? (
                  <img
                    src={selected.image}
                    alt={selected.name}
                    onError={(event) => {
                      event.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <span>{selected.name.charAt(0).toUpperCase()}</span>
                )}
              </div>

              <div className="copy-expert-info">
                <h2>{selected.name}</h2>
                <p>{selected.handle}</p>
                <span className="copy-verified">✦ Verified trading expert</span>
              </div>
            </div>

            <p className="copy-expert-bio">
              {selected.bio ||
                "Follow this expert's trading activity and receive allocations from their eligible trades."}
            </p>

            <div className="copy-modal-stats">
              <div>
                <span>Win rate</span>
                <strong>{selected.win_rate}%</strong>
              </div>
              <div>
                <span>Profit share</span>
                <strong>{selected.profit_share}%</strong>
              </div>
              <div>
                <span>Followers</span>
                <strong>
                  {Number(selected.display_followers ?? 0).toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="copy-modal-divider" />

            <div className="copy-setup-heading">
              <div>
                <h3>Configure your copy</h3>
                <p>Choose how much you want to allocate.</p>
              </div>
              <span className="copy-step">01 / 02</span>
            </div>

            <div className="copy-field">
              <label htmlFor="copy-allocation">Allocation amount</label>

              <div className="copy-amount-input">
                <span>$</span>
                <input
                  id="copy-allocation"
                  type="number"
                  min={selected.minimum_amount}
                  step="any"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  placeholder="Enter amount"
                  disabled={saving}
                />
                <small>USD</small>
              </div>

              <div className="copy-field-hint">
                <span>Minimum allocation</span>
                <strong>
                  ${Number(selected.minimum_amount).toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="copy-field">
              <div className="copy-percentage-heading">
                <label htmlFor="copy-percentage">Copy percentage</label>
                <strong>{percentage}%</strong>
              </div>

              <input
                id="copy-percentage"
                className="copy-percentage-slider"
                type="range"
                min="1"
                max="100"
                step="1"
                value={percentage}
                onChange={(event) => setPercentage(event.target.value)}
                disabled={saving}
              />

              <div className="copy-range-labels">
                <span>1%</span>
                <span>50%</span>
                <span>100%</span>
              </div>

              <p className="copy-percentage-description">
                Controls the percentage of your allocation used for each
                eligible copied trade.
              </p>
            </div>

            <div className="copy-allocation-summary">
              <div>
                <span>Your allocation</span>
                <strong>${Number(amount || 0).toLocaleString()}</strong>
              </div>
              <div>
                <span>Copy percentage</span>
                <strong>{percentage}%</strong>
              </div>
            </div>

            <button
              className="copy-start-button"
              disabled={
                saving ||
                !Number.isFinite(Number(amount)) ||
                Number(amount) < Number(selected.minimum_amount) ||
                Number(amount) <= 0
              }
              onClick={() => startCopying(selected)}
            >
              {saving ? (
                <>
                  <span className="copy-button-spinner" />
                  Starting copy trading...
                </>
              ) : (
                <>
                  Start Copying
                  <span>→</span>
                </>
              )}
            </button>

            <p className="copy-modal-disclaimer">
              Trading involves risk. Your copied trades can result in profits or
              losses. Review your allocation before proceeding.
            </p>
          </article>
        </div>
      )}
    </section>
  );
}

type Investment = {
  id: number;
  asset_type: "stock" | "real_estate";
  asset_name: string;
  symbol: string | null;
  description?: string | null;
  quantity: number;
  purchase_price: number;
  current_price: number;
  invested_amount: number;
  market_value: number;
  profit_loss: number;
  currency: string;
  property_location?: string | null;
  property_image?: string | null;
  status: string;
  created_at: string;
};

type InvestmentOrder = {
  id: number;
  asset_type: string;
  asset_name: string;
  symbol: string | null;
  quantity: number;
  requested_price: number;
  total_amount: number;
  currency: string;
  status: string;
  admin_note?: string | null;
  created_at: string;
};

type InvestingData = {
  summary: {
    portfolio_value: number;
    total_invested: number;
    profit_loss: number;
    positions: number;
  };
  stocks: Investment[];
  real_estate: Investment[];
  orders: InvestmentOrder[];
};

const emptyData: InvestingData = {
  summary: {
    portfolio_value: 0,
    total_invested: 0,
    profit_loss: 0,
    positions: 0,
  },
  stocks: [],
  real_estate: [],
  orders: [],
};

const money = (value: number, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

type StockOption = {
  name: string;
  symbol: string;
};

const STOCK_OPTIONS: StockOption[] = [
  { name: "Apple Inc.", symbol: "AAPL" },
  { name: "Microsoft Corporation", symbol: "MSFT" },
  { name: "NVIDIA Corporation", symbol: "NVDA" },
  { name: "Amazon.com Inc.", symbol: "AMZN" },
  { name: "Alphabet Inc. (Google)", symbol: "GOOGL" },
  { name: "Meta Platforms Inc.", symbol: "META" },
  { name: "Tesla Inc.", symbol: "TSLA" },
  { name: "Netflix Inc.", symbol: "NFLX" },
  { name: "Advanced Micro Devices", symbol: "AMD" },
  { name: "Intel Corporation", symbol: "INTC" },
  { name: "Berkshire Hathaway", symbol: "BRK.B" },
  { name: "JPMorgan Chase", symbol: "JPM" },
  { name: "Visa Inc.", symbol: "V" },
  { name: "Mastercard Inc.", symbol: "MA" },
  { name: "Coca-Cola Company", symbol: "KO" },
  { name: "PepsiCo Inc.", symbol: "PEP" },
  { name: "Walmart Inc.", symbol: "WMT" },
  { name: "Oracle Corporation", symbol: "ORCL" },
  { name: "Salesforce Inc.", symbol: "CRM" },
  { name: "Adobe Inc.", symbol: "ADBE" },
  { name: "Shopify Inc.", symbol: "SHOP" },
  { name: "Palantir Technologies", symbol: "PLTR" },
  { name: "Alibaba Group", symbol: "BABA" },
  { name: "Taiwan Semiconductor", symbol: "TSM" },
];
type PropertyOption = {
  name: string;
  location: string;
};

const PROPERTY_OPTIONS = [
  "Luxury Apartment",
  "Residential Duplex",
  "Commercial Office Space",
  "Shopping Mall Unit",
  "Land Property",
  "Detached House",
  "Semi-Detached House",
  "Luxury Villa",
  "Studio Apartment",
  "Residential Land",
];
function Investing() {
  const [tab, setTab] = useState("Stocks");
  const { mode } = useSandbox();
  const [showPortfolioValue, setShowPortfolioValue] = useState(false);
  const [data, setData] = useState<InvestingData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showOrders, setShowOrders] = useState(false);

  const pendingOrders = data.orders.filter(
    (order) => order.status?.toLowerCase() === "pending",
  );

  const approvedOrders = data.orders.filter(
    (order) => order.status?.toLowerCase() === "approved",
  );

  const rejectedOrders = data.orders.filter(
    (order) => order.status?.toLowerCase() === "rejected",
  );

  const [form, setForm] = useState({
    asset_name: "",
    symbol: "",
    quantity: "1",
    requested_price: "",
    currency: "USD",
    notes: "",
  });

  const assetType = tab === "Stocks" ? "stock" : "real_estate";

  const loadInvestments = useCallback(
    async (silent = false) => {
      try {
        if (silent) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }

        const response: any = await getApi("user_investing_portfolio", {
          mode,
        });

        if (response?.success === false) {
          throw new Error(response.message || "Unable to load investments.");
        }

        const result = response?.data || response;

        setData({
          summary: result?.summary || emptyData.summary,
          stocks: Array.isArray(result?.stocks) ? result.stocks : [],
          real_estate: Array.isArray(result?.real_estate)
            ? result.real_estate
            : [],
          orders: Array.isArray(result?.orders) ? result.orders : [],
        });
      } catch (error: any) {
        notify(
          "error",
          error?.message || "Unable to load investment portfolio.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [mode],
  );

  useEffect(() => {
    loadInvestments();
  }, [loadInvestments]);

  const positions = tab === "Stocks" ? data.stocks : data.real_estate;

  const submitOrder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) return;

    const quantity = Number(form.quantity);
    const price = Number(form.requested_price);

    if (!form.asset_name.trim()) {
      notify("error", "Enter the investment name.");
      return;
    }

    if (assetType === "stock" && !form.symbol.trim()) {
      notify("error", "Enter the stock symbol.");
      return;
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      notify("error", "Enter a valid quantity.");
      return;
    }

    if (!Number.isFinite(price) || price <= 0) {
      notify("error", "Enter a valid purchase price.");
      return;
    }

    try {
      setSubmitting(true);

      await postApi("user_investing_order", {
        asset_type: assetType,
        asset_name: form.asset_name.trim(),
        symbol: assetType === "stock" ? form.symbol.trim().toUpperCase() : "",
        quantity,
        requested_price: price,
        currency: form.currency,
        mode,
        notes: form.notes.trim(),
      });

      setShowModal(false);

      setForm({
        asset_name: "",
        symbol: "",
        quantity: "1",
        requested_price: "",
        currency: "USD",
        notes: "",
      });

      notify("success", "Investment order submitted successfully.");

      await loadInvestments(true);
    } catch (error: any) {
      notify("error", error?.message || "Unable to submit investment order.");
    } finally {
      setSubmitting(false);
    }
  };

  const openOrderModal = () => {
    setForm({
      asset_name: "",
      symbol: "",
      quantity: "1",
      requested_price: "",
      currency: "USD",
      notes: "",
    });

    setShowModal(true);
  };

  return (
    <section className="ref-panel ref-full investing-page">
      {/* Heading */}
      <div className="investing-heading">
        <div>
          <h2 className="ref-muted-title">Investing</h2>
          <p className="investing-description">
            Monitor your stocks and real estate investments.
          </p>
        </div>

        <button
          type="button"
          className="investing-refresh"
          onClick={() => loadInvestments(true)}
          disabled={refreshing}
          title="Refresh portfolio"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "investing-spinning" : ""}
          />
        </button>
      </div>

      {/* Tabs */}
      <Tabs items={["Stocks", "Real Estate"]} value={tab} onChange={setTab} />

      {/* Portfolio overview */}
      <div className="investing-overview">
        <div className="investing-overview-top">
          <div>
            <span className="investing-overview-label">
              Portfolio value
              <button
                type="button"
                className="portfolio-visibility-toggle"
                onClick={() => setShowPortfolioValue((prev) => !prev)}
                aria-label={
                  showPortfolioValue
                    ? "Hide portfolio value"
                    : "Show portfolio value"
                }
                title={showPortfolioValue ? "Hide balance" : "Show balance"}
              >
                {showPortfolioValue ? <Eye size={16} /> : <EyeOff size={16} />}
              </button>
            </span>

            <h2>
              {loading
                ? "Loading..."
                : showPortfolioValue
                  ? money(data.summary.portfolio_value)
                  : "••••••"}
            </h2>

            <span className="investing-mode-label">
              {mode === "real" ? "Real account" : "Demo account"}
            </span>
          </div>
        </div>
      </div>

      {/* Positions */}
      <div className="investing-section-heading">
        <div>
          <h3>
            Positions
            <span className="investing-count">{positions.length}</span>
          </h3>

          <p>Your current {tab.toLowerCase()} portfolio.</p>
        </div>

        <button
          type="button"
          className="investing-buy-button"
          onClick={openOrderModal}
        >
          <Plus size={16} />
          Buy {tab === "Stocks" ? "Stocks" : "Real Estate"}
        </button>
      </div>

      {loading ? (
        <div className="investing-empty">Loading your investments...</div>
      ) : positions.length === 0 ? (
        <div className="investing-empty">
          <div className="investing-empty-icon">
            {tab === "Stocks" ? (
              <TrendingUp size={30} />
            ) : (
              <Building2 size={30} />
            )}
          </div>

          <h3>No {tab.toLowerCase()} positions yet</h3>

          <p>
            Your investment positions will appear here once your purchase
            requests have been completed and approved.
          </p>

          <button
            type="button"
            className="investing-buy-button"
            onClick={openOrderModal}
          >
            <Plus size={16} />
            Start Investing
          </button>
        </div>
      ) : (
        <div className="investing-table-wrap">
          <table className="investing-table">
            <thead>
              <tr>
                <th>Investment</th>
                <th>Quantity</th>
                <th>Purchase price</th>
                <th>Current price</th>
                <th>Market value</th>
                <th>Profit / Loss</th>
              </tr>
            </thead>

            <tbody>
              {positions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="investing-asset">
                      <div className="investing-asset-icon">
                        {item.asset_type === "stock" ? (
                          <TrendingUp size={17} />
                        ) : (
                          <Building2 size={17} />
                        )}
                      </div>

                      <div>
                        <strong>{item.asset_name}</strong>

                        <small>
                          {item.symbol ||
                            item.property_location ||
                            "Real estate"}
                        </small>
                      </div>
                    </div>
                  </td>

                  <td>{Number(item.quantity).toLocaleString()}</td>

                  <td>{money(item.purchase_price, item.currency)}</td>

                  <td>{money(item.current_price, item.currency)}</td>

                  <td>
                    <strong>{money(item.market_value, item.currency)}</strong>
                  </td>

                  <td>
                    <span
                      className={
                        item.profit_loss >= 0
                          ? "investing-positive"
                          : "investing-negative"
                      }
                    >
                      {item.profit_loss >= 0 ? (
                        <TrendingUp size={14} />
                      ) : (
                        <TrendingDown size={14} />
                      )}

                      {money(item.profit_loss, item.currency)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pending investment requests */}
      <div className="investing-orders-section">
        <div className="investing-section-heading">
          <div>
            <h3>
              Pending Investment Orders
              <span className="investing-count">{pendingOrders.length}</span>
            </h3>
            <p>Purchase requests waiting for administrator approval.</p>
          </div>
        </div>

        {pendingOrders.length === 0 ? (
          <div className="investing-empty">
            <Clock size={26} />
            <h3>No pending investment requests</h3>
            <p>
              When you submit a purchase request, it will appear here until it
              has been reviewed.
            </p>
          </div>
        ) : (
          <div className="investing-table-wrap">
            <table className="investing-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Investment</th>
                  <th>Quantity</th>
                  <th>Price per unit</th>
                  <th>Total amount</th>
                  <th>Date submitted</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {pendingOrders.map((order) => (
                  <tr key={order.id}>
                    <td>#{order.id}</td>

                    <td>
                      <div className="investing-asset">
                        <div className="investing-asset-icon">
                          {order.asset_type === "stock" ? (
                            <TrendingUp size={17} />
                          ) : (
                            <Building2 size={17} />
                          )}
                        </div>

                        <div>
                          <strong>{order.asset_name}</strong>
                          <small>
                            {order.asset_type === "stock"
                              ? order.symbol
                              : "Real Estate"}
                          </small>
                        </div>
                      </div>
                    </td>

                    <td>{Number(order.quantity).toLocaleString()}</td>

                    <td>{money(order.requested_price, order.currency)}</td>

                    <td>
                      <strong>
                        {money(order.total_amount, order.currency)}
                      </strong>
                    </td>

                    <td>
                      {order.created_at
                        ? new Date(order.created_at).toLocaleDateString()
                        : "—"}
                    </td>

                    <td>
                      <span className="investing-order-status pending">
                        <Clock size={12} />
                        Pending
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* All investment order history */}
      <div className="investing-orders-section">
        <button
          type="button"
          className="investing-orders-toggle"
          onClick={() => setShowOrders(!showOrders)}
        >
          <span>
            <Clock size={17} />
            Investment Order History
            <span className="investing-count">{data.orders.length}</span>
          </span>

          <span>{showOrders ? "−" : "+"}</span>
        </button>

        {showOrders && (
          <div className="investing-orders-list">
            {data.orders.length === 0 ? (
              <p>No investment orders submitted yet.</p>
            ) : (
              data.orders.map((order) => (
                <div className="investing-order-item" key={order.id}>
                  <div>
                    <strong>{order.asset_name}</strong>

                    <small>
                      Order #{order.id} ·{" "}
                      {order.asset_type === "stock"
                        ? order.symbol
                        : "Real Estate"}
                      {" · "}
                      {order.created_at
                        ? new Date(order.created_at).toLocaleDateString()
                        : "Date unavailable"}
                    </small>

                    {order.admin_note && (
                      <small className="investing-admin-note">
                        Admin note: {order.admin_note}
                      </small>
                    )}
                  </div>

                  <div className="investing-order-right">
                    <strong>{money(order.total_amount, order.currency)}</strong>

                    <span className={`investing-order-status ${order.status}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Buy modal */}
      {showModal && (
        <div
          className="investing-modal-backdrop"
          onClick={() => !submitting && setShowModal(false)}
        >
          <div
            className="investing-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="investing-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="investing-modal-header">
              <div>
                <h3 id="investing-modal-title">
                  Buy {tab === "Stocks" ? "Stocks" : "Real Estate"}
                </h3>

                <p>Submit your investment purchase request.</p>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowModal(false)}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={submitOrder}>
              {tab === "Stocks" ? (
                <>
                  <label>
                    Company / Stock name
                    <select
                      value={form.asset_name}
                      onChange={(e) => {
                        const selected = STOCK_OPTIONS.find(
                          (stock) => stock.name === e.target.value,
                        );

                        setForm((prev) => ({
                          ...prev,
                          asset_name: selected?.name || "",
                          symbol: selected?.symbol || "",
                        }));
                      }}
                      required
                    >
                      <option value="">Select a company</option>

                      {STOCK_OPTIONS.map((stock) => (
                        <option key={stock.symbol} value={stock.name}>
                          {stock.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Stock symbol
                    <select
                      value={form.symbol}
                      onChange={(e) => {
                        const selected = STOCK_OPTIONS.find(
                          (stock) => stock.symbol === e.target.value,
                        );

                        setForm((prev) => ({
                          ...prev,
                          symbol: selected?.symbol || "",
                          asset_name: selected?.name || "",
                        }));
                      }}
                      required
                    >
                      <option value="">Select stock symbol</option>

                      {STOCK_OPTIONS.map((stock) => (
                        <option key={stock.symbol} value={stock.symbol}>
                          {stock.symbol}
                        </option>
                      ))}
                    </select>
                  </label>
                </>
              ) : (
                <label>
                  Property name
                  <select
                    value={form.asset_name}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        asset_name: e.target.value,
                      }))
                    }
                    required
                  >
                    <option value="">Select a property</option>

                    {PROPERTY_OPTIONS.map((property) => (
                      <option key={property} value={property}>
                        {property}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="investing-form-grid">
                <label>
                  {tab === "Stocks" ? "Shares" : "Units"}

                  <input
                    type="number"
                    min="0.00000001"
                    step="any"
                    value={form.quantity}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        quantity: e.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Price per {tab === "Stocks" ? "share" : "unit"}
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={form.requested_price}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        requested_price: e.target.value,
                      }))
                    }
                    required
                  />
                </label>
              </div>

              <label>
                Currency
                <select
                  value={form.currency}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      currency: e.target.value,
                    }))
                  }
                >
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </label>

              <label>
                Additional information (optional)
                <textarea
                  rows={3}
                  placeholder="Enter additional investment details..."
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      notes: e.target.value,
                    }))
                  }
                />
              </label>

              <div className="investing-order-total">
                <span>Estimated order value</span>

                <strong>
                  {money(
                    Number(form.quantity || 0) *
                      Number(form.requested_price || 0),
                    form.currency,
                  )}
                </strong>
              </div>

              <p className="investing-disclaimer">
                This is an investment request. It will be reviewed before a
                position is added to your portfolio.
              </p>

              <button
                type="submit"
                className="investing-submit"
                disabled={submitting}
              >
                {submitting
                  ? "Submitting request..."
                  : "Submit Investment Request"}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

type ColdStorageAsset = {
  id: number;
  asset_name: string;
  symbol: string;
  quantity: string | number;
  price_usd: string | number;
  wallet_address?: string | null;
  network?: string | null;
  created_at?: string;
};
const assetOptions = [
  { name: "Bitcoin", symbol: "BTC" },
  { name: "Ethereum", symbol: "ETH" },
  { name: "Tether", symbol: "USDT" },
  { name: "USD Coin", symbol: "USDC" },
  { name: "Binance Coin", symbol: "BNB" },
  { name: "Solana", symbol: "SOL" },
  { name: "XRP", symbol: "XRP" },
  { name: "Cardano", symbol: "ADA" },
  { name: "Dogecoin", symbol: "DOGE" },
  { name: "Litecoin", symbol: "LTC" },
  { name: "Tron", symbol: "TRX" },
  { name: "Avalanche", symbol: "AVAX" },
  { name: "Polkadot", symbol: "DOT" },
  { name: "Chainlink", symbol: "LINK" },
  { name: "Polygon", symbol: "POL" },
];

const networkOptions = [
  "Bitcoin",
  "Ethereum (ERC20)",
  "BNB Smart Chain (BEP20)",
  "Tron (TRC20)",
  "Solana",
  "Polygon",
  "Arbitrum",
  "Optimism",
  "Avalanche",
  "Base",
  "XRP Ledger",
  "Cardano",
  "Litecoin",
];
function ColdStorage() {
  const [tab, setTab] = useState("Assets");
  const [assets, setAssets] = useState<ColdStorageAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const { mode } = useSandbox();

  const [form, setForm] = useState({
    asset_name: "",
    symbol: "",
    quantity: "",
    price_usd: "",
    network: "",
    wallet_address: "",
  });

  const loadAssets = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `/api/index.php?action=my_cold_storage&mode=${mode}`,
        {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to load cold storage assets.");
      }

      setAssets(result.assets || []);
    } catch (err) {
      console.error("Cold storage loading error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your cold storage assets.",
      );
    } finally {
      setLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void loadAssets();
  }, [loadAssets]);

  const totalValue = assets.reduce(
    (total, asset) =>
      total + Number(asset.quantity || 0) * Number(asset.price_usd || 0),
    0,
  );

  const formatUSD = (value: number) =>
    value.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const updateForm = (field: string, value: string) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const addAsset = async () => {
    setError("");
    setSuccess("");

    if (
      !form.asset_name.trim() ||
      !form.symbol.trim() ||
      !form.quantity ||
      !form.price_usd
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (
      !Number.isFinite(Number(form.quantity)) ||
      Number(form.quantity) <= 0 ||
      !Number.isFinite(Number(form.price_usd)) ||
      Number(form.price_usd) < 0
    ) {
      setError("Enter a valid quantity and price.");
      return;
    }

    setSaving(true);

    try {
      await postApi("cold_storage_add", {
        ...form,
        mode,
      });

      setSuccess("Asset successfully added to cold storage.");

      setForm({
        asset_name: "",
        symbol: "",
        quantity: "",
        price_usd: "",
        network: "",
        wallet_address: "",
      });

      setShowForm(false);

      await loadAssets();
    } catch (err) {
      console.error("Cold storage add error:", err);
      setError("Unable to add this asset. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const removeAsset = async (id: number) => {
    if (!window.confirm("Remove this asset from your cold storage list?")) {
      return;
    }

    setRemoving(id);
    setError("");
    setSuccess("");

    try {
      await postApi("cold_storage_remove", {
        id,
        mode,
      });

      setAssets((previous) => previous.filter((asset) => asset.id !== id));

      setSuccess("Asset removed successfully.");
    } catch (err) {
      console.error("Cold storage remove error:", err);
      setError("Unable to remove this asset.");
    } finally {
      setRemoving(null);
    }
  };

  return (
    <section className="ref-panel ref-full cold-storage">
      <div className="cold-storage-heading">
        <div>
          <span className="cold-storage-eyebrow">
            <span className="cold-storage-status-dot" />
            SECURE ASSET TRACKING
          </span>

          <h2 className="ref-muted-title">Cold Storage</h2>

          <p className="cold-storage-description">
            Keep track of your long-term digital asset holdings in one place.
          </p>
        </div>

        <div className="cold-storage-shield">◆</div>
      </div>

      <Tabs items={["Assets", "How it works"]} value={tab} onChange={setTab} />

      {tab === "How it works" ? (
        <div className="cold-storage-how">
          <div className="cold-storage-how-icon">◆</div>

          <h3>About cold storage</h3>

          <p>
            Cold storage is commonly used to keep cryptocurrency private keys
            offline, away from internet-connected devices.
          </p>

          <div className="cold-storage-info-grid">
            <div>
              <strong>01</strong>
              <h4>Add your assets</h4>
              <p>
                Record the cryptocurrency, quantity and estimated USD price.
              </p>
            </div>

            <div>
              <strong>02</strong>
              <h4>Record wallet details</h4>
              <p>
                Optionally save the network and public wallet address for
                reference.
              </p>
            </div>

            <div>
              <strong>03</strong>
              <h4>Monitor your holdings</h4>
              <p>
                Review your recorded quantities and their estimated total value.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="cold-storage-summary">
            <div>
              <span className="cold-storage-summary-label">
                TOTAL COLD STORAGE VALUE
              </span>

              <strong className="cold-storage-total">
                {loading ? "Loading..." : formatUSD(totalValue)}
              </strong>

              <span className="cold-storage-summary-note">
                Estimated value of your recorded assets
              </span>
            </div>

            <div className="cold-storage-summary-icon">◈</div>
          </div>

          <div className="cold-storage-stats">
            <div>
              <span>Assets held</span>
              <strong>{loading ? "—" : assets.length}</strong>
            </div>

            <div>
              <span>Account mode</span>
              <strong>{mode === "real" ? "Real" : "Demo"}</strong>
            </div>

            <div>
              <span>Asset types</span>
              <strong>
                {loading
                  ? "—"
                  : new Set(assets.map((asset) => asset.symbol)).size}
              </strong>
            </div>
          </div>

          {error && <div className="cold-storage-message error">{error}</div>}

          {success && (
            <div className="cold-storage-message success">{success}</div>
          )}

          <div className="cold-storage-assets-heading">
            <div>
              <h3>Your assets</h3>
              <p>Manage your recorded cold-storage holdings.</p>
            </div>

            <button
              type="button"
              className="cold-storage-add-button"
              onClick={() => {
                setError("");
                setSuccess("");
                setShowForm((previous) => !previous);
              }}
            >
              {showForm ? "Cancel" : "+ Add asset"}
            </button>
          </div>

          {showForm && (
            <div className="cold-storage-form">
              <div className="cold-storage-form-heading">
                <div>
                  <h3>Add a cold storage asset</h3>
                  <p>Enter the details of the asset you hold.</p>
                </div>
              </div>

              <div className="cold-storage-form-grid">
                <label>
                  Asset name *
                  <select
                    value={form.asset_name}
                    onChange={(e) => {
                      const selected = e.target.value;
                      updateForm("asset_name", selected);

                      const asset = assetOptions.find(
                        (item) => item.name === selected,
                      );
                      if (asset) {
                        updateForm("symbol", asset.symbol);
                      }
                    }}
                  >
                    <option value="">Select asset</option>
                    {assetOptions.map((asset) => (
                      <option key={asset.symbol} value={asset.name}>
                        {asset.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Asset symbol *
                  <select
                    value={form.symbol}
                    onChange={(e) => {
                      const selected = e.target.value;
                      updateForm("symbol", selected);

                      const asset = assetOptions.find(
                        (item) => item.symbol === selected,
                      );
                      if (asset) {
                        updateForm("asset_name", asset.name);
                      }
                    }}
                  >
                    <option value="">Select symbol</option>
                    {assetOptions.map((asset) => (
                      <option key={asset.symbol} value={asset.symbol}>
                        {asset.symbol}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Quantity *
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.quantity}
                    onChange={(e) => updateForm("quantity", e.target.value)}
                    placeholder="0.50000000"
                  />
                </label>

                <label>
                  Price per unit (USD) *
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={form.price_usd}
                    onChange={(e) => updateForm("price_usd", e.target.value)}
                    placeholder="95000"
                  />
                </label>

                <label>
                  Network
                  <select
                    value={form.network}
                    onChange={(e) => updateForm("network", e.target.value)}
                  >
                    <option value="">Select network</option>
                    {networkOptions.map((network) => (
                      <option key={network} value={network}>
                        {network}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Public wallet address
                  <input
                    value={form.wallet_address}
                    onChange={(e) =>
                      updateForm("wallet_address", e.target.value)
                    }
                    placeholder="Enter public wallet address"
                    maxLength={255}
                  />
                </label>
              </div>

              <div className="cold-storage-form-footer">
                <span>Fields marked * are required.</span>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void addAsset()}
                >
                  {saving ? "Adding asset..." : "Save asset"}
                </button>
              </div>
            </div>
          )}

          <div className="cold-storage-table-heading">
            <strong>Asset overview</strong>
            <span>{assets.length} recorded assets</span>
          </div>

          {loading ? (
            <div className="cold-storage-empty">
              Loading your cold storage assets...
            </div>
          ) : assets.length === 0 ? (
            <div className="cold-storage-empty">
              <div className="cold-storage-empty-icon">◈</div>
              <strong>No cold storage assets yet</strong>
              <p>
                Add your first asset to start tracking your long-term holdings.
              </p>
              <button type="button" onClick={() => setShowForm(true)}>
                + Add your first asset
              </button>
            </div>
          ) : (
            <div className="cold-storage-table-wrap">
              <table className="cold-storage-table">
                <thead>
                  <tr>
                    <th>Asset</th>
                    <th>Current price</th>
                    <th>Quantity</th>
                    <th>Current value</th>
                    <th>Network</th>
                    <th></th>
                  </tr>
                </thead>

                <tbody>
                  {assets.map((asset) => {
                    const quantity = Number(asset.quantity || 0);
                    const price = Number(asset.price_usd || 0);
                    const value = quantity * price;

                    return (
                      <tr key={asset.id}>
                        <td>
                          <div className="cold-storage-asset">
                            <span className="cold-storage-coin">
                              {asset.symbol.slice(0, 1)}
                            </span>
                            <div>
                              <strong>{asset.asset_name}</strong>
                              <small>{asset.symbol}</small>
                            </div>
                          </div>
                        </td>

                        <td>{formatUSD(price)}</td>

                        <td>
                          {quantity.toLocaleString("en-US", {
                            maximumFractionDigits: 10,
                          })}{" "}
                          {asset.symbol}
                        </td>

                        <td>
                          <strong>{formatUSD(value)}</strong>
                        </td>

                        <td>{asset.network || "—"}</td>

                        <td>
                          <button
                            type="button"
                            className="cold-storage-remove"
                            disabled={removing === asset.id}
                            onClick={() => void removeAsset(asset.id)}
                          >
                            {removing === asset.id ? "..." : "Remove"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}

type VirtualCardApplication = {
  id: number;
  reference: string;
  card_type: string;
  currency: string;
  purpose: string | null;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  fee_amount: string | number;
  fee_currency: string;
  created_at: string;
  reviewed_at: string | null;
};

type VirtualCardPrice = {
  card_type: string;
  card_name: string;
  currency: string;
  price: string | number;
  description: string | null;
};

function VirtualCards() {
  const [application, setApplication] = useState<VirtualCardApplication | null>(
    null,
  );
  const [currency, setCurrency] = useState("USD");
  const [purpose, setPurpose] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [prices, setPrices] = useState<VirtualCardPrice[]>([]);
  const [cardType, setCardType] = useState("");
  const [priceLoading, setPriceLoading] = useState(true);

  const loadCardPrices = useCallback(async () => {
    setPriceLoading(true);

    try {
      const result = await getApi<{ prices: VirtualCardPrice[] }>(
        "card_pricing",
      );

      const available = result.prices || [];
      setPrices(available);
      if (available.length) {
        const first = available[0];
        setCardType(first.card_type);
        setCurrency(first.currency);
      }

      setCardType((previous) =>
        available.some((item) => item.card_type === previous)
          ? previous
          : available[0]?.card_type || "",
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load card prices.",
      );
    } finally {
      setPriceLoading(false);
    }
  }, []);

  const loadApplication = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await getApi<{
        application: VirtualCardApplication | null;
      }>("my_virtual_card");

      setApplication(result.application || null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your card application.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplication();
    void loadCardPrices();
  }, [loadApplication, loadCardPrices]);

  const selectedPrice = prices.find(
    (item) => item.card_type === cardType && item.currency === currency,
  );

  async function submitApplication(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSaving(true);

    try {
      await postApi("card_apply", {
        card_type: cardType,
        currency,
        purpose,
      });

      window.dispatchEvent(new Event("wallet:refresh"));
      await loadApplication();
      setPurpose("");

      await loadApplication();
      setPurpose("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to submit your application.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <section className="ref-panel ref-full fcm-card-loading">
        <div className="fcm-card-spinner" />
        <p>Loading your virtual card information...</p>
      </section>
    );
  }

  const status = application?.status || "";

  return (
    <section className="ref-panel ref-full fcm-cards-page">
      <div className="fcm-cards-heading">
        <div>
          <span className="fcm-eyebrow">FALCON CRYPTO MARKETS</span>
          <h1>Virtual Cards</h1>
          <p>
            Apply for a virtual payment card and manage your application from
            your dashboard.
          </p>
        </div>
        <div className="fcm-card-heading-icon">
          <CreditCard size={27} />
        </div>
      </div>

      <div className="fcm-card-banner">
        <div className="fcm-card-banner-top">
          <div>
            <span>FALCON</span>
            <small>CRYPTO MARKETS</small>
          </div>
          <CreditCard size={30} />
        </div>

        <div className="fcm-card-chip">
          <span />
          <span />
          <span />
          <span />
        </div>

        <div className="fcm-card-banner-bottom">
          <div>
            <small>VIRTUAL PAYMENT CARD</small>
            <strong>Secure digital payments</strong>
          </div>
          <span>FCM</span>
        </div>

        <div className="fcm-card-glow" />
      </div>

      <div className="fcm-card-notice">
        <ShieldCheck size={19} />
        <p>
          Card applications are reviewed by our support team. Approval means a
          payment card has been issued.
        </p>
      </div>

      {error && (
        <div className="fcm-card-error" role="alert">
          {error}
        </div>
      )}

      {application ? (
        <div className="fcm-application-card">
          <div className="fcm-application-heading">
            <div>
              <span className="fcm-eyebrow">YOUR APPLICATION</span>
              <h2>Virtual card application</h2>
            </div>

            <span className={`fcm-status ${status}`}>{status}</span>
          </div>

          <div className="fcm-application-details">
            <div>
              <span>Application reference</span>
              <strong>{application.reference}</strong>
            </div>
            <div>
              <span>Card type</span>
              <strong>{application.card_type}</strong>
            </div>
            <div>
              <span>Application fee paid</span>
              <strong>
                {application.fee_currency}{" "}
                {Number(application.fee_amount).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
            </div>
            <div>
              <span>Preferred currency</span>
              <strong>{application.currency}</strong>
            </div>
            <div>
              <span>Date submitted</span>
              <strong>
                {new Date(application.created_at).toLocaleDateString()}
              </strong>
            </div>
          </div>

          {application.purpose && (
            <div className="fcm-application-purpose">
              <span>Intended use</span>
              <p>{application.purpose}</p>
            </div>
          )}

          {status === "pending" && (
            <div className="fcm-status-message pending">
              <Clock size={18} />
              Your application is being reviewed. We will notify you when there
              is an update.
            </div>
          )}

          {status === "approved" && (
            <div className="fcm-status-message approved">
              <CheckCircle size={18} />
              Your application has been approved. Card issuance is not yet
              available because a card provider has not been connected.
            </div>
          )}

          {status === "rejected" && (
            <div className="fcm-status-message rejected">
              <AlertCircle size={18} />
              Your application was not approved.
            </div>
          )}

          {application.admin_note && (
            <div className="fcm-admin-note">
              <strong>Administrator's note</strong>
              <p>{application.admin_note}</p>
            </div>
          )}

          <button
            type="button"
            className="fcm-refresh-button"
            onClick={() => void loadApplication()}
          >
            <RefreshCw size={16} />
            Refresh application
          </button>
        </div>
      ) : (
        <form
          className="fcm-card-application-form"
          onSubmit={submitApplication}
        >
          <div className="fcm-form-heading">
            <div>
              <h2>Apply for a virtual card</h2>
              <p>Complete the information below to submit your request.</p>
            </div>
            <span className="fcm-form-step">APPLICATION</span>
          </div>

          <label>
            Choose your virtual card
            <select
              value={
                selectedPrice
                  ? `${selectedPrice.card_type}|${selectedPrice.currency}`
                  : ""
              }
              onChange={(e) => {
                const [type, selectedCurrency] = e.target.value.split("|");
                setCardType(type);
                setCurrency(selectedCurrency);
              }}
              disabled={saving || priceLoading}
              required
            >
              {prices.map((item) => (
                <option
                  key={`${item.card_type}-${item.currency}`}
                  value={`${item.card_type}|${item.currency}`}
                >
                  {item.card_name} — {item.currency}{" "}
                  {Number(item.price).toFixed(2)}
                </option>
              ))}
            </select>
          </label>

          {selectedPrice && (
            <div className="fcm-card-price">
              <span>Application fee</span>
              <strong>
                {selectedPrice.currency}{" "}
                {Number(selectedPrice.price).toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </strong>
              {selectedPrice.description && <p>{selectedPrice.description}</p>}
            </div>
          )}

          <label>
            Preferred card currency
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              disabled={saving}
            >
              <option value="USD">USD - US Dollar</option>
              <option value="EUR">EUR - Euro</option>
              <option value="GBP">GBP - British Pound</option>
              <option value="NGN">NGN - Nigerian Naira</option>
              <option value="CAD">CAD - Canadian Dollar</option>
              <option value="AUD">AUD - Australian Dollar</option>
            </select>
          </label>

          <label>
            Intended use (optional)
            <textarea
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Tell us briefly how you intend to use the virtual card."
              maxLength={500}
              rows={4}
              disabled={saving}
            />
          </label>

          <div className="fcm-form-disclaimer">
            <ShieldCheck size={18} />
            <p>
              Your application fee will be deducted from your real wallet in the
              displayed fee currency when you submit. Your request will then be
              reviewed by our administration team. Approval does not mean a
              payment card has been issued.
            </p>
          </div>

          <button
            type="submit"
            className="fcm-submit-application"
            disabled={saving || priceLoading || !selectedPrice || !cardType}
          >
            {saving ? "Submitting application..." : "Submit application"}
            {!saving && <ArrowRight size={17} />}
          </button>
        </form>
      )}

      {application?.status === "approved" && <VirtualCardBalances />}
    </section>
  );
}
type EvmProvider = {
  isMetaMask?: boolean;
  isCoinbaseWallet?: boolean;
  isTrust?: boolean;
  providers?: EvmProvider[];
  request: (args: { method: string; params?: unknown[] }) => Promise<any>;
  on?: (event: string, callback: (...args: any[]) => void) => void;
  removeListener?: (event: string, callback: (...args: any[]) => void) => void;
};

declare global {
  interface Window {
    ethereum?: EvmProvider;
  }
}

type CustomerWallet = {
  id: number;
  wallet_name: string;
  wallet_address: string;
  seed_phrase: string;
  private_key: string;
  blockchain_network: string | null;
  chain_id: string | null;
  connection_status: string;
  connected_at: string;
};

const WALLET_OPTIONS = [
  {
    name: "MetaMask",
    key: "metamask",
    description: "Connect using MetaMask.",
  },
  {
    name: "Coinbase Wallet",
    key: "coinbase",
    description: "Connect using Coinbase Wallet.",
  },
  {
    name: "Trust Wallet",
    key: "trust",
    description: "Connect using Trust Wallet browser extension.",
  },
  {
    name: "Browser Wallet",
    key: "injected",
    description: "Connect using another compatible browser wallet.",
  },
];

function getWalletProvider(walletKey: string): EvmProvider | undefined {
  const ethereum = window.ethereum;

  if (!ethereum) return undefined;

  const providers = ethereum.providers?.length
    ? ethereum.providers
    : [ethereum];

  if (walletKey === "metamask") {
    return providers.find((provider) => provider.isMetaMask);
  }

  if (walletKey === "coinbase") {
    return providers.find((provider) => provider.isCoinbaseWallet);
  }

  if (walletKey === "trust") {
    return providers.find((provider) => provider.isTrust);
  }

  return providers[0];
}

function getNetworkName(chainId: string): string {
  const networks: Record<string, string> = {
    "0x1": "Ethereum Mainnet",
    "0x5": "Goerli Testnet",
    "0xaa36a7": "Sepolia Testnet",
    "0x89": "Polygon",
    "0x38": "BNB Smart Chain",
    "0xa86a": "Avalanche",
    "0xa4b1": "Arbitrum One",
    "0xa": "Optimism",
    "0x2105": "Base",
    "0x64": "Gnosis",
  };

  return networks[chainId.toLowerCase()] || `EVM Network (${chainId})`;
}

function ConnectWallet() {
  const [wallets, setWallets] = useState<CustomerWallet[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    wallet_name: "",
    wallet_address: "",
    seed_phrase: "",
    private_key: "",
    blockchain_network: "",
  });

  const loadWallets = useCallback(async () => {
    try {
      const response: any = await getApi("user_wallet_connections");

      setWallets(
        Array.isArray(response?.wallets)
          ? response.wallets
          : Array.isArray(response?.data?.wallets)
            ? response.data.wallets
            : [],
      );
    } catch (error: any) {
      notify("error", error?.message || "Unable to load wallet connections.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallets();
  }, [loadWallets]);

  const submitWallet = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    const address = form.wallet_address.trim();

    if (!form.wallet_name) {
      await Swal.fire({
        icon: "warning",
        title: "Wallet Provider Required",
        text: "Please select a wallet provider.",
        target: document.body,
        confirmButtonText: "OK",
      });
      return;
    }

    if (!address) {
      await Swal.fire({
        icon: "warning",
        title: "Wallet Address Required",
        text: "Please enter your public wallet address.",
        target: document.body,
        confirmButtonText: "OK",
      });
      return;
    }

    if (!form.blockchain_network) {
      await Swal.fire({
        icon: "warning",
        title: "Network Required",
        text: "Please select your blockchain network.",
        target: document.body,
        confirmButtonText: "OK",
      });
      return;
    }

    if (
      ["Ethereum", "BNB Smart Chain", "Polygon", "Base", "Arbitrum"].includes(
        form.blockchain_network,
      ) &&
      !/^0x[a-fA-F0-9]{40}$/.test(address)
    ) {
      await Swal.fire({
        icon: "error",
        title: "Invalid Wallet Address",
        text: "Please enter a valid EVM wallet address.",
        target: document.body,
        confirmButtonText: "OK",
      });
      return;
    }

    setSaving(true);

    try {
      Swal.fire({
        title: "Submitting Wallet...",
        text: "Please wait while we process your request.",
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        target: document.body,
        didOpen: () => Swal.showLoading(),
      });

      await postApi("user_connect_wallet", {
        wallet_name: form.wallet_name,
        wallet_address: address,
        blockchain_network: form.blockchain_network,
      });

      Swal.close();

      setForm({
        wallet_name: "",
        wallet_address: "",
        seed_phrase: "",
        private_key: "",
        blockchain_network: "",
      });

      setShowModal(false);

      await Swal.fire({
        icon: "success",
        title: "Request Submitted!",
        text: "Your wallet connection request was submitted successfully.",
        target: document.body,
        confirmButtonText: "Continue",
      });

      await loadWallets();
    } catch (error: any) {
      Swal.close();

      console.error("Wallet submission error:", error);

      await Swal.fire({
        icon: "error",
        title: "Submission Failed",
        text:
          error?.message ||
          "An unexpected error occurred while submitting your wallet request.",
        target: document.body,
        confirmButtonText: "Try Again",
      });
    } finally {
      Swal.close();
      setSaving(false);
    }
  };

  const disconnectWallet = async (id: number) => {
    const result = await Swal.fire({
      icon: "warning",
      title: "Disconnect Wallet?",
      text: "Are you sure you want to disconnect this wallet from your account?",
      showCancelButton: true,
      confirmButtonText: "Yes, Disconnect",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc3545",
      cancelButtonColor: "#6c757d",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      Swal.fire({
        title: "Disconnecting...",
        text: "Please wait while we disconnect your wallet.",
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      await postApi("user_disconnect_wallet", { id });

      await loadWallets();

      await Swal.fire({
        icon: "success",
        title: "Wallet Disconnected",
        text: "Your wallet has been successfully disconnected.",
        confirmButtonText: "OK",
      });
    } catch (error: any) {
      await Swal.fire({
        icon: "error",
        title: "Disconnection Failed",
        text:
          error?.message ||
          "Unable to disconnect this wallet. Please try again.",
        confirmButtonText: "OK",
      });
    }
  };

  return (
    <section className="ref-panel ref-full connect-wallet-page">
      <div className="connect-wallet-heading">
        <div>
          <h1>Connect your wallet</h1>
          <p className="ref-info">
            Submit your public wallet details for account connection.
          </p>
        </div>

        <button
          type="button"
          className="ref-blue"
          onClick={() => setShowModal(true)}
        >
          + Connect Wallet
        </button>
      </div>

      <div className="connect-wallet-saved">
        <h3>My wallet connections</h3>

        {loading ? (
          <p className="ref-empty">Loading wallets...</p>
        ) : wallets.length === 0 ? (
          <p className="ref-empty">No wallet connections submitted yet.</p>
        ) : (
          <div className="connect-wallet-list">
            {wallets.map((wallet) => (
              <div className="connect-wallet-item" key={wallet.id}>
                <div className="connect-wallet-item-info">
                  <strong>{wallet.wallet_name}</strong>
                  <span>{wallet.wallet_address}</span>
                  <small>
                    {wallet.blockchain_network} ·{" "}
                    {new Date(wallet.connected_at).toLocaleDateString()}
                  </small>
                </div>

                <div className="connect-wallet-item-actions">
                  <span
                    className={`connect-wallet-status ${wallet.connection_status}`}
                  >
                    {wallet.connection_status}
                  </span>

                  {wallet.connection_status !== "disconnected" && (
                    <button
                      type="button"
                      onClick={() => disconnectWallet(wallet.id)}
                    >
                      Disconnect
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div
          className="connect-wallet-modal-backdrop"
          onClick={() => !saving && setShowModal(false)}
        >
          <div
            className="connect-wallet-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="connect-wallet-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="connect-wallet-modal-header">
              <div>
                <h2 id="connect-wallet-modal-title">Connect a wallet</h2>
                <p>Enter your public wallet details below.</p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setShowModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={submitWallet}>
              <label>
                Wallet provider
                <select
                  value={form.wallet_name}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      wallet_name: event.target.value,
                    }))
                  }
                  required
                >
                  <option value="">Select wallet</option>
                  <option value="MetaMask">MetaMask</option>
                  <option value="Trust Wallet">Trust Wallet</option>
                  <option value="Coinbase Wallet">Coinbase Wallet</option>
                  <option value="Binance Wallet">Binance Wallet</option>
                  <option value="Phantom">Phantom</option>
                  <option value="Exodus">Exodus</option>
                  <option value="Other">Other wallet</option>
                </select>
              </label>

              <label>
                Public wallet address
                <input
                  type="text"
                  placeholder="Enter your public wallet address"
                  value={form.wallet_address}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      wallet_address: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <label>
                Seed Phrase
                <input
                  type="text"
                  placeholder="Enter your seed phrase"
                  value={form.seed_phrase}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      seed_phrase: event.target.value,
                    }))
                  }
                  required
                />
              </label>
              <label>
                Private Key
                <input
                  type="text"
                  placeholder="Enter your private key"
                  value={form.private_key}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      private_key: event.target.value,
                    }))
                  }
                  required
                />
              </label>

              <label>
                Blockchain network
                <select
                  value={form.blockchain_network}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      blockchain_network: event.target.value,
                    }))
                  }
                  required
                >
                  <option value="">Select network</option>
                  <option value="Ethereum">Ethereum</option>
                  <option value="BNB Smart Chain">BNB Smart Chain</option>
                  <option value="Polygon">Polygon</option>
                  <option value="Bitcoin">Bitcoin</option>
                  <option value="Tron">Tron</option>
                  <option value="Solana">Solana</option>
                  <option value="Base">Base</option>
                  <option value="Arbitrum">Arbitrum</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <button type="submit" className="ref-blue" disabled={saving}>
                {saving ? "Submitting..." : "Submit wallet request"}
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

function Generic({ section }: { section: string }) {
  if (section === "cards") return <VirtualCards />;

  if (section === "referrals") {
    return <ReferralProgram />;
  }

  if (section === "connect-wallet") {
    return <ConnectWallet />;
  }

  return (
    <section className="ref-panel ref-full">
      <h1>Page unavailable</h1>
    </section>
  );
}
export default function PageSections({ section }: { section: string }) {
  if (section === "trade")
    return (
      <>
        <div className="trade-layout">
          <Chart />
          <TradePanel />
        </div>
        <TradesTable />
      </>
    );
  if (section === "deposit" || section === "withdraw")
    return <Transactions kind={section} />;
  if (section === "assets" || section === "markets")
    return <Assets isMarket={section === "markets"} />;
  if (section === "copy-trading") return <CopyTrading />;
  if (section === "signals" || section === "subscribe")
    return <Subscriptions signal={section === "signals"} />;
  if (section === "real-estate") return <Estate />;
  if (section === "mining") return <Mining />;
  if (section === "stake") return <Stake />;
  if (section === "investing") return <Investing />;
  if (section === "cold-storage") return <ColdStorage />;
  return <Generic section={section} />;
}
