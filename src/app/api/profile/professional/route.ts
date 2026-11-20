import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { legacySkillArrays, professionalSkillsEnabled } from "@/lib/profile/skills";
import type { Database } from "@/types/database";
import {
  getProfessionalProfileFieldErrors,
  professionalProfileSchema,
} from "@/lib/validators/professional-profile";

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const parsed = professionalProfileSchema.safeParse({
      availability: formData.get("availability"),
      avatarUrl: formData.get("avatarUrl"),
      bio: formData.get("bio"),
      certifications: formData.get("certifications"),
      coverUrl: formData.get("coverUrl"),
      displayName: formData.get("displayName"),
      headline: formData.get("headline"),
      location: formData.get("location"),
      materials: formData.get("materials"),
      positions: formData.get("positions"),
      professionalRoles: formData.get("professionalRoles"),
      skillDeclarations: formData.get("skillDeclarations"),
      travelAvailability: formData.get("travelAvailability"),
      websiteUrl: formData.get("websiteUrl"),
      weldingProcesses: formData.get("weldingProcesses"),
      workPreferences: formData.get("workPreferences"),
      yearsExperience: formData.get("yearsExperience"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          errors: getProfessionalProfileFieldErrors(parsed.error),
          status: "error",
        },
        { status: 400 },
      );
    }

    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { message: "You must be signed in to edit your profile.", status: "error" },
        { status: 401 },
      );
    }

    const { data: profile, error: profileReadError } = await supabase
      .from("profiles")
      .select("id, profile_type")
      .eq("id", user.id)
      .maybeSingle();

    if (profileReadError) {
      return NextResponse.json(
        { message: `Could not load profile: ${profileReadError.message}`, status: "error" },
        { status: 400 },
      );
    }

    if (!profile || (profile as { profile_type?: string }).profile_type !== "professional") {
      return NextResponse.json(
        { message: "Only professional profiles can be edited here.", status: "error" },
        { status: 403 },
      );
    }

    const data = parsed.data;
    const structured = data.professionalRoles !== undefined || data.skillDeclarations !== undefined;
    if (structured && !professionalSkillsEnabled()) {
      return NextResponse.json({ message: "Role and skill editing is not available yet. Your changes have not been saved.", status: "error" }, { status: 409 });
    }
    if (structured && (data.professionalRoles === undefined || data.skillDeclarations === undefined)) {
      return NextResponse.json({ message: "Submit roles and skills together.", status: "error" }, { status: 400 });
    }
    if (professionalSkillsEnabled() && !structured) {
      return NextResponse.json({ message: "The profile editor has changed. Reload it before saving; your changes have not been saved.", status: "error" }, { status: 409 });
    }
    if (professionalSkillsEnabled()) {
      const lists = data.skillDeclarations ? legacySkillArrays(data.skillDeclarations) : data;
      const args: Database["public"]["Functions"]["save_professional_profile_v21"]["Args"] = {
        base_data: { avatar_url: data.avatarUrl ?? null, bio: data.bio ?? null, cover_url: data.coverUrl ?? null, display_name: data.displayName, headline: data.headline ?? null, location: data.location ?? null, website_url: data.websiteUrl ?? null },
        professional_data: { availability: data.availability, certifications: data.certifications, materials: lists.materials, positions: lists.positions, welding_processes: lists.weldingProcesses, travel_availability: data.travelAvailability, work_preferences: data.workPreferences, years_experience: data.yearsExperience ?? null,
          ...(structured ? { professional_roles: data.professionalRoles, skill_declarations: data.skillDeclarations } : {}),
        },
      };
      const { error } = await supabase.rpc("save_professional_profile_v21" as never, args as never);
      if (error) return NextResponse.json({ message: "Could not save profile. Your changes have not been saved; please retry.", status: "error" }, { status: 400 });
      return NextResponse.json({ message: "Profile saved.", publicProfileUrl: `/professionals/${user.id}`, status: "success" });
    }
    const { error: profileUpdateError } = await supabase
      .from("profiles")
      .update({
        avatar_url: data.avatarUrl ?? null,
        bio: data.bio ?? null,
        cover_url: data.coverUrl ?? null,
        display_name: data.displayName,
        headline: data.headline ?? null,
        location: data.location ?? null,
        website_url: data.websiteUrl ?? null,
      } as never)
      .eq("id", user.id);

    if (profileUpdateError) {
      return NextResponse.json(
        {
          message: `Could not update base profile: ${profileUpdateError.message}`,
          status: "error",
        },
        { status: 400 },
      );
    }

    const { error: professionalUpdateError } = await supabase
      .from("professional_profiles")
      .upsert([
        {
          availability: data.availability,
          certifications: data.certifications,
          materials: data.materials,
          positions: data.positions,
          profile_id: user.id,
          travel_availability: data.travelAvailability,
          welding_processes: data.weldingProcesses,
          work_preferences: data.workPreferences,
          years_experience: data.yearsExperience ?? null,
        },
      ] as never[]);

    if (professionalUpdateError) {
      return NextResponse.json(
        {
          message: `Could not update professional profile: ${professionalUpdateError.message}`,
          status: "error",
        },
        { status: 400 },
      );
    }

    return NextResponse.json({
      message: "Profile saved.",
      publicProfileUrl: `/professionals/${user.id}`,
      status: "success",
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Could not save profile.",
        status: "error",
      },
      { status: 500 },
    );
  }
}
