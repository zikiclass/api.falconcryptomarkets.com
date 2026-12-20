"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSandbox } from "./SandboxContext";
import { getApi, postApi } from "../lib/api";
import Swal from "sweetalert2";
type Trade = {
  id: number;
  reference: string;
  account_mode?: "real" | "demo";
  asset_type: string;
  symbol: string;
  direction: "buy" | "sell";
  wallet_currency: string;
  margin_amount: number | string;
  leverage: number | string;
  entry_price: number | string;
  current_price: number | string;
  exit_price?: number | string | null;
  take_profit?: number | string | null;
  stop_loss?: number | string | null;
  duration_seconds: number;
  expires_at: string;
  opened_at: string;
  closed_at?: string | null;
  result?: "profit" | "loss" | "breakeven" | null;
  pnl_amount: number | string;
  settlement_amount: number | string;
  admin_note?: string | null;
  status: "open" | "closed" | "cancelled";
};

type Wallet = {
  currency: string;
  balance: number | string;
};

const money = (value: number | string, currency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

const timeLeft = (date: string, now: number) => {
  const seconds = Math.max(
    0,
    Math.floor((new Date(date).getTime() - now) / 1000),
  );

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return hours > 0 ? `${hours}h ${minutes}m ${secs}s` : `${minutes}m ${secs}s`;
};

export default function TradePanel({
  balanceVisible = true,
}: {
  balanceVisible?: boolean;
}) {
  const { mode } = useSandbox();

  const [direction, setDirection] = useState<"buy" | "sell">("buy");
  const [assetType, setAssetType] = useState("crypto");
  const [symbol, setSymbol] = useState("BTCUSD");
  const [currency, setCurrency] = useState("USD");
  const [amount, setAmount] = useState("100");
  const [leverage, setLeverage] = useState("5");
  const [entryPrice, setEntryPrice] = useState("95000");
  const [duration, setDuration] = useState("300");
  const [takeProfit, setTakeProfit] = useState("");
  const [stopLoss, setStopLoss] = useState("");

  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [tab, setTab] = useState<"open" | "history">("open");
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadData = useCallback(
    async (quiet = false) => {
      if (!quiet) setRefreshing(true);

      const walletAction = mode === "demo" ? "my_demo_wallets" : "my_wallets";

      try {
        const walletResponse = await getApi<any>(walletAction);

        const walletRows =
          walletResponse?.wallets ??
          walletResponse?.data?.wallets ??
          walletResponse?.data ??
          [];

        setWallets(Array.isArray(walletRows) ? walletRows : []);

        setError("");
      } catch (err: any) {
        console.error("Wallet loading error:", err);
        setError(err?.message || "Unable to load wallet balances.");
      }

      try {
        const tradeResponse = await getApi<any>("my_trades", { mode });

        const tradeRows = Array.isArray(tradeResponse)
          ? tradeResponse
          : Array.isArray(tradeResponse?.trades)
            ? tradeResponse.trades
            : Array.isArray(tradeResponse?.data?.trades)
              ? tradeResponse.data.trades
              : Array.isArray(tradeResponse?.data)
                ? tradeResponse.data
                : Array.isArray(tradeResponse?.data?.data)
                  ? tradeResponse.data.data
                  : null;

        if (!tradeRows) {
          console.error("Unexpected trades response:", tradeResponse);
          throw new Error(
            tradeResponse?.message ||
              tradeResponse?.error ||
              "Invalid trades response from server.",
          );
        }

        setTrades(tradeRows);
      } catch (err: any) {
        console.error("Trade loading error:", err);
        setError(err?.message || "Unable to load your trades.");
      } finally {
        setRefreshing(false);
      }
    },
    [mode],
  );

  useEffect(() => {
    loadData();

    const refresh = window.setInterval(() => loadData(true), 10000);
    const clock = window.setInterval(() => setNow(Date.now()), 1000);

    const walletRefresh = () => loadData(true);
    window.addEventListener("wallet:refresh", walletRefresh);

    return () => {
      window.clearInterval(refresh);
      window.clearInterval(clock);
      window.removeEventListener("wallet:refresh", walletRefresh);
    };
  }, [loadData]);

  const selectedWallet = wallets.find((wallet) => wallet.currency === currency);

  const openTrades = useMemo(
    () => trades.filter((trade) => trade.status === "open"),
    [trades],
  );

  const historyTrades = useMemo(
    () => trades.filter((trade) => trade.status !== "open"),
    [trades],
  );

  const submitTrade = async () => {
    setError("");
    setMessage("");

    // if (mode !== "demo") {
    //   setError("Switch to Demo Account before opening a simulated trade.");
    //   return;
    // }

    const numericAmount = Number(amount);
    const numericPrice = Number(entryPrice);
    const numericLeverage = Number(leverage);

    if (!numericAmount || numericAmount <= 0) {
      setError("Enter a valid trade amount.");
      return;
    }

    if (!numericPrice || numericPrice <= 0) {
      setError("Enter a valid simulated entry price.");
      return;
    }

    if (!numericLeverage || numericLeverage < 1 || numericLeverage > 100) {
      setError("Leverage must be between 1x and 100x.");
      return;
    }

    if (!selectedWallet) {
      setError(`You do not have an available ${currency} ${mode} wallet.`);
      return;
    }

    if (numericAmount > Number(selectedWallet.balance)) {
      await Swal.fire({
        icon: "error",
        title: "Insufficient Wallet Balance",
        text: `Insufficient ${mode} wallet balance. Please deposit funds or reduce your trade amount.`,
        confirmButtonText: "Understood",
        confirmButtonColor: "#31acee",
        background: "#101820",
        color: "#ffffff",
      });

      return;
    }

    if (numericAmount > Number(selectedWallet.balance)) {
      setError("Insufficient demo wallet balance.");
      return;
    }

    setLoading(true);

    try {
      const response = (await postApi("open_trade", {
        account_mode: mode,
        asset_type: assetType,
        symbol: symbol.trim().toUpperCase(),
        direction,
        wallet_currency: currency,
        margin_amount: numericAmount,
        leverage: numericLeverage,
        entry_price: numericPrice,
        duration_seconds: Number(duration),
        take_profit: takeProfit ? Number(takeProfit) : null,
        stop_loss: stopLoss ? Number(stopLoss) : null,
      })) as {
        success?: boolean;
        message?: string;
        trade?: {
          id: number;
          reference: string;
          status: string;
        };
      };

      setMessage(
        response?.message || "Your trade has been opened successfully.",
      );

      await loadData(true);

      window.dispatchEvent(new Event("wallet:refresh"));
      window.dispatchEvent(new Event("trade:refresh"));
    } catch (err: any) {
      setError(err?.message || "Unable to open trade.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="falcon-trading">
      {/* Page heading */}
      <div className="ft-heading">
        <div>
          <span className="ft-eyebrow">MARKET OPERATIONS</span>
          <h2>Trading</h2>
          <p>Manage your trading positions and monitor your account.</p>
        </div>

        <div className="ft-heading-right">
          <span
            className={`ft-account-badge ${mode === "demo" ? "ft-demo" : "ft-real"}`}
          >
            <span className="ft-status-dot" />
            {mode === "demo" ? "Demo Account" : "Real Account"}
          </span>

          <button
            type="button"
            className="ft-refresh"
            onClick={() => loadData()}
            disabled={refreshing}
          >
            <span className={refreshing ? "ft-spinning" : ""}>↻</span>
            {refreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>
      </div>

      {/* Alerts */}
      {error && <div className="ft-alert ft-alert-error">{error}</div>}
      {message && <div className="ft-alert ft-alert-success">{message}</div>}

      {/* Main trading area */}
      <div className="ft-main-grid">
        <div className="ft-card ft-ticket">
          <div className="ft-card-heading">
            <div>
              <h3>Trade position</h3>
              <p>
                Configure your {mode === "demo" ? "demo" : "real account"} trade
                position.
              </p>
            </div>
            <span className="ft-live-label">
              <span className="ft-status-dot" />
              Trading ticket
            </span>
          </div>

          {/* Buy and sell */}
          <div className="ft-direction">
            <button
              type="button"
              onClick={() => setDirection("buy")}
              className={direction === "buy" ? "ft-buy ft-active" : "ft-buy"}
            >
              <span>↗</span>
              Buy
            </button>

            <button
              type="button"
              onClick={() => setDirection("sell")}
              className={direction === "sell" ? "ft-sell ft-active" : "ft-sell"}
            >
              <span>↘</span>
              Sell
            </button>
          </div>

          {/* Form */}
          <div className="ft-form-grid">
            <label className="ft-field">
              <span>Asset category</span>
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
              >
                <option value="crypto">Cryptocurrency</option>
                <option value="stocks">Stocks</option>
                <option value="forex">Forex</option>
              </select>
            </label>

            <label className="ft-field">
              <span>Trading symbol</span>
              <input
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                placeholder="BTCUSD"
              />
            </label>

            <label className="ft-field">
              <span>Wallet currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                {wallets.map((wallet) => (
                  <option key={wallet.currency} value={wallet.currency}>
                    {wallet.currency}
                  </option>
                ))}
              </select>
            </label>

            <label className="ft-field">
              <span>Trade margin</span>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
              />
            </label>

            <label className="ft-field">
              <span>Leverage</span>
              <select
                value={leverage}
                onChange={(e) => setLeverage(e.target.value)}
              >
                {[1, 2, 5, 10, 20, 50, 100].map((value) => (
                  <option key={value} value={value}>
                    {value}x
                  </option>
                ))}
              </select>
            </label>

            <label className="ft-field">
              <span>Simulated entry price</span>
              <input
                type="number"
                min="0.00000001"
                step="any"
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
                placeholder="Enter price"
              />
            </label>

            <label className="ft-field">
              <span>Trade duration</span>
              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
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

            <label className="ft-field">
              <span>
                Take profit <small>Optional</small>
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={takeProfit}
                onChange={(e) => setTakeProfit(e.target.value)}
                placeholder="Take profit price"
              />
            </label>

            <label className="ft-field ft-field-full">
              <span>
                Stop loss <small>Optional</small>
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={stopLoss}
                onChange={(e) => setStopLoss(e.target.value)}
                placeholder="Stop loss price"
              />
            </label>
          </div>

          <button
            type="button"
            disabled={
              loading || !selectedWallet || !amount || Number(amount) <= 0
            }
            onClick={submitTrade}
            className={`ft-submit ${direction === "buy" ? "ft-submit-buy" : "ft-submit-sell"}`}
          >
            {loading
              ? "Opening trade..."
              : `${direction === "buy" ? "↗ Open Buy" : "↘ Open Sell"} ${
                  mode === "demo" ? "Demo" : "Real Account"
                } Trade`}
          </button>
        </div>
      </div>

      {/* My Trades */}
    </section>
  );
}
