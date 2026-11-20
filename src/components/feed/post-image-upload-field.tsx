"use client";
import { preparePostPhoto } from "@/lib/images/prepare-upload";
import { PUBLIC_IMAGE_CACHE_SECONDS } from "@/lib/response-cache";

import { useId, useRef, useState, type ChangeEvent } from "react";

import { Button } from "@/components/ui";
import { FeedDialog } from "@/components/feed/feed-dialog";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type PostImageUploadFieldProps = {
  disabled?: boolean;
  onUploadingChange?: (uploading: boolean) => void;
  currentUrl?: string | null;
  variant?: "composer" | "editor";
};

function getFileExtension(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension && ["jpg", "jpeg", "png", "webp"].includes(extension)) {
    return extension;
  }

  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

export function PostImageUploadField({
  currentUrl,
  disabled = false,
  onUploadingChange,
  variant = "editor",
}: PostImageUploadFieldProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "success" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [removeModalOpen, setRemoveModalOpen] = useState(false);
  const [url, setUrl] = useState(currentUrl ?? "");

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file || disabled || status === "uploading") return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setStatus("error");
      setMessage("Use a JPG, PNG, or WebP image.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setStatus("error");
      setMessage("Use an image of 5 MB or less.");
      return;
    }

    onUploadingChange?.(true);
    setStatus("uploading");
    setMessage("Uploading image...");

    try {
      const supabase = createSupabaseBrowserClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setStatus("error");
        setMessage("Sign in again before uploading images.");
        return;
      }

      const preparedPhoto = await preparePostPhoto(file);
      const path = `${user.id}/post-${Date.now()}.${getFileExtension(preparedPhoto)}`;
      const { error: uploadError } = await supabase.storage
        .from("post-images")
        .upload(path, preparedPhoto, {
          cacheControl: PUBLIC_IMAGE_CACHE_SECONDS,
          upsert: true,
        });

      if (uploadError) {
        setStatus("error");
        setMessage(uploadError.message);
        return;
      }

      const { data } = supabase.storage.from("post-images").getPublicUrl(path);
      setUrl(data.publicUrl);
      setStatus("success");
      setMessage("Image uploaded. Publish or save the post to apply it.");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not upload image.");
    } finally {
      onUploadingChange?.(false);
    }
  }

  function handleRemoveImage() {
    setUrl("");
    setStatus("success");
    setMessage("Image removed. Save the post to apply it.");
    setRemoveModalOpen(false);
  }

  const isComposer = variant === "composer";
  const actionClassName = isComposer
    ? "inline-flex flex-1 cursor-pointer items-center justify-center gap-torch-6 rounded-torch-input px-torch-20 py-torch-8 text-size-meta font-medium tracking-[-0.01em] text-weldoo-ink transition hover:bg-weldoo-bg-strong hover:text-weldoo-indigo"
    : "inline-flex cursor-pointer items-center gap-torch-6 rounded-weldoo-sm px-torch-12 py-torch-6 text-size-meta font-medium tracking-[-0.01em] text-weldoo-muted transition hover:bg-weldoo-bg-strong hover:text-weldoo-indigo";
  const iconClassName = isComposer ? "h-[18px] w-[18px]" : "h-4 w-4";

  return (
    <div
      className={
        isComposer
          ? "flex w-full flex-wrap items-center justify-center gap-0"
          : "flex flex-wrap items-center gap-torch-4"
      }
    >
      <input name="imageUrl" type="hidden" value={url} />
      <input
        accept="image/jpeg,image/png,image/webp"
        hidden
        disabled={disabled || status === "uploading"}
        id={inputId}
        ref={inputRef}
        onChange={handleFileChange}
        type="file"
      />
      <button
        type="button"
        disabled={disabled || status === "uploading"}
        onClick={() => inputRef.current?.click()}
        className={actionClassName}
      >
        <svg aria-hidden="true" className={iconClassName} fill="none" viewBox="0 0 24 24">
          <path d="M4 5H20V19H4V5ZM8.5 10A1.5 1.5 0 1 0 8.5 7A1.5 1.5 0 0 0 8.5 10ZM20 15L16 11L6 19" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
        Photo
      </button>
      {url ? (
        <>
          <span className="text-xs font-semibold text-weldoo-indigo">Image ready</span>
          <button
            className="inline-flex items-center gap-torch-6 rounded-weldoo-sm px-torch-12 py-torch-6 text-size-meta font-medium tracking-[-0.01em] text-red-600 transition hover:bg-red-50"
            disabled={disabled || status === "uploading"}
            onClick={() => setRemoveModalOpen(true)}
            type="button"
          >
            Remove photo
          </button>
          <FeedDialog
            description="The photo will be removed from this post when you save your changes."
            footer={
              <>
                <Button onClick={() => setRemoveModalOpen(false)} variant="ghost">
                  Cancel
                </Button>
                <Button onClick={handleRemoveImage} variant="danger">
                  Remove photo
                </Button>
              </>
            }
            onOpenChange={setRemoveModalOpen}
            open={removeModalOpen}
            title="Remove photo?"
          >
            <p className="text-sm leading-torch-1-4 text-weldoo-muted">
              Are you sure you want to remove this photo from the post?
            </p>
          </FeedDialog>
        </>
      ) : null}
      {message ? (
        <p
          className={
            status === "error"
              ? "text-xs font-semibold text-red-600"
              : "text-xs font-semibold text-weldoo-muted"
          }
          role={status === "error" ? "alert" : "status"}
        >
          {message}
        </p>
      ) : null}
    </div>
  );
}
