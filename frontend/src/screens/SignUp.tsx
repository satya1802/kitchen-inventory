// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Button, Input, Label } = UI;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Check, AlertCircle, CheckCircle } = Icons;

// Create account (route: sign-up) - shown before sign-in, full page.
const TAKEN_EMAILS = [
  "mara.vogel@fastmail.com",
  "jon.aberg@posteo.de",
  "s.okafor@hey.com",
];
const MIN_PASSWORD = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Screen() {
  const navigate = useNavigate();
  const ink = brand.primaryColor;
  const accent = brand.accentColor;
  const muted = brand.neutralColor;

  const [values, setValues] = React.useState({ email: "", password: "", confirm: "" });
  const [errors, setErrors] = React.useState({});
  const [phase, setPhase] = React.useState("idle"); // idle | submitting | done
  const [focused, setFocused] = React.useState(null);
  const refs = React.useRef({});
  const timer = React.useRef(null);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  React.useEffect(() => {
    if (phase !== "done") return;
    timer.current = setTimeout(() => navigate("inventory"), 1600);
    return () => clearTimeout(timer.current);
  }, [phase]);

  const setField = (key) => (e) => {
    const v = e.target.value;
    setValues((prev) => ({ ...prev, [key]: v }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const validate = () => {
    const next = {};
    const email = values.email.trim();
    if (!email) next.email = "Enter the email address you want to sign in with.";
    else if (!EMAIL_RE.test(email)) next.email = "That is not a complete email address. Check for a missing @ or domain.";
    if (!values.password) next.password = "Choose a password so your kitchen list stays private.";
    else if (values.password.length < MIN_PASSWORD)
      next.password = "Use at least " + MIN_PASSWORD + " characters. You have " + values.password.length + ".";
    if (!values.confirm) next.confirm = "Type the password a second time.";
    else if (values.confirm !== values.password) next.confirm = "The two passwords do not match yet.";
    return next;
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const next = validate();
    if (Object.keys(next).length) {
      setErrors(next);
      const first = ["email", "password", "confirm"].find((k) => next[k]);
      if (refs.current[first]) refs.current[first].focus();
      return;
    }
    setErrors({});
    setPhase("submitting");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (TAKEN_EMAILS.includes(values.email.trim().toLowerCase())) {
        setPhase("idle");
        setErrors({ email: "That email already has an account. Sign in instead, or reset the password." });
        if (refs.current.email) refs.current.email.focus();
        return;
      }
      setPhase("done");
    }, 900);
  };

  const fieldStyle = (key) => ({
    borderWidth: 2,
    borderStyle: "solid",
    borderColor: errors[key] ? accent : ink,
    borderRadius: brand.radius,
    backgroundColor: brand.backgroundColor,
    color: ink,
    boxShadow: focused === key ? "0 0 0 2px " + brand.backgroundColor + ", 0 0 0 4px " + accent : "none",
    outline: "none",
    fontFamily: brand.fontBody,
  });

  const labelRow = (key, label, hint) => (
    <div className="mb-1.5">
      <Label
        htmlFor={key}
        className="block text-[11px] font-bold uppercase tracking-[0.18em]"
        style={{ color: ink }}
      >
        {label}
      </Label>
      {hint ? (
        <p id={key + "-hint"} className="mt-1 text-[13px] leading-snug" style={{ color: muted }}>
          {hint}
        </p>
      ) : null}
    </div>
  );

  const fieldError = (key) =>
    errors[key] ? (
      <p
        id={key + "-error"}
        role="alert"
        className="wf-enter mt-2 flex items-start gap-2 border-l-2 pl-2 text-[13px] leading-snug"
        style={{ borderColor: accent, color: ink }}
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent }} aria-hidden="true" />
        <span>{errors[key]}</span>
      </p>
    ) : null;

  const filled = Math.min(values.password.length, MIN_PASSWORD);

  return (
    <div
      className="min-h-screen w-full px-4 py-10 sm:py-16"
      style={{ backgroundColor: brand.backgroundColor, color: ink, fontFamily: brand.fontBody }}
    >
      <style>{`
        .wf-enter { animation: wfIn 160ms ease-out both; }
        @keyframes wfIn { from { opacity: 0; transform: translateY(-2px); } to { opacity: 1; transform: none; } }
        @media (prefers-reduced-motion: reduce) { .wf-enter { animation: none; } }
      `}</style>

      <div className="mx-auto w-full max-w-[460px]">
        <div
          className="flex items-baseline justify-between border-b-2 pb-2"
          style={{ borderColor: ink }}
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.24em]">Kitchen Inventory</span>
          <span className="text-[11px] uppercase tracking-[0.18em]" style={{ color: muted }}>
            Free, no billing
          </span>
        </div>

        <main className="border-2 border-t-0 px-5 pb-7 pt-6 sm:px-7" style={{ borderColor: ink }}>
          <h1
            data-wf="b-0-0"
            className="text-[28px] font-bold leading-none tracking-tight sm:text-[32px]"
            style={{ fontFamily: brand.fontHeading }}
          >
            Create your account
          </h1>

          <p data-wf="b-1-0" className="mt-3 text-[14px] leading-relaxed" style={{ color: muted }}>
            Sign up with an email address and a password of at least 8 characters. No payment or billing
            details are asked for.
          </p>

          {phase !== "done" ? (
            <form data-wf="b-2-0" onSubmit={onSubmit} noValidate className="mt-6">
              <div>
                {labelRow("email", "Email address", "Used to sign in and to reset your password.")}
                <Input
                  data-wf="i-2-0-0"
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={values.email}
                  onChange={setField("email")}
                  onFocus={() => setFocused("email")}
                  onBlur={() => setFocused(null)}
                  ref={(el) => (refs.current.email = el)}
                  aria-invalid={errors.email ? "true" : "false"}
                  aria-describedby={"email-hint" + (errors.email ? " email-error" : "")}
                  className="h-12 w-full px-3 text-[15px]"
                  style={fieldStyle("email")}
                />
                {fieldError("email")}
              </div>

              <div className="mt-5">
                {labelRow(
                  "password",
                  "Password (at least 8 characters)",
                  "Stored hashed. It is never kept or shown in plain text."
                )}
                <Input
                  data-wf="i-2-0-1"
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={values.password}
                  onChange={setField("password")}
                  onFocus={() => setFocused("password")}
                  onBlur={() => setFocused(null)}
                  ref={(el) => (refs.current.password = el)}
                  aria-invalid={errors.password ? "true" : "false"}
                  aria-describedby={"password-hint password-count" + (errors.password ? " password-error" : "")}
                  className="h-12 w-full px-3 text-[15px]"
                  style={fieldStyle("password")}
                />
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex gap-[3px]" aria-hidden="true">
                    {Array.from({ length: MIN_PASSWORD }).map((_, i) => (
                      <span
                        key={i}
                        className="h-[6px] w-[18px] transition-colors duration-150"
                        style={{
                          backgroundColor: i < filled ? ink : "transparent",
                          border: "1px solid " + (i < filled ? ink : muted + "55"),
                        }}
                      />
                    ))}
                  </div>
                  <span
                    id="password-count"
                    className="text-[12px]"
                    style={{ color: muted, fontVariantNumeric: "tabular-nums" }}
                  >
                    {values.password.length} of {MIN_PASSWORD} characters
                  </span>
                </div>
                {fieldError("password")}
              </div>

              <div className="mt-5">
                {labelRow("confirm", "Confirm password", "Type the same password again.")}
                <Input
                  data-wf="i-2-0-2"
                  id="confirm"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  value={values.confirm}
                  onChange={setField("confirm")}
                  onFocus={() => setFocused("confirm")}
                  onBlur={() => setFocused(null)}
                  ref={(el) => (refs.current.confirm = el)}
                  aria-invalid={errors.confirm ? "true" : "false"}
                  aria-describedby={"confirm-hint" + (errors.confirm ? " confirm-error" : "")}
                  className="h-12 w-full px-3 text-[15px]"
                  style={fieldStyle("confirm")}
                />
                {fieldError("confirm")}
              </div>

              <Button
                data-wf="b-3-0"
                type="submit"
                disabled={phase === "submitting"}
                onFocus={() => setFocused("submit")}
                onBlur={() => setFocused(null)}
                className="mt-7 h-12 w-full text-[14px] font-bold uppercase tracking-[0.14em] transition-opacity duration-150 hover:opacity-[0.88] disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  backgroundColor: ink,
                  color: brand.backgroundColor,
                  borderRadius: brand.radius,
                  boxShadow:
                    focused === "submit" ? "0 0 0 2px " + brand.backgroundColor + ", 0 0 0 4px " + accent : "none",
                }}
              >
                {phase === "submitting" ? "Creating account..." : "Create account"}
              </Button>
              <p className="mt-3 text-[12px] leading-snug" style={{ color: muted }}>
                Your items stay private to this account.
              </p>
            </form>
          ) : (
            <div className="wf-enter mt-6">
              <div className="flex items-start gap-3 border-2 px-4 py-4" style={{ borderColor: ink }}>
                <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: ink }} aria-hidden="true" />
                <div>
                  <h2 className="text-[15px] font-bold tracking-tight">Account created</h2>
                  <p className="mt-1 text-[14px] leading-relaxed" style={{ color: muted }}>
                    You are signed in as {values.email.trim()}. Your kitchen list is empty and waiting for its
                    first item.
                  </p>
                </div>
              </div>
              <Button
                data-wf="b-3-0"
                type="button"
                onClick={() => navigate("inventory")}
                onFocus={() => setFocused("go")}
                onBlur={() => setFocused(null)}
                className="mt-5 h-12 w-full text-[14px] font-bold uppercase tracking-[0.14em]"
                style={{
                  backgroundColor: ink,
                  color: brand.backgroundColor,
                  borderRadius: brand.radius,
                  boxShadow: focused === "go" ? "0 0 0 2px " + brand.backgroundColor + ", 0 0 0 4px " + accent : "none",
                }}
              >
                Go to my kitchen
              </Button>
              <p className="mt-3 text-center text-[13px]" style={{ color: muted }}>
                Taking you there now.
              </p>
            </div>
          )}
        </main>

        <div data-wf="b-4-0" className="mt-5 text-center">
          <span className="text-[14px]" style={{ color: muted }}>
            Already have an account?{" "}
          </span>
          <button
            type="button"
            onClick={() => navigate("sign-in")}
            onFocus={() => setFocused("signin")}
            onBlur={() => setFocused(null)}
            className="inline-flex min-h-[44px] items-center px-1 text-[14px] font-bold underline underline-offset-4"
            style={{
              color: ink,
              borderRadius: brand.radius,
              boxShadow:
                focused === "signin" ? "0 0 0 2px " + brand.backgroundColor + ", 0 0 0 4px " + accent : "none",
            }}
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}
