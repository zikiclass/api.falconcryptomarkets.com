"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, RefreshCw } from "lucide-react";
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
  outcome?: string | null;
  pnl_amount: number | string;
  settlement_amount: number | string;
  status: string;
};

const money = (value: number | string, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

export default function TradesTable({
  balanceVisible = true,
}: {
  balanceVisible?: boolean;
}) {
  const { mode } = useSandbox();

  const [trades, setTrades] = useState<Trade[]>([]);
  const [tab, setTab] = useState<"open" | "closed">("open");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const loadTrades = useCallback(
    async (quiet = false) => {
      if (!quiet) setRefreshing(true);

      try {
        const response = await getApi<any>("my_trades", { mode });

        const rows =
          response?.trades ?? response?.data?.trades ?? response?.data ?? [];

        if (!Array.isArray(rows)) {
          throw new Error("Invalid trades response from the server.");
        }

        setTrades(rows);
        setError("");
      } catch (err: any) {
        console.error("My trades loading error:", err);
        setError(err?.message || "Unable to load trades.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [mode],
  );

  useEffect(() => {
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
    () => trades.filter((trade) => trade.status === "open"),
    [trades],
  );

  const closedTrades = useMemo(
    () => trades.filter((trade) => trade.status !== "open"),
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
          <RefreshCw size={14} />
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
                <th>Profit / Loss</th>
                <th>Opened</th>
              </tr>
            </thead>

            <tbody>
              {displayedTrades.map((trade) => (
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

                  <td>{trade.status}</td>

                  <td>
                    <span
                      className={
                        Number(trade.pnl_amount) >= 0
                          ? "positive"
                          : "trade-loss"
                      }
                    >
                      {balanceVisible
                        ? money(trade.pnl_amount, trade.wallet_currency)
                        : "******"}
                    </span>
                  </td>

                  <td>
                    {trade.opened_at
                      ? new Date(trade.opened_at).toLocaleString()
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
