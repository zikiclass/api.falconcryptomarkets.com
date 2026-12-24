"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  RefreshCw,
  Search,
  Users,
  TrendingUp,
  Activity,
  Pencil,
  Power,
  X,
} from "lucide-react";
import Swal from "sweetalert2";

import { getApi, postApi, notify } from "../lib/api";

const showError = (message: string, title = "Something went wrong") =>
  Swal.fire({
    icon: "error",
    title,
    text: message,
    confirmButtonText: "Okay",
    confirmButtonColor: "#31acee",
    heightAuto: false,
    customClass: {
      popup: "copy-swal-popup",
    },
  });

const showSuccess = (message: string, title = "Success") =>
  Swal.fire({
    icon: "success",
    title,
    text: message,
    confirmButtonText: "Continue",
    confirmButtonColor: "#31acee",
    heightAuto: false,
    customClass: {
      popup: "copy-swal-popup",
    },
  });

type Expert = {
  id: number;
  name: string;
  handle: string;
  image: string | null;
  bio: string | null;
  status: "active" | "inactive";
  profit_share: number;
  minimum_amount: number;

  win_rate: number;
  total_wins: number;
  total_losses: number;
  total_trades: number;

  followers: number;
  follower_capital: number;
  display_followers: number;
};

type Follower = {
  id: number;
  user_id: number;
  email: string;
  expert_name: string;
  account_mode: "real" | "demo";
  allocated_amount: number;
  copy_percentage: number;
  status: "active" | "stopped";
};

type CopyTrade = {
  id: number;
  reference: string;
  expert_id: number;
  expert_name: string;
  symbol: string;
  asset_type: string;
  direction: "buy" | "sell";
  account_mode: "real" | "demo";
  entry_price: number;
  duration_seconds: number;
  status: string;
  result: string | null;
  pnl_percentage: number | null;
  opened_at: string;
  expires_at: string;
  followers_count: number;
};
type CopyOverviewResponse = {
  success: boolean;
  data: {
    experts: Expert[];
    followers: Follower[];
    trades: CopyTrade[];
  };
};
type ExpertForm = {
  id?: number;
  name: string;
  handle: string;
  image: string;
  bio: string;
  profit_share: string;
  minimum_amount: string;
  total_wins: string;
  total_losses: string;
  total_trades: string;
  win_rate: string;
  display_followers: string;
};

const emptyExpert: ExpertForm = {
  name: "",
  handle: "",
  image: "",
  bio: "",
  profit_share: "10",
  minimum_amount: "10",
  total_wins: "0",
  total_losses: "0",
  total_trades: "0",
  win_rate: "0",
  display_followers: "0",
};

const money = (value: number | string) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

type AdminCopyTradingPanelProps = {
  userId?: number;
};

