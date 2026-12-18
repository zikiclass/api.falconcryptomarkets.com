"use client";

import { useCallback, useEffect, useState } from "react";
import { getApi } from "../lib/api";

type ReferralData = {
  referral_code: string;
  referral_link: string;
  friends_invited: number;
  totals: {
    currency: string;
    earned: string | number;
    earning_referrals: number;
  }[];
  referrals: {
    id: number;
    name: string;
    created_at: string;
    has_earned: number;
  }[];
  commissions: {
    id: number;
    reference: string;
    referred_name: string;
    deposit_amount: number;
    commission_percent: number;
    commission_amount: number;
    currency: string;
    status: string;
    created_at: string;
  }[];
};

export default function ReferralProgram() {
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState<"referrals" | "commissions">("referrals");

  const load = useCallback(async () => {
    try {
      const response = await getApi("referral_data");
      const result = (response as any)?.data ?? response;
      setData(result as ReferralData);
    } catch (error) {
      console.error("Referral loading error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      alert("Unable to copy. Please copy the link manually.");
    }
  };

  const formatMoney = (amount: number, currency: string) =>
    `${currency} ${Number(amount || 0).toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  if (loading) {
    return (
      <section className="ref-panel ref-full">
        <p className="ref-muted">Loading referral program...</p>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="ref-panel ref-full">
        <h2>Referral program</h2>
        <p className="ref-muted">Unable to load your referral information.</p>
        <button className="ref-submit" onClick={load}>
          Try again
        </button>
      </section>
    );
  }

  return (
    <section className="ref-panel ref-full referral-page">
      <div className="referral-heading">
        <div>
          <h1>Referral program</h1>
          <p className="ref-info">
            Invite friends to Falcon Crypto Markets and earn a commission when
            their first qualifying deposit is approved.
          </p>
        </div>
        <span className="referral-icon">↗</span>
      </div>

      <div className="referral-link-box">
        <div>
          <span>Your referral code</span>
          <strong>{data.referral_code}</strong>
        </div>
        <button onClick={() => copyText(data.referral_code)}>Copy code</button>
      </div>

      <div className="referral-link-box">
        <div className="referral-link-text">
          <span>Your referral link</span>
          <strong>{data.referral_link}</strong>
        </div>
        <button onClick={() => copyText(data.referral_link)}>
          {copied ? "Copied!" : "Copy link"}
        </button>
      </div>

      <div className="ref-three-metrics referral-metrics">
        <div>
          <span>Friends invited</span>
          <strong>{data.friends_invited}</strong>
        </div>

        <div>
          <span>Paid commissions</span>
          <strong>
            {data.commissions.filter((c) => c.status === "paid").length}
          </strong>
        </div>
      </div>

      <div className="referral-earnings">
        <h3>Your referral earnings</h3>
        {data.totals.length ? (
          <div className="referral-currency-grid">
            {data.totals.map((item) => (
              <div key={item.currency}>
                <span>{item.currency} earned</span>
                <strong>
                  {formatMoney(Number(item.earned), item.currency)}
                </strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="ref-empty">No referral commissions earned yet.</p>
        )}
      </div>

      <div className="ref-tabs referral-tabs">
        <button
          className={tab === "referrals" ? "active" : ""}
          onClick={() => setTab("referrals")}
        >
          My referrals
        </button>
        <button
          className={tab === "commissions" ? "active" : ""}
          onClick={() => setTab("commissions")}
        >
          Commission history
        </button>
      </div>

      {tab === "referrals" ? (
        <div className="ref-table-wrap">
          <table className="ref-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Joined</th>
                <th>Qualified</th>
              </tr>
            </thead>
            <tbody>
              {data.referrals.map((referral) => (
                <tr key={referral.id}>
                  <td>{referral.name}</td>
                  <td>{new Date(referral.created_at).toLocaleDateString()}</td>
                  <td>
                    <span
                      className={`ref-status ${referral.has_earned ? "positive" : ""}`}
                    >
                      {referral.has_earned ? "Qualified" : "Awaiting deposit"}
                    </span>
                  </td>
                </tr>
              ))}
              {!data.referrals.length && (
                <tr>
                  <td colSpan={3}>No referrals yet.</td>
                </tr>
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
                <th>Referred customer</th>
                <th>Deposit</th>
                <th>Commission</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.commissions.map((item) => (
                <tr key={item.id}>
                  <td>{item.reference}</td>
                  <td>{item.referred_name}</td>
                  <td>
                    {formatMoney(Number(item.deposit_amount), item.currency)}
                  </td>
                  <td>
                    {formatMoney(Number(item.commission_amount), item.currency)}
                  </td>
                  <td>{new Date(item.created_at).toLocaleDateString()}</td>
                  <td>
                    <span
                      className={`ref-status ${item.status === "paid" ? "positive" : ""}`}
                    >
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
              {!data.commissions.length && (
                <tr>
                  <td colSpan={6}>No commissions yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <p className="ref-info referral-disclaimer">
        Referral commissions are subject to the platform's current referral
        terms and qualifying deposit requirements.
      </p>
    </section>
  );
}
