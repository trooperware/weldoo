"use client";

import { CatalogListField } from "@/components/profile/catalog-list-field";
import { PROFESSIONAL_ROLES, SKILL_CATALOG } from "@/lib/constants/profile-skills";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type FormEvent } from "react";

import { AutoDismissNotice, Button, FormError, Input, Modal, Select, Textarea } from "@/components/ui";
import { companyJobHref } from "@/lib/jobs/presentation";
import type { CompanyForJobs, CompanyJob } from "@/lib/jobs/company-management";
import type { JobFieldErrors } from "@/lib/validators/job";

type SaveState = {
  errors?: JobFieldErrors;
  jobId?: string;
  message?: string;
  status?: "error" | "success";
};

type CompanyJobManagerProps = {
  salaryEnabled?: boolean;
  technicalEnabled?: boolean;
  viewerId: string;
  initialJobId?: string | null;
  initialJob?: CompanyJob | null;
  page?: number;
  returnHref?: string | null;
  company: CompanyForJobs;
  jobs: CompanyJob[];
};

type JobStatusAction = "close" | "draft" | "publish" | "reopen";

type ConfirmationState = {
  action: Exclude<JobStatusAction, "publish" | "reopen">;
  description: string;
  jobId: string;
  title: string;
} | null;

const emptyJob = {
  salary_period: null,
  professional_roles: [],
  welder_types: [],
  welding_positions: [],
  inspection_methods: [],
  application_deadline: null,
  application_mode: "weldoo",
  area: null,
  benefits: [],
  contract_type: null,
  description: "",
  experience_level: null,
  external_apply_url: null,
  id: "",
  location: null,
  materials: [],
  required_certifications: [],
  requirements: null,
  responsibilities: null,
  salary_currency: "EUR",
  salary_max: null,
  salary_min: null,
  salary_visible: true,
  skills: [],
  status: "draft",
  title: "",
  tools: [],
  travel_required: false,
  welding_processes: [],
  work_mode: null,
} satisfies Partial<CompanyJob> & { id: string };

function listToText(values?: string[] | null) {
  return values?.join(", ") ?? "";
}

function statusLabel(status: CompanyJob["status"]) {
  if (status === "published") return "Published";
  if (status === "closed") return "Closed";
  if (status === "archived") return "Archived";
  return "Draft";
}

function formatDate(value?: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
  }).format(new Date(value));
}