export default function AdminCopyTradingPanel({
  userId,
}: AdminCopyTradingPanelProps) {
  const [tab, setTab] = useState<"experts" | "followers" | "trades">("experts");
  const [expertImageFile, setExpertImageFile] = useState<File | null>(null);
  const [expertImagePreview, setExpertImagePreview] = useState("");
  const [experts, setExperts] = useState<Expert[]>([]);
  const [followers, setFollowers] = useState<Follower[]>([]);
  const [trades, setTrades] = useState<CopyTrade[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");

  const [showExpertForm, setShowExpertForm] = useState(false);
  const [expertForm, setExpertForm] = useState<ExpertForm>(emptyExpert);

  const [tradeForm, setTradeForm] = useState({
    expert_id: "",
    asset_type: "crypto",
    symbol: "BTCUSD",
    direction: "buy",
    account_mode: "demo",
    entry_price: "",
    duration_seconds: "300",
    wallet_currency: "USD",
  });

  async function settleTrade(tradeId: number) {
    const confirmation = await Swal.fire({
      title: "Settle real copy trade?",
      text: "This will settle the reserved funds for all followers. This action cannot be reversed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Settle trade",
      cancelButtonText: "Cancel",
    });

    if (!confirmation.isConfirmed) return;

    try {
      const response = (await postApi("admin_copy_settle_trade", {
        trade_id: tradeId,
      })) as {
        success: boolean;
        message?: string;
        data?: {
          trade_id: number;
          result: string;
          pnl_percentage: number;
          followers_settled: number;
        };
      };

      if (!response?.success) {
        throw new Error(response?.message || "Settlement failed.");
      }

      notify("success", "Real copy trade settled successfully.");
      await loadData();
    } catch (error: unknown) {
      notify(
        "error",
        error instanceof Error ? error.message : "Unable to settle copy trade.",
      );
    }
  }

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const response = (await getApi(
        "admin_copy_overview",
      )) as CopyOverviewResponse;

      setExperts(response.data?.experts ?? []);
      setFollowers(response.data?.followers ?? []);
      setTrades(response.data?.trades ?? []);
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to load copy trading records.";

      notify("error", message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateExpertField = (field: keyof ExpertForm, value: string) => {
    setExpertForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const openNewExpert = () => {
    setExpertForm(emptyExpert);
    setExpertImageFile(null);
    setExpertImagePreview("");
    setShowExpertForm(true);
  };

  const editExpert = (expert: Expert) => {
    setExpertForm({
      id: expert.id,
      name: expert.name,
      handle: expert.handle,
      image: expert.image || "",
      bio: expert.bio || "",
      profit_share: String(expert.profit_share ?? 10),
      minimum_amount: String(expert.minimum_amount ?? 10),
      display_followers: String(expert.display_followers ?? 0),

      total_wins: String(expert.total_wins ?? 0),
      total_losses: String(expert.total_losses ?? 0),
      total_trades: String(expert.total_trades ?? 0),
      win_rate: String(expert.win_rate ?? 0),
    });

    setExpertImageFile(null);
    setExpertImagePreview(expert.image || "");
    setShowExpertForm(true);
  };

  const handleExpertImageChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      void showError("Choose a JPG, PNG or WEBP image.", "Invalid Image");
      event.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      void showError("Image must not exceed 5MB.", "Image Too Large");
      event.target.value = "";
      return;
    }

    setExpertImageFile(file);
    setExpertImagePreview(URL.createObjectURL(file));
  };

  const saveExpert = async () => {
    const profitShare = Number(expertForm.profit_share);
    const minimum = Number(expertForm.minimum_amount);

    const wins = Number(expertForm.total_wins);
    const losses = Number(expertForm.total_losses);
    const totalTrades = Number(expertForm.total_trades);
    const winRate = Number(expertForm.win_rate);

    const displayFollowers = Number(expertForm.display_followers);

    if (!Number.isInteger(displayFollowers) || displayFollowers < 0) {
      await showError(
        "Displayed followers must be a non-negative whole number.",
        "Invalid Follower Count",
      );
      return;
    }

    if (!expertForm.name.trim() || !expertForm.handle.trim()) {
      await showError("Enter the trader name and username.", "Invalid Details");

      return;
    }

    if (!Number.isFinite(profitShare) || profitShare < 0 || profitShare > 50) {
      await showError(
        "Profit share must be between 0 and 50%.",
        "Invalid Profit Share",
      );
      return;
    }

    if (!Number.isFinite(minimum) || minimum <= 0) {
      await showError(
        "Enter a valid minimum allocation.",
        "Invalid Allocation",
      );
      return;
    }

    if (
      !Number.isInteger(wins) ||
      wins < 0 ||
      !Number.isInteger(losses) ||
      losses < 0 ||
      !Number.isInteger(totalTrades) ||
      totalTrades < 0
    ) {
      await showError(
        "Wins, losses and trades must be whole numbers.",
        "Invalid Statistics",
      );
      return;
    }

    if (wins + losses > totalTrades) {
      await showError(
        "Wins plus losses cannot exceed total trades.",
        "Invalid Statistics",
      );
      return;
    }

    if (!Number.isFinite(winRate) || winRate < 0 || winRate > 100) {
      await showError(
        "Win rate must be between 0 and 100%.",
        "Invalid Win Rate",
      );
      return;
    }

    setSaving(true);

    try {
      const formData = new FormData();

      if (expertForm.id) {
        formData.append("id", String(expertForm.id));
      }

      formData.append("name", expertForm.name.trim());
      formData.append("handle", expertForm.handle.trim());
      formData.append("bio", expertForm.bio.trim());
      formData.append("profit_share", String(profitShare));
      formData.append("minimum_amount", String(minimum));
      formData.append("display_followers", String(displayFollowers));
      // Expert performance statistics
      formData.append("total_wins", String(wins));
      formData.append("total_losses", String(losses));
      formData.append("total_trades", String(totalTrades));
      formData.append("win_rate", String(winRate));

      formData.append("existing_image", expertForm.image || "");

      if (expertImageFile) {
        formData.append("image_file", expertImageFile);
      }

      const response = (await postApi("admin_copy_expert_save", formData)) as {
        success?: boolean;
        message?: string;
        data?: {
          id: number;
          total_wins: number;
          total_losses: number;
          total_trades: number;
          win_rate: number;
        };
      };

      if (response?.success !== true) {
        throw new Error(
          response?.message || "Server did not confirm the expert update.",
        );
      }

      await Swal.fire({
        icon: "success",
        title: "Expert Saved",
        text: "The copy trader details have been updated successfully.",
        confirmButtonText: "Continue",
        confirmButtonColor: "#31acee",
        heightAuto: false,
      });

      setShowExpertForm(false);
      setExpertForm(emptyExpert);
      setExpertImageFile(null);
      setExpertImagePreview("");

      await loadData();
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Unable to Save Expert",
        text:
          error instanceof Error
            ? error.message
            : "Something went wrong while saving the expert.",
        confirmButtonText: "Okay",
        confirmButtonColor: "#31acee",
        heightAuto: false,
        customClass: {
          popup: "copy-swal-popup",
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleExpert = async (expert: Expert) => {
    const nextStatus = expert.status === "active" ? "inactive" : "active";

    const answer = await Swal.fire({
      title: `${nextStatus === "active" ? "Activate" : "Deactivate"} trader?`,
      text:
        nextStatus === "inactive"
          ? "Existing followers will remain recorded, but new copying and new allocations should be blocked."
          : "This trader will be available for new followers again.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Continue",
    });

    if (!answer.isConfirmed) return;

    try {
      await postApi("admin_copy_expert_status", {
        expert_id: expert.id,
        status: nextStatus,
      });

      notify("success", "Trader status updated.");
      await loadData();
    } catch (error: any) {
      notify("error", error?.message || "Unable to update trader status.");
    }
  };

  const openMasterTrade = async () => {
    const entry = Number(tradeForm.entry_price);
    const expertId = Number(tradeForm.expert_id);

    if (!expertId || !tradeForm.symbol.trim()) {
      notify("error", "Select a trader and enter a trading symbol.");
      return;
    }

    if (!Number.isFinite(entry) || entry <= 0) {
      notify("error", "Enter a valid entry price.");
      return;
    }

    const answer = await Swal.fire({
      title: "Open copy trade?",
      text: "This will create a master trade and calculate follower allocations. Ensure the server-side wallet reservation and balance checks are enabled before using real accounts.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Open trade",
    });

    if (!answer.isConfirmed) return;

    setSaving(true);

    try {
      await postApi("admin_copy_open_trade", {
        ...tradeForm,
        expert_id: expertId,
        entry_price: entry,
        duration_seconds: Number(tradeForm.duration_seconds),
      });

      notify("success", "Copy trade opened.");
      setTradeForm((previous) => ({
        ...previous,
        symbol: "",
        entry_price: "",
      }));
      await loadData();
    } catch (error: any) {
      notify(error?.message || "Unable to open copy trade.", "error");
    } finally {
      setSaving(false);
    }
  };

  const assignOutcome = async (trade: CopyTrade) => {
    const { value, isConfirmed } = await Swal.fire({
      title: "Set trade result",
      html: `
        <p style="margin-bottom:12px">
          Enter the trade profit/loss percentage.
          Positive = profit; negative = loss.
        </p>
        <input id="copy-pnl" type="number" step="0.01"
          class="swal2-input" placeholder="e.g. 5 or -3">
        <input id="copy-note" class="swal2-input"
          placeholder="Admin reason">
      `,
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Save outcome",
      preConfirm: () => {
        const pnl = Number(
          (document.getElementById("copy-pnl") as HTMLInputElement)?.value,
        );
        const note = (
          document.getElementById("copy-note") as HTMLInputElement
        )?.value.trim();

        if (!Number.isFinite(pnl) || pnl < -100 || pnl > 1000) {
          Swal.showValidationMessage(
            "Enter a percentage between -100 and 1000.",
          );
          return;
        }

        if (!note) {
          Swal.showValidationMessage("Enter a reason.");
          return;
        }

        return { pnl_percentage: pnl, admin_note: note };
      },
    });

    if (!isConfirmed || !value) return;

    try {
      await postApi("admin_copy_set_outcome", {
        trade_id: trade.id,
        ...value,
      });

      notify(
        "success",
        "Outcome saved. The trade can now be settled by the settlement process.",
      );

      await loadData();
    } catch (error: any) {
      notify(error?.message || "Unable to save trade outcome.", "error");
    }
  };

  const filteredExperts = experts.filter((expert) =>
    `${expert.name} ${expert.handle}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const filteredFollowers = followers.filter((follower) =>
    `${follower.email} ${follower.expert_name}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  const filteredTrades = trades.filter((trade) =>
    `${trade.reference} ${trade.symbol} ${trade.expert_name}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="copy-admin">
      <div className="copy-admin-heading">
        <div>
          <span className="copy-admin-eyebrow">MANAGEMENT CENTER</span>
          <h2>Copy Trading</h2>
          <p>Manage experts, followers and copy-trading activity.</p>
        </div>

        <button
          className="copy-admin-refresh"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="copy-admin-stats">
        <div className="copy-admin-stat">
          <Users />
          <span>Total experts</span>
          <strong>{experts.length}</strong>
        </div>

        <div className="copy-admin-stat">
          <Activity />
          <span>Active followers</span>
          <strong>
            {followers.filter((f) => f.status === "active").length}
          </strong>
        </div>

        <div className="copy-admin-stat">
          <TrendingUp />
          <span>Total trades</span>
          <strong>{trades.length}</strong>
        </div>
      </div>

      <div className="copy-admin-toolbar">
        <div className="copy-admin-tabs">
          {(["experts", "followers", "trades"] as const).map((item) => (
            <button
              key={item}
              className={tab === item ? "active" : ""}
              onClick={() => setTab(item)}
            >
              {item === "experts"
                ? "Experts"
                : item === "followers"
                  ? "Followers"
                  : "Trade history"}
            </button>
          ))}
        </div>

        <label className="copy-admin-search">
          <Search size={16} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search records..."
          />
        </label>
      </div>

      {loading ? (
        <div className="copy-admin-empty">Loading records...</div>
      ) : (
        <>
          {tab === "experts" && (
            <>
              <div className="copy-admin-section-heading">
                <div>
                  <h3>Copy traders</h3>
                  <p>Create and manage expert profiles.</p>
                </div>

                <button className="copy-admin-primary" onClick={openNewExpert}>
                  <Plus size={16} />
                  Add expert
                </button>
              </div>

              <div className="copy-admin-table-wrap">
                <table className="copy-admin-table">
                  <thead>
                    <tr>
                      <th>Expert</th>
                      <th>Followers</th>
                      <th>Follower capital</th>
                      <th>Profit fee</th>
                      <th>Minimum</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredExperts.map((expert) => (
                      <tr key={expert.id}>
                        <td>
                          <div className="copy-admin-expert">
                            {expert.image ? (
                              <img src={expert.image} alt="" />
                            ) : (
                              <div className="copy-admin-avatar">
                                {expert.name.charAt(0)}
                              </div>
                            )}
                            <div>
                              <strong>{expert.name}</strong>
                              <small>{expert.handle}</small>
                            </div>
                          </div>
                        </td>
                        <td>
                          {Number(
                            expert.display_followers ?? 0,
                          ).toLocaleString()}
                        </td>
                        <td>{money(expert.follower_capital)}</td>
                        <td>{expert.profit_share}%</td>
                        <td>{money(expert.minimum_amount)}</td>
                        <td>
                          <span
                            className={`copy-admin-status ${expert.status}`}
                          >
                            {expert.status}
                          </span>
                        </td>
                        <td>
                          <div className="copy-admin-actions">
                            <button
                              title="Edit expert"
                              onClick={() => editExpert(expert)}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              title="Change status"
                              onClick={() => toggleExpert(expert)}
                            >
                              <Power size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {filteredExperts.length === 0 && (
                      <tr>
                        <td colSpan={7}>No experts found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="copy-admin-section-heading copy-admin-trade-heading">
                <div>
                  <h3>Open trade for an expert</h3>
                  <p>Create a master trade for the selected expert.</p>
                </div>
              </div>

              <div className="copy-admin-form-grid">
                <label>
                  Copy trader
                  <select
                    value={tradeForm.expert_id}
                    onChange={(e) =>
                      setTradeForm({
                        ...tradeForm,
                        expert_id: e.target.value,
                      })
                    }
                  >
                    <option value="">Select expert</option>
                    {experts
                      .filter((e) => e.status === "active")
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name}
                        </option>
                      ))}
                  </select>
                </label>

                <label>
                  Asset type
                  <select
                    value={tradeForm.asset_type}
                    onChange={(e) =>
                      setTradeForm({
                        ...tradeForm,
                        asset_type: e.target.value,
                      })
                    }
                  >
                    <option value="forex">Forex</option>
                    <option value="crypto">Crypto</option>
                    <option value="stocks">Stocks</option>
                    <option value="indices">Indices</option>
                    <option value="commodities">Commodities</option>
                  </select>
                </label>

                <label>
                  Symbol
                  <select
                    value={tradeForm.symbol}
                    onChange={(e) =>
                      setTradeForm({
                        ...tradeForm,
                        symbol: e.target.value,
                      })
                    }
                  >
                    <option value="BTCUSD">BTC/USD</option>
                    <option value="ETHUSD">ETH/USD</option>
                    <option value="BNBUSD">BNB/USD</option>
                    <option value="SOLUSD">SOL/USD</option>
                    <option value="XRPUSD">XRP/USD</option>
                    <option value="ADAUSD">ADA/USD</option>
                    <option value="DOGEUSD">DOGE/USD</option>
                    <option value="EURUSD">EUR/USD</option>
                    <option value="GBPUSD">GBP/USD</option>
                    <option value="USDJPY">USD/JPY</option>
                    <option value="AUDUSD">AUD/USD</option>
                    <option value="USDCAD">USD/CAD</option>
                    <option value="XAUUSD">Gold (XAU/USD)</option>
                    <option value="XAGUSD">Silver (XAG/USD)</option>
                  </select>
                </label>

                <label>
                  Direction
                  <select
                    value={tradeForm.direction}
                    onChange={(e) =>
                      setTradeForm({
                        ...tradeForm,
                        direction: e.target.value,
                      })
                    }
                  >
                    <option value="buy">Buy</option>
                    <option value="sell">Sell</option>
                  </select>
                </label>

                <label>
                  Account type
                  <select
                    value={tradeForm.account_mode}
                    onChange={(e) =>
                      setTradeForm({
                        ...tradeForm,
                        account_mode: e.target.value,
                      })
                    }
                  >
                    <option value="demo">Demo</option>
                    <option value="real">Real</option>
                  </select>
                </label>

                <label>
                  Wallet currency
                  <input
                    value={tradeForm.wallet_currency}
                    onChange={(e) =>
                      setTradeForm({
                        ...tradeForm,
                        wallet_currency: e.target.value.toUpperCase(),
                      })
                    }
                  />
                </label>

                <label>
                  Entry price
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={tradeForm.entry_price}
                    onChange={(e) =>
                      setTradeForm({
                        ...tradeForm,
                        entry_price: e.target.value,
                      })
                    }
                  />
                </label>

                <label>
                  Duration
                  <select
                    value={tradeForm.duration_seconds}
                    onChange={(e) =>
                      setTradeForm({
                        ...tradeForm,
                        duration_seconds: e.target.value,
                      })
                    }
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
                className="copy-admin-primary copy-admin-open-trade"
                onClick={openMasterTrade}
                disabled={saving}
              >
                {saving ? "Processing..." : "Open copy trade"}
              </button>
            </>
          )}

          {tab === "followers" && (
            <>
              <div className="copy-admin-section-heading">
                <div>
                  <h3>Copy followers</h3>
                  <p>
                    Users currently following or previously following experts.
                  </p>
                </div>
              </div>

              <div className="copy-admin-table-wrap">
                <table className="copy-admin-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Expert</th>
                      <th>Account</th>
                      <th>Allocation</th>
                      <th>Copy percentage</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFollowers.map((follower) => (
                      <tr key={follower.id}>
                        <td>{follower.email}</td>
                        <td>{follower.expert_name}</td>
                        <td>{follower.account_mode}</td>
                        <td>{money(follower.allocated_amount)}</td>
                        <td>{follower.copy_percentage}%</td>
                        <td>
                          <span
                            className={`copy-admin-status ${follower.status}`}
                          >
                            {follower.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredFollowers.length === 0 && (
                      <tr>
                        <td colSpan={6}>No followers found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {tab === "trades" && (
            <>
              <div className="copy-admin-section-heading">
                <div>
                  <h3>Copy trade history</h3>
                  <p>Monitor master trades and assign their outcomes.</p>
                </div>
              </div>

              <div className="copy-admin-table-wrap">
                <table className="copy-admin-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Expert</th>
                      <th>Symbol</th>
                      <th>Direction</th>
                      <th>Account</th>
                      <th>Followers</th>
                      <th>Status</th>
                      <th>Outcome</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTrades.map((trade) => (
                      <tr key={trade.id}>
                        <td>{trade.reference}</td>
                        <td>{trade.expert_name}</td>
                        <td>{trade.symbol}</td>
                        <td>{trade.direction.toUpperCase()}</td>
                        <td>{trade.account_mode}</td>
                        <td>{trade.followers_count}</td>
                        <td>
                          <span className={`copy-admin-status ${trade.status}`}>
                            {trade.status}
                          </span>
                        </td>
                        <td>
                          {trade.status === "open" &&
                          trade.pnl_percentage === null ? (
                            <button
                              className="copy-admin-small-primary"
                              onClick={() => assignOutcome(trade)}
                            >
                              Set result
                            </button>
                          ) : trade.status === "open" &&
                            trade.account_mode === "real" &&
                            trade.pnl_percentage !== null ? (
                            <div className="copy-admin-actions">
                              <span>
                                {trade.result || "Outcome assigned"} (
                                {trade.pnl_percentage}%)
                              </span>

                              <button
                                className="copy-admin-small-primary"
                                onClick={() => settleTrade(trade.id)}
                              >
                                Settle trade
                              </button>
                            </div>
                          ) : (
                            <span>{trade.result || "—"}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {filteredTrades.length === 0 && (
                      <tr>
                        <td colSpan={8}>No copy trades found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {showExpertForm && (
        <div
          className="copy-admin-modal-backdrop"
          onClick={() => setShowExpertForm(false)}
        >
          <div
            className="copy-admin-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="copy-admin-modal-heading">
              <div>
                <h3>{expertForm.id ? "Edit expert" : "Add expert"}</h3>
                <p>Configure the copy trader profile.</p>
              </div>
              <button onClick={() => setShowExpertForm(false)}>
                <X size={19} />
              </button>
            </div>

            <div className="copy-admin-modal-fields">
              <label>
                Expert name
                <input
                  value={expertForm.name}
                  onChange={(e) => updateExpertField("name", e.target.value)}
                  placeholder="John Vasquez"
                />
              </label>

              <label>
                Username / handle
                <input
                  value={expertForm.handle}
                  onChange={(e) => updateExpertField("handle", e.target.value)}
                  placeholder="@johnvasquez"
                />
              </label>

              <label>
                Expert profile image
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleExpertImageChange}
                />
                {expertImagePreview && (
                  <div className="copy-admin-image-preview">
                    <img
                      src={expertImagePreview}
                      alt="Expert preview"
                      width={120}
                      height={120}
                      style={{
                        width: 120,
                        height: 120,
                        objectFit: "cover",
                        borderRadius: 12,
                      }}
                    />
                  </div>
                )}
              </label>

              <label>
                Description
                <textarea
                  value={expertForm.bio}
                  onChange={(e) => updateExpertField("bio", e.target.value)}
                  rows={3}
                />
              </label>

              <label>
                Profit fee (% of positive follower profit)
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.01"
                  value={expertForm.profit_share}
                  onChange={(e) =>
                    updateExpertField("profit_share", e.target.value)
                  }
                />
              </label>

              <label>
                Minimum allocation
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={expertForm.minimum_amount}
                  onChange={(e) =>
                    updateExpertField("minimum_amount", e.target.value)
                  }
                />
              </label>
              <label>
                Displayed follower count
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={expertForm.display_followers}
                  onChange={(e) =>
                    updateExpertField("display_followers", e.target.value)
                  }
                  placeholder="e.g. 1250"
                />
                <small>
                  Public-facing follower figure. This does not change actual
                  follower records.
                </small>
              </label>
              <div className="copy-admin-performance-heading">
                <h4>Expert performance statistics</h4>
                <p>
                  Enter the expert's documented historical performance figures.
                </p>
              </div>

              <label>
                Total wins
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={expertForm.total_wins}
                  onChange={(e) =>
                    updateExpertField("total_wins", e.target.value)
                  }
                  placeholder="e.g. 85"
                />
              </label>

              <label>
                Total losses
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={expertForm.total_losses}
                  onChange={(e) =>
                    updateExpertField("total_losses", e.target.value)
                  }
                  placeholder="e.g. 15"
                />
              </label>

              <label>
                Total trades
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={expertForm.total_trades}
                  onChange={(e) =>
                    updateExpertField("total_trades", e.target.value)
                  }
                  placeholder="e.g. 100"
                />
              </label>

              <label>
                Win rate (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={expertForm.win_rate}
                  onChange={(e) =>
                    updateExpertField("win_rate", e.target.value)
                  }
                  placeholder="e.g. 85"
                />
              </label>
            </div>

            <div className="copy-admin-modal-footer">
              <button
                className="copy-admin-secondary"
                onClick={() => setShowExpertForm(false)}
              >
                Cancel
              </button>
              <button
                className="copy-admin-primary"
                onClick={saveExpert}
                disabled={saving}
              >
                {saving ? "Saving..." : "Save expert"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
