"use client";

import { useActionState, useState } from "react";

import { FormErrorSummary } from "@/components/ui/form-error-summary";
import { resetPasswordAction, type AuthActionState } from "@/server/actions/auth";
import { SubmitButton } from "./submit-button";

const initialState: AuthActionState = {};

export function ResetPasswordForm() {
  const [state, formAction] = useActionState(resetPasswordAction, initialState);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  return (
    <form action={formAction} className="space-y-torch-14">
      <FormErrorSummary errors={state.errors} message={state.status === "error" ? state.message : undefined}/>
      <label className="block space-y-torch-6" htmlFor="password">
        <span className="torch-field-label">New password *</span>
        <div className="relative">
          <input
            aria-invalid={Boolean(state.errors?.password)} aria-describedby={state.errors?.password?"reset-password-error":undefined} required
            autoComplete="new-password"
            className="torch-field pr-20"
            id="password"
            name="password"
            placeholder="At least 8 characters"
            type={showPassword ? "text" : "password"}
          />
          <button
            className="absolute inset-y-0 right-0 rounded-r-weldoo-sm px-torch-16 text-sm font-semibold text-weldoo-muted outline-none hover:text-weldoo-indigo focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-weldoo-indigo/30"
            onClick={() => setShowPassword((current) => !current)}
            type="button"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        {state.errors?.password ? (
          <p id="reset-password-error" className="text-size-ui text-torch-danger">{state.errors.password}</p>
        ) : null}
      </label>
      <label className="block space-y-torch-6" htmlFor="confirmPassword">
        <span className="torch-field-label">Confirm password *</span>
        <div className="relative">
          <input
            aria-invalid={Boolean(state.errors?.confirmPassword)} aria-describedby={state.errors?.confirmPassword?"reset-confirm-error":undefined} required
            autoComplete="new-password"
            className="torch-field pr-20"
            id="confirmPassword"
            name="confirmPassword"
            placeholder="Repeat your new password"
            type={showConfirmPassword ? "text" : "password"}
          />
          <button
            className="absolute inset-y-0 right-0 rounded-r-weldoo-sm px-torch-16 text-sm font-semibold text-weldoo-muted outline-none hover:text-weldoo-indigo focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-weldoo-indigo/30"
            onClick={() => setShowConfirmPassword((current) => !current)}
            type="button"
          >
            {showConfirmPassword ? "Hide" : "Show"}
          </button>
        </div>
        {state.errors?.confirmPassword ? (
          <p id="reset-confirm-error" className="text-size-ui text-torch-danger">
            {state.errors.confirmPassword}
          </p>
        ) : null}
      </label>
      <SubmitButton pendingLabel="Updating password">Update password</SubmitButton>
    </form>
  );
}
