"use client";
import { useRouter } from "next/navigation";

import { useState, type FormEvent } from "react";
import Link from "next/link";

import { ProfileMediaUploadField } from "@/components/profile/profile-media-upload-field";
import { CatalogListField } from "@/components/profile/catalog-list-field";
import { ProfessionalSkillsEditor } from "@/components/profile/professional-skills-editor";
import { PROFESSIONAL_AVAILABILITY, SKILL_CATALOG, type SkillDeclaration } from "@/lib/constants/profile-skills";
import { AutoDismissNotice, Button, FormError, Input, Select, Textarea } from "@/components/ui";
import type { ProfessionalProfileFieldErrors } from "@/lib/validators/professional-profile";

type ProfessionalProfileFormValues = {
  avatarUrl?: string | null;
  availability?: string | null;
  bio?: string | null;
  certifications?: string[] | null;
  coverUrl?: string | null;
  displayName: string;
  headline?: string | null;
  location?: string | null;
  materials?: string[] | null;
  positions?: string[] | null;
  professionalRoles?: string[];
  skillDeclarations?: SkillDeclaration[];
  travelAvailability?: boolean | null;
  websiteUrl?: string | null;
  weldingProcesses?: string[] | null;
  workPreferences?: string[] | null;
  yearsExperience?: number | null;
};

type ProfessionalProfileFormProps = {
  defaultValues: ProfessionalProfileFormValues;
  publicProfileUrl?: string | null;
  structuredSkillsEnabled?: boolean;
};

type SaveState = {
  errors?: ProfessionalProfileFieldErrors;
  message?: string;
  publicProfileUrl?: string;
  status?: "error" | "success";
};

function listToText(value?: string[] | null) {
  return value?.join(", ") ?? "";
}

export function ProfessionalProfileForm({
  defaultValues,
  publicProfileUrl,
  structuredSkillsEnabled = false,
}: ProfessionalProfileFormProps) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<SaveState>({});

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setState({});

    try {
      const response = await fetch("/api/profile/professional", {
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
        message: payload.message ?? "Profile saved.",
        publicProfileUrl: payload.publicProfileUrl,
        status: "success",
      });
    } catch (error) {
      setState({
        message: error instanceof Error ? error.message : "Could not save profile.",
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

      <section className="grid gap-torch-16 torch-wide:grid-cols-2">
        <Input
          defaultValue={defaultValues.displayName}
          error={state.errors?.displayName}
          id="displayName"
          label="Display name"
          name="displayName"
          placeholder="Jane Smith"
        />
        <Input
          defaultValue={defaultValues.headline ?? ""}
          error={state.errors?.headline}
          id="headline"
          label="Professional headline"
          name="headline"
          placeholder="TIG Welder · Stainless steel · Pressure vessels"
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
          defaultValue={defaultValues.yearsExperience ?? ""}
          error={state.errors?.yearsExperience}
          id="yearsExperience"
          label="Years of experience"
          min={0}
          name="yearsExperience"
          placeholder="8"
          type="number"
        />
        <Select
          defaultValue={defaultValues.availability ?? "open_to_opportunities"}
          error={state.errors?.availability}
          id="availability"
          label="Availability"
          name="availability"
        >
          {PROFESSIONAL_AVAILABILITY.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </Select>
        <Input
          defaultValue={defaultValues.websiteUrl ?? ""}
          error={state.errors?.websiteUrl}
          id="websiteUrl"
          label="Website or portfolio URL"
          name="websiteUrl"
          placeholder="https://example.com"
          type="url"
        />
      </section>

      <Textarea
        className="scroll-mt-32"
        defaultValue={defaultValues.bio ?? ""}
        error={state.errors?.bio}
        id="bio"
        label="Bio"
        name="bio"
        placeholder="Summarize your welding experience, sectors, materials, certifications, and work preferences."
      />

      <section className="grid gap-torch-16 torch-wide:grid-cols-2">
        {!structuredSkillsEnabled ? <>
          <CatalogListField name="weldingProcesses" label="Welding processes" values={defaultValues.weldingProcesses} suggestions={SKILL_CATALOG.welding_process.values} error={state.errors?.weldingProcesses} />
          <CatalogListField name="materials" label="Materials" values={defaultValues.materials} suggestions={SKILL_CATALOG.material.values} error={state.errors?.materials} />
          <CatalogListField name="positions" label="Saved positions" values={defaultValues.positions} suggestions={SKILL_CATALOG.welding_position.values} error={state.errors?.positions} />
        </> : null}
        <Input
          defaultValue={listToText(defaultValues.certifications)}
          error={state.errors?.certifications}
          id="certifications"
          label="Self-declared certifications"
          name="certifications"
          placeholder="EN ISO 9606-1, ASME IX"
        />
        <Input
          defaultValue={listToText(defaultValues.workPreferences)}
          error={state.errors?.workPreferences}
          id="workPreferences"
          label="Work preferences"
          name="workPreferences"
          placeholder="Workshop, field work, contract, full time"
        />
        <label className="flex min-h-11 items-center gap-torch-12 rounded-torch-sm border border-[var(--torch-borderl)] bg-[var(--torch-bg)] px-torch-12 text-sm font-semibold">
          <input
            className="h-4 w-4 accent-[var(--torch-indigo)]"
            defaultChecked={Boolean(defaultValues.travelAvailability)}
            name="travelAvailability"
            type="checkbox"
          />
          Available for travel
        </label>
      </section>

      {structuredSkillsEnabled ? <ProfessionalSkillsEditor defaultRoles={defaultValues.professionalRoles} defaultDeclarations={defaultValues.skillDeclarations} errors={state.errors} /> : null}

      <section className="grid gap-torch-16 torch-wide:grid-cols-2">
        <ProfileMediaUploadField
          bucket="avatars"
          currentUrl={defaultValues.avatarUrl}
          description="JPG, PNG, or WebP. Maximum 2 MB."
          label="Avatar"
          name="avatarUrl"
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
          {pending ? "Saving" : "Save profile"}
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
