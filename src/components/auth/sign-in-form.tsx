"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import { AuthDivider, AuthSocialButtons } from "@/components/auth/auth-card";
import { AutoDismissNotice, FormError } from "@/components/ui";
import { signInAction, type AuthActionState } from "@/server/actions/auth";
import { FormErrorSummary } from "@/components/ui/form-error-summary";
import { SubmitButton } from "./submit-button";
import styles from "./sign-in-form.module.css";

type SignInFormProps = {
  oauthError?: string;
  redirectTo?: string;
  successMessage?: string;
};

const initialState: AuthActionState = {};

export function SignInForm({ oauthError, redirectTo, successMessage }: SignInFormProps) {
  const [state, formAction] = useActionState(signInAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div>
      <FormError className="mb-torch-12">{oauthError}</FormError>
      <AutoDismissNotice className="mb-torch-12" message={successMessage} />
      <AuthSocialButtons redirectTo={redirectTo ?? "/"} />
      <AuthDivider />

      <form action={formAction} className={styles.form} noValidate>
        <input name="redirectTo" type="hidden" value={redirectTo ?? ""} />
        <div className={styles.field}>
          <label htmlFor="email">Email address *</label>
          <input
            aria-describedby={state.errors?.email ? "sign-in-email-error" : undefined}
            aria-invalid={Boolean(state.errors?.email)}
            autoCapitalize="none"
            autoComplete="username"
            id="email"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            spellCheck={false}
            type="email"
            value={email}
          />
          {state.errors?.email ? (
            <p className={styles.fieldError} id="sign-in-email-error" role="alert">
              {state.errors.email}
            </p>
          ) : null}
        </div>
        <div className={styles.field}>
          <div className={styles.fieldMeta}>
            <label htmlFor="password">Password *</label>
            <Link href="/auth/forgot-password">Forgot password?</Link>
          </div>
          <div className={styles.inputWrap}>
            <input
              aria-describedby={state.errors?.password ? "sign-in-password-error" : undefined}
              aria-invalid={Boolean(state.errors?.password)}
              autoComplete="current-password"
              id="password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              required
              type={showPassword ? "text" : "password"}
              value={password}
            />
            <button
              aria-controls="password"
              aria-pressed={showPassword}
              className={styles.togglePassword}
              onClick={() => setShowPassword((current) => !current)}
              type="button"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {state.errors?.password ? (
            <p className={styles.fieldError} id="sign-in-password-error" role="alert">
              {state.errors.password}
            </p>
          ) : null}
        </div>
        <FormErrorSummary errors={state.errors} message={state.status === "error" ? state.message : undefined}/>
        <SubmitButton pendingLabel="Signing in">Sign in</SubmitButton>
      </form>
    </div>
  );
}
