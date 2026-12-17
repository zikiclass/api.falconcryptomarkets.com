"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  EyeOff,
  Calculator,
  Plus,
  Cpu,
  Eye,
  Clock3,
  Activity,
  History,
  RefreshCw,
  X,
  Zap,
} from "lucide-react";
import Swal from "sweetalert2";
import { getApi, postApi, notify } from "../lib/api";

type MiningPool = {
  id: number;
  name: string;
  coin_symbol: string;
  description: string;
  currency: string;
  min_amount: string;
  max_amount: string;
  hashrate: string;
  hashrate_unit: string;
  cycle_type: string;
  duration_days: number;
  roi_percent: string;
};

type MiningContract = {
  id: number;
  pool_name: string;
  amount: string;
  currency: string;
  account_mode: string;
  hashrate: string;
  status: string;
  started_at: string;
  ends_at: string;
};

type MiningOrder = {
  id: number;
  pool_id: number;
  reference: string;
  amount: string;
  currency: string;
  status: string;
  created_at: string;
};

type MiningData = {
  pools: MiningPool[];
  contracts: MiningContract[];
  orders: MiningOrder[];
  summary: {
    total_earnings: string;
    active_minings: number;
    closed_minings: number;
    total_hashrate: number;
    active_amount: number;
  };
};

const emptyData: MiningData = {
  pools: [],
  contracts: [],
  orders: [],
  summary: {
    total_earnings: "0",
    active_minings: 0,
    closed_minings: 0,
    total_hashrate: 0,
    active_amount: 0,
  },
};

