"use client";

import { useActionState, useState } from "react";

import { AutoDismissNotice } from "@/components/ui";
import { forgotPasswordAction, type AuthActionState } from "@/server/actions/auth";
import { FormErrorSummary } from "@/components/ui/form-error-summary";
import { SubmitButton } from "./submit-button";
import styles from "./sign-in-form.module.css";

const initialState: AuthActionState = {};

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState(forgotPasswordAction, initialState);
  const [email, setEmail] = useState("");

  return (
    <form action={formAction} className={styles.form} noValidate>
      <FormErrorSummary errors={state.errors} message={state.status === "error" ? state.message : undefined}/>
      <AutoDismissNotice message={state.status === "success" ? state.message : null} />
      <div className={styles.field}>
        <label htmlFor="email">Email address *</label>
        <input
          aria-describedby={state.errors?.email ? "recovery-email-error" : undefined}
          aria-invalid={Boolean(state.errors?.email)}
          autoComplete="email"
          id="email"
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
        {state.errors?.email ? (
          <p className={styles.fieldError} id="recovery-email-error" role="alert">{state.errors.email}</p>
        ) : null}
      </div>
      <SubmitButton pendingLabel="Sending link">Send reset link</SubmitButton>
    </form>
  );
}
