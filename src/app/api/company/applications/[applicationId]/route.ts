import { z } from "zod";
import { requireJobCompany, jobActionFailure } from "@/lib/jobs/access";
import { NextResponse } from "next/server";

import type { Enums } from "@/types/database";

type RouteContext = {
  params: Promise<{
    applicationId: string;
  }>;
};

const statuses = ["viewed", "contacted", "rejected"] as const;

function isStatus(value: unknown): value is (typeof statuses)[number] {
  return typeof value === "string" && statuses.includes(value as (typeof statuses)[number]);
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { applicationId } = await context.params;
    if(!z.string().uuid().safeParse(applicationId).success)return NextResponse.json({status:"error",message:"Invalid application."},{status:400});
    const body = (await request.json().catch(()=>null)) as { status?: unknown }|null;

    if (!body || Object.keys(body).some(k=>k!=="status") || !isStatus(body.status)) {
      return NextResponse.json(
        { message: "Unsupported application status.", status: "error" },
        { status: 400 },
      );
    }

    const {supabase,company}=await requireJobCompany(request);
    const { data: application, error: readError } = await supabase
      .from("job_applications")
      .select(`id, jobs!inner(${company.ownerColumn ?? "company_id"})`)
      .eq("id", applicationId)
      .eq(`jobs.${company.ownerColumn ?? "company_id"}`, company.id)
      .maybeSingle();

    if (readError) {
      return NextResponse.json(
        { message: `Could not load application: ${readError.message}`, status: "error" },
        { status: 400 },
      );
    }

    if (!application) {
      return NextResponse.json(
        { message: "Application not found for your company.", status: "error" },
        { status: 404 },
      );
    }

    const nextStatus: Enums<"application_status"> = body.status;
    const { error } = await supabase
      .from("job_applications")
      .update({
        status: nextStatus,
        viewed_at: nextStatus === "viewed" ? new Date().toISOString() : undefined,
      } as never)
      .eq("id", applicationId);

    if (error) {
      return NextResponse.json(
        { message: `Could not update application: ${error.message}`, status: "error" },
        { status: 400 },
      );
    }

    return NextResponse.json({
      message: "Application status updated.",
      status: "success",
    });
  } catch (error) { return jobActionFailure(error); }
}
