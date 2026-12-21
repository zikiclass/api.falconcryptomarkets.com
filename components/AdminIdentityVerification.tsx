"use client";

import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getApi, postApi } from "../lib/api";

type VerificationRow = {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  document_type: string;
  document_number: string;
  country_code: string;
  first_name: string;
  last_name: string;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  submitted_at: string;
};

type AdminIdentityVerificationProps = {
  userId?: number;
};

export default function AdminIdentityVerification({
  userId,
}: AdminIdentityVerificationProps) {
  const [rows, setRows] = useState<VerificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("all");
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);

    try {
      const response = await getApi<any>("admin_identity_verifications", {
        status,
      });

      const result = response?.data ?? response;

      setRows(Array.isArray(result?.verifications) ? result.verifications : []);
    } catch (error: any) {
      Swal.fire(
        "Unable to load",
        error?.message || "Unable to load identity verification records.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  function documentUrl(id: number, file: string) {
    return `/api/index.php?action=admin_identity_document&id=${id}&file=${file}`;
  }

  async function viewDocument(id: number, file: "front" | "back" | "selfie") {
    Swal.fire({
      title: "Loading document...",
      allowOutsideClick: false,
      didOpen: () => Swal.showLoading(),
    });

    try {
      const response = await fetch(
        `/api/index.php?action=admin_identity_document&id=${id}&file=${file}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        },
      );

      if (!response.ok) {
        const error = await response.json().catch(() => null);

        throw new Error(
          error?.error ||
            error?.message ||
            "Unable to load verification document.",
        );
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);

      const isPdf = blob.type === "application/pdf";

      await Swal.fire({
        title: `${file.charAt(0).toUpperCase() + file.slice(1)} document`,
        html: isPdf
          ? `
          <iframe
            src="${url}"
            style="width:100%;height:65vh;border:0;border-radius:10px;"
          ></iframe>
        `
          : `
          <img
            src="${url}"
            alt="${file} verification document"
            style="
              display:block;
              max-width:100%;
              max-height:65vh;
              margin:auto;
              object-fit:contain;
              border-radius:10px;
            "
          />
        `,
        width: "800px",
        showCloseButton: true,
        showConfirmButton: false,
        background: "#ffffff",
        customClass: {
          popup: "kyc-document-popup",
        },
        didClose: () => {
          URL.revokeObjectURL(url);
        },
      });
    } catch (error: any) {
      Swal.fire(
        "Unable to open document",
        error?.message || "Something went wrong.",
        "error",
      );
    }
  }

  async function review(
    row: VerificationRow,
    decision: "approved" | "rejected",
  ) {
    const result = await Swal.fire({
      title:
        decision === "approved"
          ? "Approve verification?"
          : "Reject verification?",
      text: `${row.user_name} — ${row.user_email}`,
      input: "textarea",
      inputLabel: "Administrator note",
      inputPlaceholder: "Enter a note for the customer...",
      inputValue: row.admin_note || "",
      showCancelButton: true,
      confirmButtonText: decision === "approved" ? "Approve" : "Reject",
      confirmButtonColor: decision === "approved" ? "#1688da" : "#d33",
      inputValidator: (value) => {
        if (value && value.length > 3000) {
          return "The note must be 3,000 characters or fewer.";
        }
        return null;
      },
    });

    if (!result.isConfirmed) return;

    setBusyId(row.id);

    try {
      await postApi("admin_identity_review", {
        id: row.id,
        decision,
        admin_note: result.value || "",
      });

      await Swal.fire(
        decision === "approved" ? "Approved" : "Rejected",
        `Identity verification has been ${decision}.`,
        "success",
      );

      await load();
    } catch (error: any) {
      Swal.fire(
        "Review failed",
        error?.message || "Unable to update verification.",
        "error",
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="kyc-admin-panel">
      <div className="kyc-admin-heading">
        <div>
          <h2>Identity verification</h2>
          <p>
            Review customer identity documents and manage verification requests.
          </p>
        </div>

        <button className="kyc-refresh" onClick={load}>
          Refresh
        </button>
      </div>

      <div className="kyc-admin-filters">
        {["all", "pending", "approved", "rejected"].map((item) => (
          <button
            key={item}
            className={status === item ? "active" : ""}
            onClick={() => setStatus(item)}
          >
            {item.charAt(0).toUpperCase() + item.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="kyc-empty">Loading verification records...</p>
      ) : rows.length === 0 ? (
        <p className="kyc-empty">No identity verification records found.</p>
      ) : (
        <div className="ref-table-wrap">
          <table className="ref-table kyc-admin-table">
            <thead>
              <tr>
                <th>Customer</th>
                <th>Document</th>
                <th>Document number</th>
                <th>Country</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Documents</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.user_name}</strong>
                    <small className="kyc-email">{row.user_email}</small>
                  </td>

                  <td>{row.document_type.replaceAll("_", " ")}</td>
                  <td>{row.document_number}</td>
                  <td>{row.country_code}</td>

                  <td>
                    {row.submitted_at
                      ? new Date(row.submitted_at).toLocaleString()
                      : "—"}
                  </td>

                  <td>
                    <span className={`kyc-status ${row.status}`}>
                      {row.status.toUpperCase()}
                    </span>
                  </td>

                  <td>
                    <div className="kyc-document-actions">
                      <button onClick={() => viewDocument(row.id, "front")}>
                        <i className="fa fa-id-card" /> Front
                      </button>

                      <button onClick={() => viewDocument(row.id, "back")}>
                        <i className="fa fa-id-card-o" /> Back
                      </button>

                      <button onClick={() => viewDocument(row.id, "selfie")}>
                        <i className="fa fa-user" /> Selfie
                      </button>
                    </div>
                  </td>

                  <td>
                    {row.status === "pending" ? (
                      <div className="kyc-review-actions">
                        <button
                          disabled={busyId === row.id}
                          onClick={() => review(row, "approved")}
                        >
                          Approve
                        </button>
                        <button
                          disabled={busyId === row.id}
                          onClick={() => review(row, "rejected")}
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="kyc-reviewed">Reviewed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
