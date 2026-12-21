"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  Clock3,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Wallet,
  X,
  AlertCircle,
  TrendingUp,
} from "lucide-react";
import { getApi, postApi } from "../lib/api";
import Swal from "sweetalert2";
type Trade = {
  id: number;
  reference: string;
  user_id: number;
  customer_email?: string;
  account_mode?: "demo" | "real";
  asset_type: string;
  symbol: string;
  direction: string;
  wallet_currency: string;
  margin_amount: number | string;
  leverage: number | string;
  entry_price: number | string;
  expires_at: string;
  outcome?: string | null;
  assigned_pnl?: number | string | null;
  pnl_amount: number | string;
  settlement_amount: number | string;
  outcome_reason?: string | null;
  status: string;
  expires_at_unix?: number | string | null;
};
type Customer = {
  id: number;
  email: string;
};
const money = (amount: number | string, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const date = (value?: string) => {
  if (!value) return "—";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
};

const getExpiryMs = (trade: Trade): number | null => {
  // Prefer the Unix timestamp supplied by the PHP API.
  if (
    trade.expires_at_unix !== null &&
    trade.expires_at_unix !== undefined &&
    trade.expires_at_unix !== ""
  ) {
    const timestamp = Number(trade.expires_at_unix);

    if (Number.isFinite(timestamp) && timestamp > 0) {
      // Support both seconds and milliseconds.
      return timestamp < 1e12 ? timestamp * 1000 : timestamp;
    }
  }

  // Fallback for MySQL DATETIME: YYYY-MM-DD HH:mm:ss
  if (!trade.expires_at) return null;

  const value = trade.expires_at.trim();

  const mysqlDate = value.match(
    /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/,
  );

  if (mysqlDate) {
    const [, year, month, day, hour, minute, second] = mysqlDate;

    const parsed = new Date(
      Number(year),
      Number(month) - 1,
      Number(day),
      Number(hour),
      Number(minute),
      Number(second),
    ).getTime();

    return Number.isFinite(parsed) ? parsed : null;
  }

  const parsed = new Date(value).getTime();

  return Number.isFinite(parsed) ? parsed : null;
};

const formatCountdown = (trade: Trade, now: number) => {
  const expiry = getExpiryMs(trade);

  if (expiry === null) return "Invalid expiry";

  const remaining = Math.max(0, expiry - now);

  if (remaining <= 0) return "Awaiting settlement";

  const totalSeconds = Math.floor(remaining / 1000);

  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");

  if (days > 0) {
    return `${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }

  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
};

const tradingSymbols: Record<string, string[]> = {
  crypto: [
    "BTCUSD",
    "ETHUSD",
    "BNBUSD",
    "SOLUSD",
    "XRPUSD",
    "ADAUSD",
    "DOGEUSD",
    "LTCUSD",
    "TRXUSD",
    "AVAXUSD",
  ],
  forex: [
    "EURUSD",
    "GBPUSD",
    "USDJPY",
    "USDCHF",
    "AUDUSD",
    "USDCAD",
    "NZDUSD",
    "EURGBP",
    "EURJPY",
    "GBPJPY",
  ],
  stocks: [
    "AAPL",
    "TSLA",
    "MSFT",
    "NVDA",
    "AMZN",
    "GOOGL",
    "META",
    "NFLX",
    "AMD",
    "BABA",
  ],
};

type AdminTradeManagerProps = {
  userId?: number;
};

export default function AdminTradeManager({ userId }: AdminTradeManagerProps) {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [accountMode, setAccountMode] = useState<"all" | "demo" | "real">(
    "all",
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState("");

  const [assetType, setAssetType] = useState("crypto");
  const [symbol, setSymbol] = useState("BTCUSD");
  const [direction, setDirection] = useState("buy");
  const [currency, setCurrency] = useState("USD");
  const [margin, setMargin] = useState("100");
  const [leverage, setLeverage] = useState("5");
  const [entryPrice, setEntryPrice] = useState("95000");
  const [duration, setDuration] = useState("300");

  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);
  const [pnl, setPnl] = useState("0");
  const [reason, setReason] = useState("");
  useEffect(() => {
    const loadCustomers = async () => {
      setCustomersLoading(true);

      try {
        const response = await getApi<any>("admin_trade_customers");

        const rows =
          response?.users ?? response?.data?.users ?? response?.data ?? [];

        if (Array.isArray(rows)) {
          setCustomers(rows);
        }
      } catch (err) {
        console.error("Unable to load trade customers:", err);
      } finally {
        setCustomersLoading(false);
      }
    };

    loadCustomers();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const loadTrades = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getApi<any>("admin_trades", {
        status,
        mode: accountMode,
      });
      const rows =
        response?.trades ?? response?.data?.trades ?? response?.data ?? [];

      if (!Array.isArray(rows)) {
        throw new Error("Invalid trade records returned by the server.");
      }

      setTrades(rows);
    } catch (err: any) {
      setError(err?.message || "Unable to load trade records.");
    } finally {
      setLoading(false);
    }
  }, [status, accountMode]);

  useEffect(() => {
    loadTrades();
  }, [loadTrades]);

  const createTrade = async () => {
    setError("");
    setMessage("");

    if (!Number(selectedCustomerId) || Number(selectedCustomerId) <= 0) {
      setError("Enter a valid customer user ID.");
      return;
    }

    if (!Number(margin) || Number(margin) <= 0) {
      setError("Enter a valid trade margin.");
      return;
    }

    if (!Number(entryPrice) || Number(entryPrice) <= 0) {
      setError("Enter a valid simulated entry price.");
      return;
    }

    setSaving(true);

    try {
      await postApi("admin_open_trade", {
        user_id: Number(selectedCustomerId),
        asset_type: assetType,
        symbol,
        direction,
        wallet_currency: currency,
        margin_amount: Number(margin),
        leverage: Number(leverage),
        entry_price: Number(entryPrice),
        duration_seconds: Number(duration),
      });

      setMessage("Demo trade opened successfully for the customer.");
      await loadTrades();
    } catch (err: any) {
      setError(err?.message || "Unable to create trade.");
    } finally {
      setSaving(false);
    }
  };

  const assignOutcome = async () => {
    if (!selectedTrade) return;

    if (reason.trim().length < 3) {
      await Swal.fire({
        icon: "warning",
        title: "Reason required",
        text: "Please enter at least 3 characters explaining this result.",
        background: "#101c2e",
        color: "#fff",
        confirmButtonColor: "#2563eb",
      });
      return;
    }

    const amount = Number(pnl);

    if (!Number.isFinite(amount)) {
      await Swal.fire({
        icon: "warning",
        title: "Invalid amount",
        text: "Enter a valid profit or loss amount.",
        background: "#101c2e",
        color: "#fff",
        confirmButtonColor: "#2563eb",
      });
      return;
    }

    const confirmation = await Swal.fire({
      icon: "question",
      title: "Confirm trade result",
      html: `
      <div style="text-align:left;font-size:14px;line-height:1.8">
        <p><b>Trade:</b> ${selectedTrade.reference}</p>
        <p><b>Customer:</b> #${selectedTrade.user_id}</p>
        <p><b>Assigned P/L:</b> ${money(amount, selectedTrade.wallet_currency)}</p>
        <p><b>Reason:</b> ${reason.trim()}</p>
      </div>
      <p style="font-size:12px;color:#94a3b8;margin-top:12px">
        The result will be saved for settlement by the backend.
      </p>
    `,
      showCancelButton: true,
      confirmButtonText: "Confirm result",
      cancelButtonText: "Go back",
      confirmButtonColor: "#2563eb",
      background: "#101c2e",
      color: "#fff",
    });

    if (!confirmation.isConfirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await postApi<{ message?: string }>(
        "admin_set_trade_outcome",
        {
          trade_id: selectedTrade.id,
          pnl_amount: amount,
          reason: reason.trim(),
        },
      );

      setSelectedTrade(null);
      setPnl("0");
      setReason("");

      await loadTrades();

      await Swal.fire({
        icon: "success",
        title: "Result saved",
        text:
          response?.message || "The trade result was successfully assigned.",
        background: "#101c2e",
        color: "#fff",
        confirmButtonColor: "#2563eb",
      });
    } catch (err: any) {
      await Swal.fire({
        icon: "error",
        title: "Unable to assign result",
        text: err?.message || "The server could not save the trade result.",
        background: "#101c2e",
        color: "#fff",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setSaving(false);
    }
  };

  const cancelTrade = async (trade: Trade) => {
    const result = await Swal.fire({
      title: "Cancel this trade?",
      html: `
      <div style="text-align:left;font-size:14px;line-height:1.8">
        <p><b>Reference:</b> ${trade.reference}</p>
        <p><b>Customer:</b> #${trade.user_id}</p>
        <p><b>Symbol:</b> ${trade.symbol}</p>
        <p><b>Margin:</b> ${money(trade.margin_amount, trade.wallet_currency)}</p>
      </div>
      <p style="font-size:12px;color:#fbbf24;margin-top:12px">
        The demo margin will be returned according to the backend cancellation rules.
      </p>
    `,
      input: "textarea",
      inputLabel: "Reason for cancellation",
      inputPlaceholder: "Enter the reason for cancelling this trade...",
      inputAttributes: {
        "aria-label": "Cancellation reason",
      },
      inputValidator: (value) => {
        if (!value || value.trim().length < 3) {
          return "Please enter a reason of at least 3 characters.";
        }
        return null;
      },
      showCancelButton: true,
      confirmButtonText: "Yes, cancel trade",
      cancelButtonText: "Keep trade",
      confirmButtonColor: "#dc2626",
      background: "#101c2e",
      color: "#fff",
    });

    if (!result.isConfirmed || !result.value) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await postApi<{ message?: string }>(
        "admin_cancel_trade",
        {
          trade_id: trade.id,
          reason: result.value.trim(),
        },
      );

      await loadTrades();

      await Swal.fire({
        icon: "success",
        title: "Trade cancelled",
        text: response.message || "The trade was successfully cancelled.",
        background: "#101c2e",
        color: "#fff",
        confirmButtonColor: "#2563eb",
      });
    } catch (err: any) {
      await Swal.fire({
        icon: "error",
        title: "Cancellation failed",
        text: err?.message || "Unable to cancel this trade.",
        background: "#101c2e",
        color: "#fff",
        confirmButtonColor: "#dc2626",
      });
    } finally {
      setSaving(false);
    }
  };

  const openOutcomeEditor = (trade: Trade) => {
    console.log("Opening outcome editor:", trade);

    setSelectedTrade({ ...trade });
    setPnl(String(trade.assigned_pnl ?? 0));
    setReason(trade.outcome_reason ?? "");
    setError("");
    setMessage("");
  };

  const openCount = trades.filter((t) => t.status === "open").length;
  const closedCount = trades.filter((t) => t.status === "closed").length;
  const cancelledCount = trades.filter((t) => t.status === "cancelled").length;

  const field =
    "mt-2 w-full rounded-xl border border-slate-700/80 bg-[#0a1424] px-3.5 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15";

  const label = "block text-xs font-semibold tracking-wide text-slate-400";

  const panel =
    "rounded-2xl border border-slate-800/90 bg-[#101c2e] shadow-[0_12px_40px_rgba(0,0,0,0.14)]";

  const button =
    "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <section className="ref-full space-y-6 text-slate-100">
      {/* HEADER */}
      <div className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-[#132b4b] via-[#101e33] to-[#101827] p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-blue-500/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 right-1/4 h-32 w-32 rounded-full bg-cyan-400/5 blur-2xl" />

        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-300">
              <Activity size={15} />
              Falcon Trading Operations
            </div>

            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Trade Management
            </h2>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-400">
              Monitor customer demo positions, create simulated trades and
              manage trade outcomes from one control centre.
            </p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3">
            <ShieldCheck size={19} className="text-amber-300" />
            <div>
              <p className="text-xs font-bold tracking-wider text-sky-300">
                {accountMode === "all"
                  ? "ALL TRADING ACCOUNTS"
                  : accountMode === "real"
                    ? "REAL TRADING ACCOUNTS"
                    : "DEMO TRADING ACCOUNTS"}
              </p>

              <p className="mt-0.5 text-[11px] text-slate-400">
                {accountMode === "all"
                  ? "Monitor real and demo customer trades"
                  : accountMode === "real"
                    ? "Monitor customer real-account trades"
                    : "Monitor customer demo-account trades"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ALERTS */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/25 bg-red-500/10 p-4 text-sm text-red-300">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {message && (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-300">
          <CheckCircle2 size={19} className="mt-0.5 shrink-0" />
          <p>{message}</p>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: "Total trades",
            value: trades.length,
            icon: BarChart3,
            color: "text-blue-400",
            bg: "bg-blue-500/10",
          },
          {
            title: "Open positions",
            value: openCount,
            icon: TrendingUp,
            color: "text-emerald-400",
            bg: "bg-emerald-500/10",
          },
          {
            title: "Closed trades",
            value: closedCount,
            icon: CheckCircle2,
            color: "text-cyan-400",
            bg: "bg-cyan-500/10",
          },
          {
            title: "Cancelled",
            value: cancelledCount,
            icon: X,
            color: "text-rose-400",
            bg: "bg-rose-500/10",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.title}
              className={`${panel} group p-5 transition hover:border-slate-700`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{item.title}</p>
                <div className={`rounded-xl p-2.5 ${item.bg}`}>
                  <Icon size={19} className={item.color} />
                </div>
              </div>
              <p className="mt-4 text-3xl font-bold tracking-tight">
                {item.value}
              </p>
              <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full w-2/5 rounded-full bg-blue-500/70" />
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE TRADE */}
      <div className={`${panel} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-500/10 p-3">
              <TrendingUp size={21} className="text-blue-400" />
            </div>
            <div>
              <h3 className="font-bold text-lg">Open Customer Trade</h3>
              <p className="mt-1 text-xs text-slate-500">
                Create a simulated position using the customer's demo wallet.
              </p>
            </div>
          </div>

          <span className="rounded-lg border border-blue-500/20 bg-blue-500/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-300">
            Admin action
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3">
          <label className={label}>
            Select customer
            <select
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              className={field}
              disabled={customersLoading}
            >
              <option value="">
                {customersLoading
                  ? "Loading customers..."
                  : "Select a customer"}
              </option>

              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.email} (ID: {customer.id})
                </option>
              ))}
            </select>
          </label>

          <label className={label}>
            Asset category
            <select
              value={assetType}
              onChange={(e) => {
                setAssetType(e.target.value);
                setSymbol(
                  e.target.value === "crypto"
                    ? "BTCUSD"
                    : e.target.value === "forex"
                      ? "EURUSD"
                      : "AAPL",
                );
              }}
              className={field}
            >
              <option value="crypto">Cryptocurrency</option>
              <option value="stocks">Stocks</option>
              <option value="forex">Forex</option>
            </select>
          </label>

          <label className={label}>
            Trading symbol
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className={field}
            >
              {(tradingSymbols[assetType] || []).map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className={label}>
            Trade direction
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              className={field}
            >
              <option value="buy">Buy / Long</option>
              <option value="sell">Sell / Short</option>
            </select>
          </label>

          <label className={label}>
            Demo wallet currency
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className={field}
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="NGN">NGN</option>
            </select>
          </label>

          <label className={label}>
            Trade margin
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={margin}
              onChange={(e) => setMargin(e.target.value)}
              className={field}
            />
          </label>

          <label className={label}>
            Leverage
            <select
              value={leverage}
              onChange={(e) => setLeverage(e.target.value)}
              className={field}
            >
              {[1, 2, 5, 10, 20, 50, 100].map((v) => (
                <option key={v} value={v}>
                  {v}x
                </option>
              ))}
            </select>
          </label>

          <label className={label}>
            Simulated entry price
            <input
              type="number"
              min="0.00000001"
              step="any"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value)}
              className={field}
            />
          </label>

          <label className={label}>
            Trade duration
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className={field}
            >
              <option value="60">1 minute</option>
              <option value="300">5 minutes</option>
              <option value="900">15 minutes</option>
              <option value="1800">30 minutes</option>
              <option value="3600">1 hour</option>
              <option value="14400">4 hours</option>
              <option value="86400">24 hours</option>
            </select>
          </label>
        </div>

        <div className="border-t border-slate-800 px-5 py-4 sm:px-6">
          <button
            type="button"
            disabled={saving}
            onClick={createTrade}
            className={`${button} bg-blue-600 text-white shadow-lg shadow-blue-900/20 hover:bg-blue-500`}
          >
            {saving ? (
              <RefreshCw size={16} className="animate-spin" />
            ) : (
              <TrendingUp size={16} />
            )}
            {saving ? "Processing trade..." : "Open Customer Demo Trade"}
          </button>
        </div>
      </div>

      {/* OUTCOME EDITOR */}

      {selectedTrade && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!saving) setSelectedTrade(null);
          }}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-700 bg-[#101c2e] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Assign Profit / Loss
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Trade: {selectedTrade.reference}
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setSelectedTrade(null)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mb-5 rounded-xl border border-slate-700 bg-slate-900/60 p-4">
              <div className="flex justify-between text-sm">
                <span className="text-slate-400">Customer</span>
                <span className="text-white">
                  {selectedTrade.customer_email ||
                    `User #${selectedTrade.user_id}`}
                </span>
              </div>
              <div className="mt-3 flex justify-between text-sm">
                <span className="text-slate-400">Trade</span>
                <span className="font-semibold text-white">
                  {selectedTrade.symbol} /{" "}
                  {selectedTrade.direction.toUpperCase()}
                </span>
              </div>
              <div className="mt-3 flex justify-between text-sm">
                <span className="text-slate-400">Margin</span>
                <span className="text-white">
                  {money(
                    selectedTrade.margin_amount,
                    selectedTrade.wallet_currency,
                  )}
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Profit / Loss Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={pnl}
                  onChange={(e) => setPnl(e.target.value)}
                  placeholder="Enter positive profit or negative loss"
                  disabled={saving}
                  className="w-full rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-blue-500"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Positive = Profit, negative = Loss, zero = Breakeven.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-300">
                  Reason for assigned result
                </label>
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Enter the reason for this simulated result..."
                  rows={4}
                  disabled={saving}
                  className="w-full resize-none rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-blue-500"
                />
              </div>

              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  {error}
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setSelectedTrade(null)}
                  className="flex-1 rounded-xl border border-slate-700 px-4 py-3 font-semibold text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={assignOutcome}
                  className="flex-1 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Result"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TRADE RECORDS */}
      <div className={`${panel} overflow-hidden`}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-cyan-500/10 p-3">
              <BarChart3 size={21} className="text-cyan-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Trade Records</h3>
              <p className="mt-1 text-xs text-slate-500">
                Customer positions and settlement history
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={accountMode}
              onChange={(e) =>
                setAccountMode(e.target.value as "all" | "demo" | "real")
              }
              className="rounded-xl border border-slate-700 bg-[#0a1424] px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-blue-500"
            >
              <option value="all">All accounts</option>
              <option value="demo">Demo accounts</option>
              <option value="real">Real accounts</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-xl border border-slate-700 bg-[#0a1424] px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-blue-500"
            >
              <option value="all">All trades</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <button
              type="button"
              disabled={loading}
              onClick={loadTrades}
              className={`${button} border border-slate-700 bg-slate-800/70 text-slate-300 hover:bg-slate-700`}
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 py-14">
            <RefreshCw size={23} className="animate-spin text-blue-400" />
            <p className="text-sm text-slate-500">Loading trade records...</p>
          </div>
        ) : trades.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-14 text-center">
            <div className="rounded-2xl bg-slate-800/70 p-4">
              <Activity size={27} className="text-slate-500" />
            </div>
            <p className="mt-4 font-semibold text-slate-300">No trades found</p>
            <p className="mt-1 text-sm text-slate-500">
              Trade records matching this filter will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {trades.map((trade) => {
              const tradeMode = String(trade.account_mode ?? "").toLowerCase();

              const isDemoTrade = tradeMode === "demo";
              const isRealTrade = tradeMode === "real";
              const isBuy = trade.direction.toLowerCase() === "buy";
              const isOpen = trade.status === "open";
              const isClosed = trade.status === "closed";

              const expiryMs = getExpiryMs(trade);

              return (
                <div
                  key={trade.id}
                  className="p-5 transition hover:bg-slate-800/20 sm:px-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div
                        className={`rounded-xl p-3 ${
                          isBuy
                            ? "bg-emerald-500/10 text-emerald-400"
                            : "bg-rose-500/10 text-rose-400"
                        }`}
                      >
                        {isBuy ? (
                          <ArrowUpRight size={21} />
                        ) : (
                          <ArrowDownRight size={21} />
                        )}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-base">
                            {trade.symbol}
                          </h4>
                          <span
                            className={`rounded-md px-2 py-1 text-[10px] font-bold uppercase ${
                              isBuy
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-rose-500/10 text-rose-400"
                            }`}
                          >
                            {trade.direction}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-500">
                          {trade.reference} · Customer #{trade.user_id}
                        </p>

                        {trade.customer_email && (
                          <p className="mt-1 text-xs text-slate-500">
                            {trade.customer_email}
                          </p>
                        )}

                        <span
                          className={`mt-2 inline-flex rounded-md border px-2 py-1 text-[10px] font-bold uppercase ${
                            isRealTrade
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                              : "border-amber-500/30 bg-amber-500/10 text-amber-300"
                          }`}
                        >
                          {isRealTrade ? "Real account" : "Demo account"}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider ${
                        isOpen
                          ? "border-blue-500/20 bg-blue-500/10 text-blue-300"
                          : isClosed
                            ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                            : "border-rose-500/20 bg-rose-500/10 text-rose-300"
                      }`}
                    >
                      {trade.status}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-4 rounded-xl border border-slate-800 bg-[#0b1627]/70 p-4 sm:grid-cols-3 lg:grid-cols-5">
                    <div>
                      <p className="text-[11px] text-slate-500">Margin</p>
                      <p className="mt-1 font-semibold text-sm">
                        {money(trade.margin_amount, trade.wallet_currency)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-slate-500">Leverage</p>
                      <p className="mt-1 font-semibold text-sm">
                        {trade.leverage}x
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-slate-500">Assigned P/L</p>
                      <p className="mt-1 font-semibold text-sm">
                        {trade.assigned_pnl === null ||
                        trade.assigned_pnl === undefined
                          ? "Not assigned"
                          : money(trade.assigned_pnl, trade.wallet_currency)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-slate-500">Expiry time</p>
                      <p className="mt-1 font-semibold text-xs text-slate-300">
                        {date(trade.expires_at)}
                      </p>
                    </div>

                    <div>
                      <p className="text-[11px] text-slate-500">
                        Time remaining
                      </p>

                      <p
                        className={`mt-1 flex items-center gap-2 font-bold text-sm ${
                          expiryMs !== null && expiryMs <= now
                            ? "text-amber-400"
                            : "text-emerald-400"
                        }`}
                      >
                        <Clock3 size={14} />

                        {isOpen ? formatCountdown(trade, now) : "Completed"}
                      </p>
                    </div>
                  </div>

                  {trade.outcome_reason && (
                    <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/40 px-3 py-2.5">
                      <p className="text-xs text-slate-400">
                        <span className="font-semibold text-slate-300">
                          Admin reason:
                        </span>{" "}
                        {trade.outcome_reason}
                      </p>
                    </div>
                  )}

                  {isClosed && (
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span>
                        Final result:{" "}
                        <strong className="text-slate-200">
                          {trade.outcome || "Settled"}
                        </strong>
                      </span>
                      <span className="text-slate-700">•</span>
                      <span>
                        Settlement:{" "}
                        <strong className="text-emerald-400">
                          {money(
                            trade.settlement_amount,
                            trade.wallet_currency,
                          )}
                        </strong>
                      </span>
                    </div>
                  )}

                  {isOpen && (isDemoTrade || isRealTrade) && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => openOutcomeEditor(trade)}
                        className={`${button} bg-blue-600 text-white hover:bg-blue-500`}
                      >
                        <SlidersHorizontal size={15} />
                        Assign Profit / Loss
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => cancelTrade(trade)}
                        className={`${button} border border-rose-500/30 bg-rose-500/5 text-rose-400 hover:bg-rose-500/15`}
                      >
                        <X size={15} />
                        Cancel Trade
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-[#0b1627]/60 px-5 py-3 text-xs text-slate-500 sm:px-6">
          <span>
            Showing {trades.length} trade{trades.length === 1 ? "" : "s"}
          </span>
          <span className="flex items-center gap-1.5">
            <Wallet size={13} />
            {accountMode === "all"
              ? "All account records"
              : accountMode === "real"
                ? "Real account records"
                : "Demo account records"}
          </span>
        </div>
      </div>
    </section>
  );
}
