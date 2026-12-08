// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

const { Check, Clock, AlertCircle, CheckCircle } = Icons;

const PRODUCT = "Kitchen Inventory";
const mix = (colour, percent) => `color-mix(in srgb, ${colour} ${percent}%, transparent)`;

const MIN_PASSWORD = 8;

export default function Screen() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState({});
  const [formError, setFormError] = React.useState("");
  const [status, setStatus] = React.useState("idle"); // idle | checking | done
  const timer = React.useRef(null);
  const emailRef = React.useRef(null);
  const passwordRef = React.useRef(null);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const rule = `2px solid ${brand.primaryColor}`;
  const field = { border: rule, borderRadius: brand.radius, height: 44 };
  const busy = status === "checking";

  const handleSubmit = (e) => {
    e.preventDefault();
    if (busy) return;
    const next = {};
    const trimmed = email.trim();
    if (!trimmed) next.email = "Enter the email address for your account.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed))
      next.email = "That does not look like an email address. Check for a typo.";
    if (!password) next.password = "Enter your password.";
    setFieldErrors(next);
    setFormError("");
    if (next.email) {
      emailRef.current && emailRef.current.focus();
      return;
    }
    if (next.password) {
      passwordRef.current && passwordRef.current.focus();
      return;
    }

    setStatus("checking");
    timer.current = setTimeout(() => {
      if (password.length < MIN_PASSWORD) {
        setStatus("idle");
        setFormError("That email and password do not match an account. Check both and try again.");
      } else {
        setStatus("done");
        navigate("inventory");
      }
    }, 650);
  };

  return (
    <div
      className="flex min-h-screen flex-col bg-white"
      style={{
        color: brand.primaryColor,
        fontFamily: brand.fontBody,
        backgroundColor: brand.backgroundColor,
      }}
    >
      <style>{`
        .kx-focus:focus-visible { outline: 2px solid ${brand.accentColor}; outline-offset: 2px; }
        .kx-primary { transition: opacity 140ms ease, transform 140ms ease; }
        .kx-primary:hover:not(:disabled) { opacity: .88; }
        .kx-primary:active:not(:disabled) { transform: translateY(1px); }
        .kx-primary:disabled { opacity: .55; cursor: not-allowed; }
        .kx-link { transition: background-color 140ms ease; }
        .kx-link:hover { background-color: ${mix(brand.primaryColor, 7)}; }
        .kx-notice { animation: kx-in 180ms ease-out both; }
        @keyframes kx-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) {
          .kx-notice { animation: none; }
          .kx-primary, .kx-link { transition: none; }
          .kx-primary:active:not(:disabled) { transform: none; }
        }
      `}</style>

      <header
        className="flex items-center justify-between gap-4 px-6 py-5 sm:px-10"
        style={{ borderBottom: rule }}
      >
        <p className="text-lg font-bold tracking-tight" style={{ fontFamily: brand.fontHeading }}>
          {PRODUCT}
        </p>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] sm:text-xs">
          Private to your account
        </p>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <main
          className="flex w-full flex-col justify-center px-6 py-10 sm:px-10 sm:py-14 lg:w-[520px] lg:shrink-0"
          style={{ borderRight: rule }}
        >
          <h1
            data-wf="b-0-0"
            className="max-w-[18ch] text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl"
            style={{ fontFamily: brand.fontHeading }}
          >
            Sign in to Kitchen Inventory
          </h1>

          <div data-wf="b-1-0" className="mt-4">
            <p
              className="max-w-[46ch] text-sm leading-relaxed"
              style={{ color: brand.neutralColor }}
            >
              Your kitchen inventory is private to your account. Free to use, no payment details
              ever needed.
            </p>
            <p
              className="mt-3 flex items-start gap-2 px-3 py-2 text-xs leading-relaxed"
              style={{
                border: `1px solid ${mix(brand.primaryColor, 25)}`,
                borderRadius: brand.radius,
              }}
            >
              <Clock aria-hidden className="mt-[1px] h-4 w-4 shrink-0" />
              <span>
                Sessions end when you sign out, and after a long spell of not using the app. Signing
                in again opens the same list.
              </span>
            </p>
          </div>

          {status === "done" ? (
            <p
              role="status"
              className="kx-notice mt-8 flex items-center gap-2 px-4 py-3 text-sm font-semibold"
              style={{ border: rule, borderRadius: brand.radius }}
            >
              <CheckCircle aria-hidden className="h-4 w-4" />
              Signed in. Opening your kitchen inventory.
            </p>
          ) : (
            <form data-wf="b-2-0" noValidate className="mt-8 space-y-5" onSubmit={handleSubmit}>
              {formError ? (
                <p
                  role="alert"
                  className="kx-notice flex items-start gap-2 px-3 py-3 text-sm font-semibold"
                  style={{ border: `2px solid ${brand.accentColor}`, borderRadius: brand.radius }}
                >
                  <AlertCircle
                    aria-hidden
                    className="mt-[1px] h-4 w-4 shrink-0"
                    style={{ color: brand.accentColor }}
                  />
                  <span>{formError}</span>
                </p>
              ) : null}

              <div className="space-y-2">
                <label
                  htmlFor="signin-email"
                  className="block text-[11px] font-bold uppercase tracking-[0.16em]"
                >
                  Email
                </label>
                <input
                  data-wf="i-2-0-0"
                  id="signin-email"
                  ref={emailRef}
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={fieldErrors.email ? "true" : undefined}
                  aria-describedby={fieldErrors.email ? "signin-email-error" : undefined}
                  className="kx-focus w-full bg-white px-3 text-sm outline-none"
                  style={field}
                />
                {fieldErrors.email ? (
                  <p
                    id="signin-email-error"
                    role="alert"
                    className="text-xs font-semibold"
                    style={{ color: brand.accentColor }}
                  >
                    {fieldErrors.email}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="signin-password"
                  className="block text-[11px] font-bold uppercase tracking-[0.16em]"
                >
                  Password
                </label>
                <input
                  data-wf="i-2-0-1"
                  id="signin-password"
                  ref={passwordRef}
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={fieldErrors.password ? "true" : undefined}
                  aria-describedby={
                    fieldErrors.password ? "signin-password-error" : "signin-password-hint"
                  }
                  className="kx-focus w-full bg-white px-3 text-sm outline-none"
                  style={field}
                />
                {fieldErrors.password ? (
                  <p
                    id="signin-password-error"
                    role="alert"
                    className="text-xs font-semibold"
                    style={{ color: brand.accentColor }}
                  >
                    {fieldErrors.password}
                  </p>
                ) : (
                  <p
                    id="signin-password-hint"
                    className="text-xs"
                    style={{ color: brand.neutralColor }}
                  >
                    At least {MIN_PASSWORD} characters, as set when you created the account.
                  </p>
                )}
              </div>

              <button
                data-wf="b-3-0"
                type="submit"
                disabled={busy}
                aria-busy={busy ? "true" : undefined}
                className="kx-primary kx-focus h-11 w-full text-sm font-bold uppercase tracking-[0.16em] text-white"
                style={{ backgroundColor: brand.primaryColor, borderRadius: brand.radius }}
              >
                {busy ? "Checking your details" : "Sign in"}
              </button>
            </form>
          )}

          <div
            className="mt-8 grid grid-cols-1 gap-3 pt-5 sm:grid-cols-2"
            style={{ borderTop: `1px solid ${mix(brand.primaryColor, 18)}` }}
          >
            <button
              data-wf="b-4-0"
              type="button"
              onClick={() => navigate("sign-up")}
              className="kx-link kx-focus flex h-11 items-center justify-start px-2 text-sm font-semibold underline underline-offset-4"
              style={{ borderRadius: brand.radius }}
            >
              Create an account
            </button>
            <button
              data-wf="b-4-1"
              type="button"
              onClick={() => navigate("password-reset")}
              className="kx-link kx-focus flex h-11 items-center justify-start px-2 text-sm font-semibold underline underline-offset-4 sm:justify-end"
              style={{ borderRadius: brand.radius }}
            >
              Forgot your password?
            </button>
          </div>
        </main>

        <div className="hidden flex-1 lg:block" aria-hidden="true" />
      </div>
    </div>
  );
}
