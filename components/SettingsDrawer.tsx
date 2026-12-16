"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  X,
  CreditCard,
  UserRoundCheck,
  UserRound,
  KeyRound,
  ContactRound,
  Settings,
  CirclePlus,
  CircleMinus,
  Coins,
  Palette,
  Copy,
  Cpu,
  Users,
  Layers,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { getApi, postApi, type User } from "../lib/api";
import { navigate } from "../lib/navigation";
import { useBrand, BrandingSettings } from "./Branding";
import AdminPaymentMethods from "./AdminPaymentMethods";
type Item = { name: string; desc: string; icon: LucideIcon };
const payments: Item[] = [
  { name: "Payments", desc: "Deposit and Withdraw", icon: CreditCard },
];
const profile: Item[] = [
  {
    name: "Verification",
    desc: "Verification and confirmation of identity",
    icon: UserRoundCheck,
  },
  { name: "Personal", desc: "Your personal information", icon: UserRound },
  { name: "Security", desc: "Email, password and 2FA", icon: KeyRound },
];
const setup: Item[] = [
  {
    name: "Account",
    desc: "Language, currency and account",
    icon: ContactRound,
  },
];
const admins: Item[] = [
  { name: "General", desc: "Manage general admin settings", icon: Settings },
  { name: "Add bank", desc: "Add bank to the platform", icon: CirclePlus },
  { name: "Add crypto", desc: "Add crypto to the platform", icon: Coins },
  { name: "Withdrawal", desc: "Manage withdrawal settings", icon: CircleMinus },
  { name: "Interface", desc: "Manage interface settings", icon: Palette },
  { name: "Copy Experts", desc: "Manage copy expert settings", icon: Copy },
  { name: "Mining", desc: "Manage mining settings", icon: Cpu },
  { name: "Referrals", desc: "Manage referral settings", icon: Users },
  { name: "Cards", desc: "Manage card settings", icon: CreditCard },
  { name: "Levels", desc: "Manage levels", icon: Layers },
];
export default function SettingsDrawer({
  user,
  setUser,
  open,
  onClose,
}: {
  user: User;
  setUser: (u: User) => void;
  open: boolean;
  onClose: () => void;
}) {
  const { brand } = useBrand();
  const [view, setView] = useState(""),
    [name, setName] = useState(user.name),
    [current, setCurrent] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState("");
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) {
      setView("");
      setMsg("");
      dialog.current?.focus();
    }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && dialog.current) {
        const els = Array.from(
          dialog.current.querySelectorAll<HTMLElement>(
            "button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]",
          ),
        );
        if (!els.length) return;
        const first = els[0],
          last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [open, onClose]);
  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg("");
    try {
      const r = await postApi<{ user: User }>("profile", { name });
      setUser(r.user);
      setMsg("Profile saved.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Unable to save.");
    } finally {
      setBusy(false);
    }
  }
  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    if (password !== confirm) {
      setMsg("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await postApi("change_password", { current, password });
      setCurrent("");
      setPassword("");
      setConfirm("");
      setMsg("Password changed. Other sessions have been signed out.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Unable to change password.");
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await postApi("logout");
      navigate("/login/");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Unable to sign out.");
    }
  }
  const list = (items: Item[]) => (
    <div>
      {items.map(({ name, desc, icon: Icon }) => (
        <button
          className="settings-option"
          key={name}
          onClick={() => {
            setView(name);
            setMsg("");
          }}
        >
          <Icon size={17} />
          <span>
            <strong>{name}</strong>
            <small>{desc}</small>
          </span>
        </button>
      ))}
    </div>
  );
  if (!open) return null;
  return (
    <div className="settings-layer">
      <button
        className="settings-scrim"
        aria-label="Close settings"
        onClick={onClose}
      />
      <div
        ref={dialog}
        tabIndex={-1}
        className="settings-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={view ? `${view} Settings` : "Settings"}
      >
        <div className="settings-drawer-head">
          <button
            aria-label={view ? "Back to settings" : "Close settings"}
            onClick={() => (view ? setView("") : onClose())}
          >
            <ArrowLeft size={15} />
          </button>
          <strong>{view ? `${view} Settings` : "Settings"}</strong>
          <button
            className="drawer-close"
            aria-label="Close settings"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="settings-content">
          {!view && (
            <>
              <div className="settings-person">
                <img src="/assets/avatar-placeholder.svg" alt="" />
                <span>
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </span>
              </div>
              {list(payments)}
              <h3>Profile</h3>
              {list(profile)}
              <h3>Setup</h3>
              {list(setup)}
              {user.role === "admin" && (
                <>
                  <h3>Admin</h3>
                  {list(admins)}
                </>
              )}
              <button className="settings-option" onClick={logout}>
                <LogOut size={17} />
                <strong>Logout</strong>
              </button>
            </>
          )}
          {view === "Personal" && (
            <form className="drawer-form" onSubmit={saveProfile}>
              <label>
                Profile picture:
                <div className="drawer-input" style={{ color: "#35aeed" }}>
                  Profile image preview
                </div>
              </label>
              <label>
                Name:
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  minLength={2}
                  maxLength={100}
                  required
                />
              </label>
              <label>
                Country:
                <input value={user.country_code || "Not provided"} readOnly />
              </label>
              <label>
                Phone number:
                <input value={user.phone_e164 || "Not provided"} readOnly />
              </label>
              <button className="drawer-primary" disabled={busy}>
                Save
              </button>
              <label>
                Email address:
                <input value={user.email} readOnly />
              </label>
            </form>
          )}
          {view === "Security" && (
            <>
              <form className="drawer-form" onSubmit={changePassword}>
                <div>
                  <strong>Password</strong>
                  <small>Edit your sign-in password.</small>
                </div>
                <label>
                  Current password
                  <input
                    type="password"
                    autoComplete="current-password"
                    placeholder="Current password"
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                    required
                  />
                </label>
                <label>
                  New password:
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Your new password (10 characters minimum)"
                    minLength={10}
                    maxLength={72}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Confirm new password:
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Retype your new password"
                    minLength={10}
                    maxLength={72}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    required
                  />
                </label>
                <button className="drawer-primary" disabled={busy}>
                  SAVE
                </button>
              </form>
              <div className="drawer-block">
                <strong>Two-factor authentication</strong>
                <small>An authenticator is required when signing in.</small>
              </div>
              <div className="drawer-block">
                <strong>Delete account</strong>
                <small>
                  Account deletion is not available in this preview.
                </small>
              </div>
            </>
          )}
          {view === "Verification" && (
            <p className="drawer-muted">
              Verification is not connected in this preview.
            </p>
          )}
          {view === "Account" && (
            <div className="drawer-form">
              <label>
                Currency:
                <select defaultValue="USD">
                  <option>USD (US Dollar)</option>
                  <option>EUR (Euro)</option>
                  <option>GBP (British Pound)</option>
                </select>
              </label>
              <label>
                Language:
                <select defaultValue="English">
                  <option>English</option>
                  <option>French</option>
                  <option>Spanish</option>
                </select>
              </label>
              <button className="drawer-primary" disabled>
                Save
              </button>
              <small>Preferences are illustrative and are not saved.</small>
            </div>
          )}
          {view === "Payments" && (
            <div className="drawer-form">
              <p>Deposit and Withdraw</p>
              <button
                className="drawer-primary"
                onClick={() => navigate("/deposit/")}
              >
                Deposit
              </button>
              <button
                className="drawer-primary"
                onClick={() => navigate("/withdraw/")}
              >
                Withdraw
              </button>
              <small>Financial services are unavailable in this preview.</small>
            </div>
          )}
          {(view === "Interface" || view === "General") &&
            user.role === "admin" && (
              <>
                <p className="drawer-muted">
                  Site name, logo and accent colour
                </p>
                <BrandingSettings />
              </>
            )}

          {admins.some((x) => x.name === view) && user.role === "admin" && (
            <>
              {view === "Add bank" && <AdminPaymentMethods type="bank" />}

              {view === "Add crypto" && <AdminPaymentMethods type="crypto" />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
