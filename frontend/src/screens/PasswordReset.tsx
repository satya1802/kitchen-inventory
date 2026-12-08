import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { Button, Label } from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";

const { AlertCircle } = Icons;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_PASSWORD = 8;

const INVALID_EMAIL_MESSAGE = "Enter a valid email address";
const REQUEST_CONFIRMATION_MESSAGE = "If the email is registered, a reset link has been sent";
const WEAK_PASSWORD_MESSAGE = "Password must be at least 8 characters";
const PASSWORD_MISMATCH_MESSAGE = "Passwords do not match";
const EXPIRED_OR_USED_MESSAGE = "This reset link has expired or has already been used";
const REQUEST_NEW_LINK_MESSAGE = "Request a new reset link";
const GENERIC_ERROR_MESSAGE = "Something went wrong on our end. Try again in a moment.";

type ConfirmFieldErrors = {
  password?: string;
  confirm?: string;
};

// Password reset (US-003.2): a request-link form (AC-007, AC-008) and a set-new-password
// form that uses the token from the reset link's query string (AC-009, AC-010). The
// request form always shows the same confirmation whether or not the email has an
// account (NFR-004); the confirm form rejects an expired or already-used token and
// points back at requesting a fresh link (NFR-003).
export default function Screen() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState("");
  const [requestSubmitting, setRequestSubmitting] = React.useState(false);
  const [requestSent, setRequestSent] = React.useState(false);

  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [confirmErrors, setConfirmErrors] = React.useState<ConfirmFieldErrors>({});
  const [confirmFormError, setConfirmFormError] = React.useState("");
  const [tokenInvalid, setTokenInvalid] = React.useState(false);
  const [confirmSubmitting, setConfirmSubmitting] = React.useState(false);

  const emailRef = React.useRef<HTMLInputElement | null>(null);
  const passwordRef = React.useRef<HTMLInputElement | null>(null);
  const confirmRef = React.useRef<HTMLInputElement | null>(null);

  const onRequestSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (requestSubmitting) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) {
      setEmailError(INVALID_EMAIL_MESSAGE);
      emailRef.current?.focus();
      return;
    }

    setEmailError("");
    setRequestSubmitting(true);
    try {
      await api.POST("/auth/password-reset/request", {
        body: { email: trimmedEmail },
      });
      // AC-007, AC-008, NFR-004: same confirmation whatever the email, success or error.
      setRequestSent(true);
    } finally {
      setRequestSubmitting(false);
    }
  };

  const validateConfirm = (): ConfirmFieldErrors => {
    const next: ConfirmFieldErrors = {};
    if (password.length < MIN_PASSWORD) next.password = WEAK_PASSWORD_MESSAGE;
    else if (!confirm || confirm !== password) next.confirm = PASSWORD_MISMATCH_MESSAGE;
    return next;
  };

  const onConfirmSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (confirmSubmitting) return;

    const next = validateConfirm();
    if (Object.keys(next).length) {
      setConfirmErrors(next);
      setConfirmFormError("");
      if (next.password) passwordRef.current?.focus();
      else if (next.confirm) confirmRef.current?.focus();
      return;
    }

    setConfirmErrors({});
    setConfirmFormError("");
    setConfirmSubmitting(true);
    try {
      // The generated client types this body as `newPassword` (the server's camelCase
      // alias), but the server's `ApiModel` also accepts the field's own snake_case name
      // (`populate_by_name=True`), so sending `new_password` here is still a request the
      // server accepts and validates the same way.
      const { data, error, response } = await api.POST("/auth/password-reset/confirm", {
        body: { token, new_password: password } as unknown as {
          token: string;
          newPassword: string;
        },
      });

      if (error || !data) {
        if (response.status === 400) {
          setTokenInvalid(true);
        } else {
          setConfirmFormError(GENERIC_ERROR_MESSAGE);
        }
        return;
      }

      navigate("sign-in");
    } finally {
      setConfirmSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-[460px]">
        <h1
          data-testid="reset-your-password-title"
          className="text-[28px] font-bold tracking-tight sm:text-[32px]"
        >
          Reset your password
        </h1>

        <form
          data-testid="request-a-reset-link-form"
          onSubmit={onRequestSubmit}
          noValidate
          className="mt-6"
        >
          <div>
            <Label htmlFor="email">Email address</Label>
            <input
              data-testid="email-input"
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError("");
              }}
              ref={emailRef}
              aria-invalid={emailError ? "true" : "false"}
              aria-describedby={emailError ? "email-error" : undefined}
              className="mt-1.5 h-9 w-full rounded-[var(--brand-radius)] border border-slate-300 bg-white px-3 text-sm focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)]"
            />
            {emailError ? (
              <p
                id="email-error"
                role="alert"
                className="mt-2 flex items-start gap-2 text-[13px] leading-snug text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{emailError}</span>
              </p>
            ) : null}
          </div>

          <Button
            data-testid="send-reset-link-btn"
            type="submit"
            disabled={requestSubmitting}
            className="mt-7 w-full"
          >
            {requestSubmitting ? "Sending..." : "Send reset link"}
          </Button>

          {requestSent ? (
            <p
              role="status"
              className="mt-4 flex items-start gap-2 text-[14px] font-semibold text-slate-700"
            >
              <span>{REQUEST_CONFIRMATION_MESSAGE}</span>
            </p>
          ) : null}
        </form>

        <form
          data-testid="set-a-new-password-form"
          onSubmit={onConfirmSubmit}
          noValidate
          className="mt-10 border-t border-slate-200 pt-8"
        >
          <h2 className="text-[18px] font-bold tracking-tight">Set a new password</h2>

          {tokenInvalid ? (
            <p
              role="alert"
              className="mt-4 flex flex-col gap-1 text-[14px] font-semibold text-red-700"
            >
              <span>{EXPIRED_OR_USED_MESSAGE}</span>
              <span>{REQUEST_NEW_LINK_MESSAGE}</span>
            </p>
          ) : null}

          {confirmFormError ? (
            <p
              role="alert"
              className="mt-4 flex items-start gap-2 text-[14px] font-semibold text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{confirmFormError}</span>
            </p>
          ) : null}

          <div className="mt-5">
            <Label htmlFor="new-password">Password (at least {MIN_PASSWORD} characters)</Label>
            <input
              data-testid="new-password-at-least-8-characters-input"
              id="new-password"
              name="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (confirmErrors.password)
                  setConfirmErrors({ ...confirmErrors, password: undefined });
              }}
              ref={passwordRef}
              aria-invalid={confirmErrors.password ? "true" : "false"}
              aria-describedby={confirmErrors.password ? "new-password-error" : undefined}
              className="mt-1.5 h-9 w-full rounded-[var(--brand-radius)] border border-slate-300 bg-white px-3 text-sm focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)]"
            />
            {confirmErrors.password ? (
              <p
                id="new-password-error"
                role="alert"
                className="mt-2 flex items-start gap-2 text-[13px] leading-snug text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{confirmErrors.password}</span>
              </p>
            ) : null}
          </div>

          <div className="mt-5">
            <Label htmlFor="confirm-password">Confirm new password</Label>
            <input
              data-testid="confirm-new-password-input"
              id="confirm-password"
              name="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                if (confirmErrors.confirm)
                  setConfirmErrors({ ...confirmErrors, confirm: undefined });
              }}
              ref={confirmRef}
              aria-invalid={confirmErrors.confirm ? "true" : "false"}
              aria-describedby={confirmErrors.confirm ? "confirm-password-error" : undefined}
              className="mt-1.5 h-9 w-full rounded-[var(--brand-radius)] border border-slate-300 bg-white px-3 text-sm focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)]"
            />
            {confirmErrors.confirm ? (
              <p
                id="confirm-password-error"
                role="alert"
                className="mt-2 flex items-start gap-2 text-[13px] leading-snug text-red-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{confirmErrors.confirm}</span>
              </p>
            ) : null}
          </div>

          <Button
            data-testid="save-new-password-btn"
            type="submit"
            disabled={confirmSubmitting}
            className="mt-7 w-full"
          >
            {confirmSubmitting ? "Saving..." : "Save new password"}
          </Button>
        </form>

        <div className="mt-8 text-center text-[14px] text-slate-600">
          <button
            type="button"
            data-testid="back-to-sign-in-link"
            onClick={() => navigate("sign-in")}
            className="font-semibold underline underline-offset-4"
          >
            Back to sign in
          </button>
        </div>
      </div>
    </div>
  );
}
