import * as React from "react";

import { Button, Label } from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { useNavigate } from "@/lib/navigate";
import { setSessionToken } from "@/lib/api";
import { api } from "@/api/client";

const { AlertCircle } = Icons;

const MIN_PASSWORD = 8;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const INVALID_EMAIL_MESSAGE = "Enter a valid email address";
const WEAK_PASSWORD_MESSAGE = "Password must be at least 8 characters";
const EMAIL_TAKEN_MESSAGE = "That email is already in use";
const PASSWORD_MISMATCH_MESSAGE = "Passwords do not match";

type FieldErrors = {
  email?: string;
  password?: string;
  confirm?: string;
};

// Create account (US-001.3): email + password + confirm, validated client-side, then
// POST /auth/signup through the generated client. On success the returned session token
// signs the new user straight into their own (empty) inventory (AC-001).
export default function Screen() {
  const navigate = useNavigate();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const emailRef = React.useRef<HTMLInputElement | null>(null);
  const passwordRef = React.useRef<HTMLInputElement | null>(null);
  const confirmRef = React.useRef<HTMLInputElement | null>(null);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) next.email = INVALID_EMAIL_MESSAGE;
    if (password.length < MIN_PASSWORD) next.password = WEAK_PASSWORD_MESSAGE;
    else if (confirm !== password) next.confirm = PASSWORD_MISMATCH_MESSAGE;
    else if (!confirm) next.confirm = PASSWORD_MISMATCH_MESSAGE;
    return next;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    const next = validate();
    if (Object.keys(next).length) {
      setErrors(next);
      setFormError("");
      if (next.email) emailRef.current?.focus();
      else if (next.password) passwordRef.current?.focus();
      else if (next.confirm) confirmRef.current?.focus();
      return;
    }

    setErrors({});
    setFormError("");
    setSubmitting(true);
    try {
      const { data, error, response } = await api.POST("/auth/signup", {
        body: { email: email.trim(), password },
      });

      if (error || !data) {
        if (response.status === 409) {
          setErrors({ email: EMAIL_TAKEN_MESSAGE });
          emailRef.current?.focus();
        } else if (response.status === 422) {
          const detail =
            (error as { detail?: Array<{ loc: Array<string | number> }> } | undefined)?.detail ??
            [];
          const fieldErrors: FieldErrors = {};
          for (const item of detail) {
            const field = item.loc[item.loc.length - 1];
            if (field === "email") fieldErrors.email = INVALID_EMAIL_MESSAGE;
            if (field === "password") fieldErrors.password = WEAK_PASSWORD_MESSAGE;
          }
          if (Object.keys(fieldErrors).length) {
            setErrors(fieldErrors);
            if (fieldErrors.email) emailRef.current?.focus();
            else passwordRef.current?.focus();
          } else {
            setFormError("We could not create your account. Check your details and try again.");
          }
        } else {
          setFormError("Something went wrong on our end. Try again in a moment.");
        }
        return;
      }

      setSessionToken(data.token);
      navigate("inventory");
    } finally {
      setSubmitting(false);
    }
  };

  const fieldError = (key: keyof FieldErrors) =>
    errors[key] ? (
      <p
        id={`${key}-error`}
        role="alert"
        className="mt-2 flex items-start gap-2 text-[13px] leading-snug text-red-700"
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{errors[key]}</span>
      </p>
    ) : null;

  return (
    <div className="min-h-screen w-full bg-white px-4 py-10 sm:py-16">
      <div className="mx-auto w-full max-w-[460px]">
        <h1
          data-testid="create-your-account-title"
          className="text-[28px] font-bold tracking-tight sm:text-[32px]"
        >
          Create your account
        </h1>

        <p className="mt-3 text-[14px] leading-relaxed text-slate-600">
          Sign up with an email address and a password of at least {MIN_PASSWORD} characters.
        </p>

        {formError ? (
          <p
            role="alert"
            className="mt-4 flex items-start gap-2 text-[14px] font-semibold text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </p>
        ) : null}

        <form data-testid="form-1" onSubmit={onSubmit} noValidate className="mt-6">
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
              onChange={(e) => setEmail(e.target.value)}
              ref={emailRef}
              aria-invalid={errors.email ? "true" : "false"}
              aria-describedby={errors.email ? "email-error" : undefined}
              className="mt-1.5 h-9 w-full rounded-[var(--brand-radius)] border border-slate-300 bg-white px-3 text-sm focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)]"
            />
            {fieldError("email")}
          </div>

          <div className="mt-5">
            <Label htmlFor="password">Password (at least {MIN_PASSWORD} characters)</Label>
            <input
              data-testid="password-at-least-8-characters-input"
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              ref={passwordRef}
              aria-invalid={errors.password ? "true" : "false"}
              aria-describedby={errors.password ? "password-error" : undefined}
              className="mt-1.5 h-9 w-full rounded-[var(--brand-radius)] border border-slate-300 bg-white px-3 text-sm focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)]"
            />
            {fieldError("password")}
          </div>

          <div className="mt-5">
            <Label htmlFor="confirm">Confirm password</Label>
            <input
              data-testid="confirm-password-input"
              id="confirm"
              name="confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              ref={confirmRef}
              aria-invalid={errors.confirm ? "true" : "false"}
              aria-describedby={errors.confirm ? "confirm-error" : undefined}
              className="mt-1.5 h-9 w-full rounded-[var(--brand-radius)] border border-slate-300 bg-white px-3 text-sm focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)]"
            />
            {fieldError("confirm")}
          </div>

          <Button
            data-testid="create-account-btn"
            type="submit"
            disabled={submitting}
            className="mt-7 w-full"
          >
            {submitting ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <div className="mt-5 text-center text-[14px] text-slate-600">
          Already have an account?{" "}
          <button
            type="button"
            data-testid="already-have-an-account-sign-in-link"
            onClick={() => navigate("sign-in")}
            className="font-semibold underline underline-offset-4"
          >
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
}
