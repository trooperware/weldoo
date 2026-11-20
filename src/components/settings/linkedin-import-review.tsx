"use client";

import { useMemo, useState, type FormEvent } from "react";

import { Button, FormError } from "@/components/ui";
import type { LinkedInProfileImport } from "@/lib/auth/linkedin-profile-import";

type CurrentProfileValues = {
  avatarUrl: string | null;
  bio: string | null;
  displayName: string;
  headline: string | null;
  location: string | null;
  websiteUrl: string | null;
  yearsExperience: number | null;
};

type ImportField = {
  current: string | null;
  description: string;
  imported: string | number | undefined;
  label: string;
  name:
    | "avatarUrl"
    | "bio"
    | "displayName"
    | "headline"
    | "location"
    | "websiteUrl"
    | "yearsExperience";
};

type LinkedInImportReviewProps = {
  currentProfile: CurrentProfileValues;
  importedProfile: LinkedInProfileImport;
  isProfessionalProfile: boolean;
};

type ImportState = {
  message?: string;
  status?: "error" | "success";
};

function normalize(value: string | number | null | undefined) {
  return value?.toString().trim() || "";
}

function ImagePreview({ value }: { value: string | null | undefined }) {
  if (!value) {
    return (
      <div className="mt-torch-4 flex h-16 w-16 items-center justify-center rounded-full bg-weldoo-bg text-size-caption font-semibold text-weldoo-muted">
        Empty
      </div>
    );
  }

  return (
    <div className="mt-torch-4 flex items-center rounded-weldoo-sm bg-weldoo-bg px-torch-12 py-torch-8">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        className="h-16 w-16 shrink-0 rounded-full object-cover ring-1 ring-weldoo-border-light"
        src={value}
      />
    </div>
  );
}

function FieldValue({ field, source }: { field: ImportField; source: "current" | "imported" }) {
  const value = source === "current" ? field.current : field.imported;

  if (field.name === "avatarUrl") {
    return <ImagePreview value={typeof value === "string" ? value : undefined} />;
  }

  return (
    <p className="mt-torch-4 break-words rounded-weldoo-sm bg-weldoo-bg px-torch-12 py-torch-8 text-weldoo-ink">
      {value?.toString() || (source === "current" ? "Empty" : "Not returned")}
    </p>
  );
}

function FieldComparison({
  checked,
  disabled,
  field,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  field: ImportField;
  onChange: (field: ImportField["name"], checked: boolean) => void;
}) {
  return (
    <label
      className={[
        "grid gap-torch-12 rounded-weldoo-md border p-torch-16 transition torch-wide:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]",
        checked
          ? "border-weldoo-indigo bg-weldoo-indigo/5"
          : "border-weldoo-border-light bg-white",
        disabled ? "opacity-60" : "cursor-pointer",
      ].join(" ")}
    >
      <div>
        <p className="text-size-ui font-bold text-weldoo-ink">{field.label}</p>
        <p className="mt-torch-4 text-size-caption leading-torch-1-4 text-weldoo-muted">{field.description}</p>
      </div>
      <div className="grid gap-torch-8 text-size-meta torch-wide:grid-cols-2 torch-wide:gap-torch-12">
        <div>
          <p className="font-semibold text-weldoo-muted">Current</p>
          <FieldValue field={field} source="current" />
        </div>
        <div>
          <p className="font-semibold text-weldoo-muted">LinkedIn</p>
          <FieldValue field={field} source="imported" />
        </div>
      </div>
      <div className="flex items-center justify-end">
        <input
          checked={checked}
          className="h-4 w-4 accent-weldoo-indigo"
          disabled={disabled}
          name="fields"
          onChange={(event) => onChange(field.name, event.currentTarget.checked)}
          type="checkbox"
          value={field.name}
        />
      </div>
    </label>
  );
}

