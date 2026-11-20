"use client";
import { useRouter } from "next/navigation";

import { useState, type FormEvent } from "react";
import Link from "next/link";

import { OrganisationDetailsEditor } from "@/components/profile/organisation-details-editor";
import type { OrganisationStatus } from "@/lib/constants/organisation-profile";
import { ProfileMediaUploadField } from "@/components/profile/profile-media-upload-field";
import { AutoDismissNotice, Button, FormError, Input, Textarea } from "@/components/ui";
import type { CompanyProfileFieldErrors } from "@/lib/validators/company-profile";

type CompanyProfileFormValues = {
  businessTypes?: string[];
  currentStatus?: OrganisationStatus;
  companySize?: string | null;
  contactEmail?: string | null;
  coverUrl?: string | null;
  description?: string | null;
  location?: string | null;
  logoUrl?: string | null;
  name: string;
  sector?: string | null;
  websiteUrl?: string | null;
};

type CompanyProfileFormProps = {
  organisationDetailsEnabled?: boolean;
  defaultValues: CompanyProfileFormValues;
  publicProfileUrl?: string | null;
};

type SaveState = {
  companyId?: string;
  errors?: CompanyProfileFieldErrors;
  message?: string;
  publicProfileUrl?: string;
  status?: "error" | "success";
};

export function CompanyProfileForm({
  defaultValues,
  organisationDetailsEnabled = false,
  publicProfileUrl,
}: CompanyProfileFormProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<SaveState>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setState({});

    try {
      const response = await fetch("/api/profile/company", {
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
        companyId: payload.companyId,
        message: payload.message ?? "Company profile saved.",
        publicProfileUrl: payload.publicProfileUrl,
        status: "success",
      });
    } catch (error) {
      setState({
        message: error instanceof Error ? error.message : "Could not save company profile.",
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
          label="Company name"
          name="name"
          maxLength={160}
          placeholder="Acme Welding"
        />
        <Input
          defaultValue={defaultValues.sector ?? ""}
          error={state.errors?.sector}
          id="sector"
          label="Sector"
          name="sector"
          placeholder="Industrial fabrication"
        />
        <Input
          defaultValue={defaultValues.companySize ?? ""}
          error={state.errors?.companySize}
          id="companySize"
          label="Company size"
          name="companySize"
          placeholder="11-50 employees"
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
          placeholder="talent@example.com"
          type="email"
        />
      </section>

      <Textarea
        className="scroll-mt-32"
        defaultValue={defaultValues.description ?? ""}
        error={state.errors?.description}
        id="description"
        label="Company description"
        name="description"
        maxLength={4000}
        placeholder="Describe your welding operations, sectors, materials, certifications, and hiring needs."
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
          {pending ? "Saving" : "Save company profile"}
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
