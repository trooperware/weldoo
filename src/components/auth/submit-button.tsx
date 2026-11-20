"use client";

import { Button } from "@/components/ui";
import { useFormStatus } from "react-dom";

type SubmitButtonProps = {
  children: string;
  pendingLabel?: string;
};

export function SubmitButton({ children, pendingLabel = "Working" }: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button size="lg"
      className="mt-torch-6 w-full"
      disabled={pending}
      type="submit"
    >
      {pending ? pendingLabel : children}
      {!pending ? (
        <svg
          aria-hidden="true"
          className="h-4 w-4"
          fill="none"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M5 12H19M13 6L19 12L13 18"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.4"
          />
        </svg>
      ) : null}
    </Button>
  );
}
