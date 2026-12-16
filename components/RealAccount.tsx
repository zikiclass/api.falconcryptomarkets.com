"use client";
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, UserRound, Activity, LockKeyhole } from "lucide-react";
import { getApi, postApi, type User } from "../lib/api";
import { navigate } from "../lib/navigation";
import Support from "./Support";
type Event = {
  event: string;
  created_at: string;
  name?: string | null;
  id?: number;
};
const eventLabel = (s: string) =>
  s
    .replace(/_/g, " ")
    .replace(/^admin update:.*/, "Admin changed account access");
const date = (s?: string | null) =>
  s ? s.replace("T", " ").slice(0, 16) : "Not yet";
export function AccountHome({ user }: { user: User }) {
  const [events, setEvents] = useState<Event[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    getApi<{ events: Event[] }>("account_activity")
      .then((r) => setEvents(r.events))
      .catch((e) => setError(e.message));
  }, []);
  return (
    <>
      <div className="section-card real-welcome">
        <div>
          <p>ACCOUNT OVERVIEW</p>
          <h1>
            Welcome back, <span data-user-content>{user.name}</span>
          </h1>
          <p>
            Your profile and security information are loaded from your account.
          </p>
        </div>
        <ShieldCheck size={38} />
      </div>
      <div className="real-grid">
        <article className="section-card">
          <UserRound size={22} />
          <h2>Account</h2>
          <p data-user-content>{user.email}</p>
          <p>Role: {user.role}</p>
          <p>Country: {user.country_code || "Not provided"}</p>
          <button className="text-link" onClick={() => navigate("/settings/")}>
            View settings →
          </button>
        </article>
        <article className="section-card">
          <LockKeyhole size={22} />
          <h2>Security</h2>
          <p>Authenticator verification is active for this session.</p>
          <p>Last sign-in: {date(user.last_login)}</p>
        </article>
        <article className="section-card">
          <Activity size={22} />
          <h2>Investment services</h2>
          <p>
            Not connected. No real balance, account holdings, prices or trades
            are available yet.
          </p>
        </article>
      </div>
      <div className="section-card">
        <h2>Recent account activity</h2>
        {error && <p role="alert">{error}</p>}
        {events.length === 0 && !error ? (
          <p className="section-subtitle">No activity to display.</p>
        ) : (
          events.map((e, i) => (
            <div className="activity-row" key={i}>
              <span>{eventLabel(e.event)}</span>
              <small>{date(e.created_at)}</small>
            </div>
          ))
        )}
      </div>
    </>
  );
}
export function AccountSettings({
  user,
  setUser,
}: {
  user: User;
  setUser: (u: User) => void;
}) {
  const [name, setName] = useState(user.name),
    [current, setCurrent] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [busy, setBusy] = useState(false),
    [msg, setMsg] = useState("");
  async function update(e: React.FormEvent) {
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
  async function change(e: React.FormEvent) {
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
      setMsg(
        "Password changed. Other existing sessions are not automatically signed out.",
      );
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Unable to change password.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="section-card">
      <h1>Account settings</h1>
      <p className="section-subtitle">
        Your account details are stored in the database.
      </p>
      <div className="real-grid settings-grid">
        <form className="sandbox-product-form" onSubmit={update}>
          <h2>Profile</h2>
          <label>
            Name
            <input
              className="sandbox-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              required
            />
          </label>
          <label>
            Email
            <input className="sandbox-input" value={user.email} readOnly />
          </label>
          <label>
            Country
            <input
              className="sandbox-input"
              value={user.country_code || "Not provided"}
              readOnly
            />
          </label>
          <label>
            Phone
            <input
              className="sandbox-input"
              value={user.phone_e164 || "Not provided"}
              readOnly
            />
          </label>
          <button className="primary-btn" disabled={busy}>
            Save name
          </button>
        </form>
        <form id="security" className="sandbox-product-form" onSubmit={change}>
          <h2>Change password</h2>
          <label>
            Current password
            <input
              className="sandbox-input"
              type="password"
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
              required
            />
          </label>
          <label>
            New password
            <input
              className="sandbox-input"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={10}
              maxLength={72}
              required
            />
          </label>
          <label>
            Confirm new password
            <input
              className="sandbox-input"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              minLength={10}
              maxLength={72}
              required
            />
          </label>
          <button className="primary-btn" disabled={busy}>
            Change password
          </button>
          <p className="section-subtitle">
            Authenticator verification is required at sign-in. Automatic
            recovery is not connected.
          </p>
        </form>
      </div>
      {msg && (
        <p className="sandbox-message" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}
export function RealAdmin({ currentUser }: { currentUser: User }) {
  const [tab, setTab] = useState<"Users" | "Activity" | "Support">("Users"),
    [users, setUsers] = useState<User[]>([]),
    [events, setEvents] = useState<Event[]>([]),
    [query, setQuery] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      const [u, a] = await Promise.all([
        getApi<{ users: User[] }>("admin_users"),
        getApi<{ events: Event[] }>("admin_audit"),
      ]);
      setUsers(u.users);
      setEvents(a.events);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load users.");
    }
  }, []);
  useEffect(() => {
    void reload();
  }, [reload]);
  async function update(target: User, role: User["role"], status: string) {
    if (
      !confirm(
        `Change access for ${target.name}? Role: ${role}. Status: ${status}.`,
      )
    )
      return;
    setBusy(true);
    try {
      await postApi("admin_update_user", { id: target.id, role, status });
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update access.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="section-card">
      <div className="section-tabs">
        <button
          className={tab === "Users" ? "active" : ""}
          onClick={() => {
            setTab("Users");
            void reload();
          }}
        >
          Users
        </button>
        <button
          className={tab === "Activity" ? "active" : ""}
          onClick={() => {
            setTab("Activity");
            void reload();
          }}
        >
          Activity
        </button>
        <button
          className={tab === "Support" ? "active" : ""}
          onClick={() => setTab("Support")}
        >
          Support
        </button>
      </div>
      {tab === "Support" ? (
        <Support user={currentUser} />
      ) : (
        <>
          <div className="section-heading">
            <div>
              <h1>{tab === "Users" ? "Manage users" : "Account activity"}</h1>
              <p className="section-subtitle">
                Test account records · latest 200 shown.
              </p>
            </div>
            {tab === "Users" && (
              <input
                className="sandbox-input search-asset"
                aria-label="Search users"
                placeholder="Search users"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            )}
          </div>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {tab === "Users" ? (
            <div className="manage-table">
              <table>
                <thead>
                  <tr>
                    {[
                      "User",
                      "Country",
                      "Phone",
                      "Role",
                      "2FA",
                      "Registered",
                      "Status",
                      "Actions",
                    ].map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users
                    .filter((u) =>
                      (u.name + " " + u.email)
                        .toLowerCase()
                        .includes(query.toLowerCase()),
                    )
                    .map((u) => (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.name}</strong>
                          <small>{u.email}</small>
                        </td>
                        <td>{u.country_code || "—"}</td>
                        <td>{u.phone_e164 || "—"}</td>
                        <td>{u.role}</td>
                        <td>
                          {Number(u.mfa_enabled) === 1
                            ? "Enabled"
                            : "Not enrolled"}
                        </td>
                        <td>{date(u.created_at)}</td>
                        <td>{u.status}</td>
                        <td>
                          <button
                            className="admin-action"
                            disabled={busy || u.id === currentUser.id}
                            onClick={() =>
                              update(
                                u,
                                u.role === "admin" ? "user" : "admin",
                                u.status,
                              )
                            }
                          >
                            {u.role === "admin" ? "Make user" : "Make admin"}
                          </button>{" "}
                          <button
                            className="admin-action"
                            disabled={busy || u.id === currentUser.id}
                            onClick={() =>
                              update(
                                u,
                                u.role,
                                u.status === "active" ? "blocked" : "active",
                              )
                            }
                          >
                            {u.status === "active" ? "Block" : "Unblock"}
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="history-table">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Account</th>
                    <th>Event</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((e) => (
                    <tr key={e.id}>
                      <td>{date(e.created_at)}</td>
                      <td>{e.name || "Deleted account"}</td>
                      <td>{eventLabel(e.event)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
export function NotConnected({ section }: { section: string }) {
  return (
    <div className="section-card">
      <h1>
        {section
          .split("-")
          .map((s) => s[0].toUpperCase() + s.slice(1))
          .join(" ")}
      </h1>
      <p className="section-subtitle">
        This feature is not connected to a provider or service yet. No real
        financial account, balance or transaction is available here.
      </p>
    </div>
  );
}
