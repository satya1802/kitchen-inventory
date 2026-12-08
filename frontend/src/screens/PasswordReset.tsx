// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

const { Button, Input, Label } = UI;

const { Check, ArrowLeft, AlertCircle, CheckCircle } = Icons;

const PRODUCT = "Larder";

const RAIL_NOTES = [
  "A reset link works once and runs out 15 minutes after we send it.",
  "Asking for a new link cancels the link sent before it.",
  "A new password needs at least 8 characters.",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function Screen() {
  const navigate = useNavigate();
  const INK = brand.primaryColor;
  const MUTED = brand.neutralColor;
  const ACCENT = brand.accentColor;
  const PAPER = brand.backgroundColor;

  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  const [sendError, setSendError] = React.useState("");
  const [cooldown, setCooldown] = React.useState(0);

  const [pw, setPw] = React.useState("");
  const [pw2, setPw2] = React.useState("");
  const [pwError, setPwError] = React.useState("");
  const [pw2Error, setPw2Error] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const [secondsLeft, setSecondsLeft] = React.useState(892);
  const [superseded, setSuperseded] = React.useState(false);

  const emailRef = React.useRef(null);
  const pwRef = React.useRef(null);
  const attempts = React.useRef(0);
  const timers = React.useRef([]);
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const linkState = superseded ? "superseded" : secondsLeft <= 0 ? "expired" : "valid";

  React.useEffect(() => {
    if (linkState !== "valid") return;
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [secondsLeft, linkState]);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const clock =
    String(Math.floor(Math.max(secondsLeft, 0) / 60)).padStart(2, "0") +
    ":" +
    String(Math.max(secondsLeft, 0) % 60).padStart(2, "0");

  function requestLink(e) {
    e.preventDefault();
    const value = email.trim();
    if (!value) {
      setEmailError("Enter the email address you use for " + PRODUCT + ".");
      emailRef.current && emailRef.current.focus();
      return;
    }
    if (!EMAIL_RE.test(value)) {
      setEmailError(
        "That is not a full email address. Check for a missing @ or a typo in the domain.",
      );
      emailRef.current && emailRef.current.focus();
      return;
    }
    setEmailError("");
    setSendError("");
    setSending(true);
    attempts.current += 1;
    const willFail = attempts.current === 2;
    later(() => {
      setSending(false);
      if (willFail) {
        setSendError(
          "Our mail service did not take the request just now. Your address is still in the field, send it again.",
        );
        return;
      }
      setSent(true);
      setCooldown(30);
      setSuperseded(true);
    }, 900);
  }

  function savePassword(e) {
    e.preventDefault();
    if (linkState !== "valid") return;
    let bad = false;
    if (pw.length < 8) {
      setPwError("Use at least 8 characters. Nothing else is required.");
      bad = true;
    } else setPwError("");
    if (!pw2) {
      setPw2Error("Type the new password a second time.");
      bad = true;
    } else if (pw2 !== pw) {
      setPw2Error("The two passwords do not match.");
      bad = true;
    } else setPw2Error("");
    if (bad) {
      pwRef.current && pwRef.current.focus();
      return;
    }
    setSaving(true);
    later(() => {
      setSaving(false);
      setSaved(true);
      later(() => navigate("sign-in"), 1000);
    }, 900);
  }

  const label = "block text-[11px] font-bold uppercase tracking-[0.18em]";
  const inputCls = "lr-input lr-focus h-11 w-full px-3 text-base";
  const inputStyle = {
    border: "2px solid " + INK,
    borderRadius: brand.radius,
    backgroundColor: PAPER,
    color: INK,
  };
  const disabledStyle = { ...inputStyle, borderColor: MUTED, color: MUTED, backgroundColor: PAPER };

  const linkBorder = linkState === "valid" ? INK : ACCENT;

  return (
    <div
      className="min-h-screen w-full"
      style={{ backgroundColor: PAPER, color: INK, fontFamily: brand.fontBody }}
    >
      <style>{`
        .lr-focus:focus-visible { outline: 2px solid ${INK}; outline-offset: 2px; }
        .lr-input::placeholder { color: ${MUTED}; }
        .lr-primary { background: ${INK}; color: ${PAPER}; }
        .lr-primary:hover:not(:disabled) { background: ${MUTED}; }
        .lr-primary:disabled { background: ${MUTED}; opacity: .55; cursor: not-allowed; }
        .lr-ghost:hover:not(:disabled) { background: ${INK}; color: ${PAPER}; }
        .lr-ghost:disabled { color: ${MUTED}; border-color: ${MUTED}; cursor: not-allowed; }
        .lr-link { text-decoration: underline; text-underline-offset: 4px; }
        .lr-link:hover { text-decoration-thickness: 2px; }
        @keyframes lr-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }
        .lr-enter { animation: lr-in 180ms ease-out; }
        @media (prefers-reduced-motion: reduce) { .lr-enter { animation: none; } }
      `}</style>

      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-10 lg:grid-cols-12 lg:gap-16 lg:py-16">
        <aside className="lg:col-span-4">
          <div className="pb-4" style={{ borderBottom: "2px solid " + INK }}>
            <p
              className="text-xl font-bold uppercase tracking-[0.3em]"
              style={{ fontFamily: brand.fontHeading }}
            >
              {PRODUCT}
            </p>
            <p className="mt-1 text-sm" style={{ color: MUTED }}>
              Kitchen inventory, one account, one list.
            </p>
          </div>
          <h2 className="mt-6 text-[11px] font-bold uppercase tracking-[0.18em]">
            How resets work
          </h2>
          <ul className="mt-3 space-y-3 text-sm leading-6">
            {RAIL_NOTES.map((n) => (
              <li key={n} className="pl-4" style={{ borderLeft: "2px solid " + INK, color: MUTED }}>
                {n}
              </li>
            ))}
          </ul>
        </aside>

        <main className="lg:col-span-8 lg:max-w-[36rem]">
          <h1
            data-wf="b-0-0"
            className="text-[34px] font-bold leading-[1.1] tracking-tight"
            style={{ fontFamily: brand.fontHeading }}
          >
            Reset your password
          </h1>
          <p
            data-wf="b-1-0"
            className="mt-4 max-w-[60ch] text-base leading-6"
            style={{ color: MUTED }}
          >
            Enter the email address for your account and we will send you a link to set a new
            password.
          </p>

          <form
            data-wf="b-2-0"
            onSubmit={requestLink}
            noValidate
            className="mt-8 p-6"
            style={{ border: "2px solid " + INK }}
          >
            <h2
              className="text-lg font-bold tracking-tight"
              style={{ fontFamily: brand.fontHeading }}
            >
              Request a reset link
            </h2>

            <div className="mt-5">
              <Label htmlFor="reset-email" className={label}>
                Email
              </Label>
              <p id="reset-email-help" className="mb-2 mt-1 text-sm" style={{ color: MUTED }}>
                The address on your {PRODUCT} account.
              </p>
              <Input
                data-wf="i-2-0-0"
                id="reset-email"
                ref={emailRef}
                type="email"
                autoComplete="email"
                inputMode="email"
                placeholder="you@example.org"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailError) setEmailError("");
                }}
                aria-invalid={emailError ? "true" : undefined}
                aria-describedby={"reset-email-help" + (emailError ? " reset-email-error" : "")}
                className={inputCls}
                style={emailError ? { ...inputStyle, borderColor: ACCENT } : inputStyle}
              />
              {emailError ? (
                <p
                  id="reset-email-error"
                  role="alert"
                  className="lr-enter mt-2 flex gap-2 text-sm font-medium"
                  style={{ color: ACCENT }}
                >
                  <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  {emailError}
                </p>
              ) : null}
            </div>

            <Button
              data-wf="b-3-0"
              type="submit"
              disabled={sending || cooldown > 0}
              aria-busy={sending ? "true" : undefined}
              className="lr-primary lr-focus mt-6 h-12 w-full text-base font-bold tracking-tight"
              style={{ borderRadius: brand.radius }}
            >
              {sending ? "Sending the link" : sent ? "Send another link" : "Send reset link"}
            </Button>

            {cooldown > 0 ? (
              <p
                className="mt-3 text-sm"
                style={{ color: MUTED, fontVariantNumeric: "tabular-nums" }}
              >
                You can ask for another link in {cooldown}s.
              </p>
            ) : null}

            {sent ? (
              <div
                className="lr-enter mt-5 p-4"
                style={{ border: "2px solid " + INK }}
                role="status"
              >
                <p className="flex gap-2 text-sm font-bold">
                  <CheckCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  Link sent, if that address has an account
                </p>
                <p className="mt-2 text-sm leading-6" style={{ color: MUTED }}>
                  If {PRODUCT} has an account for{" "}
                  <span className="font-medium" style={{ color: INK }}>
                    {email.trim()}
                  </span>
                  , a link to set a new password is on the way. It can be used once and runs out in
                  15 minutes.
                </p>
              </div>
            ) : null}

            {sendError ? (
              <div
                className="lr-enter mt-5 p-4"
                role="alert"
                style={{ border: "2px solid " + ACCENT }}
              >
                <p className="flex gap-2 text-sm font-bold" style={{ color: ACCENT }}>
                  <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  Link not sent
                </p>
                <p className="mt-2 text-sm leading-6" style={{ color: MUTED }}>
                  {sendError}
                </p>
              </div>
            ) : null}
          </form>

          <form
            data-wf="b-4-0"
            onSubmit={savePassword}
            noValidate
            className="mt-8 p-6"
            style={{ border: "2px solid " + linkBorder }}
          >
            <h2
              className="text-lg font-bold tracking-tight"
              style={{ fontFamily: brand.fontHeading }}
            >
              Set a new password
            </h2>

            <div
              className="mt-4 flex items-baseline justify-between gap-4 pb-3"
              style={{ borderBottom: "2px solid " + linkBorder }}
            >
              <span className="text-[11px] font-bold uppercase tracking-[0.18em]">
                Your reset link
              </span>
              <span
                className="text-sm font-bold"
                style={{
                  fontVariantNumeric: "tabular-nums",
                  color: linkState === "valid" ? INK : ACCENT,
                }}
              >
                {linkState === "valid"
                  ? "Valid, " + clock + " left"
                  : linkState === "expired"
                    ? "Expired"
                    : "Cancelled"}
              </span>
            </div>

            {linkState !== "valid" ? (
              <div
                className="lr-enter mt-4 pl-4 text-sm leading-6"
                style={{ borderLeft: "2px solid " + ACCENT, color: MUTED }}
              >
                {linkState === "superseded"
                  ? "You just asked for a new link, so this one stopped working. Open the newest email from " +
                    PRODUCT +
                    " and set your password there."
                  : "This link ran out after 15 minutes and cannot be used again. Ask for a new link above and we will send a fresh one."}
              </div>
            ) : null}

            <div className="mt-5">
              <Label htmlFor="new-password" className={label}>
                New password
              </Label>
              <p id="new-password-help" className="mb-2 mt-1 text-sm" style={{ color: MUTED }}>
                At least 8 characters.
              </p>
              <Input
                data-wf="i-4-0-0"
                id="new-password"
                ref={pwRef}
                type="password"
                autoComplete="new-password"
                value={pw}
                disabled={linkState !== "valid" || saved}
                onChange={(e) => {
                  setPw(e.target.value);
                  if (pwError) setPwError("");
                }}
                aria-invalid={pwError ? "true" : undefined}
                aria-describedby={"new-password-help" + (pwError ? " new-password-error" : "")}
                className={inputCls}
                style={
                  linkState !== "valid"
                    ? disabledStyle
                    : pwError
                      ? { ...inputStyle, borderColor: ACCENT }
                      : inputStyle
                }
              />
              {pwError ? (
                <p
                  id="new-password-error"
                  role="alert"
                  className="lr-enter mt-2 flex gap-2 text-sm font-medium"
                  style={{ color: ACCENT }}
                >
                  <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  {pwError}
                </p>
              ) : null}
            </div>

            <div className="mt-5">
              <Label htmlFor="confirm-password" className={label}>
                Confirm new password
              </Label>
              <p id="confirm-password-help" className="mb-2 mt-1 text-sm" style={{ color: MUTED }}>
                Both entries have to match before we save it.
              </p>
              <Input
                data-wf="i-4-0-1"
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                value={pw2}
                disabled={linkState !== "valid" || saved}
                onChange={(e) => {
                  setPw2(e.target.value);
                  if (pw2Error) setPw2Error("");
                }}
                aria-invalid={pw2Error ? "true" : undefined}
                aria-describedby={
                  "confirm-password-help" + (pw2Error ? " confirm-password-error" : "")
                }
                className={inputCls}
                style={
                  linkState !== "valid"
                    ? disabledStyle
                    : pw2Error
                      ? { ...inputStyle, borderColor: ACCENT }
                      : inputStyle
                }
              />
              {pw2Error ? (
                <p
                  id="confirm-password-error"
                  role="alert"
                  className="lr-enter mt-2 flex gap-2 text-sm font-medium"
                  style={{ color: ACCENT }}
                >
                  <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  {pw2Error}
                </p>
              ) : null}
            </div>

            <Button
              data-wf="b-5-0"
              type="submit"
              disabled={linkState !== "valid" || saving || saved}
              aria-busy={saving ? "true" : undefined}
              className="lr-primary lr-focus mt-6 h-12 w-full text-base font-bold tracking-tight"
              style={{ borderRadius: brand.radius }}
            >
              {saving ? "Saving your password" : "Save new password"}
            </Button>

            {linkState !== "valid" && !saved ? (
              <p className="mt-3 text-sm" style={{ color: MUTED }}>
                Saving is off until you open a link that still works.
              </p>
            ) : null}

            {saved ? (
              <div
                className="lr-enter mt-5 p-4"
                role="status"
                style={{ border: "2px solid " + INK }}
              >
                <p className="flex gap-2 text-sm font-bold">
                  <CheckCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                  New password saved
                </p>
                <p className="mt-2 text-sm leading-6" style={{ color: MUTED }}>
                  That link is now used up. Taking you to sign in so you can use the new password.
                </p>
              </div>
            ) : null}
          </form>

          <div className="mt-8 pt-6" style={{ borderTop: "2px solid " + INK }}>
            <button
              data-wf="b-6-0"
              type="button"
              onClick={() => navigate("sign-in")}
              className="lr-link lr-focus inline-flex min-h-[44px] items-center gap-2 text-sm font-bold"
              style={{ color: INK }}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back to sign in
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
