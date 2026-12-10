"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";

import { FeedDialog } from "@/components/feed/feed-dialog";
import { POST_BODY_MAX_LENGTH } from "@/lib/constants/posts";
import { PostImageUploadField } from "@/components/feed/post-image-upload-field";
import { AutoDismissNotice, Button, FormError, Input, Textarea } from "@/components/ui";
import type { PostFieldErrors } from "@/lib/validators/post";

type PostOwnerControlsProps = {
  compact?: boolean;
  defaultValues: {
    body: string;
    imageUrl?: string | null;
    imageUrls?: string[];
    videoPath?: string | null;
    tags: string[];
  };
  postId: string;
};

type SaveState = {
  errors?: PostFieldErrors;
  message?: string;
  status?: "error" | "success";
};

export function PostOwnerControls({ compact = false, defaultValues, postId }: PostOwnerControlsProps) {
  const router = useRouter();
  const pendingRef = useRef(false);
  const uploadPendingRef = useRef(false);
  const [uploadPending, setUploadPending] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  const [updatePending, setUpdatePending] = useState(false);
  const [state, setState] = useState<SaveState>({});

  async function handleUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current || uploadPendingRef.current) return;
    const formData = new FormData(event.currentTarget);
    if (defaultValues.videoPath) formData.set("videoPath", defaultValues.videoPath);
    // The existing image field edits the first photo; keep every other photo.
    const originalImages = defaultValues.imageUrls?.length ? defaultValues.imageUrls : defaultValues.imageUrl ? [defaultValues.imageUrl] : [];
    const firstImage = String(formData.get("imageUrl") ?? "");
    const images = firstImage ? [firstImage, ...originalImages.slice(1)] : originalImages.slice(1);
    formData.set("imageUrl", images[0] ?? "");
    formData.set("imageUrls", JSON.stringify(images));
    pendingRef.current = true;

    setUpdatePending(true);
    setState({});

    try {
      const response = await fetch(`/api/feed/posts/${postId}`, {
        body: formData,
        method: "PATCH",
      });
      const payload = (await response.json()) as SaveState;

      if (!response.ok || payload.status !== "success") {
        setState(payload);
        return;
      }

      setState({
        message: payload.message ?? "Post updated.",
        status: "success",
      });
      setEditing(false);
      router.refresh();
    } catch (error) {
      setState({
        message: error instanceof Error ? error.message : "Could not update post.",
        status: "error",
      });
    } finally {
      pendingRef.current = false;
      setUpdatePending(false);
    }
  }

  async function handleDelete() {
    if (pendingRef.current) return;
    pendingRef.current = true;

    setDeletePending(true);
    setState({});

    try {
      const response = await fetch(`/api/feed/posts/${postId}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as SaveState;

      if (!response.ok || payload.status !== "success") {
        setState(payload);
        return;
      }

      setDeleteModalOpen(false);
      router.refresh();
    } catch (error) {
      setState({
        message: error instanceof Error ? error.message : "Could not delete post.",
        status: "error",
      });
    } finally {
      pendingRef.current = false;
      setDeletePending(false);
    }
  }

  const editFormId = `edit-post-${postId}`;
  const busy = updatePending || uploadPending;
  const menuClass = "flex w-full items-center rounded-lg px-torch-12 py-torch-10 text-left text-size-meta font-medium transition hover:bg-weldoo-bg disabled:opacity-50";

  return (
    <>
      <div className={compact ? "flex flex-col" : "mt-torch-16 flex gap-torch-8 border-t border-weldoo-border-light pt-torch-16"}>
        <button data-premium="post" data-close-action-menu className={menuClass} disabled={deletePending} onClick={() => { setEditing(true); setState({}); }} role={compact ? "menuitem" : undefined} type="button">Edit</button>
        <button data-premium="post" data-close-action-menu className={`${menuClass} text-red-600 hover:bg-red-50`} disabled={deletePending} onClick={() => { setDeleteModalOpen(true); setState({}); }} role={compact ? "menuitem" : undefined} type="button">Delete</button>
      </div>
      <FeedDialog busy={busy} onOpenChange={(open) => { if (!busy) { setEditing(open); setState({}); } }} open={editing} title="Edit post"
        footer={<><Button disabled={busy} onClick={() => setEditing(false)} variant="ghost">Cancel</Button><Button disabled={busy} form={editFormId} type="submit">{uploadPending ? "Uploading…" : updatePending ? "Saving…" : "Save changes"}</Button></>}>
        <form className="space-y-torch-16" id={editFormId} onSubmit={handleUpdate}>
          <FormError>{state.status === "error" ? state.message : null}</FormError>
          <fieldset className="space-y-torch-16" disabled={updatePending}>
            <Textarea defaultValue={defaultValues.body.trim() ? defaultValues.body : ""} error={state.errors?.body} id={`body-${postId}`} label="Post text" maxLength={POST_BODY_MAX_LENGTH} name="body" />
            <Input defaultValue={defaultValues.tags.join(", ")} error={state.errors?.tags} id={`tags-${postId}`} label="Tags" name="tags" />
            <input name="imageUrls" type="hidden" value={JSON.stringify(defaultValues.imageUrls ?? [])} />
            <div className="rounded-weldoo-sm border border-weldoo-border-light p-torch-12">
              <p className="mb-torch-8 text-size-meta font-semibold">First photo</p>
              {!defaultValues.videoPath ? <PostImageUploadField currentUrl={defaultValues.imageUrl} disabled={updatePending} onUploadingChange={(uploading) => { uploadPendingRef.current = uploading; setUploadPending(uploading); }} /> : null}
              {(defaultValues.imageUrls?.length ?? 0) > 1 ? <p className="mt-torch-8 text-xs text-weldoo-muted">The other {defaultValues.imageUrls!.length - 1} photo{defaultValues.imageUrls!.length > 2 ? "s are" : " is"} kept when you replace or remove the first photo.</p> : null}
            </div>
          </fieldset>
        </form>
      </FeedDialog>
      <FeedDialog busy={deletePending} description="The post will be permanently removed. This cannot be undone." onOpenChange={(open) => { if (!deletePending) { setDeleteModalOpen(open); setState({}); } }} open={deleteModalOpen} title="Delete post?"
        footer={<><Button disabled={deletePending} onClick={() => setDeleteModalOpen(false)} variant="ghost">Cancel</Button><Button disabled={deletePending} onClick={handleDelete} variant="danger">{deletePending ? "Deleting…" : "Delete permanently"}</Button></>}>
        <p className="whitespace-pre-line text-sm leading-torch-1-4 text-weldoo-slate [overflow-wrap:anywhere]">{defaultValues.body}</p>
        <FormError className="mt-torch-12">{state.status === "error" ? state.message : null}</FormError>
      </FeedDialog>
      {!compact ? <AutoDismissNotice message={state.status === "success" ? state.message : null} /> : null}
    </>
  );
}
