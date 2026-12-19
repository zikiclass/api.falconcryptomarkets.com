"use client";

import { useCallback, useEffect, useState } from "react";
import { getApi, postApi } from "../lib/api";

type Trade = {
  id: number;
  reference: string;
  user_id: number;
  customer_email?: string;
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
};

const formatMoney = (amount: number | string, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

export default function AdminTradeManager() {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [userId, setUserId] = useState("");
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

  const loadTrades = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getApi<any>("admin_trades", { status });

      const rows =
        response?.trades ?? response?.data?.trades ?? response?.data ?? [];

      setTrades(Array.isArray(rows) ? rows : []);
    } catch (err: any) {
      setError(err?.message || "Unable to load trade records.");
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    loadTrades();
  }, [loadTrades]);

  const createTrade = async () => {
    setError("");
    setMessage("");

    if (!Number(userId) || Number(userId) <= 0) {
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
        user_id: Number(userId),
        asset_type: assetType,
        symbol,
        direction,
        wallet_currency: currency,
        margin_amount: Number(margin),
        leverage: Number(leverage),
        entry_price: Number(entryPrice),
        duration_seconds: Number(duration),
      });

      setMessage("Trade opened successfully for the customer.");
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
      setError("Enter a reason for assigning this trade result.");
      return;
    }

    const amount = Number(pnl);

    if (!Number.isFinite(amount)) {
      setError("Enter a valid profit or loss amount.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await postApi("admin_set_trade_outcome", {
        trade_id: selectedTrade.id,
        pnl_amount: amount,
        reason: reason.trim(),
      });

      setMessage("Trade result assigned. Settlement will occur at expiry.");
      setSelectedTrade(null);
      setPnl("0");
      setReason("");
      await loadTrades();
    } catch (err: any) {
      setError(err?.message || "Unable to assign trade result.");
    } finally {
      setSaving(false);
    }
  };

  const cancelTrade = async (trade: Trade) => {
    const confirmed = window.confirm(
      `Cancel ${trade.reference}? The reserved demo margin will be returned to the customer's demo wallet.`,
    );

    if (!confirmed) return;

    const cancellationReason = window.prompt(
      "Enter the reason for cancelling this trade:",
    );

    if (!cancellationReason?.trim()) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await postApi("admin_cancel_trade", {
        trade_id: trade.id,
        reason: cancellationReason.trim(),
      });

      setMessage("Trade cancelled and demo margin returned.");
      await loadTrades();
    } catch (err: any) {
      setError(err?.message || "Unable to cancel trade.");
    } finally {
      setSaving(false);
    }
  };

  const openOutcomeEditor = (trade: Trade) => {
    setSelectedTrade(trade);
    setPnl(String(trade.assigned_pnl ?? 0));
    setReason(trade.outcome_reason ?? "");
    setError("");
  };

  const openCount = trades.filter((t) => t.status === "open").length;

  return (
    <section className="ref-panel ref-full space-y-5">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <div>
          <h2 className="text-xl font-bold">Trade Management</h2>
          <p className="text-sm text-gray-500">
            Manage admin-controlled demo trades and simulated outcomes.
          </p>
        </div>

        <span className="rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-bold">
          DEMO ONLY
        </span>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 text-red-700 p-3 text-sm">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg bg-green-50 text-green-700 p-3 text-sm">
          {message}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Total trades loaded</p>
          <p className="text-2xl font-bold">{trades.length}</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Open trades</p>
          <p className="text-2xl font-bold">{openCount}</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Closed trades</p>
          <p className="text-2xl font-bold">
            {trades.filter((t) => t.status === "closed").length}
          </p>
        </div>
      </div>

      {/* CREATE TRADE */}
      <div className="rounded-xl border p-4">
        <h3 className="font-bold text-lg mb-1">Open Trade for Customer</h3>
        <p className="text-xs text-gray-500 mb-4">
          The customer must have sufficient funds in the selected demo wallet.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <label className="text-sm">
            Customer user ID
            <input
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              type="number"
              min="1"
              className="mt-1 w-full rounded-lg border p-3 bg-transparent"
              placeholder="Customer ID"
            />
          </label>

          <label className="text-sm">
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
              className="mt-1 w-full rounded-lg border p-3 bg-transparent"
            >
              <option value="crypto">Crypto</option>
              <option value="stocks">Stocks</option>
              <option value="forex">Forex</option>
            </select>
          </label>

          <label className="text-sm">
            Symbol
            <input
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              className="mt-1 w-full rounded-lg border p-3 bg-transparent"
            />
          </label>

          <label className="text-sm">
            Direction
            <select
              value={direction}
              onChange={(e) => setDirection(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 bg-transparent"
            >
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
            </select>
          </label>

          <label className="text-sm">
            Demo currency
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 bg-transparent"
            >
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
              <option value="GBP">GBP</option>
              <option value="NGN">NGN</option>
            </select>
          </label>

          <label className="text-sm">
            Margin amount
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={margin}
              onChange={(e) => setMargin(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 bg-transparent"
            />
          </label>

          <label className="text-sm">
            Leverage
            <select
              value={leverage}
              onChange={(e) => setLeverage(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 bg-transparent"
            >
              {[1, 2, 5, 10, 20, 50, 100].map((v) => (
                <option key={v} value={v}>
                  {v}x
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm">
            Simulated entry price
            <input
              type="number"
              min="0.00000001"
              step="any"
              value={entryPrice}
              onChange={(e) => setEntryPrice(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 bg-transparent"
            />
          </label>

          <label className="text-sm">
            Duration
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="mt-1 w-full rounded-lg border p-3 bg-transparent"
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

        <button
          type="button"
          disabled={saving}
          onClick={createTrade}
          className="mt-5 rounded-lg bg-blue-600 text-white px-5 py-3 font-semibold disabled:opacity-50"
        >
          {saving ? "Processing..." : "Open Customer Demo Trade"}
        </button>
      </div>

      {/* OUTCOME EDITOR */}
      {selectedTrade && (
        <div className="rounded-xl border border-blue-300 p-4">
          <div className="flex justify-between items-center gap-3">
            <div>
              <h3 className="font-bold">Assign Simulated Result</h3>
              <p className="text-xs text-gray-500">
                {selectedTrade.reference} · Customer #{selectedTrade.user_id}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setSelectedTrade(null)}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              Cancel
            </button>
          </div>

          <p className="text-sm text-gray-500 mt-3">
            Use a positive amount for profit, a negative amount for loss, or
            zero for breakeven. The result will not settle until expiry.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
            <label className="text-sm">
              Simulated P/L ({selectedTrade.wallet_currency})
              <input
                type="number"
                step="0.01"
                value={pnl}
                onChange={(e) => setPnl(e.target.value)}
                className="mt-1 w-full rounded-lg border p-3 bg-transparent"
              />
            </label>

            <label className="text-sm">
              Admin reason
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 w-full rounded-lg border p-3 bg-transparent"
                placeholder="Reason for assigned result"
              />
            </label>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={assignOutcome}
            className="mt-4 rounded-lg bg-blue-600 text-white px-5 py-3 font-semibold disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Simulated Result"}
          </button>
        </div>
      )}

      {/* TRADE LIST */}
      <div className="rounded-xl border p-4">
        <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
          <h3 className="font-bold text-lg">Trade Records</h3>

          <div className="flex gap-2">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-lg border p-2 bg-transparent text-sm"
            >
              <option value="all">All trades</option>
              <option value="open">Open</option>
              <option value="closed">Closed</option>
              <option value="cancelled">Cancelled</option>
            </select>

            <button
              type="button"
              onClick={loadTrades}
              className="rounded-lg border px-3 py-2 text-sm"
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-gray-500">
            Loading trades...
          </p>
        ) : trades.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No trades found.
          </p>
        ) : (
          <div className="space-y-3">
            {trades.map((trade) => (
              <div key={trade.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap justify-between gap-3">
                  <div>
                    <p className="font-bold">
                      {trade.symbol} · {trade.direction.toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-500">
                      {trade.reference} · Customer #{trade.user_id}
                      {trade.customer_email ? ` · ${trade.customer_email}` : ""}
                    </p>
                  </div>

                  <span className="text-xs rounded-full bg-gray-100 px-3 py-1 h-fit">
                    {trade.status.toUpperCase()}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-sm">
                  <div>
                    <p className="text-xs text-gray-500">Margin</p>
                    <strong>
                      {formatMoney(trade.margin_amount, trade.wallet_currency)}
                    </strong>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Leverage</p>
                    <strong>{trade.leverage}x</strong>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Assigned P/L</p>
                    <strong>
                      {trade.assigned_pnl === null ||
                      trade.assigned_pnl === undefined
                        ? "Not assigned"
                        : formatMoney(
                            trade.assigned_pnl,
                            trade.wallet_currency,
                          )}
                    </strong>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Expiry</p>
                    <strong>
                      {new Date(trade.expires_at).toLocaleString()}
                    </strong>
                  </div>
                </div>

                {trade.outcome_reason && (
                  <p className="text-xs text-gray-500 mt-3">
                    Admin reason: {trade.outcome_reason}
                  </p>
                )}

                {trade.status === "open" && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    <button
                      type="button"
                      onClick={() => openOutcomeEditor(trade)}
                      className="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-semibold"
                    >
                      Assign Profit / Loss
                    </button>

                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => cancelTrade(trade)}
                      className="rounded-lg border border-red-300 text-red-600 px-4 py-2 text-sm"
                    >
                      Cancel Trade
                    </button>
                  </div>
                )}

                {trade.status === "closed" && (
                  <p className="text-sm mt-3">
                    Final result: <strong>{trade.outcome}</strong> · Settlement:{" "}
                    <strong>
                      {formatMoney(
                        trade.settlement_amount,
                        trade.wallet_currency,
                      )}
                    </strong>
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
