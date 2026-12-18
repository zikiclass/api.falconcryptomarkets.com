"use client";

import { useCallback, useEffect, useState } from "react";
import Swal from "sweetalert2";
import { getApi, postFormApi } from "../lib/api";

type CustomerProfile = {
  user_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  country_code: string | null;
};

type Verification = {
  id: number;
  document_type: string;
  country_code: string;
  first_name: string;
  last_name: string;
  status: "pending" | "approved" | "rejected";
  admin_note?: string | null;
  submitted_at: string;
};

const documentTypes = [
  { value: "national_id", label: "National ID" },
  { value: "passport", label: "International passport" },
  { value: "drivers_license", label: "Driver's licence" },
  { value: "other", label: "Other government-issued ID" },
];

export default function IdentityVerification() {
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [verification, setVerification] = useState<Verification | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [documentType, setDocumentType] = useState("national_id");
  const [documentNumber, setDocumentNumber] = useState("");
  const [country, setCountry] = useState("NG");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const load = useCallback(async () => {
    try {
      const response = await getApi<any>("my_identity_verification");

      // Handle possible API response wrappers.
      let result = response;

      if (result?.data) {
        result = result.data;
      }

      if (result?.data?.profile || result?.data?.verification) {
        result = result.data;
      }

      const customer = result?.profile ?? null;
      const existing = result?.verification ?? null;

      setProfile(customer);
      setVerification(existing);

      setFirstName(existing?.first_name || customer?.first_name || "");

      setLastName(existing?.last_name || customer?.last_name || "");

      setCountry(existing?.country_code || customer?.country_code || "NG");
    } catch (error: any) {
      console.error("Identity verification loading error:", error);

      Swal.fire(
        "Unable to load",
        error?.message || "Unable to load verification information.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function validFile(file: File | null, label: string, required = true) {
    if (!file) {
      if (required) {
        Swal.fire("Missing document", `Please select ${label}.`, "warning");
        return false;
      }
      return true;
    }

    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      ...(label === "front document" || label === "back document"
        ? ["application/pdf"]
        : []),
    ];

    if (!allowed.includes(file.type)) {
      Swal.fire(
        "Invalid file",
        `${label} must be JPG, PNG or WEBP${label.includes("document") ? ", or PDF" : ""}.`,
        "warning",
      );
      return false;
    }

    if (file.size > 5 * 1024 * 1024) {
      Swal.fire(
        "File too large",
        `${label} must be 5 MB or smaller.`,
        "warning",
      );
      return false;
    }

    return true;
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    if (!firstName.trim() || !lastName.trim() || !documentNumber.trim()) {
      await Swal.fire(
        "Missing details",
        "Complete all identity details.",
        "warning",
      );
      return;
    }

    if (
      !validFile(front, "front document") ||
      !validFile(selfie, "selfie") ||
      !validFile(back, "back document", false)
    ) {
      return;
    }

    const confirmation = await Swal.fire({
      title: "Submit identity verification?",
      text: "Please confirm that the information and documents are accurate.",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Submit documents",
      cancelButtonText: "Review details",
    });

    if (!confirmation.isConfirmed) return;

    const form = new FormData();
    form.append("document_type", documentType);
    form.append("document_number", documentNumber.trim());
    form.append("country_code", country);
    form.append("first_name", firstName.trim());
    form.append("last_name", lastName.trim());
    if (front) form.append("front_document", front);
    if (back) form.append("back_document", back);
    if (selfie) form.append("selfie", selfie);

    setSubmitting(true);

    try {
      await postFormApi("submit_identity_verification", form);

      await Swal.fire({
        title: "Submitted",
        text: "Your identity documents have been submitted for review.",
        icon: "success",
        confirmButtonText: "Continue",
      });

      setDocumentNumber("");
      setFront(null);
      setBack(null);
      setSelfie(null);
      await load();
    } catch (error: any) {
      await Swal.fire(
        "Submission failed",
        error?.message || "Unable to submit identity verification.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <section className="kyc-panel">Loading verification status...</section>
    );
  }

  const status = verification?.status;

  return (
    <section className="kyc-panel">
      <div className="kyc-heading">
        <div>
          <h2>Verify your identity</h2>
          <p>
            Submit your identity documents to complete account verification.
          </p>
        </div>
        <span className={`kyc-status ${status || "not-submitted"}`}>
          {status ? status.toUpperCase() : "NOT SUBMITTED"}
        </span>
      </div>

      {verification && (
        <div className={`kyc-notice ${verification.status}`}>
          {verification.status === "pending" && (
            <p>Your documents are awaiting administrator review.</p>
          )}
          {verification.status === "approved" && (
            <p>Your identity has been successfully verified.</p>
          )}
          {verification.status === "rejected" && (
            <>
              <p>
                Your previous submission was not approved. You may submit again.
              </p>
              {verification.admin_note && (
                <p>
                  <strong>Administrator note:</strong> {verification.admin_note}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {status !== "approved" && status !== "pending" && (
        <form className="kyc-form" onSubmit={submit}>
          <div className="kyc-grid">
            <label>
              First name
              <input value={firstName} readOnly required />
            </label>

            <label>
              Last name
              <input value={lastName} readOnly required />
            </label>
            <label>
              Email address
              <input type="email" value={profile?.email || ""} readOnly />
            </label>

            <label>
              Phone number
              <input value={profile?.phone || ""} readOnly />
            </label>
            <label>
              Document type
              <select
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
              >
                {documentTypes.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Country code
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value.toUpperCase())}
                maxLength={3}
                placeholder="NG"
                required
              />
            </label>

            <label className="kyc-wide">
              Document number
              <input
                value={documentNumber}
                onChange={(e) => setDocumentNumber(e.target.value)}
                maxLength={100}
                required
              />
            </label>

            <label>
              Front of document
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setFront(e.target.files?.[0] || null)}
                required
              />
              <small>JPG, PNG, WEBP or PDF · Max 5 MB</small>
            </label>

            <label>
              Back of document (optional)
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setBack(e.target.files?.[0] || null)}
              />
              <small>
                Required only when your document has a reverse side.
              </small>
            </label>

            <label className="kyc-wide">
              Selfie
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setSelfie(e.target.files?.[0] || null)}
                required
              />
              <small>Upload a clear selfie showing your face.</small>
            </label>
          </div>

          <button className="kyc-submit" disabled={submitting}>
            {submitting ? "Submitting documents..." : "Submit for verification"}
          </button>
        </form>
      )}
    </section>
  );
}
