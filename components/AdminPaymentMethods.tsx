"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Pencil,
  Power,
  X,
  Landmark,
  Wallet,
  RefreshCw,
} from "lucide-react";
import { getApi, postApi } from "../lib/api";

type PaymentMethod = {
  id: number;
  method_type: "bank" | "crypto";
  name: string;
  currency: string;
  network: string | null;
  bank_name: string | null;
  account_name: string | null;
  account_number: string | null;
  wallet_address: string | null;
  instructions: string | null;
  is_active: number;
  sort_order: number;
};

type FormState = {
  id: number;
  method_type: "bank" | "crypto";
  name: string;
  currency: string;
  network: string;
  bank_name: string;
  account_name: string;
  account_number: string;
  wallet_address: string;
  instructions: string;
  is_active: boolean;
  sort_order: string;
};

const blankForm = (type: "bank" | "crypto"): FormState => ({
  id: 0,
  method_type: type,
  name: "",
  currency: type === "crypto" ? "BTC" : "USD",
  network: "",
  bank_name: "",
  account_name: "",
  account_number: "",
  wallet_address: "",
  instructions: "",
  is_active: true,
  sort_order: "0",
});

const currencies = ["USD", "EUR", "GBP", "NGN", "CAD", "AUD", "CHF", "JPY"];

const banks = [
  "Access Bank",
  "Citibank Nigeria",
  "Ecobank Nigeria",
  "Fidelity Bank",
  "First Bank of Nigeria",
  "FCMB",
  "Globus Bank",
  "GTBank",
  "Keystone Bank",
  "Moniepoint",
  "Opay",
  "PalmPay",
  "Polaris Bank",
  "Providus Bank",
  "Stanbic IBTC",
  "Standard Chartered Bank",
  "Sterling Bank",
  "UBA",
  "Union Bank",
  "Unity Bank",
  "Wema Bank",
  "Zenith Bank",
  "Other",
];

const cryptocurrencies = [
  { symbol: "BTC", name: "Bitcoin", networks: ["Bitcoin"] },
  { symbol: "ETH", name: "Ethereum", networks: ["ERC20"] },
  {
    symbol: "USDT",
    name: "Tether (USDT)",
    networks: ["TRC20", "ERC20", "BEP20", "Solana", "Polygon", "Arbitrum"],
  },
  {
    symbol: "USDC",
    name: "USD Coin (USDC)",
    networks: ["ERC20", "Solana", "Polygon", "Arbitrum", "Base"],
  },
  { symbol: "BNB", name: "BNB", networks: ["BEP20"] },
  { symbol: "SOL", name: "Solana", networks: ["Solana"] },
  { symbol: "LTC", name: "Litecoin", networks: ["Litecoin"] },
  { symbol: "XRP", name: "XRP", networks: ["XRP Ledger"] },
  { symbol: "TRX", name: "TRON", networks: ["TRC20"] },
  { symbol: "DOGE", name: "Dogecoin", networks: ["Dogecoin"] },
];

