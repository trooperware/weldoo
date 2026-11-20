import { isSameOrigin } from "@/lib/request-origin";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { organisationSectionSchema, organisationSectionsEnabled } from "@/lib/profile/organisation-sections";
export async function POST(request: Request) {
 const fail = (message:string,status:number) => NextResponse.json({status:"error",message},{status,headers:{"Cache-Control":"no-store"}});
 if (!organisationSectionsEnabled()) return fail("Organisation editing is not available yet.",409);
 if (!isSameOrigin(request)) return fail("Invalid origin.",403);
 try {
  const parsed = organisationSectionSchema.safeParse(await request.json());
  if (!parsed.success) return fail("Review the fields and enter a valid organisation name and website.",400);
  const supabase = await createSupabaseServerClient();
  const {data:{user}} = await supabase.auth.getUser();
  if (!user) return fail("Sign in to edit your organisation.",401);
  const {error} = await supabase.rpc("save_organisation_section_v23" as never, parsed.data as never);
  if (error) return fail("Could not save this section. Your changes have not been saved.",400);
  return NextResponse.json({status:"success"},{headers:{"Cache-Control":"no-store"}});
 } catch { return fail("Saving could not be confirmed. Reopen your profile before trying again.",503); }
}
