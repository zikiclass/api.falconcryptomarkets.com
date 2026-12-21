"use client";
import { useCallback, useEffect, useState } from "react";
import { getApi } from "../lib/api";
import {
  EyeOff,
  Eye,
  Zap,
  ChevronDown,
  ChevronRight,
  Plus,
  ArrowUpRight,
  ChartNoAxesCombined,
  Wallet,
  FileBarChart,
  MoreHorizontal,
  Repeat2,
} from "lucide-react";
import { money, units, useSandbox } from "./SandboxContext";
import { navigate } from "../lib/navigation";
type WalletBalance = {
  currency: string;
  balance: string | number;
};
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
const names: Record<string, string> = {
  USD: "United States Dollar",
  USDT: "Tether",
  AAPL: "Apple",
  BTC: "Bitcoin",
  ETH: "Ethereum",
  AMZN: "Amazon",
  EURUSD: "EUR/USD",
};
const go = (path: string) =>
  navigate("/" + path.replace(/\/$/, "") + (path.includes("?") ? "" : "/"));
function AssetList({ visible }: { visible: boolean }) {
  const { summary } = useSandbox();

  const [livePrices, setLivePrices] = useState<Record<string, number>>({});
  const [priceLoading, setPriceLoading] = useState(true);

  const symbols = ["BTC", "ETH", "AAPL", "USD", "USDT", "AMZN"];

  const loadLivePrices = useCallback(async () => {
    try {
      const response = await fetch(
        "https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,tether&vs_currencies=usd",
      );

      if (!response.ok) {
        throw new Error("Unable to retrieve live crypto prices");
      }

      const data = await response.json();

      setLivePrices({
        BTC: Number(data.bitcoin?.usd || 0),
        ETH: Number(data.ethereum?.usd || 0),
        USDT: Number(data.tether?.usd || 0),
      });
    } catch (error) {
      console.error("Live price error:", error);
    } finally {
      setPriceLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLivePrices();

    const interval = window.setInterval(() => {
      void loadLivePrices();
    }, 60000);

    return () => window.clearInterval(interval);
  }, [loadLivePrices]);

  return (
    <>
      <div className="asset-title">
        <span>Top Assets</span>
        <button onClick={() => go("assets")}>
          View all assets <ChevronRight size={17} />
        </button>
      </div>

      <div className="asset-list">
        {symbols.map((symbol, i) => {
          const holding = summary?.holdings.find((x) => x.symbol === symbol);

          const qty =
            symbol === "USD"
              ? Number(summary?.balance_cents || 0) / 100
              : Number(holding?.units_micros || 0) / 1000000;

          const liveCrypto = ["BTC", "ETH", "USDT"].includes(symbol);

          const price = liveCrypto
            ? livePrices[symbol]
            : Number(summary?.quotes[symbol] || 0) / 100;

          const valueCents =
            symbol === "USD"
              ? Number(summary?.balance_cents || 0)
              : liveCrypto
                ? Math.round(qty * price * 100)
                : Math.floor(
                    (Number(holding?.units_micros || 0) *
                      Number(summary?.quotes[symbol] || 0)) /
                      1000000,
                  );

          const priceUnavailable = liveCrypto && (!price || priceLoading);

          return (
            <div
              className={"asset-row " + (i >= 4 ? "extra-asset" : "")}
              key={symbol}
            >
              <img
                src={"/assets/icons/" + symbol + ".svg"}
                alt=""
                width="32"
                height="32"
              />

              <div className="asset-name">
                <strong>{names[symbol]}</strong>
                <span>{symbol}</span>
              </div>

              <div className="asset-value">
                <strong className="desktop-value">
                  {!visible
                    ? "******"
                    : priceUnavailable
                      ? "Price unavailable"
                      : money(valueCents)}
                </strong>

                <strong className="mobile-value">
                  {!visible
                    ? "******"
                    : priceUnavailable
                      ? "Price unavailable"
                      : money(valueCents)}
                </strong>

                <span>{!visible ? "******" : `${units(qty)} ${symbol}`}</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
function Categories({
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
      amount: category?.value_usd ?? 0,
      color: colors[name],
    };
  });

  return (
    <div className="categories">
      <div className="section-label">Categories</div>

      {loading ? (
        <div className="ref-empty">Loading allocations...</div>
      ) : (
        <>
          <div className="allocation-bar">
            {data.map((category) => (
              <div
                key={category.name}
                style={{
                  width: `${category.value}%`,
                  background: category.color,
                }}
              />
            ))}
          </div>

          <div className="category-grid">
            {data.map((category) => (
              <div key={category.name}>
                <span className="category-name">
                  <i style={{ background: category.color }} />
                  {category.name}
                </span>

                <strong>{category.value.toFixed(1)}%</strong>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
function Progress({
  visible,
  metrics,
  loading,
}: {
  visible: boolean;
  metrics: PortfolioMetrics | null;
  loading: boolean;
}) {
  const trading = metrics?.trading;
  const signals = metrics?.signals;

  const progress = Math.min(100, Math.max(0, trading?.progress ?? 0));

  const strength = Math.min(100, Math.max(0, signals?.strength ?? 0));

  const activeBars = Math.round((strength / 100) * 15);

  return (
    <div className="progress-group">
      <div className="progress-block">
        <div>
          <span>Trading progress</span>

          <strong>
            {!visible
              ? "******"
              : loading
                ? "Loading..."
                : `${progress.toFixed(0)}%`}
          </strong>
        </div>

        <div className="progress-track">
          <i
            style={{
              width: `${progress}%`,
              transition: "width 0.4s ease",
            }}
          />
        </div>

        <small>
          {!visible
            ? "******"
            : `${trading?.closed_trades ?? 0} of ${
                trading?.target_trades ?? 0
              } completed trades`}
        </small>
      </div>

      <div className="progress-block signal">
        <div>
          <span>Signal strength</span>

          <strong>
            {!visible
              ? "******"
              : loading
                ? "Loading..."
                : `${strength.toFixed(0)}%`}
          </strong>
        </div>

        <div className="signal-track">
          {Array.from({ length: 15 }, (_, i) => (
            <i
              key={i}
              style={{
                opacity: i < activeBars ? 1 : 0.2,
              }}
            />
          ))}
        </div>

        <small>
          {!visible
            ? "******"
            : loading
              ? "Loading..."
              : signals?.active_count
                ? `${signals.active_count} active signal subscription(s)`
                : "No active signal subscription"}
        </small>
      </div>
    </div>
  );
}
type AccountSummary = {
  total_deposits: number | string;
  total_withdrawals: number | string;
  total_profits?: number | string | null;
  total_trades?: number | string | null;
  currency?: string;
  mode?: string;
  deposits_by_currency?: Record<string, number | string>;
  withdrawals_by_currency?: Record<string, number | string>;
  profits_available?: boolean;
  trades_available?: boolean;
  allocated_by_currency?: Record<string, number | string>;
};

function formatAccountAmounts(
  breakdown: Record<string, number | string> | undefined,
  total: number | string | undefined,
  currency = "USD",
) {
  const entries = Object.entries(breakdown || {}).filter(
    ([, amount]) => Number(amount) !== 0,
  );

  const formatter = (amount: number, code: string) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

  if (entries.length) {
    return entries
      .map(([code, amount]) => formatter(Number(amount), code))
      .join(" / ");
  }

  return formatter(Number(total || 0), currency);
}
function Overview({
  visible,
  accountSummary,
  summaryLoading,
  verification,
  verificationLoading,
}: {
  visible: boolean;
  accountSummary: AccountSummary | null;
  summaryLoading: boolean;
  verification: IdentityVerification | null;
  verificationLoading: boolean;
}) {
  const { summary } = useSandbox();

  const currency = accountSummary?.currency || "USD";

  const deposits = formatAccountAmounts(
    accountSummary?.deposits_by_currency,
    accountSummary?.total_deposits,
    currency,
  );

  const withdrawals = formatAccountAmounts(
    accountSummary?.withdrawals_by_currency,
    accountSummary?.total_withdrawals,
    currency,
  );

  const verificationStatus = verification?.status?.toLowerCase();
  const allocated = formatAccountAmounts(
    accountSummary?.allocated_by_currency,
    0,
    currency,
  );
  const verificationLabel =
    verificationStatus === "approved"
      ? "Verified"
      : verificationStatus === "pending"
        ? "Pending review"
        : verificationStatus === "rejected"
          ? "Rejected"
          : "Not submitted";

  const cards = [
    {
      label: "Total deposits",
      value: deposits,
      action: "Deposit",
      icon: "deposit",
      path: "deposit",
      loading: summaryLoading,
    },
    {
      label: "Total withdrawals",
      value: withdrawals,
      action: "Withdraw",
      icon: "withdraw",
      path: "withdraw",
      loading: summaryLoading,
    },
    {
      label: "Allocated",
      value: allocated,
      action: "View",
      icon: "trade",
      path: "investing",
      loading: summaryLoading,
    },
    {
      label: "Verification",
      value: verificationLabel,
      action: verificationStatus === "approved" ? "" : "Verify",
      icon: "verify",
      path: "settings",
      loading: verificationLoading,
    },
  ];

  return (
    <div className="overview">
      <div className="section-label">Overview</div>

      <div className="overview-rows">
        {cards.map((card) => (
          <div className="overview-row" key={card.label}>
            <div className="overview-label">
              <img
                src={"/assets/summary/" + card.icon + ".svg"}
                alt=""
                width="24"
                height="24"
              />

              <span>{card.label}</span>
            </div>

            <strong>
              {!visible ? "******" : card.loading ? "Loading..." : card.value}
            </strong>

            {card.action && (
              <button onClick={() => go(card.path)}>{card.action}</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
type IdentityVerification = {
  status: "pending" | "approved" | "rejected" | string;
  admin_note?: string | null;
  submitted_at?: string | null;
};
export default function Portfolio({
  onUnavailable,
  visible,
  onToggleVisible,
}: {
  onUnavailable: () => void;
  visible: boolean;
  onToggleVisible: () => void;
}) {
  const [move, setMove] = useState(false),
    [more, setMore] = useState(false),
    [tab, setTab] = useState<"Top Assets" | "Overview" | "Categories">(
      "Top Assets",
    );
  const { summary, mode, portfolioTotal: total } = useSandbox();
  const [portfolioMetrics, setPortfolioMetrics] =
    useState<PortfolioMetrics | null>(null);

  const [metricsLoading, setMetricsLoading] = useState(true);

  const loadPortfolioMetrics = useCallback(async () => {
    setMetricsLoading(true);

    try {
      const response = await getApi<any>("my_portfolio_metrics", {
        mode,
      });

      const metrics = response.data?.metrics ?? response.metrics ?? null;

      setPortfolioMetrics(metrics);
    } catch (error) {
      console.error("Unable to load portfolio metrics:", error);
      setPortfolioMetrics(null);
    } finally {
      setMetricsLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void loadPortfolioMetrics();

    const refresh = () => void loadPortfolioMetrics();

    window.addEventListener("wallet:refresh", refresh);
    window.addEventListener("account-summary:refresh", refresh);

    return () => {
      window.removeEventListener("wallet:refresh", refresh);
      window.removeEventListener("account-summary:refresh", refresh);
    };
  }, [loadPortfolioMetrics]);
  const [realWallets, setRealWallets] = useState<WalletBalance[]>([]);
  const [demoWallets, setDemoWallets] = useState<WalletBalance[]>([]);
  const [walletLoading, setWalletLoading] = useState(true);

  const [verification, setVerification] = useState<IdentityVerification | null>(
    null,
  );

  const [verificationLoading, setVerificationLoading] = useState(true);

  const loadVerification = useCallback(async () => {
    setVerificationLoading(true);

    try {
      const response = await getApi<any>("my_identity_verification");

      setVerification(response.data?.verification ?? null);
    } catch (error) {
      console.error("Unable to load verification status:", error);
      setVerification(null);
    } finally {
      setVerificationLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVerification();

    const refresh = () => void loadVerification();

    window.addEventListener("verification:refresh", refresh);

    return () => {
      window.removeEventListener("verification:refresh", refresh);
    };
  }, [loadVerification]);
  const [accountSummary, setAccountSummary] = useState<AccountSummary | null>(
    null,
  );

  const [summaryLoading, setSummaryLoading] = useState(true);

  const loadAccountSummary = useCallback(async () => {
    setSummaryLoading(true);

    try {
      const response = await getApi<any>("my_account_summary", {
        mode,
      });

      const result = response.data?.summary ?? response.summary;

      setAccountSummary(result || null);
    } catch (error) {
      console.error("Unable to load account summary:", error);
      setAccountSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  }, [mode]);

  useEffect(() => {
    void loadAccountSummary();

    const refresh = () => void loadAccountSummary();

    window.addEventListener("account-summary:refresh", refresh);
    window.addEventListener("wallet:refresh", refresh);

    return () => {
      window.removeEventListener("account-summary:refresh", refresh);
      window.removeEventListener("wallet:refresh", refresh);
    };
  }, [loadAccountSummary]);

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
  const quick = [
    [Plus, "Deposit", "deposit"],
    [ArrowUpRight, "Withdraw", "withdraw"],
    [ChartNoAxesCombined, "Trade", "trade"],
    [Repeat2, "Convert", "trade/?mode=convert"],
  ] as const;
  return (
    <div className="portfolio card">
      <section className="portfolio-main">
        <div className="balance-area">
          <div className="portfolio-top">
            <div>
              <div className="balance-label">
                Total Balance{" "}
                <button
                  onClick={onToggleVisible}
                  aria-label={visible ? "Hide balance" : "Show balance"}
                >
                  {visible ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <div className="balance-amount">
                {!visible ? (
                  "******"
                ) : walletLoading ? (
                  "Loading..."
                ) : formattedWallets.length ? (
                  <div className="portfolio-wallet-balances">
                    <strong className="portfolio-main-balance">
                      {formattedWallets[0].display}
                    </strong>

                    {formattedWallets.length > 1 && (
                      <div className="portfolio-secondary-balances">
                        {formattedWallets.slice(1).map((wallet) => (
                          <span key={wallet.currency}>/ {wallet.display}</span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  "$0.00"
                )}
              </div>
            </div>
            <div className="money-wrap">
              <div className="money-actions">
                <div className={"move-trigger " + (move ? "expanded" : "")}>
                  <button
                    className="move-money"
                    onClick={() => setMove(!move)}
                    aria-expanded={move}
                  >
                    <Zap size={16} /> Move money <ChevronDown size={16} />
                  </button>
                  <div className="money-menu">
                    {quick.slice(0, 3).map(([Icon, label, path]) => (
                      <button key={label} onClick={() => go(path)}>
                        <Icon size={14} /> {label}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  className={
                    "square-action " + (tab === "Top Assets" ? "active" : "")
                  }
                  aria-label="Top assets view"
                  aria-pressed={tab === "Top Assets"}
                  onClick={() => setTab("Top Assets")}
                >
                  <Wallet size={16} />
                </button>
                <button
                  className={
                    "square-action " + (tab === "Overview" ? "active" : "")
                  }
                  aria-label="Overview view"
                  aria-pressed={tab === "Overview"}
                  onClick={() => setTab("Overview")}
                >
                  <FileBarChart size={16} />
                </button>
              </div>
            </div>
            <div className="relative">
              <button
                className="balance-more"
                onClick={() => setMore((v) => !v)}
                aria-label="More balance options"
                aria-expanded={more}
              >
                <MoreHorizontal size={22} />
              </button>
              {more && (
                <div className="balance-options">
                  <button
                    onClick={() => {
                      onToggleVisible();
                      setMore(false);
                    }}
                  >
                    {visible ? "Hide balances" : "Show balances"}
                  </button>
                  <button onClick={() => go("assets")}>View all assets</button>
                </div>
              )}
            </div>
          </div>
          <div className="mobile-quick">
            {quick.map(([Icon, label, path]) => (
              <button key={label} onClick={() => go(path)}>
                <span>
                  <Icon size={16} />
                </span>
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="mobile-portfolio-card">
          <div className="portfolio-mobile-tabs">
            {(["Top Assets", "Overview", "Categories"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={tab === t ? "selected" : ""}
              >
                {t}
              </button>
            ))}
          </div>
          {tab === "Top Assets" && (
            <div className="assets-content">
              <AssetList visible={visible} />
            </div>
          )}
          {tab === "Overview" && (
            <Overview
              visible={visible}
              accountSummary={accountSummary}
              summaryLoading={summaryLoading}
              verification={verification}
              verificationLoading={verificationLoading}
            />
          )}
          {tab === "Categories" && (
            <div className="mobile-only">
              <Categories metrics={portfolioMetrics} loading={metricsLoading} />
            </div>
          )}
        </div>
        <div className="mobile-only mobile-progress-card">
          <Progress
            visible={visible}
            metrics={portfolioMetrics}
            loading={metricsLoading}
          />
        </div>
      </section>
      <section className="portfolio-aside">
        <Categories metrics={portfolioMetrics} loading={metricsLoading} />

        <Progress
          visible={visible}
          metrics={portfolioMetrics}
          loading={metricsLoading}
        />
      </section>
    </div>
  );
}
