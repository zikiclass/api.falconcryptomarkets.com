"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { getApi, postApi } from "../lib/api";
import {
  Search,
  ChevronDown,
  EyeOff,
  Plus,
  ArrowRight,
  Star,
  Calculator,
  Copy,
  CheckCircle,
} from "lucide-react";
import Chart from "./Chart";
import TradePanel from "./TradePanel";
import TradesTable from "./TradesTable";
import { useSandbox } from "./SandboxContext";
import markets from "../lib/reference-markets.json";
import rawTables from "../lib/reference-tables.json";
import experts from "../lib/reference-experts.json";
import { projects, plans, signals, pools } from "../lib/reference-products";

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
    () => [...new Set(methods.map((m) => m.currency))].sort(),
    [methods],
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
    } catch {
      // postApi displays the API error notification.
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
              <option value="NGN">NGN - Nigerian Naira</option>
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

function Allocation() {
  const { mode } = useSandbox();
  return (
    <>
      <div className="ref-allocation">
        <span
          style={{
            width: mode === "real" ? "18%" : "0%",
            background: "#4389f6",
          }}
        />
        <span
          style={{
            width: mode === "real" ? "34%" : "0%",
            background: "#91d2fa",
          }}
        />
        <span
          style={{
            width: mode === "real" ? "38%" : "0%",
            background: "#5b5ad5",
          }}
        />
        <span
          style={{
            width: mode === "real" ? "10%" : "100%",
            background: "#ff3150",
          }}
        />
      </div>
      <div className="ref-allocation-key">
        {[
          ["Crypto", mode === "real" ? "18%" : "0%", "#4389f6"],
          ["Stocks", mode === "real" ? "34%" : "0%", "#91d2fa"],
          ["Fiat", mode === "real" ? "38%" : "0%", "#5b5ad5"],
          ["Real Estate", mode === "real" ? "10%" : "100%", "#ff3150"],
        ].map(([label, value, color]) => (
          <div key={label}>
            <span>
              <i style={{ background: color }} />
              {label}
            </span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
    </>
  );
}
const activity = [
  [
    "Your real estate investment ended with a profit of $10200 added to your real estate balance",
    "30/07/2026",
  ],
  [
    "Your real estate investment ended with a profit of $11250 added to your real estate balance",
    "30/07/2026",
  ],
  ["Your USDT trade has ended", "25/05/2026"],
  ["A new buy trade for USDT was placed by John Vasquez", "24/05/2026"],
  ["Your withdrawal of 300000 USDT was approved", "25/04/2026"],
];
function Assets({ isMarket = false }: { isMarket?: boolean }) {
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All assets"),
    [favs, setFavs] = useState<string[]>([]);
  const { mode } = useSandbox();

  const [realWallets, setRealWallets] = useState<WalletBalance[]>([]);
  const [demoWallets, setDemoWallets] = useState<WalletBalance[]>([]);
  const [walletLoading, setWalletLoading] = useState(true);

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
  const list = markets.filter(
    (m) =>
      (filter === "All assets" ||
        (filter === "Watchlist" && favs.includes(m.symbol)) ||
        m.type.toLowerCase() === filter.split(" ")[0].toLowerCase()) &&
      [m.name, m.symbol].join(" ").toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      {!isMarket && (
        <div className="ref-summary-grid">
          <div className="ref-summary-card">
            <span>
              Total Balance <EyeOff size={14} />
            </span>
            {walletLoading ? (
              <strong>Loading...</strong>
            ) : formattedWallets.length ? (
              <div className="ref-wallet-balances">
                <strong className="ref-main-wallet-balance">
                  {formattedWallets[0].display}
                </strong>

                {formattedWallets.length > 1 && (
                  <div className="ref-secondary-wallet-balances">
                    {formattedWallets.slice(1).map((wallet) => (
                      <span key={wallet.currency}>/ {wallet.display}</span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <strong className="portfolio-main-balance">$0.00</strong>
            )}
            <Allocation />
          </div>
          <div className="ref-summary-card ref-activity">
            <span>Recent Activity</span>
            {mode === "real" ? (
              activity.map(([text, date]) => (
                <div key={text}>
                  <p>{text}</p>
                  <time>{date}</time>
                </div>
              ))
            ) : (
              <p>No recent activity.</p>
            )}
          </div>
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
            let wallet = mode === "demo" ? "0.00 " + m.symbol : m.wallet;
            let amount = currency(wallet) * currency(m.price.split("/")[0]);
            return [
              <div className="ref-asset-cell">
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
              m.price,
              <>
                {wallet}
                {!isMarket && mode === "real" && amount > 0 && (
                  <small className="ref-muted">
                    {" "}
                    $
                    {amount >= 1000
                      ? (amount / 1000).toFixed(3) + "K"
                      : amount.toFixed(2)}
                  </small>
                )}
              </>,
              <div className="ref-row-actions">
                {(isMarket ? ["Trade"] : ["Deposit", "Withdraw"]).map((x) => (
                  <button disabled key={x}>
                    {x}
                  </button>
                ))}
              </div>,
            ];
          })}
        />
      </section>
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
function Subscriptions({ signal = false }: { signal?: boolean }) {
  const [tab, setTab] = useState(signal ? "Signals" : "Plans");
  const { mode } = useSandbox();
  const labels = signal
    ? ["Signals", "Your history", "How it works"]
    : ["Plans", "Your history", "How it works"];
  return (
    <section className="ref-panel ref-full">
      <div
        className={signal ? "ref-summary-grid ref-inside" : "ref-top-metric"}
      >
        {signal ? (
          <>
            <div className="ref-summary-card">
              <span>
                Signal Balance <EyeOff size={14} />
              </span>
              <strong>{mode === "real" ? "$60,037.21" : "$0.00"}</strong>
              <button className="ref-quiet" disabled>
                ▱ &nbsp; Deposit
              </button>
            </div>
            <div className="ref-summary-card">
              <span>
                Signal strength <b className="positive ref-float">100%</b>
              </span>
              <div className="ref-signal-track">
                {Array.from({ length: 15 }, (_, i) => (
                  <i key={i} />
                ))}
              </div>
              <p>
                Your active signal is: <b>WAYXE Pro</b>
              </p>
            </div>
          </>
        ) : (
          <>
            <span>
              Subscription Balance <EyeOff size={14} />
            </span>
            <strong>$0</strong>
            <button className="ref-quiet" disabled>
              ▱ &nbsp; Deposit
            </button>
            <p>Your current subscription is: -</p>
          </>
        )}
      </div>
      <Tabs items={labels} value={tab} onChange={setTab} />
      <TabBody kind={tab}>
        <div className="ref-subheading">
          <strong>{signal ? "Signals" : "Plans"}</strong>
          <Action>
            <Plus size={15} /> Add {signal ? "signal" : "plan"}
          </Action>
        </div>
        <div className="ref-products">
          {signal
            ? signals.map(([name, price, strength]) => (
                <article className="ref-product" key={name}>
                  <header>
                    <strong>{name}</strong>
                    <button disabled>Edit</button>
                  </header>
                  <StatRows
                    rows={[
                      ["Signal price", price],
                      ["Signal strength", strength + " ▥▥▥"],
                    ]}
                  />
                  <label className="ref-amount-label">
                    Amount
                    <div>
                      <input type="number" defaultValue={currency(price)} />
                      <span>USD</span>
                    </div>
                  </label>
                  <div className="ref-balance-line">
                    <span>Current balance</span>
                    <span>{mode === "real" ? "$60,037.21" : "$0.00"}</span>
                  </div>
                  <button className="ref-submit" disabled>
                    Purchase
                  </button>
                </article>
              ))
            : plans.map(([name, min, max, duration, roi]) => (
                <article className="ref-product" key={name}>
                  <header>
                    <strong>{name}</strong>
                    <button disabled>Edit</button>
                  </header>
                  <StatRows
                    rows={[
                      ["Minimum", min],
                      ["Maximum", max],
                      ["Plan duration", duration],
                      ["ROI", roi],
                    ]}
                  />
                  <label className="ref-amount-label">
                    Amount
                    <div>
                      <input type="number" defaultValue={currency(min)} />
                      <span>USD</span>
                    </div>
                  </label>
                  <div className="ref-balance-line">
                    <span>Current balance</span>
                    <span>$0.00</span>
                  </div>
                  <button className="ref-submit" disabled>
                    Subscribe
                  </button>
                </article>
              ))}
        </div>
      </TabBody>
    </section>
  );
}
function Mining() {
  const [tab, setTab] = useState("Pools");
  return (
    <section className="ref-panel ref-full">
      <div className="ref-summary-grid ref-inside">
        <div className="ref-summary-card">
          <span>
            YOUR TOTAL MININGS <EyeOff size={14} />
          </span>
          <strong>$0.00</strong>
          <small>~0 TOTAL MININGS</small>
          <button className="ref-dark-button" disabled>
            <Calculator size={15} /> CALCULATE ROI
          </button>
        </div>
        <div className="ref-summary-card ref-mining-metrics">
          {[
            ["CYCLE", "DAILY"],
            ["TOTAL HASHRATE", "18,036,473 GH/s"],
            ["ACTIVE MININGS", "0"],
            ["CLOSED MININGS", "0"],
          ].map(([a, b]) => (
            <div key={a}>
              <span>{a}</span>
              <strong>{b}</strong>
            </div>
          ))}
        </div>
      </div>
      <Tabs
        items={["Pools", "Your history", "How it works"]}
        value={tab}
        onChange={setTab}
      />
      <TabBody kind={tab}>
        <div className="ref-subheading">
          <strong>Pools</strong>
          <Action>
            <Plus size={15} /> Add pool
          </Action>
        </div>
        <div className="ref-products">
          <article className="ref-product">
            <header>
              <span>
                <Icon symbol="BTC" /> BTC POOL
              </span>
              <button disabled>Edit</button>
            </header>
            <h3>BitMiner</h3>
            <p className="positive">100% ROI</p>
            <p>
              1 BTC <span className="ref-muted">(MINIMUM)</span>
            </p>
            <p>
              10 BTC <span className="ref-muted">(MAXIMUM)</span>
            </p>
            <button className="ref-submit" disabled>
              CHOOSE THIS POOL
            </button>
          </article>
        </div>
      </TabBody>
    </section>
  );
}
function Stake() {
  const [tab, setTab] = useState("Pools");
  return (
    <section className="ref-panel ref-full">
      <div className="ref-three-metrics">
        {["Total stakings", "Active stakings", "Closed stakings"].map((x) => (
          <div key={x}>
            <strong>$0</strong>
            <span>{x}</span>
            <small>0 Stakings</small>
          </div>
        ))}
      </div>
      <Tabs
        items={["Pools", "Your history", "How it works"]}
        value={tab}
        onChange={setTab}
      />
      <TabBody kind={tab}>
        <div className="ref-subheading">
          <strong>Pools</strong>
          <Action>
            <Plus size={15} /> Add pool
          </Action>
        </div>
        <div className="ref-products">
          {pools.map(([name, symbol, min, max]) => (
            <article className="ref-product" key={name}>
              <header>
                <span>
                  <Icon symbol={symbol} />
                  <b>
                    {name}
                    <small>{symbol}</small>
                  </b>
                </span>
                <button disabled>Edit</button>
              </header>
              <StatRows
                rows={[
                  ["Minimum", min],
                  ["Maximum", max],
                  ["Cycle", "Daily"],
                ]}
              />
              <button className="ref-blue ref-wide static-action" disabled>
                Stake
              </button>
            </article>
          ))}
        </div>
      </TabBody>
    </section>
  );
}
function Estate() {
  const [tab, setTab] = useState("Open"),
    [selected, setSelected] = useState<number | null>(null);
  const { mode } = useSandbox();
  return (
    <section className="ref-panel ref-full">
      <div className="ref-top-metric">
        <span>
          Total portfolio value <EyeOff size={14} />
        </span>
        <strong>{mode === "real" ? "$81,450" : "$0"}</strong>
        <button className="ref-quiet" disabled>
          ▱ &nbsp; Withdraw
        </button>
      </div>
      <Tabs
        items={["Open", "Closed", "Your investments", "How it works"]}
        value={tab}
        onChange={setTab}
      />
      {tab === "How it works" ? (
        <div className="ref-info">
          <h3>How it works</h3>
          <p>Explore projects and their details.</p>
        </div>
      ) : tab !== "Open" ? (
        <p className="ref-empty">No {tab.toLowerCase()} projects found.</p>
      ) : (
        <>
          <div className="ref-subheading">
            <strong>Open projects</strong>
          </div>
          <div className="ref-products">
            {projects.map((p, i) => (
              <article className="ref-project" key={p.name}>
                <div className="ref-project-image">
                  <img src={p.image} alt="" loading="lazy" />
                  <button disabled>Edit</button>
                </div>
                <div className="ref-project-body">
                  <strong>{p.name}</strong>
                  <p>{p.description}</p>
                  <div className="ref-project-stats">
                    {[
                      ["Minimum", p.min],
                      ["ROI", p.roi],
                      ["Strategy", p.strategy],
                    ].map(([a, b]) => (
                      <div key={a}>
                        <span>{a}</span>
                        <strong>{b}</strong>
                      </div>
                    ))}
                  </div>
                  <div className="ref-two-buttons">
                    <button onClick={() => setSelected(i)}>View project</button>
                    <button className="ref-blue static-action" disabled>
                      Invest now
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      {selected !== null && (
        <div className="ref-modal-backdrop" onClick={() => setSelected(null)}>
          <article
            className="ref-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Project details"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="ref-modal-close"
              onClick={() => setSelected(null)}
              aria-label="Close project"
            >
              ×
            </button>
            <img src={projects[selected].image} alt="" />
            <h2>{projects[selected].name}</h2>
            <p>{projects[selected].description}</p>
            <StatRows
              rows={[
                ["Minimum", projects[selected].min],
                ["ROI", projects[selected].roi],
                ["Strategy", projects[selected].strategy],
              ]}
            />
            <button className="ref-blue ref-wide" disabled>
              Invest now
            </button>
          </article>
        </div>
      )}
    </section>
  );
}
function CopyTrading() {
  const [tab, setTab] = useState("Top experts"),
    [search, setSearch] = useState(""),
    [selected, setSelected] = useState<number | null>(null);
  const visible = experts.filter(
    (e) =>
      (tab !== "Copying" || e.name === "John Vasquez") &&
      (e.name + " " + e.handle).toLowerCase().includes(search.toLowerCase()),
  );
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
          <h3>How it works</h3>
          <p>Explore experts and compare the illustrative stats shown here.</p>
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
              <Action>
                <Plus size={15} /> Add expert
              </Action>
            </div>
          </div>
          <div className="ref-products">
            {visible.map((e) => (
              <article className="ref-expert" key={e.name}>
                <header>
                  <img
                    src={e.image}
                    alt=""
                    onError={(event) => {
                      event.currentTarget.style.visibility = "hidden";
                    }}
                  />
                  <div>
                    <strong>
                      {e.name} <span className="ref-blue-tick">✿</span>
                    </strong>
                    <small>{e.handle}</small>
                    <p>
                      <Copy size={12} /> &nbsp; <b>{e.followers}</b>{" "}
                      <span className="ref-muted">Followers</span>
                    </p>
                  </div>
                  <button disabled>Edit</button>
                </header>
                <div className="ref-expert-stats">
                  {[
                    ["Win rate", e.win],
                    ["Profit share", e.share],
                    ["Wins", e.wins],
                    ["Losses", e.losses],
                    ["Trades", e.trades],
                    ["Min. startup", e.minimum],
                  ].map(([a, b]) => (
                    <div key={a}>
                      <span>{a}</span>
                      <strong
                        className={
                          a === "Win rate"
                            ? "positive"
                            : a === "Profit share"
                              ? "ref-blue-text"
                              : ""
                        }
                      >
                        {b}
                      </strong>
                    </div>
                  ))}
                </div>
                <div className="ref-two-buttons">
                  <button
                    onClick={() =>
                      setSelected(experts.findIndex((x) => x.name === e.name))
                    }
                  >
                    View
                  </button>
                  <button
                    disabled
                    className={
                      e.name === "John Vasquez"
                        ? "ref-red static-action"
                        : "ref-blue static-action"
                    }
                  >
                    {e.name === "John Vasquez" ? "CANCEL" : "Copy"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      {selected !== null && (
        <div className="ref-modal-backdrop" onClick={() => setSelected(null)}>
          <article
            className="ref-detail-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Expert details"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="ref-modal-close"
              aria-label="Close expert"
              onClick={() => setSelected(null)}
            >
              ×
            </button>
            <h2>{experts[selected].name}</h2>
            <p>
              {experts[selected].handle} · {experts[selected].followers}{" "}
              followers
            </p>
            <StatRows
              rows={[
                ["Win rate", experts[selected].win],
                ["Profit share", experts[selected].share],
                ["Wins", experts[selected].wins],
                ["Trades", experts[selected].trades],
                ["Min. startup", experts[selected].minimum],
              ]}
            />
            <button className="ref-blue ref-wide" disabled>
              Copy
            </button>
          </article>
        </div>
      )}
    </section>
  );
}
function Investing() {
  const [tab, setTab] = useState("Stocks");
  const { mode } = useSandbox();
  const data = rawTables.investing[0];
  return (
    <section className="ref-panel ref-full">
      <h2 className="ref-muted-title">Investing</h2>
      <Tabs items={["Stocks", "Real Estate"]} value={tab} onChange={setTab} />
      <div className="ref-top-metric">
        <span>
          Portfolio value <EyeOff size={14} />
        </span>
        <strong>
          {mode === "real"
            ? tab === "Stocks"
              ? "$289,759.617"
              : "$81,450"
            : "$0"}
        </strong>
      </div>
      <div className="ref-subheading">
        <strong>
          Positions{" "}
          <span className="ref-muted">
            {mode === "real" && tab === "Stocks" ? "5" : "0"}
          </span>
        </strong>
        <Action>Buy {tab === "Stocks" ? "stocks" : "real estate"}</Action>
      </div>
      <DataTable
        heads={data.head.slice(0, 4)}
        rows={
          mode === "real" && tab === "Stocks"
            ? data.rows.map((row) => row.slice(0, 4))
            : []
        }
        empty="No positions found"
      />
    </section>
  );
}
function ColdStorage() {
  const [tab, setTab] = useState("Assets");
  return (
    <section className="ref-panel ref-full">
      <h2 className="ref-muted-title">Cold Storage</h2>
      <Tabs items={["Assets", "How it works"]} value={tab} onChange={setTab} />
      {tab === "How it works" ? (
        <div className="ref-info">
          <p>Securely store your assets in cold storage.</p>
        </div>
      ) : (
        <>
          <div className="ref-top-metric">
            <span>
              Cold Storage Value <EyeOff size={14} />
            </span>
            <strong>$0</strong>
          </div>
          <div className="ref-subheading">
            <strong>Your assets</strong>
            <Action>Add asset</Action>
          </div>
          <DataTable
            heads={["Asset", "Current Price", "In Wallet", "Current Value"]}
            rows={[]}
            empty="No cold storage assets found"
          />
        </>
      )}
    </section>
  );
}
function Generic({ section }: { section: string }) {
  if (section === "cards")
    return (
      <section className="ref-panel ref-full">
        <h1>Cards</h1>
        <p className="ref-empty">No cards yet</p>
        <Action>Request a card</Action>
      </section>
    );
  if (section === "referrals")
    return (
      <section className="ref-panel ref-full">
        <h1>Referral program</h1>
        <p className="ref-info">
          Invite your friends to join the platform using your referral code on
          sign up. Referral figures are illustrative.
        </p>
        <div className="ref-three-metrics">
          <div>
            <span>Your referral balance</span>
            <strong>$0.00</strong>
          </div>
          <div>
            <span>Friends invited</span>
            <strong>0</strong>
          </div>
          <div>
            <span>Rewards claimed</span>
            <strong>$0.00</strong>
          </div>
        </div>
        <h3>Referrals</h3>
        <p className="ref-empty">No referrals yet.</p>
      </section>
    );
  if (section === "connect-wallet")
    return (
      <section className="ref-panel ref-full">
        <h1>Connect your wallet</h1>
        <p className="ref-info">
          Connect your wallet to enjoy advanced features.
        </p>
        <div className="ref-wallet-grid">
          {[
            "Aktionariat Wallet",
            "Binance",
            "Bitcoin Wallet",
            "Bitkeep Wallet",
            "Bitpay",
            "Blockchain",
            "Coinbase",
            "Coinbase One",
            "Crypto Wallet",
            "Exodus Wallet",
            "Gemini",
            "Imtoken",
            "Infinito Wallet",
            "Infinity Wallet",
            "Keyringpro Wallet",
            "Metamask",
            "Ownbit Wallet",
            "Phantom Wallet",
            "Pulse Wallet",
            "Rainbow",
            "Robinhood Wallet",
            "Safepal Wallet",
            "Sparkpoint Wallet",
            "Trust Wallet",
            "Uniswap",
            "Wallet io",
          ].map((x) => (
            <button key={x} disabled>
              ◉ &nbsp; {x}
            </button>
          ))}
        </div>
        <button className="ref-blue" disabled>
          Add new wallet
        </button>
      </section>
    );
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
