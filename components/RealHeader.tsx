"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  House,
  Menu,
  Settings,
  LogOut,
  Bell,
  SquarePlus,
  SquareMinus,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  X,
  Copy,
  Check,
  ShieldCheck,
  Wallet,
  BriefcaseBusiness,
  Gem,
  Star,
} from "lucide-react";
import LanguageSwitcher from "./LanguageSwitcher";
import { getApi, postApi, type User } from "../lib/api";
import { navigate } from "../lib/navigation";
import { money, useSandbox } from "./SandboxContext";
import IdentityVerification from "./IdentityVerification";
type Note = {
  id: number;
  type: string;
  title: string;
  message: string;
  reference: string | null;
  is_read: number;
  created_at: string;
};
type WalletBalance = {
  currency: string;
  balance: string | number;
};
const levels = [
  ["Starter", "$150,000", "◆"],
  ["Bronze", "$300,000", "◆"],
  ["Silver", "$500,000", "✦"],
  ["Gold", "$1,000,000", "★"],
  ["VIP", "$5,000,000", "◆"],
];
export default function RealHeader({
  openMenu,
  user,
  section,
}: {
  openMenu: () => void;
  user: User;
  section: string;
}) {
  const [verificationOpen, setVerificationOpen] = useState(false);
  const { summary, mode, setMode, walletTotal } = useSandbox();
  const [profile, setProfile] = useState(false),
    [account, setAccount] = useState(false),
    [upgrade, setUpgrade] = useState(false),
    [level, setLevel] = useState("VIP"),
    [open, setOpen] = useState(false),
    [message, setMessage] = useState(""),
    [notes, setNotes] = useState<Note[]>([]),
    [unread, setUnread] = useState(0),
    [busy, setBusy] = useState(false),
    [copied, setCopied] = useState(false);
  const [realWallets, setRealWallets] = useState<WalletBalance[]>([]);
  const [demoWallets, setDemoWallets] = useState<WalletBalance[]>([]);
  const [demoWalletLoading, setDemoWalletLoading] = useState(false);
  const [walletLoading, setWalletLoading] = useState(true);
  type VerificationStatus = "none" | "pending" | "approved" | "rejected";

  const [verificationStatus, setVerificationStatus] =
    useState<VerificationStatus>("none");

  const [verificationLoading, setVerificationLoading] = useState(true);

  const loadVerificationStatus = useCallback(async () => {
    setVerificationLoading(true);

    try {
      const response: any = await getApi("my_identity_verification");

      const result = response?.data ?? response;

      const status = String(
        result?.verification?.status ?? result?.status ?? "none",
      ).toLowerCase();

      if (
        status === "pending" ||
        status === "approved" ||
        status === "rejected"
      ) {
        setVerificationStatus(status);
      } else {
        setVerificationStatus("none");
      }
    } catch (error) {
      console.error("Unable to load verification status:", error);
    } finally {
      setVerificationLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadVerificationStatus();

    const refresh = () => void loadVerificationStatus();

    window.addEventListener("verification:refresh", refresh);

    return () => {
      window.removeEventListener("verification:refresh", refresh);
    };
  }, [loadVerificationStatus]);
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

  const activeWallets = mode === "real" ? realWallets : demoWallets;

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

  const balanceLabel = walletLoading
    ? "Loading..."
    : formattedWallets.length
      ? formattedWallets.map((wallet) => wallet.display).join(" / ")
      : "$0.00";
  const avatar = useRef<HTMLButtonElement>(null);
  const title = section
    .split("-")
    .map((s) => s[0].toUpperCase() + s.slice(1))
    .join(" ");
  const load = useCallback(async () => {
    try {
      const r = await getApi<{
        notifications: Note[];
        unread_count: number;
      }>("my_notifications");

      setNotes(r.notifications || []);
      setUnread(Number(r.unread_count || 0));
      setMessage("");
    } catch (error) {
      console.error("Unable to load notifications:", error);
      setMessage("Unable to load notifications.");
    }
  }, []);
  useEffect(() => {
    void load();
    const id = setInterval(() => void load(), 30000);
    const refresh = () => void load(),
      toggle = () => {
        setProfile(false);
        setAccount(false);
        setOpen((v) => !v);
        void load();
      };
    window.addEventListener("support:refresh", refresh);
    window.addEventListener("support:toggle-notifications", toggle);
    return () => {
      clearInterval(id);
      window.removeEventListener("support:refresh", refresh);
      window.removeEventListener("support:toggle-notifications", toggle);
    };
  }, [load]);
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProfile(false);
        setAccount(false);
        setUpgrade(false);
        setOpen(false);
        avatar.current?.focus();
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, []);
  async function logout() {
    try {
      await postApi("logout");
      navigate("/login/");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to sign out.");
    }
  }
  async function read() {
    setBusy(true);
    try {
      await postApi("notifications_read_all");
      await load();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Unable to update notifications.",
      );
    } finally {
      setBusy(false);
    }
  }
  const [readingId, setReadingId] = useState<number | null>(null);

  async function markNotificationRead(n: Note, shouldNavigate = false) {
    if (readingId !== null) return;

    setReadingId(n.id);

    try {
      if (Number(n.is_read) === 0) {
        await postApi("notification_read", { id: n.id });

        setNotes((previous) =>
          previous.map((item) =>
            item.id === n.id ? { ...item, is_read: 1 } : item,
          ),
        );

        setUnread((previous) => Math.max(0, previous - 1));
      }

      if (shouldNavigate) {
        setOpen(false);

        const type = n.type.toLowerCase();

        if (type === "deposit") {
          navigate("/deposit/");
        } else if (type === "withdrawal") {
          navigate("/withdraw/");
        } else {
          navigate("/support/");
        }
      }
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to update notification.",
      );
    } finally {
      setReadingId(null);
    }
  }
  const go = (path: string) => {
    setProfile(false);
    setAccount(false);
    setUpgrade(false);
    setOpen(false);

    if (path === "settings") {
      window.dispatchEvent(new Event("settings:open"));
      return;
    }

    navigate("/" + path + "/");
  };
  const initials =
    user.name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((x) => x[0])
      .join("")
      .toUpperCase() || "U";
  const values = [
    ["Total Deposits", mode === "real" ? "$318,721.6161" : "$0.00"],
    ["Total Withdrawals", mode === "real" ? "$1,435,219.6604" : "$0.00"],
    ["Total Profits", mode === "real" ? "$1,448,287.00" : "$0.00"],
    ["Total trades", mode === "real" ? "29" : "0"],
  ];

  return (
    <header className="topbar">
      <div className="page-title">
        <button className="hamburger" onClick={openMenu} aria-label="Open menu">
          <Menu size={18} />
        </button>
        <House className="title-house" size={16} />
        <span className="desktop-page-title">{title}</span>
      </div>
      <div className="top-actions">
        <LanguageSwitcher />
        <div className="account-switch-wrap">
          <button
            className="account-switch"
            aria-label="Switch account"
            aria-expanded={account}
            onClick={() => {
              setAccount((v) => !v);
              setProfile(false);
              setOpen(false);
            }}
          >
            <span className="account-switch-balance">{balanceLabel}</span>

            <em>{mode.toUpperCase()}</em>
            <ChevronDown size={14} />
          </button>

          {account && (
            <div className="account-switch-menu" role="menu">
              {(["real", "demo"] as const).map((m) => {
                const wallets = m === "real" ? realWallets : demoWallets;

                const walletLabel = walletLoading
                  ? "Loading balances..."
                  : wallets.length
                    ? wallets
                        .map((wallet) => {
                          const currency = wallet.currency.toUpperCase();
                          const symbol =
                            currencySymbols[currency] || `${currency} `;

                          const amount = Number(
                            wallet.balance || 0,
                          ).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          });

                          return `${symbol}${amount}`;
                        })
                        .join(" / ")
                    : "$0.00";

                return (
                  <button
                    role="menuitem"
                    key={m}
                    className={mode === m ? "selected" : ""}
                    onClick={() => {
                      setMode(m);
                      setAccount(false);
                    }}
                  >
                    <span className={"switch-icon " + m}>
                      {m === "real" ? (
                        <Wallet size={19} />
                      ) : (
                        <BriefcaseBusiness size={19} />
                      )}
                    </span>

                    <span className="account-switch-details">
                      <strong>
                        {m === "real" ? "Real account" : "Demo account"}
                      </strong>
                      <small>{walletLabel}</small>
                    </span>

                    {mode === m && <Check size={16} />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        <div className="relative">
          <button
            className="top-icon notification-button"
            aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
            aria-expanded={open}
            onClick={() => {
              setOpen(!open);
              setProfile(false);
              setAccount(false);
              void load();
            }}
          >
            <Bell size={18} />
            {unread > 0 && (
              <span className="notification-count">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </button>
          {open && (
            <div className="real-notifications">
              <div className="notifications-heading">
                <strong>Notifications</strong>
                <button onClick={read} disabled={busy || !unread}>
                  Mark all read
                </button>
              </div>
              {message && <p role="status">{message}</p>}
              {notes.length === 0 ? (
                <div className="notification-empty">
                  <Bell size={25} />
                  <strong>No notifications yet</strong>
                  <span>New account updates will appear here.</span>
                </div>
              ) : (
                <div className="notification-list">
                  {notes.map((n) => {
                    const isUnread = Number(n.is_read) === 0;

                    return (
                      <div
                        className={
                          "notification-row " + (isUnread ? "unread" : "read")
                        }
                        key={n.id}
                      >
                        <button
                          type="button"
                          className="notification-open"
                          onClick={() => void markNotificationRead(n, true)}
                        >
                          <span className="notification-indicator">
                            {isUnread && <span />}
                          </span>

                          <span className="notification-content">
                            <strong>{n.title}</strong>
                            <span>{n.message}</span>

                            {n.reference && (
                              <small>Reference: {n.reference}</small>
                            )}

                            <small className="notification-date">
                              {n.created_at.replace("T", " ").slice(0, 16)}
                            </small>
                          </span>

                          <ChevronRight size={16} />
                        </button>

                        {isUnread && (
                          <button
                            type="button"
                            className="notification-mark-read"
                            disabled={readingId === n.id}
                            onClick={() => void markNotificationRead(n)}
                          >
                            {readingId === n.id ? "Saving..." : "Mark as read"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
        <button
          ref={avatar}
          className="avatar vip-avatar"
          aria-label="Profile menu"
          aria-expanded={profile}
          onClick={() => {
            setProfile((v) => !v);
            setAccount(false);
            setOpen(false);
          }}
        >
          <img src="/assets/avatar-placeholder.svg" alt="" />
        </button>
      </div>
      {(profile || account) && (
        <button
          className="header-click-away"
          aria-label="Close menu"
          onClick={() => {
            setProfile(false);
            setAccount(false);
          }}
        />
      )}
      {profile && (
        <aside className="profile-popover" aria-label="Your account">
          <div className="vip-profile-head">
            <div className="profile-avatar">{initials}</div>
            <div className="profile-person">
              <strong data-user-content>{user.name}</strong>
              <small data-user-content>{user.email}</small>
              <small>
                UID: {user.id}{" "}
                <button
                  aria-label="Copy user ID"
                  onClick={() => {
                    void navigator.clipboard?.writeText(String(user.id));
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1600);
                  }}
                >
                  {copied ? <Check size={12} /> : <Copy size={12} />}
                </button>
              </small>
            </div>
            <span className="vip-shine">VIP</span>
            <button
              className="upgrade-link"
              onClick={() => {
                setUpgrade(true);
                setProfile(false);
              }}
            >
              Upgrade <ChevronRight size={14} />
            </button>
          </div>
          <div className="profile-body">
            <div className={`verify-box verification-${verificationStatus}`}>
              <div>
                <span className="verify-symbol">
                  {verificationStatus === "approved" ? (
                    <ShieldCheck size={19} />
                  ) : (
                    <ShieldCheck size={19} />
                  )}
                </span>

                <span>
                  <strong>Verification</strong>

                  <small>
                    {verificationLoading
                      ? "Checking verification status..."
                      : verificationStatus === "approved"
                        ? "Your identity has been verified"
                        : verificationStatus === "pending"
                          ? "Your documents are being reviewed"
                          : verificationStatus === "rejected"
                            ? "Your verification was rejected"
                            : "Confirm your identity"}
                  </small>
                </span>
              </div>

              {!verificationLoading && (
                <>
                  {verificationStatus === "approved" ? (
                    <span className="verification-result approved">
                      <Check size={15} />
                      Verified
                    </span>
                  ) : verificationStatus === "pending" ? (
                    <span className="verification-result pending">Pending</span>
                  ) : verificationStatus === "rejected" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProfile(false);
                        setAccount(false);
                        setOpen(false);
                        setVerificationOpen(true);
                      }}
                    >
                      Resubmit
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setProfile(false);
                        setAccount(false);
                        setOpen(false);
                        setVerificationOpen(true);
                      }}
                    >
                      Verify now
                    </button>
                  )}
                </>
              )}
            </div>
            <div className="profile-label">Quick links</div>
            <div className="profile-links">
              <button onClick={() => go("deposit")}>
                <SquarePlus size={16} />
                Add funds
              </button>
              <button onClick={() => go("withdraw")}>
                <SquareMinus size={16} />
                Withdraw
              </button>
              <button onClick={() => go("settings")}>
                <Settings size={16} />
                Settings
              </button>
              <button onClick={logout}>
                <LogOut size={16} />
                Log out
              </button>
            </div>
            <div className="profile-label summary-label">
              Account Summary <small>· illustrative</small>
            </div>
            <div className="profile-summary">
              {values.map(([name, value]) => (
                <div key={name}>
                  <span>{name}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            {message && <p role="status">{message}</p>}
          </div>
        </aside>
      )}
      {upgrade && (
        <div className="upgrade-overlay" onClick={() => setUpgrade(false)}>
          <section
            className="upgrade-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Account upgrade"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="upgrade-head">
              <strong>Account upgrade</strong>
              <button
                aria-label="Close upgrade"
                onClick={() => setUpgrade(false)}
              >
                <X size={18} />
              </button>
            </div>
            <p>
              Upgrade your account now to enjoy premium perks, increased maximum
              balance, and additional features
            </p>
            <small>Levels</small>
            <div className="level-list">
              {levels.map(([name, value, icon]) => (
                <div
                  key={name}
                  className={"level-card " + (level === name ? "selected" : "")}
                >
                  <button onClick={() => setLevel(level === name ? "" : name)}>
                    <span className={"level-icon " + name.toLowerCase()}>
                      {icon}
                    </span>
                    {name}
                    {name === "VIP" && (
                      <span className="current-level">Your current level</span>
                    )}
                    <span className="level-spacer" />
                    {name === "VIP" && (
                      <span className="level-percent">100%</span>
                    )}
                    {level === name ? (
                      <ChevronUp size={15} />
                    ) : (
                      <ChevronDown size={15} />
                    )}
                  </button>
                  {level === name && (
                    <div className="level-detail">
                      <span>Maximum account balance</span>
                      <strong>{value}</strong>
                    </div>
                  )}
                </div>
              ))}
            </div>
            <button className="primary-btn upgrade-request" disabled>
              Request upgrade
            </button>
          </section>
        </div>
      )}
      {verificationOpen && (
        <div
          className="verification-modal-overlay"
          onClick={() => setVerificationOpen(false)}
        >
          <section
            className="verification-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Identity verification"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="verification-modal-header">
              <div>
                <strong>Identity Verification</strong>
                <small>Verify your identity to secure your account.</small>
              </div>

              <button
                type="button"
                aria-label="Close verification"
                onClick={() => setVerificationOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="verification-modal-body">
              <IdentityVerification />
            </div>
          </section>
        </div>
      )}
    </header>
  );
}
