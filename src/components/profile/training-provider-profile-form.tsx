"use client";
import { useRouter } from "next/navigation";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { CatalogListField } from "@/components/profile/catalog-list-field";
import { OrganisationDetailsEditor } from "@/components/profile/organisation-details-editor";
import type { OrganisationStatus } from "@/lib/constants/organisation-profile";
import { ProfileMediaUploadField } from "@/components/profile/profile-media-upload-field";
import { AutoDismissNotice, Button, FormError, Input, Textarea } from "@/components/ui";
import type { TrainingProviderProfileFieldErrors } from "@/lib/validators/training-provider-profile";

type TrainingProviderProfileFormValues = {
  businessTypes?: string[];
  currentStatus?: OrganisationStatus;
  contactEmail?: string | null;
  coverUrl?: string | null;
  description?: string | null;
  location?: string | null;
  logoUrl?: string | null;
  name: string;
  trainingTypes?: string[] | null;
  websiteUrl?: string | null;
};

type TrainingProviderProfileFormProps = {
  organisationDetailsEnabled?: boolean;
  defaultValues: TrainingProviderProfileFormValues;
  publicProfileUrl?: string | null;
};

type SaveState = {
  errors?: TrainingProviderProfileFieldErrors;
  message?: string;
  publicProfileUrl?: string;
  status?: "error" | "success";
  trainingProviderId?: string;
};

export function TrainingProviderProfileForm({
  defaultValues,
  organisationDetailsEnabled = false,
  publicProfileUrl,
}: TrainingProviderProfileFormProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<SaveState>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setState({});

    try {
      const response = await fetch("/api/profile/training-provider", {
        body: new FormData(event.currentTarget),
        method: "POST",
      });
      const payload = (await response.json()) as SaveState;

      if (!response.ok || payload.status === "error") {
        setState(payload);
        return;
      }

      router.refresh();
      setState({
        message: payload.message ?? "Training provider profile saved.",
        publicProfileUrl: payload.publicProfileUrl,
        status: "success",
        trainingProviderId: payload.trainingProviderId,
      });
    } catch (error) {
      setState({
        message:
          error instanceof Error ? error.message : "Could not save training provider profile.",
        status: "error",
      });
    } finally {
      setPending(false);
    }
  }

  const savedPublicUrl = state.publicProfileUrl ?? publicProfileUrl;

  return (
    <form className="space-y-torch-24" onSubmit={handleSubmit}>
      <FormError>{state.status === "error" ? state.message : null}</FormError>
      <AutoDismissNotice message={state.status === "success" ? state.message : null} />

      {organisationDetailsEnabled ? <OrganisationDetailsEditor businessTypes={defaultValues.businessTypes} currentStatus={defaultValues.currentStatus} errors={state.errors} /> : null}

      <section className="grid gap-torch-16 torch-wide:grid-cols-2">
        <Input
          defaultValue={defaultValues.name}
          error={state.errors?.name}
          id="name"
          label="Organisation name"
          name="name"
          maxLength={160}
          placeholder="Welding Academy Barcelona"
        />
        <Input
          defaultValue={defaultValues.location ?? ""}
          error={state.errors?.location}
          id="location"
          label="Location"
          name="location"
          placeholder="Barcelona, Spain"
        />
        <Input
          defaultValue={defaultValues.websiteUrl ?? ""}
          error={state.errors?.websiteUrl}
          id="websiteUrl"
          label="Website URL"
          name="websiteUrl"
          placeholder="https://example.com"
          type="url"
        />
        <Input
          defaultValue={defaultValues.contactEmail ?? ""}
          error={state.errors?.contactEmail}
          id="contactEmail"
          label="Contact email"
          name="contactEmail"
          placeholder="training@example.com"
          type="email"
        />
      </section>

      <CatalogListField
        error={state.errors?.trainingTypes}
        label="Training types offered"
        name="trainingTypes"
        suggestions={[]}
        values={defaultValues.trainingTypes}
      />

      <Textarea
        className="scroll-mt-32"
        defaultValue={defaultValues.description ?? ""}
        error={state.errors?.description}
        id="description"
        label="Training provider description"
        name="description"
        maxLength={4000}
        placeholder="Describe your training offer, facilities, instructors, sectors, and certification focus."
      />

      <section className="grid gap-torch-16 torch-wide:grid-cols-2">
        <ProfileMediaUploadField
          bucket="avatars"
          currentUrl={defaultValues.logoUrl}
          description="JPG, PNG, or WebP. Maximum 2 MB."
          label="Logo"
          name="logoUrl"
        />
        <ProfileMediaUploadField
          bucket="covers"
          currentUrl={defaultValues.coverUrl}
          description="JPG, PNG, or WebP. Maximum 5 MB."
          label="Cover image"
          name="coverUrl"
        />
      </section>

      <div className="flex flex-col gap-torch-12 torch-wide:flex-row">
        <Button disabled={pending} type="submit">
          {pending ? "Saving" : "Save training profile"}
        </Button>
        {savedPublicUrl ? (
          <Link
            className="inline-flex h-11 items-center justify-center rounded-torch-sm border border-[var(--torch-borderl)] bg-white px-torch-20 text-sm font-semibold text-torch-slate transition hover:border-[var(--torch-indigo)] hover:text-torch-indigo"
            href={savedPublicUrl}
          >
            View public profile
          </Link>
        ) : null}
      </div>
    </form>
  );
}