export function CompanyJobManager({ company, jobs, viewerId, initialJobId = null, initialJob, returnHref, page = 1, technicalEnabled = false, salaryEnabled = false }: CompanyJobManagerProps) {
  const router = useRouter();
  const inFlight=useRef(false),createRequestId=useRef<string|null>(null);
  const formPanelRef = useRef<HTMLElement | null>(null);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(initialJobId);
  const [confirmation, setConfirmation] = useState<ConfirmationState>(null);
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<SaveState>({});

  const selectedJob = useMemo(
    () => jobs.find((job) => job.id === selectedJobId) ?? (initialJob?.id === selectedJobId ? initialJob : emptyJob),
    [jobs, selectedJobId, initialJob],
  );
  const isEditing = Boolean(selectedJobId);

  function startNewJob() {
    createRequestId.current=null;
    setSelectedJobId(null);
    router.replace(companyJobHref(null, returnHref, page), { scroll: false });
    setState({});
    requestAnimationFrame(() => {
      formPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(inFlight.current)return;inFlight.current=true;
    setPending(true);
    setState({});

    try {
      const formData = new FormData(event.currentTarget);
      const submitter = (event.nativeEvent as SubmitEvent).submitter;

      if (submitter instanceof HTMLButtonElement && submitter.name) {
        formData.set(submitter.name, submitter.value);
      }
      if(!selectedJobId)createRequestId.current??=crypto.randomUUID();
      const response = await fetch("/api/company/jobs", {
        headers:{"X-Weldoo-Viewer":viewerId,...(!selectedJobId?{"X-Weldoo-Job-Request":createRequestId.current!}:{})},
        body: formData,
        method: "POST",
      });
      const payload = (await response.json()) as SaveState;

      if (!response.ok || payload.status === "error") {
        setState(payload);
        return;
      }

      setState({
        jobId: payload.jobId,
        message: payload.message ?? "Job saved.",
        status: "success",
      });
      setSelectedJobId(payload.jobId ?? null);
      router.replace(companyJobHref(payload.jobId, returnHref, page), { scroll: false });
      router.refresh();
    } catch (error) {
      setState({
        message: error instanceof Error ? error.message : "Could not save job.",
        status: "error",
      });
    } finally {
      inFlight.current=false;
      setPending(false);
    }
  }

  async function updateStatus(jobId: string, action: JobStatusAction) {
    if(inFlight.current)return;inFlight.current=true;
    setPending(true);
    setState({});

    try {
      const response = await fetch(`/api/company/jobs/${jobId}/status`, {
        body: JSON.stringify({ action,expectedStatus:(jobs.find(job=>job.id===jobId) ?? initialJob)?.status }),
        headers: { "Content-Type": "application/json", "X-Weldoo-Viewer":viewerId },
        method: "PATCH",
      });
      const payload = (await response.json()) as SaveState;

      if (!response.ok || payload.status === "error") {
        setState(payload);
        return;
      }

      setState({
        message: payload.message ?? "Job status updated.",
        status: "success",
      });
      setConfirmation(null);
      router.refresh();
    } catch (error) {
      setState({
        message: error instanceof Error ? error.message : "Could not update job status.",
        status: "error",
      });
    } finally {
      inFlight.current=false;
      setPending(false);
    }
  }

  function requestStatusConfirmation(
    jobId: string,
    action: Exclude<JobStatusAction, "publish" | "reopen">,
  ) {
    const job = jobs.find((item) => item.id === jobId) ?? initialJob;
    const jobTitle = job?.title ?? "this job";

    setConfirmation({
      action,
      description:
        action === "close"
          ? "This will remove the job from active hiring and candidates will no longer be able to apply. This action changes the public state of the job."
          : "This will unpublish the job and remove it from the public jobs board. Existing applications remain stored, but the job will no longer be visible publicly.",
      jobId,
      title: action === "close" ? `Close ${jobTitle}?` : `Move ${jobTitle} to draft?`,
    });
  }

  return (
    <>
      <Modal
        description={confirmation?.description}
        footer={
          <>
            <Button
              disabled={pending}
              onClick={() => setConfirmation(null)}
              type="button"
              variant="ghost"
            >
              Cancel
            </Button>
            <Button
              disabled={pending}
              onClick={() =>
                confirmation
                  ? updateStatus(confirmation.jobId, confirmation.action)
                  : undefined
              }
              type="button"
              variant="danger"
            >
              {pending
                ? "Updating"
                : confirmation?.action === "close"
                  ? "Close job"
                  : "Move to draft"}
            </Button>
          </>
        }
        onOpenChange={(open) => {
          if (!open && !pending) setConfirmation(null);
        }}
        open={Boolean(confirmation)}
        title={confirmation?.title ?? "Confirm job status change"}
      >
        <div className="rounded-weldoo-sm border border-red-200 bg-red-50 px-torch-12 py-torch-8 text-size-meta font-medium leading-torch-1-4 text-red-700">
          This action affects the public job posting. Review it carefully before continuing.
        </div>
      </Modal>

      <div className="mb-torch-16 flex justify-end">
        <Button
          className="min-h-11 rounded-full px-torch-16 text-size-caption"
          onClick={startNewJob}
          size="md"
          type="button"
        >
          <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
          </svg>
          Create job
        </Button>
      </div>

      <div className="grid gap-torch-20 torch-desktop:grid-cols-[360px_minmax(0,1fr)]">
        <aside className="rounded-torch-lg border border-weldoo-border-light bg-white shadow-weldoo-sm">
        <div className="border-b border-weldoo-border-light px-torch-20 py-torch-16">
          <h2 className="text-size-body font-bold text-weldoo-ink">Company jobs</h2>
          <p className="mt-torch-4 text-size-meta text-weldoo-muted">
            {company.name} · Page {page} · {jobs.length} jobs on this page
          </p>
        </div>
        <div className="divide-y divide-weldoo-border-light">
          <button
            className={[
              "flex w-full items-center justify-between gap-torch-12 px-torch-20 py-torch-16 text-left transition hover:bg-weldoo-bg",
              !selectedJobId ? "bg-weldoo-indigo/[0.06]" : "",
            ].join(" ")}
              onClick={startNewJob}
              type="button"
            >
            <span>
              <span className="block text-size-ui font-bold text-weldoo-ink">
                New job
              </span>
              <span className="mt-torch-2 block text-size-caption text-weldoo-muted">
                Create a draft or publish directly
              </span>
            </span>
            <span className="text-lg font-semibold text-weldoo-indigo">+</span>
          </button>
          {!jobs.length ? <p className="px-torch-20 py-torch-16 text-sm text-weldoo-muted">{page > 1 ? "No jobs on this page. Try the previous page." : "No jobs created yet."}</p> : null}
          {jobs.map((job) => (
            <button
              className={[
                "flex w-full items-start justify-between gap-torch-12 px-torch-20 py-torch-16 text-left transition hover:bg-weldoo-bg",
                selectedJobId === job.id ? "bg-weldoo-indigo/[0.06]" : "",
              ].join(" ")}
              key={job.id}
              onClick={() => {
                setSelectedJobId(job.id);
                router.replace(companyJobHref(job.id, returnHref, page), { scroll: false });
                setState({});
                requestAnimationFrame(() => formPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
              }}
              type="button"
            >
              <span className="min-w-0">
                <span className="block truncate text-size-ui font-bold text-weldoo-ink">
                  {job.title}
                </span>
                <span className="mt-torch-2 block text-size-caption text-weldoo-muted">
                  {statusLabel(job.status)}
                  {job.published_at ? ` · Published ${formatDate(job.published_at)}` : ""}
                </span>
              </span>
              <span
                className={[
                  "shrink-0 rounded-full px-torch-10 py-torch-4 text-size-badge font-bold",
                  job.status === "published"
                    ? "bg-emerald-50 text-emerald-700"
                    : job.status === "closed"
                      ? "bg-slate-100 text-slate-600"
                      : "bg-weldoo-indigo/10 text-weldoo-indigo",
                ].join(" ")}
              >
                {statusLabel(job.status)}
              </span>
            </button>
          ))}
        </div>
        </aside>

        <section
          className="rounded-torch-lg border border-weldoo-border-light bg-white p-torch-20 shadow-weldoo-sm scroll-mt-24 torch-wide:p-torch-24"
          id="job-editor"
          ref={formPanelRef}
        >
        <div className="mb-torch-20 flex flex-col gap-torch-12 border-b border-weldoo-border-light pb-torch-16 torch-wide:flex-row torch-wide:items-start torch-wide:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-weldoo-indigo">
              {isEditing ? "Edit job" : "New job"}
            </p>
            <h2 className="mt-torch-8 text-2xl [overflow-wrap:anywhere] font-extrabold tracking-[-0.02em] text-weldoo-ink">
              {isEditing ? selectedJob.title : "Create job posting"}
            </h2>
            <p className="mt-torch-4 text-sm text-weldoo-muted">
              Save as draft while preparing, or publish when the offer is ready.
            </p>
          </div>
          {selectedJobId && selectedJob.status === "published" ? (
            <Link prefetch={false}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-weldoo-border-light px-torch-16 text-size-caption font-semibold text-weldoo-slate transition hover:border-weldoo-indigo hover:text-weldoo-indigo"
              href={`/jobs/${selectedJobId}`}
            >
              View public job
            </Link>
          ) : null}
        </div>

        <FormError>{state.status === "error" ? state.message : null}</FormError>
        <AutoDismissNotice
          className="mb-torch-16"
          message={state.status === "success" ? state.message : null}
        />

        <form
          className="space-y-torch-20"
          key={selectedJob.id || "new-job"}
          noValidate
          onSubmit={handleSubmit}
        >
          {isEditing ? <input name="expectedStatus" type="hidden" value={selectedJob.status}/> : null}
            <input name="jobId" type="hidden" value={selectedJob.id} />

          <Input
            defaultValue={selectedJob.title ?? ""}
            error={state.errors?.title}
            id="title"
            label="Job title"
            name="title"
            placeholder="Senior Product Designer"
          />

          <section className="grid gap-torch-16 torch-wide:grid-cols-2">
            <Input
              defaultValue={selectedJob.location ?? company.location ?? ""}
              error={state.errors?.location}
              id="location"
              label="Location"
              name="location"
              placeholder="Barcelona, Spain"
            />
            <Select
              defaultValue={selectedJob.area ?? ""}
              error={state.errors?.area}
              id="area"
              label="Area"
              name="area"
            >
              <option value="">Select area</option>
              <option value="Design">Design</option>
              <option value="Engineering">Engineering</option>
              <option value="Data">Data</option>
              <option value="Product">Product</option>
              <option value="Marketing">Marketing</option>
              <option value="Operations">Operations</option>
              <option value="Welding / Manufacturing">Welding / Manufacturing</option>
            </Select>
            <Input
              defaultValue={selectedJob.experience_level ?? ""}
              error={state.errors?.experienceLevel}
              id="experienceLevel"
              label="Seniority / experience"
              name="experienceLevel"
              placeholder="Senior, Lead, 5+ years"
            />
            <Select
              defaultValue={selectedJob.work_mode ?? ""}
              error={state.errors?.workMode}
              id="workMode"
              label="Work mode"
              name="workMode"
            >
              <option value="">Select work mode</option>
              <option value="on_site">On-site</option>
              <option value="hybrid">Hybrid</option>
              <option value="remote">Remote</option>
            </Select>
            <Select
              defaultValue={selectedJob.contract_type ?? ""}
              error={state.errors?.contractType}
              id="contractType"
              label="Contract type"
              name="contractType"
            >
              <option value="">Select contract type</option>
              <option value="full_time">Full-time</option>
              <option value="part_time">Part-time</option>
              <option value="contract">Contract</option>
              <option value="temporary">Temporary</option>
              <option value="freelance">Freelance</option>
            </Select>
          </section>

          <section className="grid gap-torch-16 torch-wide:grid-cols-3">
            <Input
              defaultValue={selectedJob.salary_min ?? ""}
              error={state.errors?.salaryMin}
              id="salaryMin"
              label="Salary min"
              min={0}
              name="salaryMin"
              placeholder="32000"
              type="number"
            />
            <Input
              defaultValue={selectedJob.salary_max ?? ""}
              error={state.errors?.salaryMax}
              id="salaryMax"
              label="Salary max"
              min={0}
              name="salaryMax"
              placeholder="42000"
              type="number"
            />
            <Input
              defaultValue={selectedJob.salary_currency ?? "EUR"}
              error={state.errors?.salaryCurrency}
              id="salaryCurrency"
              label="Currency"
              maxLength={3}
              name="salaryCurrency"
              placeholder="EUR"
            />
          </section>

          {salaryEnabled ? <div>
            <Select defaultValue={selectedJob.salary_period ?? ""} error={state.errors?.salaryPeriod} id="salaryPeriod" label="Salary period" name="salaryPeriod"><option value="">Not specified</option><option value="hour">Per hour</option><option value="month">Per month</option><option value="year">Per year</option></Select>
            <p className="mt-torch-8 text-xs leading-torch-1-4 text-weldoo-muted">Choose the period for these amounts. Annual salary filters only include visible annual amounts in EUR.</p>
          </div> : null}
          <label className="flex items-center gap-torch-8 text-size-meta font-semibold text-weldoo-ink">
            <input
              className="h-4 w-4 rounded border-weldoo-border-light accent-weldoo-indigo"
              defaultChecked={selectedJob.salary_visible ?? true}
              name="salaryVisible"
              type="checkbox"
              value="true"
            />
            Show salary publicly
          </label>

          <Textarea
            defaultValue={selectedJob.description ?? ""}
            error={state.errors?.description}
            id="description"
            label="Description"
            name="description"
            placeholder="Describe the role, product or industrial context, and why the opportunity matters."
            rows={5}
          />
          <section className="grid gap-torch-16 torch-wide:grid-cols-2">
            <Textarea
              defaultValue={selectedJob.responsibilities ?? ""}
              error={state.errors?.responsibilities}
              id="responsibilities"
              label="Responsibilities"
              name="responsibilities"
              placeholder="Lead discovery, design flows, collaborate with engineering, document decisions..."
              rows={4}
            />
            <Textarea
              defaultValue={selectedJob.requirements ?? ""}
              error={state.errors?.requirements}
              id="requirements"
              label="Requirements"
              name="requirements"
              placeholder="5+ years of experience, strong portfolio, technical collaboration..."
              rows={4}
            />
          </section>

          {technicalEnabled ? <section className="grid gap-torch-16 torch-wide:grid-cols-2">
            <CatalogListField name="professionalRoles" label="Professional roles" allowCustom={false} labels={Object.fromEntries(PROFESSIONAL_ROLES.map(role => [role.value,role.label]))} values={selectedJob.professional_roles} suggestions={PROFESSIONAL_ROLES.map(role => role.value)} error={state.errors?.professionalRoles}/>
            <CatalogListField name="welderTypes" label="Type of Welder" values={selectedJob.welder_types} suggestions={SKILL_CATALOG.welder_type.values} error={state.errors?.welderTypes}/>
            <CatalogListField name="weldingPositions" label="Welding positions" values={selectedJob.welding_positions} suggestions={SKILL_CATALOG.welding_position.values} error={state.errors?.weldingPositions}/>
            <CatalogListField name="inspectionMethods" label="Inspection methods" values={selectedJob.inspection_methods} suggestions={SKILL_CATALOG.inspection_method.values} error={state.errors?.inspectionMethods}/>
          </section> : null}
          <section className="grid gap-torch-16 torch-wide:grid-cols-2">
            <Textarea defaultValue={listToText(selectedJob.welding_processes)} error={state.errors?.weldingProcesses} id="weldingProcesses" label="Welding processes" name="weldingProcesses" rows={3} placeholder="One process per line"/>
            <Textarea defaultValue={listToText(selectedJob.materials)} error={state.errors?.materials} id="materials" label="Materials" name="materials" rows={3} placeholder="One material per line"/>
            <Textarea
              defaultValue={listToText(selectedJob.skills)}
              error={state.errors?.skills}
              id="skills"
              label="Primary skills"
              name="skills"
              placeholder="Design Systems, Figma, UX Research"
              rows={3}
            />
            <Textarea
              defaultValue={listToText(selectedJob.tools)}
              error={state.errors?.tools}
              id="tools"
              label="Tools / secondary skills"
              name="tools"
              placeholder="React, TypeScript, IoT"
              rows={3}
            />
            <Textarea
              defaultValue={listToText(selectedJob.required_certifications)}
              error={state.errors?.requiredCertifications}
              id="requiredCertifications"
              label="Required certifications"
              name="requiredCertifications"
              placeholder="Optional certifications or credentials"
              rows={3}
            />
            <Textarea
              defaultValue={listToText(selectedJob.benefits)}
              error={state.errors?.benefits}
              id="benefits"
              label="Benefits"
              name="benefits"
              placeholder="Health insurance, learning budget, flexible hours"
              rows={3}
            />
          </section>

          <label className="flex items-center gap-torch-8 text-size-meta font-semibold text-weldoo-ink">
            <input
              className="h-4 w-4 rounded border-weldoo-border-light accent-weldoo-indigo"
              defaultChecked={selectedJob.travel_required ?? false}
              name="travelRequired"
              type="checkbox"
            />
            Travel required
          </label>

          <section className="grid gap-torch-16 border-t border-weldoo-border-light pt-torch-20 torch-wide:grid-cols-2">
            <Select
              defaultValue={selectedJob.application_mode ?? "weldoo"}
              error={state.errors?.applicationMode}
              id="applicationMode"
              label="Application mode"
              name="applicationMode"
            >
              <option value="weldoo">Weldoo applications</option>
              <option value="external">External apply URL</option>
              <option value="both">Weldoo and external</option>
            </Select>
            <Input
              defaultValue={selectedJob.external_apply_url ?? ""}
              error={state.errors?.externalApplyUrl}
              id="externalApplyUrl"
              label="External apply URL"
              name="externalApplyUrl"
              placeholder="https://company.com/careers/job"
              type="url"
            />
            <Input
              defaultValue={selectedJob.application_deadline ?? ""}
              error={state.errors?.applicationDeadline}
              id="applicationDeadline"
              label="Application deadline"
              name="applicationDeadline"
              type="date"
            />
          </section>

          <div className="flex flex-wrap items-center gap-torch-8 border-t border-weldoo-border-light pt-torch-20">
            <Button disabled={pending} name="status" size="md" type="submit" value="draft" variant="ghost">
              Save draft
            </Button>
            <Button disabled={pending} name="status" size="md" type="submit" value="published">
              Publish
            </Button>
            {selectedJobId && selectedJob.status === "published" ? (
              <Button
                disabled={pending}
                onClick={() => requestStatusConfirmation(selectedJobId, "close")}
                size="md"
                type="button"
                variant="secondary"
              >
                Close job
              </Button>
            ) : null}
            {selectedJobId && selectedJob.status === "closed" ? (
              <Button
                disabled={pending}
                onClick={() => updateStatus(selectedJobId, "reopen")}
                size="md"
                type="button"
                variant="secondary"
              >
                Reopen
              </Button>
            ) : null}
            {selectedJobId && selectedJob.status !== "draft" ? (
              <Button
                disabled={pending}
                onClick={() => requestStatusConfirmation(selectedJobId, "draft")}
                size="md"
                type="button"
                variant="ghost"
              >
                Move to draft
              </Button>
            ) : null}
          </div>
        </form>
        </section>
      </div>
    </>
  );
}
