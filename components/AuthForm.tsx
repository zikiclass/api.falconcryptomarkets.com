"use client";
import { useBrand } from "./Branding";
import { useEffect, useMemo, useRef, useState } from "react";
import { Eye, EyeOff, Globe } from "lucide-react";
import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";
import QRCode from "qrcode";
import { getApi, postApi, notify } from "../lib/api";
import { navigate } from "../lib/navigation";
import LanguageSwitcher from "./LanguageSwitcher";
type AuthResult = {
  user?: unknown;
  mfa_setup?: boolean;
  mfa_required?: boolean;
  secret?: string;
  otpauth_uri?: string;
};
type TurnstileAPI = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
  reset: (id: string) => void;
};
declare global {
  interface Window {
    turnstile?: TurnstileAPI;
  }
}
const countryNames = new Intl.DisplayNames(["en"], { type: "region" });
const countries = getCountries()
  .map((code) => ({
    code,
    name: countryNames.of(code) || code,
    dial: getCountryCallingCode(code),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));
function flag(country: string) {
  return /^[A-Z]{2}$/.test(country)
    ? String.fromCodePoint(...[...country].map((c) => 127397 + c.charCodeAt(0)))
    : "";
}
export default function AuthForm({ register = false }: { register?: boolean }) {
  const { brand } = useBrand();
  const [referralCode, setReferralCode] = useState("");
  const [first, setFirst] = useState(""),
    [last, setLast] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [repeat, setRepeat] = useState(""),
    [country, setCountry] = useState<CountryCode>("US"),
    [phone, setPhone] = useState(""),
    [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const codeInput = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<"credentials" | "setup" | "code">(
      "credentials",
    ),
    [secret, setSecret] = useState(""),
    [qr, setQr] = useState(""),
    [code, setCode] = useState(""),
    [siteKey, setSiteKey] = useState(""),
    [token, setToken] = useState(""),
    [captchaError, setCaptchaError] = useState("");
  const widget = useRef<HTMLDivElement>(null),
    widgetId = useRef<string>("");
  useEffect(() => {
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready && !busy && phase !== "credentials") codeInput.current?.focus();
  }, [phase, busy, ready]);
  useEffect(() => {
    if (!register) return;

    const params = new URLSearchParams(window.location.search);
    const ref = (params.get("ref") || "").trim().toUpperCase();

    if (/^[A-Z0-9]{1,32}$/.test(ref)) {
      setReferralCode(ref);
    }
  }, [register]);
  const selected = useMemo(
    () => countries.find((c) => c.code === country),
    [country],
  );
  useEffect(() => {
    try {
      let region = new Intl.Locale(navigator.language).region;
      if (region && countries.some((c) => c.code === region))
        setCountry(region as CountryCode);
    } catch {}
  }, []);
  useEffect(() => {
    if (!register) return;
    let active = true;
    getApi<{ turnstile_site_key: string }>("public_config")
      .then((x) => {
        if (active) setSiteKey(x.turnstile_site_key || "");
      })
      .catch(() => {
        if (active)
          setCaptchaError(
            "Human verification is not configured. Contact the site administrator.",
          );
      });
    return () => {
      active = false;
    };
  }, [register]);
  useEffect(() => {
    if (!register || !siteKey || phase !== "credentials") return;
    let alive = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    function render() {
      if (!alive || !widget.current || !window.turnstile || widgetId.current)
        return;
      widgetId.current = window.turnstile.render(widget.current, {
        sitekey: siteKey,
        callback: (value: string) => setToken(value),
        "expired-callback": () => setToken(""),
        "error-callback": () => {
          setToken("");
          setCaptchaError("Human verification could not load. Please refresh.");
        },
      });
    }
    let script = document.querySelector<HTMLScriptElement>(
      "script[data-turnstile]",
    );
    if (!script) {
      script = document.createElement("script");
      script.src =
        "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.dataset.turnstile = "true";
      document.head.appendChild(script);
    }
    script.addEventListener("load", render);
    render();
    timer = setInterval(render, 300);
    return () => {
      alive = false;
      script?.removeEventListener("load", render);
      if (timer) clearInterval(timer);
      if (widgetId.current && window.turnstile) {
        window.turnstile.remove(widgetId.current);
        widgetId.current = "";
      }
    };
  }, [register, siteKey, phase]);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (
      window.location.protocol !== "https:" &&
      !["localhost", "127.0.0.1", "::1"].includes(window.location.hostname)
    ) {
      setError("HTTPS is required before entering account credentials.");
      return;
    }
    if (phase === "credentials" && register && password !== repeat) {
      setError("Passwords do not match.");
      notify("error", "Passwords do not match.");
      return;
    }
    let phone_e164 = "";
    if (phase === "credentials" && register) {
      const parsed = parsePhoneNumberFromString(phone, country);
      if (!parsed || !parsed.isValid() || parsed.country !== country) {
        setError("Enter a valid phone number for the selected country.");
        return;
      }
      phone_e164 = parsed.number;
      if (!token) {
        setError("Complete human verification before continuing.");
        return;
      }
    }
    setBusy(true);
    try {
      let response: AuthResult;
      if (phase !== "credentials")
        response = await postApi<AuthResult>("mfa_confirm", { code });
      else if (register)
        response = await postApi<AuthResult>("register", {
          name: first.trim() + " " + last.trim(),
          email,
          password,
          country_code: country,
          phone_e164,
          turnstile_token: token,
          referral_code: referralCode,
        });
      else response = await postApi<AuthResult>("login", { email, password });
      if (response.mfa_setup && response.secret && response.otpauth_uri) {
        setSecret(response.secret);
        setPhase("setup");
        setPassword("");
        setRepeat("");
        try {
          setQr(
            await QRCode.toDataURL(response.otpauth_uri, {
              width: 200,
              margin: 2,
              errorCorrectionLevel: "M",
            }),
          );
        } catch {
          setQr("");
        }
      } else if (response.mfa_required) {
        setPassword("");
        setPhase("code");
      } else if (response.user) {
        setSecret("");
        setQr("");
        navigate("/dashboard/");
      } else setError("Unexpected response. Please try again.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to continue.");
      if (register && phase === "credentials") {
        setToken("");
        if (widgetId.current) window.turnstile?.reset(widgetId.current);
      }
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="auth-page">
      <div className="auth-top">
        <div className="auth-brand">
          <img src={brand.logo} alt="" />
          <strong>{brand.site_name}</strong>
        </div>
        <div>
          <LanguageSwitcher auth />
          <a href="https://falconcryptomarkets.com/" className="auth-home">
            Back to homepage
          </a>
        </div>
      </div>
      <main className="auth-main">
        <h1>
          {phase === "setup"
            ? "Set up two-factor authentication"
            : phase === "code"
              ? "Enter your verification code"
              : register
                ? "Create your account"
                : "Welcome back!"}
        </h1>
        <p>
          {phase === "setup"
            ? "Add this account to your authenticator app."
            : phase === "code"
              ? "Your password was accepted. Enter the six-digit code from your authenticator app."
              : register
                ? "Provide your account details below."
                : "Log in to your account."}
        </p>
        {register && referralCode && (
          <div className="referral-invitation">
            <strong>Referral invitation applied</strong>
            <span>Referral code: {referralCode}</span>
          </div>
        )}
        <form onSubmit={submit}>
          <fieldset className="auth-fields" disabled={!ready || busy}>
            <legend className="sr-only">Account sign-in details</legend>
            {!ready && <p role="status">Preparing secure sign-in…</p>}
            {phase === "credentials" && (
              <>
                {register && (
                  <>
                    <div className="name-fields">
                      <input
                        aria-label="First name"
                        placeholder="First name"
                        value={first}
                        onChange={(e) => setFirst(e.target.value)}
                        required
                        maxLength={50}
                      />
                      <input
                        aria-label="Last name"
                        placeholder="Last name"
                        value={last}
                        onChange={(e) => setLast(e.target.value)}
                        required
                        maxLength={50}
                      />
                    </div>
                    <label className="register-label">
                      Country / region
                      <div className="country-control">
                        {["AC", "TA"].includes(country) ? (
                          <Globe size={23} />
                        ) : (
                          <img
                            src={
                              "/assets/flags/" + country.toLowerCase() + ".svg"
                            }
                            width="28"
                            height="20"
                            alt=""
                          />
                        )}
                        <select
                          aria-label="Country or region"
                          value={country}
                          onChange={(e) =>
                            setCountry(e.target.value as CountryCode)
                          }
                        >
                          {countries.map((c) => (
                            <option key={c.code} value={c.code}>
                              {flag(c.code)} {c.name} (+{c.dial})
                            </option>
                          ))}
                        </select>
                      </div>
                      <small>
                        Suggested from browser language; choose your country.
                      </small>
                    </label>
                    <label className="register-label">
                      Phone number
                      <div className="phone-control">
                        <span>+{selected?.dial}</span>
                        <input
                          aria-label="Phone number"
                          type="tel"
                          autoComplete="tel-national"
                          placeholder="Phone number"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          required
                        />
                      </div>
                      <small>
                        Used for account contact. This number is not verified.
                      </small>
                    </label>
                  </>
                )}
                <input
                  aria-label="Email address"
                  type="email"
                  placeholder="Email address"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  maxLength={190}
                />
                <div className="password-field">
                  <input
                    aria-label="Password"
                    type={show ? "text" : "password"}
                    placeholder={
                      register ? "Password (10 characters minimum)" : "Password"
                    }
                    autoComplete={
                      register ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    minLength={register ? 10 : 1}
                    maxLength={72}
                    required
                  />
                  <button
                    type="button"
                    aria-label={show ? "Hide password" : "Show password"}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {register && (
                  <>
                    <input
                      aria-label="Repeat password"
                      type={show ? "text" : "password"}
                      placeholder="Repeat your password"
                      autoComplete="new-password"
                      value={repeat}
                      onChange={(e) => setRepeat(e.target.value)}
                      minLength={10}
                      maxLength={72}
                      required
                    />
                    <div
                      ref={widget}
                      className="captcha-widget"
                      aria-label="Human verification"
                    />
                    {captchaError && (
                      <p className="form-error">{captchaError}</p>
                    )}
                    {!siteKey && !captchaError && (
                      <p className="auth-note">Loading human verification…</p>
                    )}
                  </>
                )}
              </>
            )}
            {phase === "setup" && (
              <div className="mfa-setup">
                <p>
                  Scan this QR code in an authenticator app, or enter the secret
                  manually. Keep it private.
                </p>
                {qr && (
                  <img
                    src={qr}
                    width="200"
                    height="200"
                    alt="Authenticator setup QR code"
                  />
                )}
                <p>
                  Manual setup key: <code data-no-translate>{secret}</code>
                </p>
                <p>
                  Save access to your authenticator securely. Automatic account
                  recovery is not available.
                </p>
              </div>
            )}
            {phase !== "credentials" && (
              <label className="register-label">
                Authenticator code
                <input
                  ref={codeInput}
                  aria-label="Authenticator code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  placeholder="Six-digit code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  required
                />
              </label>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            {phase === "credentials" && (
              <div className="auth-links">
                {register ? (
                  <>
                    Have an account? <a href="/login/">Log in</a>
                  </>
                ) : (
                  <>
                    Don’t have an account? <a href="/register/">Register</a>
                    <br />
                    <br />
                    Forgot your password?{" "}
                    <a href="/forgot-password/">Reset password</a>
                  </>
                )}
              </div>
            )}
            <button
              className="auth-submit"
              type="submit"
              disabled={busy || (register && phase === "credentials" && !token)}
            >
              {busy
                ? "Please wait…"
                : phase !== "credentials"
                  ? "Verify code"
                  : register
                    ? "Continue"
                    : "Log in"}
            </button>
            {phase !== "credentials" && (
              <a href="/login/" className="auth-note">
                Cancel and return to login
              </a>
            )}
          </fieldset>
        </form>
      </main>
    </div>
  );
}
