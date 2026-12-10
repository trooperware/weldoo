import {premiumResponse} from "@/lib/plans/freemium";
import { feedVideoEnabled } from "@/lib/feed/video";
import { validateOwnedPostVideo } from "@/lib/feed/video-storage";
import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPostFieldErrors, postSchema, postBodyForStorage } from "@/lib/validators/post";

export async function POST(request: Request) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const formData = await request.formData();
    const parsed = postSchema.safeParse({
      body: formData.get("body"),
      imageUrl: formData.get("imageUrl"),
      imageUrls: formData.get("imageUrls"),
      tags: formData.get("tags"),
      videoPath: formData.get("videoPath"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          errors: getPostFieldErrors(parsed.error),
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
        { message: "You must be signed in to publish posts.", status: "error" },
        { status: 401 },
      );
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, onboarding_completed, status")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      return NextResponse.json(
        { message: `Could not load profile: ${profileError.message}`, status: "error" },
        { status: 400 },
      );
    }

    const currentProfile = profile as {
      onboarding_completed: boolean;
      status: string;
    } | null;

    if (!currentProfile?.onboarding_completed || currentProfile.status !== "active") {
      return NextResponse.json(
        { message: "Complete onboarding before publishing posts.", status: "error" },
        { status: 403 },
      );
    }

    const data = parsed.data;
    if (data.videoPath) {
      if (!feedVideoEnabled()) return NextResponse.json({ status: "error", message: "Video publishing is not available yet. Your draft is still here." }, { status: 503 });
      try { await validateOwnedPostVideo(supabase, user.id, data.videoPath); }
      catch (error) { return NextResponse.json({status:"error",message:error instanceof Error ? error.message : "Could not verify video."},{status:400}); }
    }
    const videoId = data.videoPath?.split("/")[1].split(".")[0];
    const imageUrls = data.imageUrl && data.imageUrls[0] !== data.imageUrl
      ? [data.imageUrl]
      : data.imageUrls.length > 0
      ? data.imageUrls
      : data.imageUrl
        ? [data.imageUrl]
        : [];
    const { error: insertError } = await supabase.from("posts").insert([
      {
        ...(videoId ? {id:videoId, video_path:data.videoPath} : {}),
        author_profile_id: user.id,
        body: postBodyForStorage(data.body),
        image_url: imageUrls[0] ?? null,
        image_urls: imageUrls,
        status: "published",
        tags: data.tags,
      },
    ] as never[]);

    if (insertError?.code === "23505" && videoId) {
      const {data: existing, error: readError} = await supabase.from("posts").select("id,author_profile_id,video_path,status").eq("id",videoId).maybeSingle();
      const saved = existing as {author_profile_id:string; video_path:string; status:string} | null;
      if (!readError && saved?.author_profile_id === user.id && saved.video_path === data.videoPath && saved.status === "published") return NextResponse.json({status:"success",message:"Post published."});
    }
    if (insertError) {
      return NextResponse.json(
        { message: `Could not publish post: ${insertError.message}`, status: "error" },
        { status: 400 },
      );
    }

    return NextResponse.json({
      message: "Post published.",
      status: "success",
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Could not publish post.",
        status: "error",
      },
      { status: 500 },
    );
  }
}
