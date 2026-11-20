"use client";

import { useActionState, useState } from "react";

import { AuthDivider, AuthSocialButtons } from "@/components/auth/auth-card";
import { AutoDismissNotice, FormError } from "@/components/ui";
import { signUpAction, type AuthActionState } from "@/server/actions/auth";
import { FormErrorSummary } from "@/components/ui/form-error-summary";
import { SubmitButton } from "./submit-button";
import styles from "./sign-up-form.module.css";

const initialState: AuthActionState = {};

type SignUpFormProps = {
  oauthError?: string;
  redirectTo?: string;
};

type SignUpFieldProps = {
  autoComplete: string;
  error?: string;
  label: string;
  name: "firstName" | "lastName" | "email";
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
};

function SignUpField({
  autoComplete,
  error,
  label,
  name,
  onChange,
  placeholder,
  value,
}: SignUpFieldProps) {
  const errorId = `sign-up-${name}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={name}>{label}{name==="email"?" *":""}</label>
      <input
        aria-describedby={error ? errorId : undefined}
        aria-invalid={Boolean(error)}
        autoComplete={autoComplete}
        id={name}
        name={name}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={name === "email"}
        type={name === "email" ? "email" : "text"}
        value={value}
      />
      {error ? (
        <p className={styles.fieldError} id={errorId} role="alert">{error}</p>
      ) : null}
    </div>
  );
}

export function SignUpForm({ oauthError, redirectTo = "/onboarding" }: SignUpFormProps) {
  const [state, formAction] = useActionState(signUpAction, initialState);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div>
      <FormError className="mb-torch-12">{oauthError}</FormError>
      <AuthSocialButtons redirectTo={redirectTo} source="sign-up" />
      <AuthDivider />

      <form action={formAction} className={styles.form} noValidate>
        <input name="confirmPassword" type="hidden" value={password} />
        <FormErrorSummary errors={state.errors ? Object.fromEntries(Object.entries(state.errors).filter(([key]) => key !== "confirmPassword")) : undefined} message={state.status === "error" ? state.message : undefined}/>
        <AutoDismissNotice
          className="px-torch-16 py-torch-12 font-semibold"
          message={state.status === "success" ? state.message : null}
        />
        <div className={styles.nameRow}>
          <SignUpField
            autoComplete="given-name"
            error={state.errors?.firstName}
            label="First name"
            name="firstName"
            onChange={setFirstName}
            placeholder="Ana"
            value={firstName}
          />
          <SignUpField
            autoComplete="family-name"
            error={state.errors?.lastName}
            label="Last name"
            name="lastName"
            onChange={setLastName}
            placeholder="López"
            value={lastName}
          />
        </div>
        <SignUpField
          autoComplete="email"
          error={state.errors?.email}
          label="Email address"
          name="email"
          onChange={setEmail}
          placeholder="ana@example.com"
          value={email}
        />
        <div className={styles.field}>
          <label htmlFor="password">Password *</label>
          <div className={styles.inputWrap}>
            <input
              aria-describedby={state.errors?.password ? "sign-up-password-error" : undefined}
              aria-invalid={Boolean(state.errors?.password)}
              autoComplete="new-password"
              id="password"
              name="password"
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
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
            <p className={styles.fieldError} id="sign-up-password-error" role="alert">{state.errors.password}</p>
          ) : null}
        </div>
        <SubmitButton pendingLabel="Creating account">Create account</SubmitButton>
      </form>
    </div>
  );
}
