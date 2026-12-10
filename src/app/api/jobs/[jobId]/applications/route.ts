import {premiumResponse} from "@/lib/plans/freemium";
import { jobDeadlinePassed } from "@/lib/jobs/deadlines";
import { requireJobMember, jobActionFailure } from "@/lib/jobs/access";
import { z } from "zod";
import { NextResponse } from "next/server";

import { publishNotificationEvent } from "@/lib/notifications/events";
import {
  getJobApplicationFieldErrors,
  jobApplicationSchema,
} from "@/lib/validators/job-application";

type RouteContext = {
  params: Promise<{
    jobId: string;
  }>;
};

export async function POST(request: Request, context: RouteContext) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const {supabase,user}=await requireJobMember(request,"professional");
    const { jobId } = await context.params;
    const formData = await request.formData();
    for(const key of formData.keys())if(!["message","externalCvUrl"].includes(key)||formData.getAll(key).length!==1||typeof formData.get(key)!=="string")return NextResponse.json({status:"error",message:"The form contains unsupported or repeated fields."},{status:400});
    const parsed = jobApplicationSchema.safeParse({
      externalCvUrl: formData.get("externalCvUrl") || "",
      message: formData.get("message"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        { errors: getJobApplicationFieldErrors(parsed.error), status: "error" },
        { status: 400 },
      );
    }

    if(!z.string().uuid().safeParse(jobId).success)return NextResponse.json({status:"error",message:"Invalid job."},{status:400});
    const { data: job, error: jobError } = await supabase
      .from("jobs")
      .select("id, application_mode, application_deadline, created_by_profile_id, title")
      .eq("id", jobId)
      .eq("status", "published")
      .maybeSingle();

    if (jobError) {
      return NextResponse.json(
        { message: `Could not load job: ${jobError.message}`, status: "error" },
        { status: 400 },
      );
    }

    if (!job) {
      return NextResponse.json(
        { message: "This job is not available for applications.", status: "error" },
        { status: 404 },
      );
    }

    if ((job as { application_mode?: string }).application_mode === "external") {
      return NextResponse.json(
        { message: "This job uses an external application flow.", status: "error" },
        { status: 400 },
      );
    }

    if (jobDeadlinePassed((job as {application_deadline?:string}).application_deadline)) return NextResponse.json({status:"error",message:"The application deadline has passed."},{status:409});
    const data = parsed.data;
    const { data: application, error } = await supabase
      .from("job_applications")
      .insert([
        {
          applicant_profile_id: user.id,
          external_cv_url: data.externalCvUrl || null,
          job_id: jobId,
          message: data.message,
        },
      ] as never[])
      .select("id, status")
      .single();

    if (error) {
      const duplicate =
        error.code === "23505" || error.message.toLowerCase().includes("duplicate");

      return NextResponse.json(
        {
          message: duplicate
            ? "You have already applied to this job."
            : `Could not submit application: ${error.message}`,
          status: "error",
        },
        { status: duplicate ? 409 : 400 },
      );
    }

    const jobRow = job as {
      created_by_profile_id?: string;
      title?: string | null;
    } | null;
    if (jobRow?.created_by_profile_id) {
      await publishNotificationEvent({
        actorProfileId: user.id,
        recipientProfileId: jobRow.created_by_profile_id,
        subject: jobRow.title,
        targetPath: "/company/applications",
        type: "job_application",
      }).catch(()=>undefined);
    }

    return NextResponse.json({
      applicationId: (application as { id: string }).id,
      message: "Application submitted.",
      status: "success",
    });
  } catch (error) { return jobActionFailure(error); }
}
