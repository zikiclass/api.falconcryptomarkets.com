"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useSandbox } from "./SandboxContext";
import { getApi } from "../lib/api";

type Trade = {
  id: number;
  reference: string;
  asset_type: string;
  symbol: string;
  direction: "buy" | "sell";
  wallet_currency: string;
  margin_amount: number | string;
  leverage: number | string;
  entry_price: number | string;
  current_price: number | string;
  exit_price?: number | string | null;
  opened_at: string;
  expires_at: string;
  closed_at?: string | null;
  result?: string | null;
  outcome?: string | null;
  pnl_amount: number | string;
  settlement_amount: number | string;
  account_mode?: "real" | "demo";
  status: "open" | "closing" | "closed" | "cancelled";
};

const money = (value: number | string, currency = "USD") => {
  const amount = Number(value || 0);

  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
};

function getTradeRows(response: any): Trade[] {
  const candidates = [
    response?.trades,
    response?.data?.trades,
    response?.data?.data,
    response?.data,
    response,
  ];

  const rows = candidates.find(Array.isArray);

  if (!rows) {
    console.error("Unexpected my_trades response:", response);

    throw new Error(
      response?.message ||
        response?.error ||
        "The server did not return a valid trades list.",
    );
  }

  return rows;
}

function getRemainingTime(expiresAt: string, now: number) {
  if (!expiresAt) return "Time unavailable";

  const expiry = new Date(
    expiresAt.includes("T") ? expiresAt : expiresAt.replace(" ", "T"),
  ).getTime();

  if (Number.isNaN(expiry)) return "Time unavailable";

  const seconds = Math.max(0, Math.floor((expiry - now) / 1000));

  if (seconds === 0) return "Closing...";

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  const pad = (n: number) => String(n).padStart(2, "0");

  return days > 0
    ? `${days}d ${pad(hours)}:${pad(minutes)}:${pad(secs)}`
    : `${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
}
export default function TradesTable({
  balanceVisible = true,
}: {
  balanceVisible?: boolean;
}) {
  const { mode } = useSandbox();
  const [now, setNow] = useState(Date.now());
  const [trades, setTrades] = useState<Trade[]>([]);
  const [tab, setTab] = useState<"open" | "closed">("open");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadTrades = useCallback(
    async (quiet = false) => {
      if (!quiet) setRefreshing(true);

      try {
        const response = await getApi<any>("my_trades", {
          mode: String(mode),
        });

        const rows = getTradeRows(response);

        setTrades(rows);
        setError("");
      } catch (err: any) {
        console.error("My trades loading error:", err);

        setError(
          err?.message || "Unable to load your trades. Please try again.",
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [mode],
  );
  useEffect(() => {
    const clock = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => window.clearInterval(clock);
  }, []);
  useEffect(() => {
    setLoading(true);
    loadTrades();

    const interval = window.setInterval(() => {
      loadTrades(true);
    }, 10000);

    const refresh = () => loadTrades(true);

    window.addEventListener("wallet:refresh", refresh);
    window.addEventListener("trade:refresh", refresh);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("wallet:refresh", refresh);
      window.removeEventListener("trade:refresh", refresh);
    };
  }, [loadTrades]);

  const openTrades = useMemo(
    () =>
      trades.filter(
        (trade) => trade.status === "open" || trade.status === "closing",
      ),
    [trades],
  );

  const closedTrades = useMemo(
    () =>
      trades.filter(
        (trade) => trade.status === "closed" || trade.status === "cancelled",
      ),
    [trades],
  );

  const displayedTrades = tab === "open" ? openTrades : closedTrades;

  return (
    <section className="ref-panel trades-reference">
      <div className="trade-filter-row">
        <strong>My Trades</strong>

        <button
          type="button"
          onClick={() => loadTrades()}
          disabled={refreshing}
          className="ft-refresh"
        >
          <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="trade-filter-buttons">
        <button
          type="button"
          className={tab === "open" ? "active" : ""}
          onClick={() => setTab("open")}
        >
          Open ({openTrades.length})
        </button>

        <button
          type="button"
          className={tab === "closed" ? "active" : ""}
          onClick={() => setTab("closed")}
        >
          History ({closedTrades.length})
        </button>
      </div>

      {loading ? (
        <p className="ref-empty">Loading your trades...</p>
      ) : error ? (
        <div className="ref-empty">
          <p>{error}</p>
          <button type="button" onClick={() => loadTrades()}>
            Try again
          </button>
        </div>
      ) : displayedTrades.length === 0 ? (
        <p className="ref-empty">
          {tab === "open"
            ? "You have no open trades."
            : "You have no trade history."}
        </p>
      ) : (
        <div className="ref-table-wrap trades-table-scroll">
          <table className="ref-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Asset</th>
                <th>Direction</th>
                <th>Margin</th>
                <th>Leverage</th>
                <th>Entry price</th>
                <th>Status</th>
                <th>Time remaining</th>
                <th>Result</th>
                <th>Profit / Loss</th>
                <th>Opened</th>
              </tr>
            </thead>

            <tbody>
              {displayedTrades.map((trade) => {
                const pnl = Number(trade.pnl_amount || 0);
                const result = trade.result || trade.outcome || "Pending";

                return (
                  <tr key={trade.id}>
                    <td>{trade.reference || `#${trade.id}`}</td>

                    <td>{trade.symbol}</td>

                    <td>
                      <span
                        className={
                          trade.direction === "buy" ? "positive" : "trade-loss"
                        }
                      >
                        {trade.direction.toUpperCase()}
                      </span>
                    </td>

                    <td>
                      {balanceVisible
                        ? money(trade.margin_amount, trade.wallet_currency)
                        : "******"}
                    </td>

                    <td>{trade.leverage}x</td>

                    <td>{Number(trade.entry_price).toLocaleString("en-US")}</td>

                    <td>
                      <span
                        className={
                          trade.status === "open"
                            ? "trade-open"
                            : "trade-closed"
                        }
                      >
                        {trade.status}
                      </span>
                    </td>
                    <td>
                      {trade.status === "open" || trade.status === "closing" ? (
                        <span className="trade-countdown">
                          {getRemainingTime(trade.expires_at, now)}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td>{result}</td>

                    <td>
                      <span className={pnl >= 0 ? "positive" : "trade-loss"}>
                        {balanceVisible
                          ? money(pnl, trade.wallet_currency)
                          : "******"}
                      </span>
                    </td>

                    <td>
                      {trade.opened_at
                        ? new Date(
                            trade.opened_at.replace(" ", "T"),
                          ).toLocaleString()
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
