export type User = {
  id: number;
  name: string;
  email: string;
  role: "admin" | "user";
  status: string;
  created_at: string;
  last_login?: string | null;
  country_code?: string | null;
  phone_e164?: string | null;
  mfa_enabled?: number | boolean;
};
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
const root = "/api/index.php?action=";
type ToastKind = "success" | "error" | "info";
export function notify(kind: ToastKind, message: string) {
  if (typeof window !== "undefined")
    window.dispatchEvent(
      new CustomEvent("demo:toast", { detail: { kind, message } }),
    );
}
function pending(id: number, phase: "start" | "end") {
  if (typeof window !== "undefined")
    window.dispatchEvent(
      new CustomEvent("demo:request", { detail: { id, phase } }),
    );
}
const success: Record<string, string> = {
  register: "Account created.",
  login: "Welcome back.",
  logout: "Signed out successfully.",
  profile: "Profile updated.",
  change_password: "Password changed.",
  admin_update_user: "User access updated.",
  mfa_confirm: "Welcome back.",
  support_create: "Support ticket created.",
  support_reply: "Reply sent.",
  support_status: "Ticket updated.",
  notifications_read: "Notifications marked as read.",
};
let sequence = 0;
export async function getApi<T>(
  action: string,
  params: Record<string, string> = {},
): Promise<T> {
  try {
    let response: Response;
    try {
      response = await fetch(
        root +
          encodeURIComponent(action) +
          (Object.keys(params).length
            ? "&" + new URLSearchParams(params).toString()
            : ""),
        { credentials: "include", cache: "no-store" },
      );
    } catch {
      throw new ApiError(
        0,
        // "Cannot reach the PHP API. Check the deployment and try again.",
        "No network connection. Please check your internet and try again.",
      );
    }
    let body: any;

    try {
      const rawResponse = await response.text();

      console.log("API HTTP STATUS:", response.status);
      console.log("API RAW RESPONSE:", rawResponse);

      try {
        body = JSON.parse(rawResponse);
      } catch {
        console.error(`PHP returned invalid JSON for action "${action}".`, {
          httpStatus: response.status,
          responseBody: rawResponse,
        });

        throw new ApiError(
          response.status,
          `The PHP API returned invalid JSON (HTTP ${response.status}). Check the PHP error log.`,
        );
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;

      console.error("API response parsing error:", error);

      throw new ApiError(
        response.status,
        "No network connection. Please check your internet and try again.",
      );
    }
    if (!response.ok || body?.success === false || body?.status === "error") {
      throw new ApiError(
        response.status,
        body?.error ||
          body?.message ||
          body?.detail ||
          `Request failed (HTTP ${response.status}).`,
      );
    }

    return body as T;
  } catch (e) {
    if (!(action === "me" && e instanceof ApiError && e.status === 401))
      notify("error", e instanceof Error ? e.message : "Unable to load data.");
    throw e;
  }
}

export async function postApi<T = unknown>(
  action: string,
  data: object | FormData = {},
): Promise<T> {
  const id = ++sequence;
  pending(id, "start");

  try {
    const { csrf } = await getApi<{ csrf: string }>("csrf");

    const isFormData =
      typeof FormData !== "undefined" && data instanceof FormData;

    let response: Response;

    try {
      response = await fetch(root + encodeURIComponent(action), {
        method: "POST",
        credentials: "include",
        headers: {
          "X-CSRF-Token": csrf,
          ...(isFormData ? {} : { "Content-Type": "application/json" }),
        },
        body: isFormData ? data : JSON.stringify(data),
      });
    } catch {
      throw new ApiError(0, "Cannot reach the PHP API. Check your connection.");
    }

    let body: any;

    try {
      const rawResponse = await response.text();

      console.log(`API RESPONSE [${action}]:`, rawResponse);

      try {
        body = JSON.parse(rawResponse);
      } catch {
        throw new ApiError(
          response.status,
          "The PHP API did not return valid JSON.",
        );
      }
    } catch (error) {
      if (error instanceof ApiError) throw error;

      throw new ApiError(
        response.status,
        "Unable to read the PHP API response.",
      );
    }

    if (!response.ok) {
      const errorMessage =
        (typeof body.error === "string" && body.error.trim()) ||
        (typeof body.message === "string" && body.message.trim()) ||
        (typeof body.detail === "string" && body.detail.trim()) ||
        "Request failed. Please try again.";

      throw new ApiError(response.status, errorMessage);
    }

    if (body.success === false || body.status === "error") {
      throw new ApiError(
        response.status,
        body.error || body.message || "The requested action failed.",
      );
    }

    const message =
      body.mfa_setup || body.mfa_required
        ? "Continue with two-factor verification."
        : typeof body.message === "string" && body.message.trim()
          ? body.message
          : success[action] || "Changes saved.";

    notify("success", message);

    if (
      ["login", "logout", "register", "mfa_confirm"].includes(action) &&
      !body.mfa_setup &&
      !body.mfa_required &&
      typeof window !== "undefined"
    ) {
      try {
        sessionStorage.setItem(
          "demo-toast-next",
          JSON.stringify({ kind: "success", message }),
        );
      } catch {}
    }

    return body as T;
  } catch (e) {
    const error =
      e instanceof Error
        ? e
        : new Error("Something went wrong. Please try again.");

    notify("error", error.message);
    throw error;
  } finally {
    pending(id, "end");
  }
}

export async function postFormApi<T = any>(
  action: string,
  form: FormData,
): Promise<T> {
  const id = ++sequence;
  pending(id, "start");

  try {
    // Obtain the same CSRF token used by ordinary POST requests.
    const csrfResponse = await getApi<{ csrf: string }>("csrf");
    const csrf = csrfResponse?.csrf;

    if (!csrf) {
      throw new ApiError(
        403,
        "Unable to obtain the security token. Refresh the page and try again.",
      );
    }

    const response = await fetch(root + encodeURIComponent(action), {
      method: "POST",
      credentials: "include",
      headers: {
        "X-CSRF-Token": csrf,
      },
      // Do not set Content-Type manually.
      // The browser must generate the multipart boundary.
      body: form,
    });

    const rawResponse = await response.text();
    let body: any;

    try {
      body = rawResponse ? JSON.parse(rawResponse) : {};
    } catch {
      console.error(`Invalid API response [${action}]:`, rawResponse);

      throw new ApiError(
        response.status,
        "The PHP API returned an invalid response.",
      );
    }

    if (!response.ok) {
      const message =
        (typeof body.error === "string" && body.error.trim()) ||
        (typeof body.message === "string" && body.message.trim()) ||
        "Request failed. Please try again.";

      throw new ApiError(response.status, message);
    }

    if (body.success === false || body.status === "error") {
      throw new ApiError(
        response.status,
        body.error || body.message || "The upload failed.",
      );
    }

    notify("success", body.message || "Documents submitted successfully.");

    return body as T;
  } catch (error) {
    const apiError =
      error instanceof Error ? error : new Error("Unable to submit documents.");

    notify("error", apiError.message);
    throw apiError;
  } finally {
    pending(id, "end");
  }
}
