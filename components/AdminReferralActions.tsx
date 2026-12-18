"use client";

import Swal from "sweetalert2";
import { getApi, postApi } from "../lib/api";

type ReferralCustomer = {
  id: number;
  name: string;
  email: string;
  referral_code?: string | null;
};

type ReferralRecord = {
  referrer_user_id: number;
  referred_user_id: number;
  referred_name: string;
  referred_email: string;
};

type Props = {
  referrerId: number;
  referrals: ReferralRecord[];
  onDone: () => void;
};

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[char] || char,
  );
}

export default function AdminReferralActions({
  referrerId,
  referrals,
  onDone,
}: Props) {
  async function addFriend() {
    try {
      const response: any = await getApi("admin_referral_user_options");
      const result = response?.data?.users
        ? response.data
        : response?.users
          ? response
          : (response?.data?.data ?? response?.data ?? response);

      const users: ReferralCustomer[] = result.users || [];

      const available = users.filter(
        (user) =>
          !referrals.some(
            (ref) => Number(ref.referred_user_id) === Number(user.id),
          ),
      );

      if (!available.length) {
        await Swal.fire(
          "No available customers",
          "There are no unassigned active customers.",
          "info",
        );
        return;
      }

      const options = available
        .map(
          (user) =>
            `<option value="${user.id}">${escapeHtml(user.name)} — ${escapeHtml(user.email)}</option>`,
        )
        .join("");

      const form = await Swal.fire({
        title: "Add invited friend",
        html: `
          <select id="referral-friend" class="swal2-select" style="width:100%">
            <option value="">Select customer</option>
            ${options}
          </select>
          <p style="font-size:12px;text-align:left;margin-top:10px">
            This customer will be assigned to this referrer.
          </p>
        `,
        showCancelButton: true,
        confirmButtonText: "Add friend",
        preConfirm: () => {
          const value = (
            document.getElementById("referral-friend") as HTMLSelectElement
          )?.value;

          if (!value) {
            Swal.showValidationMessage("Select a customer.");
            return false;
          }

          return value;
        },
      });

      if (!form.isConfirmed || !form.value) return;

      await postApi("admin_referral_add_friend", {
        referrer_user_id: referrerId,
        referred_user_id: Number(form.value),
      });

      await Swal.fire(
        "Added",
        "The customer has been assigned to this referrer.",
        "success",
      );

      onDone();
    } catch (error) {
      Swal.fire(
        "Unable to add friend",
        error instanceof Error ? error.message : "Please try again.",
        "error",
      );
    }
  }

  async function addCommission() {
    const linked = referrals.filter(
      (ref) => Number(ref.referrer_user_id) === referrerId,
    );

    if (!linked.length) {
      await Swal.fire(
        "No invited friends",
        "Add an invited friend before issuing a referral commission.",
        "info",
      );
      return;
    }

    const options = linked
      .map(
        (user) =>
          `<option value="${user.referred_user_id}">${escapeHtml(user.referred_name)} — ${escapeHtml(user.referred_email)}</option>`,
      )
      .join("");

    const form = await Swal.fire({
      title: "Pay referral commission",
      html: `
        <div style="text-align:left">
          <label>Invited customer</label>
          <select id="referral-commission-user" class="swal2-select" style="width:100%">
            <option value="">Select invited customer</option>
            ${options}
          </select>

          <label style="display:block;margin-top:12px">Commission amount</label>
          <input id="referral-commission-amount"
            type="number" min="0.00000001" step="0.00000001"
            class="swal2-input" placeholder="Amount">

          <label style="display:block;margin-top:12px">Currency</label>
          <select id="referral-commission-currency" class="swal2-select" style="width:100%">
            <option value="USD">USD</option>
            <option value="NGN">NGN</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
          </select>

          <label style="display:block;margin-top:12px">Admin note</label>
          <textarea id="referral-commission-note"
            class="swal2-textarea"
            placeholder="Reason for manual commission payment"></textarea>
        </div>
        <p style="font-size:12px;text-align:left">
          This payment will credit the referrer's real wallet.
        </p>
      `,
      showCancelButton: true,
      confirmButtonText: "Pay commission",
      confirmButtonColor: "#1688da",
      preConfirm: () => {
        const customer = (
          document.getElementById(
            "referral-commission-user",
          ) as HTMLSelectElement
        ).value;

        const amount = (
          document.getElementById(
            "referral-commission-amount",
          ) as HTMLInputElement
        ).value;

        const currency = (
          document.getElementById(
            "referral-commission-currency",
          ) as HTMLSelectElement
        ).value;

        const note = (
          document.getElementById(
            "referral-commission-note",
          ) as HTMLTextAreaElement
        ).value;

        if (!customer) {
          Swal.showValidationMessage("Select an invited customer.");
          return false;
        }

        if (
          !amount ||
          !Number.isFinite(Number(amount)) ||
          Number(amount) <= 0
        ) {
          Swal.showValidationMessage("Enter a valid commission amount.");
          return false;
        }

        return {
          referred_user_id: Number(customer),
          commission_amount: amount,
          currency,
          admin_note: note,
        };
      },
    });

    if (!form.isConfirmed || !form.value) return;

    const confirmed = await Swal.fire({
      title: "Confirm commission payment?",
      text: `${form.value.commission_amount} ${form.value.currency} will be credited to the referrer's real wallet.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Confirm payment",
    });

    if (!confirmed.isConfirmed) return;

    try {
      await postApi("admin_referral_add_commission", {
        referrer_user_id: referrerId,
        ...form.value,
      });

      await Swal.fire(
        "Commission paid",
        "The commission was recorded and the referrer's wallet was credited.",
        "success",
      );

      onDone();
    } catch (error) {
      Swal.fire(
        "Payment failed",
        error instanceof Error ? error.message : "Unable to pay commission.",
        "error",
      );
    }
  }

  return (
    <div className="admin-referral-actions">
      <button type="button" onClick={addFriend}>
        Add invited friend
      </button>

      <button type="button" onClick={addCommission}>
        Pay commission
      </button>
    </div>
  );
}
