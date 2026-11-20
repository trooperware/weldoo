import { z } from "zod";

import { POST_BODY_MAX_LENGTH, POST_PHOTO_MAX_COUNT } from "@/lib/constants/posts";
import { getFieldErrors, type AuthFieldErrors } from "@/lib/validators/auth";

import { isPostVideoPath } from "@/lib/feed/video";

const optionalUrl = z.preprocess(
  (value) => (value === null || value === "" ? undefined : value),
  z.url("Enter a valid image URL.").optional(),
);

const optionalUrlList = z.preprocess((value) => {
  if (value === null || value === "") return [];
  if (Array.isArray(value)) return value;

  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value) as unknown;
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return [];
}, z.array(z.url("Enter a valid image URL.")).max(POST_PHOTO_MAX_COUNT, `Select up to ${POST_PHOTO_MAX_COUNT} photos per post.`));

const commaList = z.preprocess((value) => {
  if (typeof value !== "string") return [];
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}, z.array(z.string().min(1).max(48)).max(12));

export const postSchema = z.object({
  body: z
    .string()
    .transform((value) => value.replace(/\r\n?/g, "\n"))
    .pipe(z.string().trim().max(POST_BODY_MAX_LENGTH, `Use ${POST_BODY_MAX_LENGTH} characters or fewer.`)),
  imageUrl: optionalUrl,
  imageUrls: optionalUrlList,
  tags: commaList,
  videoPath: z.preprocess(value => value === null || value === "" ? undefined : value, z.string().refine(isPostVideoPath, "Invalid video path.").optional()),
}).superRefine((post, context) => {
  if (post.videoPath && (post.imageUrl || post.imageUrls.length)) context.addIssue({code:"custom",path:["videoPath"],message:"Choose photos or one video, not both."});
  if (!post.body && !post.imageUrl && post.imageUrls.length === 0 && !post.videoPath) {
    context.addIssue({ code: "custom", path: ["body"], message: "Write something or add a photo or video before publishing." });
  }
});

// Existing posts_body_length requires at least one character. A whitespace-only
// body represents a photo-only post, and presentation omits it after trimming.
export function postBodyForStorage(body: string) { return body.trim() || " "; }

export type PostFieldErrors = AuthFieldErrors;

export function getPostFieldErrors(error: z.ZodError): PostFieldErrors {
  return getFieldErrors(error);
}
