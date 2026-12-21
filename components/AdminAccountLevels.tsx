"use client";

import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";

import {
  Crown,
  Users,
  Settings,
  History,
  Search,
  Pencil,
  RefreshCw,
  ShieldCheck,
  ArrowUpDown,
} from "lucide-react";

import { getApi, postApi } from "../lib/api";

import { type AccountLevel, levelMoney } from "../lib/account-levels";

type LevelUser = {
  id: number;
  name: string;
  email: string;
  role: "user" | "admin";
  level_id: number;
  level_name: string;
  level_color: string;
  max_balance: string | number;
  assigned_at: string | null;
};

type LevelHistory = {
  id: number;
  user_id: number;
  user_name: string | null;
  old_level_name: string | null;
  new_level_name: string;
  admin_name: string | null;
  reason: string | null;
  created_at: string;
};

type AdminLevelResponse = {
  levels: AccountLevel[];
  users: LevelUser[];
  history: LevelHistory[];
};

type Tab = "Users" | "Levels" | "History";

type AdminAccountLevelsProps = {
  userId?: number;
};

export default function AdminAccountLevels({
  userId,
}: AdminAccountLevelsProps) {
  const [tab, setTab] = useState<Tab>("Users");

  const [levels, setLevels] = useState<AccountLevel[]>([]);
  const [users, setUsers] = useState<LevelUser[]>([]);
  const [history, setHistory] = useState<LevelHistory[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [editingUser, setEditingUser] = useState<LevelUser | null>(null);

  const [editingLevel, setEditingLevel] = useState<AccountLevel | null>(null);

  const [selectedLevel, setSelectedLevel] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getApi<AdminLevelResponse>("admin_account_levels");

      setLevels(response.levels || []);
      setUsers(response.users || []);
      setHistory(response.history || []);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Unable to load account levels.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredUsers = users.filter((user) => {
    const query = search.trim().toLowerCase();

    return [user.name, user.email, String(user.id), user.level_name].some(
      (value) =>
        String(value || "")
          .toLowerCase()
          .includes(query),
    );
  });

  function openAssignment(user: LevelUser) {
    setEditingUser(user);
    setSelectedLevel(String(user.level_id));
    setReason("");
  }

  async function assignLevel() {
    if (!editingUser || !selectedLevel || saving) return;

    if (Number(selectedLevel) === Number(editingUser.level_id)) {
      await Swal.fire({
        icon: "info",
        title: "No change",
        text: "Select a different account level.",
      });
      return;
    }

    const selected = levels.find((item) => item.id === Number(selectedLevel));

    const confirm = await Swal.fire({
      icon: "question",
      title: "Change account level?",
      text:
        `${editingUser.name}: ${editingUser.level_name} ` +
        `→ ${selected?.name || "Selected level"}`,
      showCancelButton: true,
      confirmButtonText: "Confirm change",
      cancelButtonText: "Cancel",
    });

    if (!confirm.isConfirmed) return;

    setSaving(true);

    try {
      await postApi("admin_assign_account_level", {
        user_id: editingUser.id,
        level_id: Number(selectedLevel),
        reason: reason.trim(),
      });

      setEditingUser(null);
      await load();

      window.dispatchEvent(new Event("account-level:refresh"));

      await Swal.fire({
        icon: "success",
        title: "Level updated",
        text: "The customer's account level has been changed.",
      });
    } catch (e) {
      await Swal.fire({
        icon: "error",
        title: "Unable to update",
        text: e instanceof Error ? e.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function saveLevel() {
    if (!editingLevel || saving) return;

    if (
      !editingLevel.name.trim() ||
      !Number.isFinite(Number(editingLevel.max_balance)) ||
      Number(editingLevel.max_balance) < 0
    ) {
      await Swal.fire({
        icon: "warning",
        title: "Invalid level",
        text: "Enter a name and valid maximum balance.",
      });
      return;
    }

    setSaving(true);

    try {
      await postApi("admin_update_account_level", {
        ...editingLevel,
        max_balance: Number(editingLevel.max_balance),
        is_active: Number(editingLevel.is_active) ? 1 : 0,
      });

      setEditingLevel(null);
      await load();

      window.dispatchEvent(new Event("account-level:refresh"));

      await Swal.fire({
        icon: "success",
        title: "Level saved",
        text: "The account level configuration was updated.",
      });
    } catch (e) {
      await Swal.fire({
        icon: "error",
        title: "Unable to save",
        text: e instanceof Error ? e.message : "Please try again.",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="alm-panel">
      <div className="alm-header">
        <div className="alm-heading">
          <span className="alm-heading-icon">
            <Crown size={24} />
          </span>

          <div>
            <h2>Account level management</h2>
            <p>Configure account tiers and manage customer levels.</p>
          </div>
        </div>

        <button
          className="alm-btn"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="alm-stats">
        <div className="alm-stat">
          <Users size={20} />
          <span>Total accounts</span>
          <strong>{users.length}</strong>
        </div>

        <div className="alm-stat">
          <ShieldCheck size={20} />
          <span>Admin accounts</span>
          <strong>{users.filter((u) => u.role === "admin").length}</strong>
        </div>

        <div className="alm-stat">
          <Users size={20} />
          <span>Customer accounts</span>
          <strong>{users.filter((u) => u.role === "user").length}</strong>
        </div>

        <div className="alm-stat">
          <Crown size={20} />
          <span>Active levels</span>
          <strong>{levels.filter((l) => Number(l.is_active)).length}</strong>
        </div>
      </div>

      <div className="alm-tabs">
        {(["Users", "Levels", "History"] as Tab[]).map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t === "Users" ? (
              <Users size={16} />
            ) : t === "Levels" ? (
              <Settings size={16} />
            ) : (
              <History size={16} />
            )}
            {t}
          </button>
        ))}
      </div>

      {loading ? (
        <p>Loading account levels...</p>
      ) : error ? (
        <div className="alm-error">
          {error}
          <button onClick={() => void load()}>Retry</button>
        </div>
      ) : (
        <>
          {tab === "Users" && (
            <>
              <div className="alm-search">
                <Search size={17} />

                <input
                  placeholder="Search name, email, ID or level"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="alm-table-wrap">
                <table className="alm-table">
                  <thead>
                    <tr>
                      <th>Account</th>
                      <th>Role</th>
                      <th>Current level</th>
                      <th>Maximum balance</th>
                      <th>Assigned</th>
                      <th>Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.id}>
                        <td>
                          <strong>{user.name}</strong>
                          <small>{user.email}</small>
                          <small>UID: {user.id}</small>
                        </td>

                        <td>
                          <span
                            className={
                              user.role === "admin"
                                ? "alm-role alm-role-admin"
                                : "alm-role alm-role-user"
                            }
                          >
                            {user.role === "admin" ? "Admin" : "User"}
                          </span>
                        </td>

                        <td>
                          <span
                            className="alm-badge"
                            style={{
                              backgroundColor: user.level_color || "#64748b",
                            }}
                          >
                            <Crown size={13} />
                            {user.level_name || "Starter"}
                          </span>
                        </td>

                        <td>{levelMoney(user.max_balance)}</td>

                        <td>
                          {user.assigned_at
                            ? user.assigned_at.slice(0, 10)
                            : "Default"}
                        </td>

                        <td>
                          <button
                            className="alm-btn"
                            onClick={() => openAssignment(user)}
                          >
                            <ArrowUpDown size={14} />
                            Change level
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {!filteredUsers.length && <p>No customers found.</p>}
              </div>
            </>
          )}

          {tab === "Levels" && (
            <div className="alm-level-grid">
              {levels.map((item) => (
                <article
                  className="alm-level-card"
                  key={item.id}
                  style={{ borderTopColor: item.color }}
                >
                  <div className="alm-card-top">
                    <span
                      className="alm-badge"
                      style={{ backgroundColor: item.color }}
                    >
                      <Crown size={14} />
                      {item.name}
                    </span>

                    <span className="alm-status">
                      {Number(item.is_active) ? "Active" : "Disabled"}
                    </span>
                  </div>

                  <small>Maximum account balance</small>
                  <strong className="alm-amount">
                    {levelMoney(item.max_balance)}
                  </strong>

                  <p>{item.description || "Account level"}</p>

                  <button
                    className="alm-btn"
                    onClick={() => setEditingLevel({ ...item })}
                  >
                    <Pencil size={14} />
                    Edit level
                  </button>
                </article>
              ))}
            </div>
          )}

          {tab === "History" && (
            <div className="alm-table-wrap">
              <table className="alm-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Previous</th>
                    <th>New level</th>
                    <th>Changed by</th>
                    <th>Reason</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((item) => (
                    <tr key={item.id}>
                      <td>{item.user_name || `#${item.user_id}`}</td>
                      <td>{item.old_level_name || "Default"}</td>
                      <td>{item.new_level_name}</td>
                      <td>{item.admin_name || "Admin"}</td>
                      <td>{item.reason || "—"}</td>
                      <td>{item.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {!history.length && <p>No account level changes yet.</p>}
            </div>
          )}
        </>
      )}

      {editingUser && (
        <div className="alm-overlay">
          <section
            className="alm-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Change customer level"
          >
            <h3>
              <ShieldCheck size={20} />
              Change customer level
            </h3>

            <p>
              {editingUser.name} · UID {editingUser.id}
            </p>

            <div className="alm-current">
              Current level: <strong>{editingUser.level_name}</strong>
            </div>

            <label>
              New account level
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
              >
                {levels
                  .filter((l) => Number(l.is_active))
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} — {levelMoney(l.max_balance)}
                    </option>
                  ))}
              </select>
            </label>

            <label>
              Reason for change
              <textarea
                value={reason}
                maxLength={255}
                placeholder="Optional admin note"
                onChange={(e) => setReason(e.target.value)}
              />
            </label>

            <div className="alm-modal-actions">
              <button
                className="alm-btn"
                disabled={saving}
                onClick={() => setEditingUser(null)}
              >
                Cancel
              </button>

              <button
                className="alm-primary"
                disabled={saving}
                onClick={() => void assignLevel()}
              >
                {saving ? "Saving..." : "Update level"}
              </button>
            </div>
          </section>
        </div>
      )}

      {editingLevel && (
        <div className="alm-overlay">
          <section
            className="alm-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Edit account level"
          >
            <h3>Edit account level</h3>

            <label>
              Level name
              <input
                value={editingLevel.name}
                maxLength={60}
                onChange={(e) =>
                  setEditingLevel({
                    ...editingLevel,
                    name: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Maximum balance (USD)
              <input
                type="number"
                min="0"
                step="0.01"
                value={editingLevel.max_balance}
                onChange={(e) =>
                  setEditingLevel({
                    ...editingLevel,
                    max_balance: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Description
              <textarea
                maxLength={255}
                value={editingLevel.description || ""}
                onChange={(e) =>
                  setEditingLevel({
                    ...editingLevel,
                    description: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Display colour
              <input
                type="color"
                value={editingLevel.color}
                onChange={(e) =>
                  setEditingLevel({
                    ...editingLevel,
                    color: e.target.value,
                  })
                }
              />
            </label>

            <label>
              Display order
              <input
                type="number"
                value={editingLevel.sort_order}
                onChange={(e) =>
                  setEditingLevel({
                    ...editingLevel,
                    sort_order: Number(e.target.value),
                  })
                }
              />
            </label>

            <label className="alm-checkbox">
              <input
                type="checkbox"
                checked={Boolean(Number(editingLevel.is_active))}
                disabled={editingLevel.slug === "starter"}
                onChange={(e) =>
                  setEditingLevel({
                    ...editingLevel,
                    is_active: e.target.checked ? 1 : 0,
                  })
                }
              />
              Level active
            </label>

            <div className="alm-modal-actions">
              <button
                className="alm-btn"
                disabled={saving}
                onClick={() => setEditingLevel(null)}
              >
                Cancel
              </button>

              <button
                className="alm-primary"
                disabled={saving}
                onClick={() => void saveLevel()}
              >
                {saving ? "Saving..." : "Save changes"}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}