export default function AdminPaymentMethods({
  type,
}: {
  type: "bank" | "crypto";
}) {
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState<FormState>(() => blankForm(type));

  const loadMethods = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getApi<{ methods: PaymentMethod[] }>(
        "admin_payment_methods",
      );
      setMethods(result.methods.filter((m) => m.method_type === type));
    } catch {
      // getApi displays the error notification.
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    void loadMethods();
  }, [loadMethods]);

  function startAdd() {
    setForm(blankForm(type));
    setModal(true);
  }

  function startEdit(method: PaymentMethod) {
    const selectedCrypto = cryptocurrencies.find(
      (c) => c.name === method.name || c.symbol === method.currency,
    );

    setForm({
      id: method.id,
      method_type: method.method_type,
      name: method.name,
      currency: method.currency,
      network: method.network || "",
      bank_name: method.bank_name || "",
      account_name: method.account_name || "",
      account_number: method.account_number || "",
      wallet_address: method.wallet_address || "",
      instructions: method.instructions || "",
      is_active: Boolean(Number(method.is_active)),
      sort_order: String(method.sort_order ?? 0),
    });

    // Keep previously saved custom networks and currencies intact.
    if (
      selectedCrypto &&
      !selectedCrypto.networks.includes(method.network || "")
    ) {
      // No change needed; the saved network is retained in form state.
    }

    setModal(true);
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((old) => ({ ...old, [key]: value }));
  }

  function selectCrypto(symbol: string) {
    const crypto = cryptocurrencies.find((c) => c.symbol === symbol);
    if (!crypto) return;

    setForm((old) => ({
      ...old,
      name: crypto.name,
      currency: crypto.symbol,
      network: crypto.networks[0],
    }));
  }

  function selectNetwork(network: string) {
    update("network", network);
  }

  const selectedCrypto = cryptocurrencies.find(
    (crypto) => crypto.name === form.name || crypto.symbol === form.currency,
  );

  const availableNetworks =
    selectedCrypto?.networks || (form.network ? [form.network] : []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);

    try {
      await postApi("admin_payment_method_save", {
        ...form,
        is_active: form.is_active ? 1 : 0,
        sort_order: Number(form.sort_order) || 0,
      });

      setModal(false);
      await loadMethods();
    } catch {
      // postApi displays the error notification.
    } finally {
      setSaving(false);
    }
  }

  async function toggle(method: PaymentMethod) {
    try {
      await postApi("admin_payment_method_toggle", {
        id: method.id,
        is_active: !Boolean(Number(method.is_active)),
      });
      await loadMethods();
    } catch {
      // postApi displays the error notification.
    }
  }

  const title =
    type === "bank" ? "Bank payment methods" : "Crypto payment methods";

  return (
    <section className="drawer-form admin-payment">
      <div className="admin-payment-heading">
        <div>
          <h3>{title}</h3>
          <p className="drawer-muted">
            Configure the payment details customers see when making deposits.
          </p>
        </div>

        <button type="button" className="drawer-primary" onClick={startAdd}>
          <Plus size={16} />
          Add {type === "bank" ? "bank" : "crypto"} method
        </button>
      </div>

      <button
        type="button"
        className="admin-payment-refresh"
        onClick={() => void loadMethods()}
        disabled={loading}
      >
        <RefreshCw size={14} /> Refresh
      </button>

      {loading ? (
        <p className="drawer-muted">Loading payment methods...</p>
      ) : methods.length === 0 ? (
        <div className="admin-payment-empty">
          {type === "bank" ? <Landmark size={28} /> : <Wallet size={28} />}
          <strong>No payment methods yet</strong>
          <p>
            Add your first {type === "bank" ? "bank account" : "crypto wallet"}.
          </p>
          <button type="button" className="drawer-primary" onClick={startAdd}>
            <Plus size={16} /> Add payment method
          </button>
        </div>
      ) : (
        <div className="admin-payment-list">
          {methods.map((method) => (
            <article className="admin-payment-card" key={method.id}>
              <div className="admin-payment-card-top">
                <div className="admin-payment-icon">
                  {type === "bank" ? (
                    <Landmark size={20} />
                  ) : (
                    <Wallet size={20} />
                  )}
                </div>

                <div className="admin-payment-card-title">
                  <strong>{method.name}</strong>
                  <small>
                    {method.currency}
                    {type === "crypto" && method.network
                      ? ` · ${method.network}`
                      : ""}
                  </small>
                </div>

                <span
                  className={`admin-payment-status ${
                    Number(method.is_active) ? "is-active" : "is-inactive"
                  }`}
                >
                  {Number(method.is_active) ? "Active" : "Inactive"}
                </span>
              </div>

              {type === "bank" ? (
                <div className="admin-payment-details">
                  <span>Bank: {method.bank_name}</span>
                  <span>Account name: {method.account_name}</span>
                  <span>Account number: {method.account_number}</span>
                </div>
              ) : (
                <div className="admin-payment-details">
                  <span>Network: {method.network}</span>
                  <span className="admin-wallet-address">
                    Wallet: {method.wallet_address}
                  </span>
                </div>
              )}

              <div className="admin-payment-actions">
                <button type="button" onClick={() => startEdit(method)}>
                  <Pencil size={14} /> Edit
                </button>
                <button type="button" onClick={() => void toggle(method)}>
                  <Power size={14} />
                  {Number(method.is_active) ? "Deactivate" : "Activate"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {modal && (
        <div
          className="admin-payment-modal-backdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) setModal(false);
          }}
        >
          <div
            className="admin-payment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-modal-title"
          >
            <div className="admin-payment-modal-head">
              <div>
                <h3 id="payment-modal-title">
                  {form.id ? "Edit" : "Add"}{" "}
                  {type === "bank" ? "bank details" : "crypto wallet"}
                </h3>
                <p>These details will be shown to users making deposits.</p>
              </div>

              <button
                type="button"
                aria-label="Close modal"
                disabled={saving}
                onClick={() => setModal(false)}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={save} className="admin-payment-modal-form">
              {type === "bank" ? (
                <>
                  <label>
                    Bank name
                    <select
                      value={
                        banks.includes(form.bank_name)
                          ? form.bank_name
                          : form.bank_name
                            ? "Other"
                            : ""
                      }
                      onChange={(e) => {
                        const value = e.target.value;
                        update("bank_name", value === "Other" ? "" : value);
                      }}
                      required
                    >
                      <option value="" disabled>
                        Select bank
                      </option>
                      {banks.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                    </select>
                  </label>

                  {(!banks.includes(form.bank_name) ||
                    form.bank_name === "") && (
                    <label>
                      Enter bank name
                      <input
                        value={form.bank_name}
                        onChange={(e) => update("bank_name", e.target.value)}
                        placeholder="Enter bank name"
                        maxLength={150}
                        required
                      />
                    </label>
                  )}

                  <label>
                    Currency
                    <select
                      value={form.currency}
                      onChange={(e) => update("currency", e.target.value)}
                    >
                      {currencies.map((currency) => (
                        <option key={currency} value={currency}>
                          {currency}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Account name
                    <input
                      value={form.account_name}
                      onChange={(e) => update("account_name", e.target.value)}
                      placeholder="Account holder's name"
                      maxLength={150}
                      required
                    />
                  </label>

                  <label>
                    Account number
                    <input
                      value={form.account_number}
                      onChange={(e) => update("account_number", e.target.value)}
                      placeholder="Enter account number"
                      maxLength={100}
                      required
                    />
                  </label>
                </>
              ) : (
                <>
                  <label>
                    Cryptocurrency
                    <select
                      value={selectedCrypto?.symbol || ""}
                      onChange={(e) => selectCrypto(e.target.value)}
                      required
                    >
                      <option value="" disabled>
                        Select cryptocurrency
                      </option>
                      {cryptocurrencies.map((crypto) => (
                        <option key={crypto.symbol} value={crypto.symbol}>
                          {crypto.name} ({crypto.symbol})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Network
                    <select
                      value={
                        availableNetworks.includes(form.network)
                          ? form.network
                          : ""
                      }
                      onChange={(e) => selectNetwork(e.target.value)}
                      required
                    >
                      <option value="" disabled>
                        Select network
                      </option>
                      {availableNetworks.map((network) => (
                        <option key={network} value={network}>
                          {network}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Wallet address
                    <textarea
                      value={form.wallet_address}
                      onChange={(e) => update("wallet_address", e.target.value)}
                      placeholder="Paste the receiving wallet address"
                      maxLength={255}
                      required
                      rows={3}
                    />
                  </label>
                </>
              )}

              <label>
                Payment instructions
                <textarea
                  value={form.instructions}
                  onChange={(e) => update("instructions", e.target.value)}
                  placeholder="Instructions users should follow when making payment"
                  maxLength={5000}
                  rows={4}
                />
              </label>

              <label>
                Display order
                <input
                  type="number"
                  min="0"
                  max="10000"
                  value={form.sort_order}
                  onChange={(e) => update("sort_order", e.target.value)}
                />
              </label>

              <label className="admin-payment-checkbox">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(e) => update("is_active", e.target.checked)}
                />
                Make this payment method available to users
              </label>

              <div className="admin-payment-modal-actions">
                <button
                  type="button"
                  className="admin-payment-cancel"
                  disabled={saving}
                  onClick={() => setModal(false)}
                >
                  Cancel
                </button>

                <button className="drawer-primary" disabled={saving}>
                  {saving
                    ? "Saving..."
                    : form.id
                      ? "Save changes"
                      : "Add payment method"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
