import * as React from "react";
import { useSearchParams } from "react-router-dom";

import { Button, Label } from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { useNavigate } from "@/lib/navigate";
import { setSessionToken } from "@/lib/api";
import { api } from "@/api/client";

const { AlertCircle } = Icons;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const INVALID_CREDENTIALS_MESSAGE = "Email or password is incorrect";
const SESSION_ENDED_MESSAGE = "Your session has ended, please sign in again";
const GENERIC_ERROR_MESSAGE = "Something went wrong on our end. Try again in a moment.";

type FieldErrors = {
  email?: string;
  password?: string;
};

// Sign in (US-002.2): email + password, validated client-side, then POST /auth/signin
// through the generated client. A match signs the user in and opens their kitchen
// inventory (AC-005). A mismatch shows one generic message that never says which field
// was wrong (AC-006, NFR-004).
export default function Screen() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sessionEnded = searchParams.get("reason") === "session-ended";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  const emailRef = React.useRef<HTMLInputElement | null>(null);
  const passwordRef = React.useRef<HTMLInputElement | null>(null);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) next.email = "Enter a valid email address";
    if (!password) next.password = "Enter your password";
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
      return;
    }

    setErrors({});
    setFormError("");
    setSubmitting(true);
    try {
      const { data, error, response } = await api.POST("/auth/signin", {
        body: { email: email.trim(), password },
      });

      if (error || !data) {
        if (response.status === 401) {
          setFormError(INVALID_CREDENTIALS_MESSAGE);
        } else {
          setFormError(GENERIC_ERROR_MESSAGE);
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
          data-testid="sign-in-to-kitchen-inventory-title"
          className="text-[28px] font-bold tracking-tight sm:text-[32px]"
        >
          Sign in to Kitchen Inventory
        </h1>

        {sessionEnded ? (
          <p
            role="status"
            className="mt-4 flex items-start gap-2 text-[14px] font-semibold text-slate-700"
          >
            <span>{SESSION_ENDED_MESSAGE}</span>
          </p>
        ) : null}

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
            <Label htmlFor="password">Password</Label>
            <input
              data-testid="password-input"
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              ref={passwordRef}
              aria-invalid={errors.password ? "true" : "false"}
              aria-describedby={errors.password ? "password-error" : undefined}
              className="mt-1.5 h-9 w-full rounded-[var(--brand-radius)] border border-slate-300 bg-white px-3 text-sm focus:border-[var(--brand-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--brand-primary)]"
            />
            {fieldError("password")}
          </div>

          <Button
            data-testid="sign-in-btn"
            type="submit"
            disabled={submitting}
            className="mt-7 w-full"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <div className="mt-5 flex flex-col items-center gap-2 text-center text-[14px] text-slate-600 sm:flex-row sm:justify-between">
          <button
            type="button"
            data-testid="create-an-account-link"
            onClick={() => navigate("sign-up")}
            className="font-semibold underline underline-offset-4"
          >
            Create an account
          </button>
          <button
            type="button"
            data-testid="forgot-your-password-link"
            onClick={() => navigate("password-reset")}
            className="font-semibold underline underline-offset-4"
          >
            Forgot your password?
          </button>
        </div>
      </div>
    </div>
  );
}
