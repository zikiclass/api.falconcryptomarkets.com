"use client";

import { useCallback, useEffect, useState } from "react";
import { getApi, postApi } from "../lib/api";
import Swal from "sweetalert2";

type Props = {
  userId: number;
};

type Metrics = {
  categories: {
    name: string;
    value_usd: number;
    percentage: number;
  }[];
  portfolio_total_usd: number;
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
  unpriced_currencies: string[];
};

export default function AdminUserPortfolioMetrics({ userId }: Props) {
  const [mode, setMode] = useState<"real" | "demo">("real");
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [tradingTarget, setTradingTarget] = useState("20");
  const [signalOverride, setSignalOverride] = useState("");

  const loadMetrics = useCallback(async () => {
    if (!userId) {
      setMetrics(null);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const response = await getApi<any>("admin_user_portfolio_metrics", {
        user_id: String(userId),
        mode,
      });

      const result: Metrics | null =
        response?.data?.metrics ?? response?.metrics ?? null;

      if (result) {
        setMetrics({
          ...result,
          categories: Array.isArray(result.categories) ? result.categories : [],
          trading: {
            closed_trades: result.trading?.closed_trades ?? 0,
            target_trades: result.trading?.target_trades ?? 20,
            progress: result.trading?.progress ?? 0,
          },
          signals: {
            active_count: result.signals?.active_count ?? 0,
            strength: result.signals?.strength ?? 0,
            is_admin_override: result.signals?.is_admin_override ?? false,
          },
          settings: {
            trading_target: result.settings?.trading_target ?? 20,
            signal_strength_override:
              result.settings?.signal_strength_override ?? null,
          },
          portfolio_total_usd: result.portfolio_total_usd ?? 0,
          unpriced_currencies: Array.isArray(result.unpriced_currencies)
            ? result.unpriced_currencies
            : [],
        });

        setTradingTarget(String(result.settings?.trading_target ?? 20));

        setSignalOverride(
          result.settings?.signal_strength_override == null
            ? ""
            : String(result.settings.signal_strength_override),
        );
      } else {
        setMetrics(null);
      }
    } catch (error) {
      console.error("Unable to load user metrics:", error);

      await Swal.fire(
        "Unable to load",
        "Could not retrieve this user's portfolio metrics.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [userId, mode]);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  const saveSettings = async () => {
    const target = Number(tradingTarget);

    if (!Number.isInteger(target) || target < 1 || target > 100000) {
      await Swal.fire(
        "Invalid target",
        "Enter a whole number between 1 and 100000.",
        "warning",
      );
      return;
    }

    const override =
      signalOverride.trim() === "" ? null : Number(signalOverride);

    if (
      override !== null &&
      (!Number.isFinite(override) || override < 0 || override > 100)
    ) {
      await Swal.fire(
        "Invalid signal strength",
        "Enter a value between 0 and 100, or leave it empty to use the active signal subscriptions.",
        "warning",
      );
      return;
    }

    setSaving(true);

    try {
      await postApi("admin_user_portfolio_metrics", {
        user_id: userId,
        trading_target: target,
        signal_strength_override: override,
      });

      await loadMetrics();

      await Swal.fire(
        "Updated",
        "The user's dashboard settings have been saved.",
        "success",
      );
    } catch (error) {
      console.error("Unable to save dashboard settings:", error);

      await Swal.fire(
        "Update failed",
        "The dashboard settings could not be saved.",
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ref-panel ref-full admin-user-metrics">
      <div className="ref-panel-heading">
        <div>
          <h3>Portfolio &amp; Progress</h3>
          <p>Manage this user's dashboard metrics.</p>
        </div>

        <select
          value={mode}
          onChange={(event) => setMode(event.target.value as "real" | "demo")}
        >
          <option value="real">Real account</option>
          <option value="demo">Demo account</option>
        </select>
      </div>

      {loading ? (
        <div className="ref-empty">Loading user metrics...</div>
      ) : (
        <>
          <div className="admin-metrics-grid">
            <div className="admin-metric-card">
              <span>Trading progress</span>
              <strong>{metrics?.trading.progress ?? 0}%</strong>
              <small>
                {metrics?.trading.closed_trades ?? 0} completed trades /{" "}
                {metrics?.trading.target_trades ?? 0} target
              </small>
            </div>

            <div className="admin-metric-card">
              <span>Signal strength</span>
              <strong>{metrics?.signals.strength ?? 0}%</strong>
              <small>
                {metrics?.signals.active_count ?? 0} active signal subscriptions
              </small>
            </div>

            <div className="admin-metric-card">
              <span>Portfolio value</span>
              <strong>
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                }).format(metrics?.portfolio_total_usd ?? 0)}
              </strong>
              <small>Priced records only</small>
            </div>
          </div>

          <div className="admin-metrics-settings">
            <h4>Dashboard settings</h4>

            <label>
              Trading target (number of closed trades)
              <input
                type="number"
                min="1"
                max="100000"
                value={tradingTarget}
                onChange={(event) => setTradingTarget(event.target.value)}
              />
            </label>

            <label>
              Signal strength override (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder="Automatic from active subscriptions"
                value={signalOverride}
                onChange={(event) => setSignalOverride(event.target.value)}
              />
            </label>

            <small>
              Leave signal strength empty to calculate it from the user's active
              signal subscriptions.
            </small>

            <button type="button" onClick={saveSettings} disabled={saving}>
              {saving ? "Saving..." : "Save dashboard settings"}
            </button>
          </div>

          <div className="admin-metrics-categories">
            <h4>Calculated asset allocation</h4>

            {(metrics?.categories ?? []).map((category) => (
              <div key={category.name} className="admin-metric-category">
                <span>{category.name}</span>
                <strong>{category.percentage.toFixed(2)}%</strong>
                <small>
                  {new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                  }).format(category.value_usd)}
                </small>
              </div>
            ))}

            {!!metrics?.unpriced_currencies?.length && (
              <p className="category-warning">
                Missing exchange rates: {metrics.unpriced_currencies.join(", ")}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