const money = (amount: number | string, currency = "USD") =>
  `${currency === "USD" ? "$" : currency + " "}${Number(
    amount || 0,
  ).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export default function Mining() {
  const [tab, setTab] = useState("Pools");
  const [data, setData] = useState<MiningData>(emptyData);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPool, setSelectedPool] = useState<MiningPool | null>(null);
  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<"real" | "demo">("real");
  const [showMiningBalance, setShowMiningBalance] = useState(false);
  const loadData = useCallback(async () => {
    try {
      const response: any = await getApi("mining_data");
      const payload = response?.data ?? response;

      setData({
        ...emptyData,
        ...payload,
        summary: {
          ...emptyData.summary,
          ...(payload?.summary || {}),
        },
      });
    } catch (error: any) {
      notify(error?.message || "Unable to load mining information.", "error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeContracts = useMemo(
    () => data.contracts.filter((item) => item.status === "active"),
    [data.contracts],
  );

  const submitMining = async () => {
    if (!selectedPool || submitting) return;

    const value = Number(amount);

    if (!Number.isFinite(value) || value <= 0) {
      notify("error", "Enter a valid mining amount.");
      return;
    }

    if (
      value < Number(selectedPool.min_amount) ||
      value > Number(selectedPool.max_amount)
    ) {
      notify(
        "error",
        `Amount must be between ${money(selectedPool.min_amount, selectedPool.currency)} and ${money(selectedPool.max_amount, selectedPool.currency)}.`,
      );
      return;
    }

    const confirmation = await Swal.fire({
      title: "Submit mining request?",
      text: `Pool: ${selectedPool.name}. Amount: ${money(value, selectedPool.currency)}. Account: ${mode.toUpperCase()}. Your request will be reviewed before activation.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Submit request",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#1688da",
    });

    if (!confirmation.isConfirmed) return;

    setSubmitting(true);

    try {
      const response: any = await postApi("mining_order_create", {
        pool_id: selectedPool.id,
        amount: value.toFixed(8),
        account_mode: mode,
      });

      setSelectedPool(null);
      setAmount("");

      await loadData();

      await Swal.fire({
        title: "Request submitted",
        text: response?.message || "Your mining request has been submitted.",
        icon: "success",
      });

      setTab("Your history");
    } catch (error: any) {
      Swal.fire({
        title: "Request failed",
        text: error?.message || "Unable to submit your mining request.",
        icon: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="ref-panel ref-full mining-page">
      <div className="ref-summary-grid ref-inside">
        <div className="ref-summary-card">
          <span>
            YOUR TOTAL MINING EARNINGS
            <button
              type="button"
              className="portfolio-visibility-toggle"
              onClick={() => setShowMiningBalance((prev) => !prev)}
              aria-label={
                showMiningBalance
                  ? "Hide mining earnings"
                  : "Show mining earnings"
              }
            >
              {showMiningBalance ? <Eye size={14} /> : <EyeOff size={14} />}
            </button>
          </span>

          <strong>
            {showMiningBalance
              ? money(data.summary.total_earnings)
              : "••••••••"}
          </strong>

          <small>{data.summary.active_minings} ACTIVE CONTRACTS</small>

          <button
            className="ref-dark-button"
            onClick={() => setTab("Your history")}
          >
            View history
          </button>
        </div>

        <div className="ref-summary-card ref-mining-metrics">
          {[
            ["ACTIVE MININGS", data.summary.active_minings],
            ["CLOSED MININGS", data.summary.closed_minings],
            [
              "TOTAL HASHRATE",
              `${Number(data.summary.total_hashrate).toLocaleString()} GH/s`,
            ],
            ["ACTIVE CONTRACTS", activeContracts.length],
          ].map(([label, value]) => (
            <div key={String(label)}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="mining-toolbar">
        <div>
          <h2>Cloud Mining</h2>
          <p>Explore available mining pools and manage your contracts.</p>
        </div>

        <button className="mining-refresh" onClick={loadData}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      <div className="mining-tabs">
        {["Pools", "Your history", "How it works"].map((item) => (
          <button
            key={item}
            className={tab === item ? "active" : ""}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mining-loading">
          <RefreshCw className="mining-spin" size={24} />
          <p>Loading mining information...</p>
        </div>
      ) : tab === "Pools" ? (
        <>
          <div className="ref-subheading">
            <strong>Available Mining Pools</strong>
            <span>{data.pools.length} available</span>
          </div>

          <div className="ref-products mining-products">
            {data.pools.map((pool) => (
              <article className="ref-product mining-product" key={pool.id}>
                <header>
                  <span>
                    <Cpu size={16} /> {pool.coin_symbol} POOL
                  </span>
                  <span className="mining-available">Available</span>
                </header>

                <h3>{pool.name}</h3>

                <p className="mining-description">
                  {pool.description || "Mining pool contract"}
                </p>

                <div className="mining-roi">
                  {Number(pool.roi_percent)}% <small>DISPLAYED ROI</small>
                </div>

                <div className="mining-details">
                  <p>
                    <span>Minimum</span>
                    <strong>{money(pool.min_amount, pool.currency)}</strong>
                  </p>
                  <p>
                    <span>Maximum</span>
                    <strong>{money(pool.max_amount, pool.currency)}</strong>
                  </p>
                  <p>
                    <span>Hashrate</span>
                    <strong>
                      {Number(pool.hashrate).toLocaleString()}{" "}
                      {pool.hashrate_unit}
                    </strong>
                  </p>
                  <p>
                    <span>Cycle</span>
                    <strong>{pool.cycle_type}</strong>
                  </p>
                  <p>
                    <span>Duration</span>
                    <strong>{pool.duration_days} days</strong>
                  </p>
                </div>

                <button
                  className="ref-submit"
                  onClick={() => {
                    setSelectedPool(pool);
                    setAmount(String(pool.min_amount));
                  }}
                >
                  CHOOSE THIS POOL <Plus size={15} />
                </button>
              </article>
            ))}

            {!data.pools.length && (
              <p className="ref-empty">
                No mining pools are currently available.
              </p>
            )}
          </div>
        </>
      ) : tab === "Your history" ? (
        <>
          <div className="mining-history-section">
            <h3>Active mining contracts</h3>

            {activeContracts.map((item) => (
              <article className="mining-history-card" key={item.id}>
                <div>
                  <strong>{item.pool_name}</strong>
                  <small>Contract #{item.id}</small>
                </div>
                <div>
                  <strong>{money(item.amount, item.currency)}</strong>
                  <small>{item.account_mode.toUpperCase()} ACCOUNT</small>
                </div>
                <span className="ref-status active">ACTIVE</span>
                <div>
                  <small>
                    Ends {new Date(item.ends_at).toLocaleDateString()}
                  </small>
                </div>
              </article>
            ))}

            {!activeContracts.length && (
              <p className="ref-empty">You have no active mining contracts.</p>
            )}
          </div>

          <div className="mining-history-section">
            <h3>Mining requests</h3>

            <div className="ref-table-wrap">
              <table className="ref-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Amount</th>
                    <th>Account</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map((order) => (
                    <tr key={order.id}>
                      <td>{order.reference}</td>
                      <td>{money(order.amount, order.currency)}</td>
                      <td>{order.status}</td>
                      <td>
                        <span className={`ref-status ${order.status}`}>
                          {order.status}
                        </span>
                      </td>
                      <td>{new Date(order.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {!data.orders.length && (
              <p className="ref-empty">No mining requests yet.</p>
            )}
          </div>
        </>
      ) : (
        <div className="mining-how">
          <h3>How mining works</h3>
          <ol>
            <li>Review the available mining pools and their terms.</li>
            <li>Choose a pool and enter an amount within its limits.</li>
            <li>Submit your request using your selected account mode.</li>
            <li>An administrator reviews the request before activation.</li>
            <li>
              Once activated, your contract and its end date appear in your
              history.
            </li>
          </ol>
          <p>
            Displayed ROI is a configured pool term, not a guaranteed return.
            Actual mining performance, costs and payouts depend on the
            underlying mining operation and its verified results.
          </p>
        </div>
      )}

      {selectedPool && (
        <div className="mining-modal-backdrop">
          <div className="mining-modal">
            <button
              className="mining-modal-close"
              onClick={() => setSelectedPool(null)}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <h2>Choose Mining Pool</h2>
            <p>{selectedPool.name}</p>

            <label>Mining amount ({selectedPool.currency})</label>
            <input
              type="number"
              min={selectedPool.min_amount}
              max={selectedPool.max_amount}
              step="0.00000001"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />

            <small>
              Minimum: {money(selectedPool.min_amount, selectedPool.currency)}
              {" · "}
              Maximum: {money(selectedPool.max_amount, selectedPool.currency)}
            </small>

            <label>Account mode</label>
            <select
              value={mode}
              onChange={(event) =>
                setMode(event.target.value as "real" | "demo")
              }
            >
              <option value="real">Real account</option>
              <option value="demo">Demo account</option>
            </select>

            <div className="mining-modal-summary">
              <span>Pool</span>
              <strong>{selectedPool.name}</strong>
              <span>Duration</span>
              <strong>{selectedPool.duration_days} days</strong>
              <span>Displayed ROI</span>
              <strong>{selectedPool.roi_percent}%</strong>
            </div>

            <button
              className="ref-submit"
              disabled={submitting}
              onClick={submitMining}
            >
              {submitting ? "SUBMITTING..." : "SUBMIT MINING REQUEST"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
