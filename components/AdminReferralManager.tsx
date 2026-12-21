"use client";

import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getApi, postApi } from "../lib/api";
import AdminReferralActions from "./AdminReferralActions";

type AdminReferralData = {
  settings: {
    commission_percent: number;
    minimum_deposit: number;
    is_active: number;
  };
  stats: {
    total_referrals: number;
    converted_referrals: number;
    paid_commissions: number;
    reversed_commissions: number;
  };
  users: any[];
  referrals: any[];
  commissions: any[];
};

type AdminReferralManagerProps = {
  userId?: number;
};
export default function AdminReferralManager({
  userId,
}: AdminReferralManagerProps) {
  const [data, setData] = useState<AdminReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [rate, setRate] = useState("5");
  const [minimum, setMinimum] = useState("10");
  const [active, setActive] = useState(true);
  const [tab, setTab] = useState<"referrals" | "commissions">("referrals");

  const load = useCallback(async () => {
    try {
      const response = await getApi("admin_referral_data");
      const result = (response as any)?.data ?? response;
      const parsed = result as AdminReferralData;

      setData(parsed);
      setRate(String(parsed.settings?.commission_percent ?? 5));
      setMinimum(String(parsed.settings?.minimum_deposit ?? 10));
      setActive(Number(parsed.settings?.is_active) === 1);
    } catch (error: any) {
      Swal.fire(
        "Unable to load",
        error?.message || "Referral data could not be loaded.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveSettings = async (event: React.FormEvent) => {
    event.preventDefault();

    const commission = Number(rate);
    const minDeposit = Number(minimum);

    if (!Number.isFinite(commission) || commission < 0 || commission > 100) {
      Swal.fire(
        "Invalid rate",
        "Enter a commission rate between 0 and 100.",
        "warning",
      );
      return;
    }

    if (!Number.isFinite(minDeposit) || minDeposit < 0) {
      Swal.fire("Invalid minimum", "Enter a valid minimum deposit.", "warning");
      return;
    }

    const confirm = await Swal.fire({
      title: "Save referral settings?",
      text: `Commission rate: ${commission}%. Minimum qualifying deposit: ${minDeposit}.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Save settings",
    });

    if (!confirm.isConfirmed) return;

    setSaving(true);

    try {
      await postApi("admin_referral_settings", {
        commission_percent: commission,
        minimum_deposit: minDeposit,
        is_active: active ? 1 : 0,
      });

      await Swal.fire(
        "Saved",
        "Referral settings have been updated.",
        "success",
      );
      await load();
    } catch (error: any) {
      Swal.fire("Error", error?.message || "Unable to save settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <section className="ref-panel">Loading referral management...</section>
    );
  }

  if (!data) {
    return (
      <section className="ref-panel">
        Unable to load referral management.
        <button onClick={load}>Retry</button>
      </section>
    );
  }

  return (
    <section className="ref-panel ref-full admin-referral-manager">
      <div className="ref-panel-heading">
        <div>
          <h2>Referral management</h2>
          <p className="ref-muted">
            Manage referral commissions, customer attribution and program
            settings.
          </p>
        </div>
        <button className="ref-dark-button" onClick={load}>
          Refresh
        </button>
      </div>

      <div className="ref-summary-grid">
        <div className="ref-summary-card">
          <span>Total referrals</span>
          <strong>{data.stats.total_referrals}</strong>
        </div>
        <div className="ref-summary-card">
          <span>Converted referrals</span>
          <strong>{data.stats.converted_referrals}</strong>
        </div>
        <div className="ref-summary-card">
          <span>Paid commissions</span>
          <strong>{data.stats.paid_commissions}</strong>
        </div>
        <div className="ref-summary-card">
          <span>Reversed commissions</span>
          <strong>{data.stats.reversed_commissions}</strong>
        </div>
      </div>

      <form className="ref-form" onSubmit={saveSettings}>
        <h3>Referral program settings</h3>

        <div className="ref-form-grid">
          <label>
            Commission percentage
            <input
              className="ref-input"
              type="number"
              min="0"
              max="100"
              step="0.01"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              required
            />
          </label>

          <label>
            Minimum qualifying deposit
            <input
              className="ref-input"
              type="number"
              min="0"
              step="0.01"
              value={minimum}
              onChange={(e) => setMinimum(e.target.value)}
              required
            />
          </label>
        </div>

        <label className="ref-checkbox">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          Enable referral commissions
        </label>

        <button className="ref-submit" type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save referral settings"}
        </button>
      </form>

      <div className="ref-tabs">
        <button
          className={tab === "referrals" ? "active" : ""}
          onClick={() => setTab("referrals")}
        >
          Customer referrals
        </button>
        <button
          className={tab === "commissions" ? "active" : ""}
          onClick={() => setTab("commissions")}
        >
          Commission records
        </button>
      </div>

      {tab === "referrals" ? (
        <div className="ref-table-wrap">
          <table className="ref-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Email</th>
                <th>Referral code</th>
                <th>Friends invited</th>
                <th>Paid commissions</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {(data.users || []).length === 0 ? (
                <tr>
                  <td colSpan={8}>No customer accounts found.</td>
                </tr>
              ) : (
                data.users.map((row) => (
                  <tr key={row.id}>
                    <td>{row.name}</td>
                    <td>{row.email}</td>
                    <td>{row.referral_code || "Not generated"}</td>
                    <td>{Number(row.friends_invited || 0)}</td>
                    <td>{Number(row.paid_commissions || 0)}</td>
                    <td>{row.status}</td>
                    <td>
                      {row.created_at
                        ? new Date(row.created_at).toLocaleDateString()
                        : "—"}
                    </td>
                    <td>
                      <AdminReferralActions
                        referrerId={Number(row.id)}
                        referrals={(data.referrals || []).filter(
                          (ref: any) =>
                            Number(ref.referrer_user_id) === Number(row.id),
                        )}
                        onDone={load}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="ref-table-wrap">
          <table className="ref-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Referrer</th>
                <th>Referred customer</th>
                <th>Deposit</th>
                <th>Rate</th>
                <th>Commission</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {data.commissions.map((row) => (
                <tr key={row.id}>
                  <td>{row.reference}</td>
                  <td>{row.referrer_name}</td>
                  <td>{row.referred_name}</td>
                  <td>
                    {row.currency} {Number(row.deposit_amount).toFixed(2)}
                  </td>
                  <td>{row.commission_percent}%</td>
                  <td>
                    {row.currency} {Number(row.commission_amount).toFixed(2)}
                  </td>
                  <td>
                    <span
                      className={`ref-status ${row.status === "paid" ? "positive" : ""}`}
                    >
                      {row.status}
                    </span>
                  </td>
                  <td>{new Date(row.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
              {!data.commissions.length && (
                <tr>
                  <td colSpan={8}>No commission records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