export function LinkedInImportReview({
  currentProfile,
  importedProfile,
  isProfessionalProfile,
}: LinkedInImportReviewProps) {
  const fields = useMemo<ImportField[]>(
    () => {
      const baseFields: ImportField[] = [
      {
        current: currentProfile.displayName,
        description: "Used as your visible Weldoo identity.",
        imported: importedProfile.displayName,
        label: "Display name",
        name: "displayName",
      },
      {
        current: currentProfile.headline,
        description: "Used on your profile summary when available.",
        imported: importedProfile.headline,
        label: "Professional headline",
        name: "headline",
      },
      {
        current: currentProfile.avatarUrl,
        description: "Stored as your base profile image URL.",
        imported: importedProfile.avatarUrl,
        label: "Profile image",
        name: "avatarUrl",
      },
      {
        current: currentProfile.bio,
        description: "Used as the long summary on your Weldoo profile.",
        imported: importedProfile.bio,
        label: "Bio",
        name: "bio",
      },
      {
        current: currentProfile.location,
        description: "Used in profile cards, search, and your public profile.",
        imported: importedProfile.location,
        label: "Location",
        name: "location",
      },
      {
        current: currentProfile.websiteUrl,
        description: "Used as your profile website or portfolio link.",
        imported: importedProfile.websiteUrl,
        label: "Website or portfolio URL",
        name: "websiteUrl",
      },
      ];

      if (isProfessionalProfile) {
        baseFields.push({
          current:
            currentProfile.yearsExperience === null
              ? null
              : currentProfile.yearsExperience.toString(),
          description:
            "Only available if LinkedIn returns approved experience metadata. Standard OIDC does not include work history.",
          imported: importedProfile.yearsExperience,
          label: "Years of experience",
          name: "yearsExperience",
        });
      }

      return baseFields;
    },
    [currentProfile, importedProfile, isProfessionalProfile],
  );
  const initialSelected = useMemo(
    () =>
      new Set(
        fields
          .filter(
            (field) =>
              normalize(field.imported).length > 0 &&
              normalize(field.imported) !== normalize(field.current),
          )
          .map((field) => field.name),
      ),
    [fields],
  );
  const [selectedFields, setSelectedFields] = useState(initialSelected);
  const [state, setState] = useState<ImportState>({});
  const [pending, setPending] = useState(false);

  function updateSelection(field: ImportField["name"], checked: boolean) {
    setSelectedFields((current) => {
      const next = new Set(current);

      if (checked) {
        next.add(field);
      } else {
        next.delete(field);
      }

      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setState({});

    try {
      const formData = new FormData(event.currentTarget);
      const response = await fetch("/api/settings/linkedin-import", {
        body: formData,
        method: "POST",
      });
      const payload = (await response.json()) as ImportState & { redirectTo?: string };

      if (!response.ok || payload.status === "error") {
        setState(payload);
        return;
      }

      window.location.assign(payload.redirectTo ?? "/settings/linkedin-import?status=success");
    } catch (error) {
      setState({
        message:
          error instanceof Error ? error.message : "Could not import LinkedIn profile data.",
        status: "error",
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="space-y-torch-16" onSubmit={handleSubmit}>
      <FormError>{state.status === "error" ? state.message : null}</FormError>

      <div className="rounded-weldoo-md border border-weldoo-border-light bg-white p-torch-16">
        <p className="text-size-ui font-bold text-weldoo-ink">LinkedIn account data</p>
        <dl className="mt-torch-12 grid gap-torch-12 text-size-meta text-weldoo-muted torch-wide:grid-cols-2">
          <div>
            <dt className="font-semibold text-weldoo-ink">First name</dt>
            <dd className="mt-torch-4">{importedProfile.firstName ?? "Not returned"}</dd>
          </div>
          <div>
            <dt className="font-semibold text-weldoo-ink">Last name</dt>
            <dd className="mt-torch-4">{importedProfile.lastName ?? "Not returned"}</dd>
          </div>
          <div className="torch-wide:col-span-2">
            <dt className="font-semibold text-weldoo-ink">Email</dt>
            <dd className="mt-torch-4">{importedProfile.email ?? "Not returned"}</dd>
          </div>
        </dl>
        <p className="mt-torch-12 text-size-caption leading-torch-1-4 text-weldoo-muted">
          First name, last name, and email are shown for review. Weldoo currently stores
          a single display name, so name changes are applied through the display name field.
        </p>
        <p className="mt-torch-8 text-size-caption leading-torch-1-4 text-weldoo-muted">
          LinkedIn OpenID Connect normally returns only lite profile data. Bio, website,
          location, headline, years of experience, and work history are importable only when
          LinkedIn or Supabase returns them through official granted metadata.
        </p>
      </div>

      <div className="space-y-torch-12">
        {fields.map((field) => {
          const disabled = normalize(field.imported).length === 0;

          return (
            <FieldComparison
              checked={selectedFields.has(field.name)}
              disabled={disabled}
              field={field}
              key={field.name}
              onChange={updateSelection}
            />
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-torch-12">
        <Button disabled={pending || selectedFields.size === 0} type="submit">
          {pending ? "Importing" : "Import selected fields"}
        </Button>
        <Button
          disabled={pending || selectedFields.size === 0}
          type="submit"
          variant="secondary"
        >
          {pending ? "Importing" : "Re import profile"}
        </Button>
        <p className="text-size-caption leading-torch-1-4 text-weldoo-muted">
          Nothing is changed until you confirm this import.
        </p>
      </div>
    </form>
  );
}
