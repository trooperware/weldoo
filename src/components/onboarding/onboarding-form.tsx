"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui";
import { FormError, Input } from "@/components/ui";
import type { LinkedInProfileImport } from "@/lib/auth/linkedin-profile-import";
import type { OnboardingFieldErrors } from "@/lib/validators/onboarding";
import type { Enums } from "@/types/database";

type SelectableProfileType = Exclude<Enums<"profile_type">, "admin">;

type OnboardingFormProps = {
  defaultAvatarUrl?: string | null;
  defaultDisplayName?: string;
  defaultHeadline?: string | null;
  defaultLocation?: string | null;
  defaultOrganizationName?: string | null;
  defaultProfileType?: SelectableProfileType;
  importedLinkedInProfile?: LinkedInProfileImport | null;
};

const profileTypeOptions: Array<{
  description: string;
  label: string;
  value: SelectableProfileType;
}> = [
  {
    description: "I weld, fabricate, inspect, or work hands-on in the trade.",
    label: "Professional / Welder",
    value: "professional",
  },
  {
    description: "I hire welders, publish jobs, or represent an industrial company.",
    label: "Company",
    value: "company",
  },
  {
    description: "I publish courses, webinars, workshops, or sector events.",
    label: "Training provider",
    value: "training_provider",
  },
];

type OnboardingClientState = {
  errors?: OnboardingFieldErrors;
  message?: string;
  status?: "error" | "success";
};

export function OnboardingForm({
  defaultAvatarUrl,
  defaultDisplayName = "",
  defaultHeadline,
  defaultLocation,
  defaultOrganizationName,
  defaultProfileType = "professional",
  importedLinkedInProfile,
}: OnboardingFormProps) {
  const [state, setState] = useState<OnboardingClientState>({});
  const [pending, setPending] = useState(false);
  const [selectedType, setSelectedType] = useState<SelectableProfileType>(defaultProfileType);

  const needsOrganization =
    selectedType === "company" || selectedType === "training_provider";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setState({});

    try {
      const response = await fetch("/api/onboarding/complete", {
        body: new FormData(event.currentTarget),
        method: "POST",
      });
      const payload = (await response.json()) as OnboardingClientState & {
        redirectTo?: string;
      };

      if (!response.ok || payload.status === "error") {
        setState(payload);
        return;
      }

      window.location.assign(payload.redirectTo ?? "/dashboard");
    } catch (error) {
      setState({
        message: error instanceof Error ? error.message : "Could not complete onboarding.",
        status: "error",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-torch-24" onSubmit={handleSubmit}>
      <FormError>{state.status === "error" ? state.message : null}</FormError>

      {importedLinkedInProfile ? (
        <section className="rounded-torch-sm border border-[var(--torch-border)] bg-white p-torch-16">
          <div className="flex gap-torch-12">
            {importedLinkedInProfile.avatarUrl ? (
              <div
                aria-hidden="true"
                className="h-12 w-12 shrink-0 rounded-full bg-cover bg-center"
                style={{ backgroundImage: `url(${importedLinkedInProfile.avatarUrl})` }}
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--torch-bg)] text-sm font-bold text-torch-indigo">
                in
              </div>
            )}
            <div>
              <p className="text-sm font-bold text-torch-ink">
                LinkedIn profile data imported
              </p>
              <p className="mt-torch-4 text-sm leading-torch-1-4 text-torch-muted">
                Review and edit the fields below before saving them to Weldoo.
              </p>
              <dl className="mt-torch-12 grid gap-torch-8 text-xs text-torch-muted torch-wide:grid-cols-2">
                {importedLinkedInProfile.firstName ? (
                  <div>
                    <dt className="font-semibold text-torch-ink">First name</dt>
                    <dd>{importedLinkedInProfile.firstName}</dd>
                  </div>
                ) : null}
                {importedLinkedInProfile.lastName ? (
                  <div>
                    <dt className="font-semibold text-torch-ink">Last name</dt>
                    <dd>{importedLinkedInProfile.lastName}</dd>
                  </div>
                ) : null}
                {importedLinkedInProfile.email ? (
                  <div className="torch-wide:col-span-2">
                    <dt className="font-semibold text-torch-ink">Account email</dt>
                    <dd>{importedLinkedInProfile.email}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </div>
        </section>
      ) : null}

      <fieldset className="space-y-torch-12">
        <legend className="text-sm font-bold text-torch-ink">
          Choose your Weldoo profile type
        </legend>
        <div className="grid gap-torch-12">
          {profileTypeOptions.map((option) => (
            <label
              className="flex cursor-pointer gap-torch-12 rounded-torch-sm border border-[var(--torch-border)] bg-white p-torch-16 transition hover:border-[var(--torch-indigo)] has-[:checked]:border-[var(--torch-indigo)] has-[:checked]:bg-[var(--torch-bg)]"
              key={option.value}
            >
              <input
                checked={selectedType === option.value}
                className="mt-torch-4 h-4 w-4 accent-[var(--torch-indigo)]"
                name="profileType"
                onChange={() => setSelectedType(option.value)}
                type="radio"
                value={option.value}
              />
              <span>
                <span className="block text-sm font-bold text-torch-ink">
                  {option.label}
                </span>
                <span className="mt-torch-4 block text-sm leading-torch-1-4 text-torch-muted">
                  {option.description}
                </span>
              </span>
            </label>
          ))}
        </div>
        {state.errors?.profileType ? (
          <p className="text-xs font-medium text-red-600">{state.errors.profileType}</p>
        ) : null}
      </fieldset>

      <div className="grid gap-torch-16 torch-wide:grid-cols-2">
        <Input
          error={state.errors?.displayName}
          id="displayName"
          label={needsOrganization ? "Your name" : "Display name"}
          name="displayName"
          placeholder={needsOrganization ? "Jane Smith" : "Jane Smith · TIG Welder"}
          type="text"
          defaultValue={defaultDisplayName}
        />
        <Input
          error={state.errors?.location}
          id="location"
          label="Location"
          name="location"
          placeholder="Barcelona, Spain"
          type="text"
          defaultValue={defaultLocation ?? ""}
        />
      </div>

      {needsOrganization ? (
        <Input
          defaultValue={defaultOrganizationName ?? ""}
          error={state.errors?.organizationName}
          id="organizationName"
          label={selectedType === "company" ? "Company name" : "Training provider name"}
          name="organizationName"
          placeholder={selectedType === "company" ? "Acme Fabrication" : "Welding Academy"}
          type="text"
        />
      ) : null}

      {selectedType === "professional" ? (
        <Input
          defaultValue={defaultHeadline ?? ""}
          error={state.errors?.headline}
          id="headline"
          label="Professional headline"
          name="headline"
          placeholder="TIG welder · Pressure vessel specialist"
          type="text"
        />
      ) : null}

      <Input
        defaultValue={defaultAvatarUrl ?? ""}
        error={state.errors?.avatarUrl}
        id="avatarUrl"
        label="Profile image URL"
        name="avatarUrl"
        placeholder="https://..."
        type="url"
      />

      <div className="torch-wide:max-w-40">
        <Button className="w-full" disabled={pending} type="submit">
          {pending ? "Saving" : "Continue"}
        </Button>
      </div>
    </form>
  );
}
