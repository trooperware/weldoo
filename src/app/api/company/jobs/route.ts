import {jobFeedAnnouncementEnabled} from "@/lib/jobs/feed-announcement";
import {jobVisibilityEnabled,jobVisibilityColumns} from "@/lib/jobs/visibility";
import { jobFormV23Enabled, jobRequirementArrays } from "@/lib/jobs/form-v23";
import { jobAttachmentsEnabled, JOB_ATTACHMENT_BUCKET } from "@/lib/jobs/attachments";
import { jobsSalaryEnabled } from "@/lib/jobs/salary";
import { jobsTechnicalEnabled } from "@/lib/jobs/technical";
import { z } from "zod";
import { requireJobCompany, jobActionFailure } from "@/lib/jobs/access";
import { NextResponse } from "next/server";

import { getJobFieldErrors, jobFormSchema } from "@/lib/validators/job";

export async function POST(request: Request) {
  try {
    const {supabase,user,company}=await requireJobCompany(request);
    const formData = await request.formData();
    for(const key of formData.keys()) if(!(key in jobFormSchema.shape)||formData.getAll(key).length!==1||typeof formData.get(key)!=="string") return NextResponse.json({status:"error",message:"The form contains unsupported or repeated fields."},{status:400});
    const v23Fields = ["formVersion", "displayCompanyName", "salaryText", "skillRequirements", "jobProducts"];
    if (!jobFormV23Enabled() && (v23Fields.some(key=>formData.has(key)) || formData.get("contractType")==="internship")) return NextResponse.json({status:"error",message:"This job form is not enabled yet."},{status:400});
    if (!jobAttachmentsEnabled() && formData.has("attachments")) return NextResponse.json({status:"error",message:"Job attachments are not enabled yet."},{status:400});
    const technicalFields = ["professionalRoles", "welderTypes", "weldingPositions", "inspectionMethods"] as const;
    if (!jobsTechnicalEnabled() && technicalFields.some(key => formData.has(key))) return NextResponse.json({status:"error", message:"Technical job fields are not enabled yet."},{status:400});
    if (!jobsSalaryEnabled() && formData.has("salaryPeriod")) return NextResponse.json({status:"error",message:"Salary periods are not enabled yet."},{status:400});
    const parsed = jobFormSchema.safeParse({
      formVersion:formData.get("formVersion"), displayCompanyName:formData.get("displayCompanyName"), salaryText:formData.get("salaryText"), skillRequirements:formData.get("skillRequirements"), jobProducts:formData.get("jobProducts"), attachments:formData.get("attachments"),
      salaryPeriod: formData.get("salaryPeriod"),
      professionalRoles: formData.get("professionalRoles"), welderTypes: formData.get("welderTypes"), weldingPositions: formData.get("weldingPositions"), inspectionMethods: formData.get("inspectionMethods"),
      expectedStatus:formData.get("expectedStatus"),
      benefits: formData.get("benefits"),
      applicationDeadline: formData.get("applicationDeadline"),
      applicationMode: formData.get("applicationMode") || "weldoo",
      area: formData.get("area"),
      contractType: formData.get("contractType"),
      description: formData.get("description"),
      experienceLevel: formData.get("experienceLevel"),
      externalApplyUrl: formData.get("externalApplyUrl"),
      jobId: formData.get("jobId"),
      location: formData.get("location"),
      materials: formData.get("materials"),
      requiredCertifications: formData.get("requiredCertifications"),
      requirements: formData.get("requirements"),
      responsibilities: formData.get("responsibilities"),
      salaryCurrency: formData.get("salaryCurrency") || "EUR",
      salaryMax: formData.get("salaryMax"),
      salaryMin: formData.get("salaryMin"),
      salaryVisible: formData.has("salaryVisible") ? formData.get("salaryVisible") : "false",
      skills: formData.get("skills"),
      status: formData.get("status") || "draft",
      title: formData.get("title"),
      tools: formData.get("tools"),
      travelRequired: formData.get("travelRequired"),
      weldingProcesses: formData.get("weldingProcesses"),
      workMode: formData.get("workMode"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { errors: getJobFieldErrors(parsed.error), status: "error" },
        { status: 400 },
      );
    }

    const data = parsed.data;
    if (data.attachments) for (const item of data.attachments) {
      if (!item.path.startsWith(`${user.id}/`)) return NextResponse.json({status:"error",message:"Use documents uploaded by your account."},{status:400});
      const {data:stored,error} = await supabase.storage.from(JOB_ATTACHMENT_BUCKET).info(item.path);
      if (error || !stored || stored.size !== item.size || stored.contentType !== item.type) return NextResponse.json({status:"error",message:`Could not verify ${item.name}. Reattach it before saving.`},{status:400});
    }
    const now = new Date().toISOString();
    const payload = {
      ...(jobFeedAnnouncementEnabled() ? {announce_to_feed:true} : {}),
      ...(jobAttachmentsEnabled() && formData.has("attachments") ? {attachments:data.attachments ?? []} : {}),
      ...(jobFormV23Enabled() ? {
        ...(formData.has("displayCompanyName") ? {display_company_name:data.displayCompanyName ?? company.name} : {}),
        ...(formData.has("salaryText") ? {salary_text:data.salaryText ?? null} : {}),
        ...(formData.has("jobProducts") ? {job_products:data.jobProducts ?? []} : {}),
      } : {}),
      ...(jobsSalaryEnabled() && formData.has("salaryPeriod") ? {salary_period:data.salaryPeriod ?? null} : {}),
      ...(jobsTechnicalEnabled() ? {
        ...(formData.has("professionalRoles") ? {professional_roles:data.professionalRoles} : {}),
        ...(formData.has("welderTypes") ? {welder_types:data.welderTypes} : {}),
        ...(formData.has("weldingPositions") ? {welding_positions:data.weldingPositions} : {}),
        ...(formData.has("inspectionMethods") ? {inspection_methods:data.inspectionMethods} : {}),
      } : {}),
      application_deadline: data.applicationDeadline ?? null,
      application_mode: data.applicationMode,
      area: data.area ?? null,
      benefits: data.benefits,
      ...(company.ownerColumn === "training_provider_id" ? {company_id:null,training_provider_id:company.id} : {company_id:company.id}),
      contract_type: data.contractType ?? null,
      description: data.description,
      experience_level: data.experienceLevel ?? null,
      external_apply_url: data.externalApplyUrl ?? null,
      location: data.location ?? null,
      ...(formData.has("materials") ? {materials:data.materials} : {}),
      published_at: data.status === "published" ? now : null,
      required_certifications: data.requiredCertifications,
      requirements: data.requirements ?? null,
      responsibilities: data.responsibilities ?? null,
      salary_currency: data.salaryCurrency,
      salary_max: data.salaryMax ?? null,
      salary_min: data.salaryMin ?? null,
      salary_visible: data.salaryVisible,
      skills: data.skills,
      status: data.status,
      title: data.title || (data.formVersion === "v23" && data.status === "draft" ? "Untitled job" : data.title),
      travel_required: data.travelRequired,
      tools: data.tools,
      ...(formData.has("weldingProcesses") ? {welding_processes:data.weldingProcesses} : {}),
      work_mode: data.workMode ?? null,
      ...(jobFormV23Enabled() && formData.has("skillRequirements") ? {skill_requirements:data.skillRequirements ?? [],...jobRequirementArrays(data.skillRequirements ?? [])} : {}),
    };

    if (data.jobId) {
      const { data: existingJob, error: existingError } = await supabase
        .from("jobs")
        .select("id, published_at, status"+jobVisibilityColumns())
        .eq("id", data.jobId)
        .eq(company.ownerColumn ?? "company_id", company.id)
        .maybeSingle();

      if (existingError) {
        return NextResponse.json(
          { message: "Could not load this job. Please retry.", status: "error" },
          { status: 503 },
        );
      }

      if (!existingJob) {
        return NextResponse.json(
          { message: "Job not found or not owned by your company.", status: "error" },
          { status: 404 },
        );
      }

      const existing = existingJob as { published_at: string | null; status: string;hidden_previous_status?:string|null };
      if(existing.status==="removed")return NextResponse.json({status:"error",message:"Job no longer available."},{status:404});
      if(data.expectedStatus&&data.expectedStatus!==existing.status)return NextResponse.json({status:"error",message:"This job changed. Reload before saving."},{status:409});
      const { data: updatedJob, error: updateError } = await supabase
        .from("jobs")
        .update({
          ...payload,
          ...(jobVisibilityEnabled() && existing.hidden_previous_status ? {status:"archived",hidden_previous_status:data.status} : {}),
          closed_at: null,
          published_at:
            data.status === "published" ? existing.published_at ?? now : null,
        } as never)
        .eq("id", data.jobId)
        .eq(company.ownerColumn ?? "company_id", company.id)
        .eq("status",existing.status)
        .select("id")
        .maybeSingle();

      if (!updateError && !updatedJob) return NextResponse.json({status:"error",message:"This job changed. Reload before saving."},{status:409});
      if (updateError) {
        return NextResponse.json(
          { message: "Could not save this job. Please retry.", status: "error" },
          { status: 503 },
        );
      }

      return NextResponse.json({
        jobId: (updatedJob as unknown as { id: string }).id,
        message: data.status === "published" ? "Job published." : "Job saved as draft.",
        status: "success",
      });
    }

    const requestId=request.headers.get("X-Weldoo-Job-Request");
    if(requestId&&!z.string().uuid().safeParse(requestId).success)return NextResponse.json({status:"error",message:"Invalid job creation request."},{status:400});
    const readCreated=async()=>{const {data,error}=await supabase.from("jobs").select("id").eq("id",requestId!).eq(company.ownerColumn ?? "company_id",company.id).eq("created_by_profile_id",user.id).maybeSingle();if(error)throw Error("Could not confirm the save.");return data as {id:string}|null;};
    if(requestId){const existing=await readCreated();if(existing)return NextResponse.json({status:"success",jobId:existing.id,message:"This creation request was already saved. Review the job before editing."});}
    const { data: insertedJob, error: insertError } = await supabase
      .from("jobs")
      .insert([{...payload,...(requestId?{id:requestId}:{}),created_by_profile_id:user.id}] as never[])
      .select("id")
      .single();

    if(insertError?.code==="23505"&&requestId){const existing=await readCreated();if(existing)return NextResponse.json({status:"success",jobId:existing.id,message:"This creation request was already saved."});return NextResponse.json({status:"error",message:"This creation request is unavailable. Start a new job."},{status:409});}
    if (insertError) {
      return NextResponse.json(
        { message: "Could not create this job. Please retry.", status: "error" },
        { status: 503 },
      );
    }

    return NextResponse.json({
      jobId: (insertedJob as { id: string }).id,
      message: data.status === "published" ? "Job published." : "Job saved as draft.",
      status: "success",
    });
  } catch (error) { return jobActionFailure(error); }
}
