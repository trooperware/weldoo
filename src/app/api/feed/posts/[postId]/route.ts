import {premiumResponse} from "@/lib/plans/freemium";
import { feedVideoEnabled, feedVideoColumns, POST_VIDEO_BUCKET } from "@/lib/feed/video";
import { validateOwnedPostVideo } from "@/lib/feed/video-storage";
import { NextResponse } from "next/server";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPostFieldErrors, postSchema, postBodyForStorage } from "@/lib/validators/post";

type PostRouteContext = {
  params: Promise<{
    postId: string;
  }>;
};

async function requirePostOwner(postId: string) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      error: NextResponse.json(
        { message: "You must be signed in to manage posts.", status: "error" },
        { status: 401 },
      ),
      supabase,
      user: null,
    };
  }

  const { data: post, error: postError } = await supabase
    .from("posts")
    .select(feedVideoColumns("id, author_profile_id"))
    .eq("id", postId)
    .maybeSingle();

  if (postError) {
    return {
      error: NextResponse.json(
        { message: `Could not load post: ${postError.message}`, status: "error" },
        { status: 400 },
      ),
      supabase,
      user,
    };
  }

  if (!post) {
    return {
      error: NextResponse.json({ message: "Post not found.", status: "error" }, { status: 404 }),
      supabase,
      user,
    };
  }

  if ((post as { author_profile_id: string }).author_profile_id !== user.id) {
    return {
      error: NextResponse.json(
        { message: "You can only manage your own posts.", status: "error" },
        { status: 403 },
      ),
      supabase,
      user,
    };
  }

  return { error: null, supabase, user, videoPath: (post as {video_path?:string|null}).video_path };
}

export async function PATCH(request: Request, context: PostRouteContext) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const { postId } = await context.params;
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

    const ownerCheck = await requirePostOwner(postId);

    if (ownerCheck.error) {
      return ownerCheck.error;
    }

    const data = parsed.data;
    if (data.videoPath) {
      if (!feedVideoEnabled()) return NextResponse.json({status:"error",message:"Video publishing is not available yet."},{status:503});
      try { await validateOwnedPostVideo(ownerCheck.supabase,ownerCheck.user.id,data.videoPath); }
      catch(error) {return NextResponse.json({status:"error",message:error instanceof Error ? error.message : "Could not verify video."},{status:400});}
    }
    const imageUrls = data.imageUrl && data.imageUrls[0] !== data.imageUrl
      ? [data.imageUrl]
      : data.imageUrls.length > 0
      ? data.imageUrls
      : data.imageUrl
        ? [data.imageUrl]
        : [];
    const { error: updateError } = await ownerCheck.supabase
      .from("posts")
      .update({
        ...(feedVideoEnabled() ? {video_path:data.videoPath ?? null} : {}),
        body: postBodyForStorage(data.body),
        image_url: imageUrls[0] ?? null,
        image_urls: imageUrls,
        tags: data.tags,
      } as never)
      .eq("id", postId)
      .eq("author_profile_id", ownerCheck.user.id);

    if (updateError) {
      return NextResponse.json(
        { message: `Could not update post: ${updateError.message}`, status: "error" },
        { status: 400 },
      );
    }

    return NextResponse.json({
      message: "Post updated.",
      status: "success",
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Could not update post.",
        status: "error",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: PostRouteContext) {
  const denied=await premiumResponse(); if(denied)return denied;
  try {
    const { postId } = await context.params;
    const ownerCheck = await requirePostOwner(postId);

    if (ownerCheck.error) {
      return ownerCheck.error;
    }

    const { error: deleteError } = await ownerCheck.supabase
      .from("posts")
      .delete()
      .eq("id", postId)
      .eq("author_profile_id", ownerCheck.user.id);

    if (deleteError) {
      return NextResponse.json(
        { message: `Could not delete post: ${deleteError.message}`, status: "error" },
        { status: 400 },
      );
    }

    if (ownerCheck.videoPath) {
      const {error: cleanupError} = await ownerCheck.supabase.storage.from(POST_VIDEO_BUCKET).remove([ownerCheck.videoPath]);
      if(cleanupError) console.error("Post video cleanup failed after deletion.");
    }
    return NextResponse.json({
      message: "Post deleted.",
      status: "success",
    });
  } catch (error) {
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Could not delete post.",
        status: "error",
      },
      { status: 500 },
    );
  }
}
