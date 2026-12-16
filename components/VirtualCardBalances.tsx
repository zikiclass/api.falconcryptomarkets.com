"use client";

import { useCallback, useEffect, useState } from "react";
import { getApi } from "../lib/api";

type VirtualCard = {
  application_id: number;
  application_reference: string;
  currency: string;
  balance: string | number;
  card_type: string;
};

type CardFunding = {
  id: number;
  application_id: number;
  reference: string;
  amount: string | number;
  balance_after: string | number;
  currency: string;
  note?: string | null;
  created_at: string;
};

export default function VirtualCardBalances() {
  const [cards, setCards] = useState<VirtualCard[]>([]);
  const [fundings, setFundings] = useState<CardFunding[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const response: any = await getApi("my_virtual_cards");

      setCards(response?.cards || []);
      setFundings(response?.fundings || []);
    } catch (error) {
      console.error("Unable to load virtual card balances:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const money = (currency: string, amount: string | number) =>
    `${currency} ${Number(amount || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  if (loading) {
    return (
      <div className="user-card-loading">Loading your card balances...</div>
    );
  }

  return (
    <div className="user-virtual-card-balances">
      <div className="user-card-section-heading">
        <div>
          <span>YOUR CARDS</span>
          <h3>Virtual card balances</h3>
        </div>

        <button type="button" onClick={loadData}>
          ↻ Refresh
        </button>
      </div>

      {!cards.length ? (
        <div className="user-card-empty">
          <h3>No approved cards yet</h3>
          <p>
            Once your card application is approved, your card balance will
            appear here.
          </p>
        </div>
      ) : (
        <div className="user-card-balance-grid">
          {cards.map((card) => (
            <div className="user-card-balance-item" key={card.application_id}>
              <div className="user-card-balance-top">
                <span>FALCON</span>
                <span>VIRTUAL CARD</span>
              </div>

              <div className="user-card-balance-label">
                AVAILABLE CARD BALANCE
              </div>

              <h2>{money(card.currency, card.balance)}</h2>

              <div className="user-card-balance-bottom">
                <span>{card.currency} CARD</span>
                <span>APPROVED</span>
              </div>

              <small className="user-card-application-ref">
                Ref: {card.application_reference}
              </small>
            </div>
          ))}
        </div>
      )}

      <div className="user-card-history">
        <div className="user-card-history-heading">
          <h3>Card funding history</h3>
          <span>{fundings.length} transactions</span>
        </div>

        {!fundings.length ? (
          <p className="user-card-history-empty">
            No card funding transactions yet.
          </p>
        ) : (
          <div className="user-card-history-list">
            {fundings.map((item) => (
              <div className="user-card-history-row" key={item.id}>
                <div className="user-card-history-icon">＋</div>

                <div className="user-card-history-info">
                  <strong>Card funded</strong>
                  <small>{new Date(item.created_at).toLocaleString()}</small>
                  <small>Ref: {item.reference}</small>
                  {item.note && <small>{item.note}</small>}
                </div>

                <div className="user-card-history-amount">
                  <strong>+{money(item.currency, item.amount)}</strong>
                  <small>
                    Balance: {money(item.currency, item.balance_after)}
                  </small>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
