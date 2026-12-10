"use client";
import { preparePostPhoto } from "@/lib/images/prepare-upload";
import { POST_VIDEO_BUCKET, POST_VIDEO_TYPES } from "@/lib/feed/video";
import { PUBLIC_IMAGE_CACHE_SECONDS } from "@/lib/response-cache";

import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { createPortal, flushSync } from "react-dom";

import styles from "./post-composer.module.css";

import { AutoDismissNotice, Avatar, FormError } from "@/components/ui";
import { POST_BODY_MAX_LENGTH, POST_PHOTO_MAX_COUNT } from "@/lib/constants/posts";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { PostFieldErrors } from "@/lib/validators/post";

type SaveState = {
  errors?: PostFieldErrors;
  message?: string;
  status?: "error" | "success";
};

type PostComposerProps = {
  avatarUrl?: string | null;
  displayName: string;
  initial: string;
  videoPublishingEnabled?: boolean;
};

type ComposerMode = "photo" | "text" | "video";
type PhotoStep = "compose" | "select";
type VideoStep = "compose" | "select";

type SelectedVideo = {
  file: File;
  objectUrl: string;
};

type SelectedPhoto = {
  file: File;
  id: string;
  previewUrl: string;
};

type ComposerAvatarProps = {
  avatarUrl?: string | null;
  initial: string;
};

function ComposerAvatar({ avatarUrl, initial }: ComposerAvatarProps) {
  return (
    <Avatar
      className="h-10 w-10 text-sm shadow-torch-md"
      initials={initial}
      src={avatarUrl}
    />
  );
}

function ComposerActionButton({
  children,
  icon,
  onClick,
}: {
  children: ReactNode;
  icon: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className="inline-flex flex-1 items-center justify-center gap-torch-6 rounded-torch-input px-torch-20 py-torch-8 text-size-meta font-medium tracking-[-0.01em] text-weldoo-ink transition hover:bg-weldoo-bg-strong hover:text-weldoo-indigo"
      data-premium="post" onClick={onClick}
      type="button"
    >
      {icon}
      {children}
    </button>
  );
}

function PhotoIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <path d="M4 5H20V19H4V5ZM8.5 10A1.5 1.5 0 1 0 8.5 7A1.5 1.5 0 0 0 8.5 10ZM20 15L16 11L6 19" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
      <path d="M23 7L16 12L23 17V7ZM1 5H16V19H1V5Z" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function getFileExtension(file: File) {
  const extension = file.name.split(".").pop()?.toLowerCase();

  if (extension && ["jpg", "jpeg", "png", "webp"].includes(extension)) {
    return extension;
  }

  if (file.type === "image/png") return "png";
  if (file.type === "image/webp") return "webp";
  return "jpg";
}

function formatMegabytes(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

async function uploadSelectedPhoto(file: File) {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error("Sign in again before uploading images.");
  }

  const preparedPhoto = await preparePostPhoto(file);
      const path = `${user.id}/post-${Date.now()}-${crypto.randomUUID()}.${getFileExtension(preparedPhoto)}`;
  const { error: uploadError } = await supabase.storage
    .from("post-images")
    .upload(path, preparedPhoto, {
      cacheControl: PUBLIC_IMAGE_CACHE_SECONDS,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  return supabase.storage.from("post-images").getPublicUrl(path).data.publicUrl;
}

export function PostComposer({ avatarUrl, displayName, initial, videoPublishingEnabled = false }: PostComposerProps) {
  const router = useRouter();
  const titleId = useId();
  const counterId = useId();
  const bodyErrorId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const pendingRef = useRef(false);
  const previewUrlsRef = useRef(new Set<string>());
  const uploadedVideosRef = useRef(new Map<string, string>());
  const uploadedPhotosRef = useRef(new Map<string, string>());
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [body, setBody] = useState("");
  const [mode, setMode] = useState<ComposerMode>("text");
  const [photoStep, setPhotoStep] = useState<PhotoStep>("select");
  const [videoStep, setVideoStep] = useState<VideoStep>("select");
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhoto[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<SelectedVideo | null>(null);
  const [playableVideoUrl, setPlayableVideoUrl] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<SaveState>({});

  useEffect(() => {
    if (!selectedVideo) return;
    const probe = document.createElement("video");
    let active = true;
    const fail = () => {
      if (!active) return;
      setPlayableVideoUrl(null);
      setState({ status: "error", message: "This browser cannot preview this video. Choose an MP4 (H.264) or WebM video." });
    };
    const timer = window.setTimeout(fail, 10000);
    probe.preload = "auto";
    probe.onloadeddata = () => {
      if (!active) return;
      window.clearTimeout(timer);
      setPlayableVideoUrl(selectedVideo.objectUrl);
      setState({});
    };
    probe.onerror = () => { window.clearTimeout(timer); fail(); };
    probe.src = selectedVideo.objectUrl;
    probe.load();
    return () => {
      active = false;
      window.clearTimeout(timer);
      probe.onloadeddata = null;
      probe.onerror = null;
      probe.removeAttribute("src");
      probe.load();
    };
  }, [selectedVideo]);

  useEffect(() => () => {
    const unused = [...uploadedVideosRef.current.values()];
    if (unused.length) void createSupabaseBrowserClient().storage.from(POST_VIDEO_BUCKET).remove(unused).catch(() => {});
  }, []);

  const characterCount = body.length;
  const selectedPhotoPreviews = selectedPhotos.map((photo) => photo.previewUrl);
  const canSubmit =
    (body.trim().length > 0 || (mode === "photo" && selectedPhotos.length > 0) || (mode === "video" && !!playableVideoUrl)) &&
    (mode !== "photo" || selectedPhotos.length > 0) &&
    (mode !== "video" || (videoPublishingEnabled && !!playableVideoUrl)) &&
    characterCount <= POST_BODY_MAX_LENGTH &&
    !pending;

  useLayoutEffect(() => {
    if (!open) return;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      triggerRef.current?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      if (mode === "text" || photoStep === "compose" || videoStep === "compose") {
        textareaRef.current?.focus();
      } else {
        dialogRef.current?.querySelector<HTMLButtonElement>("[data-media-picker]")?.focus();
      }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [mode, open, photoStep, videoStep]);

  useEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    function syncViewport() {
      const dialog = dialogRef.current;
      dialog?.style.setProperty("--composer-height", `${viewport?.height ?? window.innerHeight}px`);
      dialog?.style.setProperty("--composer-top", `${viewport?.offsetTop ?? 0}px`);
    }
    syncViewport();
    viewport?.addEventListener("resize", syncViewport);
    viewport?.addEventListener("scroll", syncViewport);
    window.addEventListener("resize", syncViewport);
    return () => {
      viewport?.removeEventListener("resize", syncViewport);
      viewport?.removeEventListener("scroll", syncViewport);
      window.removeEventListener("resize", syncViewport);
    };
  }, [open]);

  useEffect(() => {
    const urls = previewUrlsRef.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function createPreviewUrl(file: File) {
    const url = URL.createObjectURL(file);
    previewUrlsRef.current.add(url);
    return url;
  }

  function revokePreviewUrl(url: string) {
    URL.revokeObjectURL(url);
    previewUrlsRef.current.delete(url);
  }

  function handleModalKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      'button:not(:disabled), textarea:not(:disabled), video[controls]',
    )).filter((element) => element.getClientRects().length > 0);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (!first) { event.preventDefault(); return; }
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openComposer(nextMode: ComposerMode = "text") {
    triggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    flushSync(() => {
      setMode(nextMode);
      setPhotoStep("select");
      setVideoStep("select");
      clearSelectedPhotos();
      clearSelectedVideo();
      setBody("");
      setOpen(true);
      setState({});
    });
    if (nextMode === "text") textareaRef.current?.focus();
  }

  function changeComposerMedia(nextMode: "photo" | "video") {
    if (pendingRef.current) return;
    setMode(nextMode);
    setPhotoStep("select");
    setVideoStep("select");
    setState({});
    // Inputs stay mounted so the picker opens within the original tap.
    (nextMode === "photo" ? photoInputRef : videoInputRef).current?.click();
  }

  function closeComposer() {
    if (!pendingRef.current) {
      setOpen(false);
      if (mode === "photo") {
        clearSelectedPhotos();
      }
      if (mode === "video") {
        clearSelectedVideo();
      }
    }
  }

  function handleOverlayMouseDown(event: MouseEvent<HTMLDialogElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.target === event.currentTarget &&
      (event.clientX < bounds.left || event.clientX > bounds.right ||
       event.clientY < bounds.top || event.clientY > bounds.bottom)) {
      event.preventDefault();
      closeComposer();
    }
  }

  function clearSelectedPhotos() {
    selectedPhotos.forEach((photo) => revokePreviewUrl(photo.previewUrl));
    uploadedPhotosRef.current.clear();
    setSelectedPhotos([]);

    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  }

  function setSelectedPhotoFiles(fileList?: FileList | File[]) {
    const files = Array.from(fileList ?? []);
    if (files.length === 0 || pendingRef.current) return;
    if (files.length > POST_PHOTO_MAX_COUNT) {
      setState({ message: `Select up to ${POST_PHOTO_MAX_COUNT} photos per post.`, status: "error" });
      return;
    }

    const validFiles: File[] = [];

    for (const file of files) {
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        setState({ message: "Use JPG, PNG, or WebP images.", status: "error" });
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setState({ message: "Use images of 5 MB or less.", status: "error" });
        return;
      }

      validFiles.push(file);
    }

    setState({});
    selectedPhotos.forEach((photo) => revokePreviewUrl(photo.previewUrl));
    uploadedPhotosRef.current.clear();
    setSelectedPhotos(
      validFiles.map((file, index) => ({
        file,
        id: `${file.name}-${file.lastModified}-${index}`,
        previewUrl: createPreviewUrl(file),
      })),
    );
  }

  function removeSelectedPhoto(photoId: string) {
    uploadedPhotosRef.current.delete(photoId);
    const photo = selectedPhotos.find((item) => item.id === photoId);
    if (photo) revokePreviewUrl(photo.previewUrl);
    const nextPhotos = selectedPhotos.filter((item) => item.id !== photoId);
    setSelectedPhotos(nextPhotos);
  }

  function handlePhotoSelected(event: ChangeEvent<HTMLInputElement>) {
    setSelectedPhotoFiles(event.target.files ?? undefined);
    event.target.value = "";
  }

  function handlePhotoDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setSelectedPhotoFiles(event.dataTransfer.files);
  }

  function clearSelectedVideo() {
    if (selectedVideo) {
      revokePreviewUrl(selectedVideo.objectUrl);
      const unusedPath = uploadedVideosRef.current.get(selectedVideo.objectUrl);
      if (unusedPath) {
        uploadedVideosRef.current.delete(selectedVideo.objectUrl);
        // RLS refuses removal if a publish succeeded but its response was lost.
        void createSupabaseBrowserClient().storage.from(POST_VIDEO_BUCKET).remove([unusedPath]).catch(() => {});
      }
    }
    setSelectedVideo(null);

    if (videoInputRef.current) {
      videoInputRef.current.value = "";
    }
  }

  function setSelectedVideoFile(file?: File) {
    if (!file) return;

    const validVideoTypes = [
      "video/mp4",
      "video/quicktime",
      "video/x-msvideo",
      "video/webm",
      "video/ogg",
      "video/mpeg",
    ];
    const hasValidType = validVideoTypes.includes(file.type);
    const hasValidExtension = /\.(mp4|mov|avi|webm|ogv|mpeg|mpg)$/i.test(file.name);

    if (!hasValidType && !hasValidExtension) {
      setState({ message: "Use an MP4, MOV, AVI, WebM, OGV, or MPEG video.", status: "error" });
      return;
    }

    if (!file.size || file.size > 10 * 1024 * 1024) {
      setState({ message: "Use a video smaller than 10 MB.", status: "error" });
      return;
    }

    const objectUrl = createPreviewUrl(file);
    setPlayableVideoUrl(null);
    setState({});
    clearSelectedVideo();
    setSelectedVideo({ file, objectUrl });
  }

  function handleVideoSelected(event: ChangeEvent<HTMLInputElement>) {
    setSelectedVideoFile(event.target.files?.[0]);
    event.target.value = "";
  }

  function handleVideoDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setSelectedVideoFile(event.dataTransfer.files?.[0]);
  }

  async function uploadSelectedPhotos(photos: SelectedPhoto[]) {
    // Retain completed uploads if another upload or the post request fails.
    const results = await Promise.allSettled(photos.map(async (photo) => {
      const cached = uploadedPhotosRef.current.get(photo.id);
      if (cached) return cached;
      const url = await uploadSelectedPhoto(photo.file);
      uploadedPhotosRef.current.set(photo.id, url);
      return url;
    }));
    const failed = results.find((result) => result.status === "rejected");
    if (failed?.status === "rejected") throw failed.reason;
    return results.map((result) => {
      if (result.status === "rejected") throw result.reason;
      return result.value;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current || (mode === "video" && (!videoPublishingEnabled || !selectedVideo || !playableVideoUrl || videoStep !== "compose")) || (mode === "photo" && photoStep !== "compose")) return;
    if ((!body.trim() && mode === "text") || body.length > POST_BODY_MAX_LENGTH) {
      setState({ status: "error", errors: { body: `Write between 1 and ${POST_BODY_MAX_LENGTH} characters.` } });
      return;
    }
    if (mode === "photo" && (selectedPhotos.length === 0 || selectedPhotos.length > POST_PHOTO_MAX_COUNT)) {
      setState({ status: "error", message: `Select between 1 and ${POST_PHOTO_MAX_COUNT} photos.` });
      return;
    }
    pendingRef.current = true;
    setPending(true);
    setState({});

    try {
      const form = event.currentTarget;
      const formData = new FormData(form);

      if (mode === "photo") {
        if (selectedPhotos.length === 0) {
          setState({ message: "Select a photo before publishing.", status: "error" });
          return;
        }

        const imageUrls = await uploadSelectedPhotos(selectedPhotos);
        formData.set("imageUrl", imageUrls[0] ?? "");
        formData.set("imageUrls", JSON.stringify(imageUrls));
      }

      if (mode === "video" && selectedVideo) {
        let path = uploadedVideosRef.current.get(selectedVideo.objectUrl);
        if (!path) {
          const supabase = createSupabaseBrowserClient();
          const {data:{user},error} = await supabase.auth.getUser();
          if (error || !user) throw new Error("Sign in again before uploading video.");
          const extension = selectedVideo.file.name.split(".").at(-1)?.toLowerCase();
          const mime = POST_VIDEO_TYPES[selectedVideo.file.type] ? selectedVideo.file.type : Object.keys(POST_VIDEO_TYPES).find(type => POST_VIDEO_TYPES[type] === (extension === "mpg" ? "mpeg" : extension));
          if (!mime) throw new Error("Choose a supported video.");
          path = `${user.id}/${crypto.randomUUID()}.${POST_VIDEO_TYPES[mime]}`;
          const {error:uploadError} = await supabase.storage.from(POST_VIDEO_BUCKET).upload(path,selectedVideo.file,{contentType:mime,upsert:false,cacheControl:"3600"});
          if (uploadError) throw new Error("Could not upload video. Your draft is still here. Please try again.");
          uploadedVideosRef.current.set(selectedVideo.objectUrl,path);
        }
        formData.set("videoPath",path);
      }
      const response = await fetch("/api/feed/posts", {
        body: formData,
        method: "POST",
      });
      const payload = (await response.json()) as SaveState;

      if (!response.ok || payload.status !== "success") {
        setState({ ...payload, status: "error", message: payload.message ?? "Could not publish post. Your draft is still here." });
        return;
      }

      if (selectedVideo) uploadedVideosRef.current.delete(selectedVideo.objectUrl);
      clearSelectedVideo();
      form.reset();
      setBody("");
      clearSelectedPhotos();
      setOpen(false);
      setState({
        message: payload.message ?? "Post published.",
        status: "success",
      });
      router.refresh();
    } catch (error) {
      setState({
        message: error instanceof Error ? error.message : "Could not publish post.",
        status: "error",
      });
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  const modal = open
    ? createPortal(
        <dialog
          aria-labelledby={titleId}
          className={`${styles.dialog} fixed inset-0 m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[560px] overflow-hidden rounded-2xl border-0 bg-white p-0 text-weldoo-ink shadow-torch-xl backdrop:bg-[var(--torch-scrim)]`}
          onCancel={(event) => { event.preventDefault(); closeComposer(); }}
          ref={dialogRef}
          onKeyDown={handleModalKeyDown}
          onMouseDown={handleOverlayMouseDown}
        >
          <form
            className={`${styles.form} flex max-h-[calc(100dvh-32px)] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl bg-white shadow-torch-xl`}
            aria-busy={pending}
            onSubmit={handleSubmit}
          >
      <input accept="image/jpeg,image/png,image/webp" hidden multiple onChange={handlePhotoSelected} ref={photoInputRef} type="file" />
      <input accept="video/mp4,video/quicktime,video/x-msvideo,video/webm,video/ogg,video/mpeg" hidden onChange={handleVideoSelected} ref={videoInputRef} type="file" />
            <header className={`${mode === "text" ? styles.textHeader : ""} relative flex shrink-0 items-center justify-between border-b border-weldoo-border-light px-torch-20 py-torch-16`}>
              {(mode === "photo" && photoStep === "compose") ||
              (mode === "video" && videoStep === "compose") ? (
                <button
                  className="inline-flex cursor-pointer items-center gap-torch-6 border-0 bg-transparent p-torch-4 text-sm font-semibold text-weldoo-indigo"
                  disabled={pending}
                  onClick={() => {
                    if (mode === "photo") {
                      setPhotoStep("select");
                    } else {
                      setVideoStep("select");
                    }
                  }}
                  type="button"
                >
                  <svg aria-hidden="true" className="h-[18px] w-[18px]" fill="none" viewBox="0 0 24 24">
                    <polyline points="15 18 9 12 15 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
                  </svg>
                  Back
                </button>
              ) : (
                <h2 id={titleId} className="text-size-lead font-bold leading-none text-weldoo-ink">
                  {mode === "photo" ? "Add photos" : mode === "video" ? (videoPublishingEnabled ? "Add video" : "Video preview") : "Create post"}
                </h2>
              )}
              {(mode === "photo" && photoStep === "compose") ||
              (mode === "video" && videoStep === "compose") ? (
                <h2 id={titleId} className="absolute left-1/2 -translate-x-1/2 text-size-lead font-bold leading-none text-weldoo-ink">
                  {mode === "video" && !videoPublishingEnabled ? "Video preview" : "Create post"}
                </h2>
              ) : null}
              <button
                aria-label="Close post composer"
                className={`${styles.close} flex h-8 w-8 items-center justify-center rounded-full border-0 bg-weldoo-bg text-size-auth-title leading-none text-weldoo-slate transition hover:bg-weldoo-bg-strong hover:text-weldoo-ink`}
                disabled={pending}
                onClick={closeComposer}
                type="button"
              >
                &times;
              </button>
            </header>

            {mode === "video" && !videoPublishingEnabled ? (
              <p className="shrink-0 border-b border-weldoo-border-light bg-weldoo-bg px-torch-20 py-torch-12 text-size-meta text-weldoo-slate">
                Preview only. Video publishing is coming soon; this video and text will not be posted.
              </p>
            ) : null}
            {mode === "photo" && photoStep === "select" ? (
              <>
                <div className="min-h-0 flex-1 overflow-y-auto p-torch-24">
                  <button
                    data-media-picker
                    className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--torch-border-focus)] px-torch-24 py-torch-48 text-center transition hover:border-weldoo-indigo hover:bg-[var(--torch-bg)]"
                    onDragOver={(event) => {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "copy";
                    }}
                    onDrop={handlePhotoDrop}
                    onClick={() => photoInputRef.current?.click()}
                    type="button"
                  >
                    <svg aria-hidden="true" className="h-12 w-12 text-weldoo-muted" fill="none" viewBox="0 0 24 24">
                      <rect
                        height="18"
                        rx="2"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        width="18"
                        x="3"
                        y="3"
                      />
                      <circle cx="8.5" cy="8.5" r="1.5" stroke="currentColor" strokeWidth="1.5" />
                      <path d="M21 15l-5-5L5 21" stroke="currentColor" strokeWidth="1.5" />
                    </svg>
                    <span className="mt-torch-12 text-size-lead font-semibold text-weldoo-ink">
                      Select photos
                    </span>
                    <span className="mt-torch-4 text-size-meta text-weldoo-muted">
                      JPG, PNG or WebP · Up to {POST_PHOTO_MAX_COUNT} photos · 5 MB each
                    </span>
                    <span className="mt-torch-4 text-size-meta text-weldoo-muted">
                      Click to browse or drag & drop
                    </span>
                  </button>
                  {selectedPhotos.length > 0 ? (
                    <div className="mt-torch-16 grid grid-cols-3 gap-torch-8">
                      {selectedPhotos.map((photo) => (
                        <button
                          className="group relative cursor-pointer overflow-hidden rounded-lg border-2 border-transparent transition hover:border-weldoo-indigo"
                          key={photo.id}
                          onClick={() => removeSelectedPhoto(photo.id)}
                          aria-label={`Remove ${photo.file.name}`}
                          title="Click to remove"
                          type="button"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            alt=""
                            className="h-20 w-full object-cover"
                            src={photo.previewUrl}
                          />
                          <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs font-bold text-white opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                            &times;
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  <FormError className="mt-torch-12">{state.status === "error" ? state.message : null}</FormError>
                </div>
                <footer key="photo-selection" className="flex shrink-0 justify-end gap-torch-8 px-torch-24 pb-torch-20">
                  <button
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-weldoo-border-light px-torch-16 text-size-ui font-semibold text-weldoo-ink transition hover:bg-weldoo-bg"
                    disabled={pending}
                    onClick={closeComposer}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-weldoo-indigo px-torch-20 text-size-ui font-semibold text-white shadow-weldoo-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={selectedPhotos.length === 0}
                    onClick={(event) => { event.preventDefault(); setState({}); setPhotoStep("compose"); }}
                    type="button"
                  >
                    Next
                  </button>
                </footer>
              </>
            ) : mode === "video" && videoStep === "select" ? (
              <>
                <div className="min-h-0 flex-1 overflow-y-auto p-torch-24">
                  <button
                    data-media-picker
                    className="flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--torch-border-focus)] px-torch-24 py-torch-48 text-center transition hover:border-weldoo-indigo hover:bg-[var(--torch-bg)]"
                    onClick={() => videoInputRef.current?.click()}
                    onDragOver={(event) => {
                      event.preventDefault();
                      event.dataTransfer.dropEffect = "copy";
                    }}
                    onDrop={handleVideoDrop}
                    type="button"
                  >
                    <svg aria-hidden="true" className="h-12 w-12 text-weldoo-muted" fill="none" viewBox="0 0 24 24">
                      <polygon
                        points="23 7 16 12 23 17 23 7"
                        stroke="currentColor"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                      />
                      <rect
                        height="14"
                        rx="2"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        width="15"
                        x="1"
                        y="5"
                      />
                    </svg>
                    <span className="mt-torch-12 text-size-lead font-semibold text-weldoo-ink">
                      Select video
                    </span>
                    <span className="mt-torch-4 text-size-meta text-weldoo-muted">
                      MP4, MOV, AVI, WebM · Max 10 MB
                    </span>
                  </button>
                  {selectedVideo ? (
                    <div className="mt-torch-16 overflow-hidden rounded-torch-input bg-black">
                      <video
                        className="block max-h-60 w-full"
                        controls
                        src={selectedVideo.objectUrl}
                      >
                        <track kind="captions" />
                      </video>
                      <div className="bg-weldoo-ink px-torch-12 py-torch-8 text-xs text-weldoo-muted">
                        {selectedVideo.file.name} · {formatMegabytes(selectedVideo.file.size)}
                      </div>
                    </div>
                  ) : null}
                  <FormError className="mt-torch-12">{state.status === "error" ? state.message : null}</FormError>
                </div>
                <footer key="video-selection" className="flex shrink-0 justify-end gap-torch-8 px-torch-24 pb-torch-20">
                  <button
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-weldoo-border-light px-torch-16 text-size-ui font-semibold text-weldoo-ink transition hover:bg-weldoo-bg"
                    disabled={pending}
                    onClick={closeComposer}
                    type="button"
                  >
                    Cancel
                  </button>
                  <button
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full bg-weldoo-indigo px-torch-20 text-size-ui font-semibold text-white shadow-weldoo-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={!selectedVideo || playableVideoUrl !== selectedVideo.objectUrl}
                    onClick={(event) => { event.preventDefault(); if (!selectedVideo || playableVideoUrl !== selectedVideo.objectUrl) return; setState({}); setVideoStep("compose"); }}
                    type="button"
                  >
                    Next
                  </button>
                </footer>
              </>
            ) : (
              <>
                <div className={`${mode === "text" ? styles.textBody : ""} min-h-0 flex-1 overflow-y-auto px-torch-20 py-torch-16`}>
                  {mode === "photo" || mode === "video" ? (
                    <div className="mb-torch-12 flex items-center gap-torch-10">
                      <ComposerAvatar avatarUrl={avatarUrl} initial={initial} />
                      <div>
                        <div className="text-sm font-semibold text-weldoo-ink">{displayName}</div>
                        <div className="text-xs text-weldoo-muted">{mode === "video" && !videoPublishingEnabled ? "Only visible in this preview" : "Sharing with: Everyone"}</div>
                      </div>
                    </div>
                  ) : null}
                  <div className="flex gap-torch-12">
                    {mode === "text" ? (
                      <ComposerAvatar avatarUrl={avatarUrl} initial={initial} />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <textarea
                        aria-label="Post text"
                        aria-describedby={`${counterId}${state.errors?.body ? ` ${bodyErrorId}` : ""}`}
                        aria-invalid={Boolean(state.errors?.body)}
                        readOnly={pending}
                        className={`${mode === "text" ? styles.textArea : ""} w-full resize-none border-0 bg-transparent p-0 text-size-body leading-torch-1-4 text-weldoo-ink outline-none placeholder:text-weldoo-muted ${
                          mode === "text" ? "min-h-[120px]" : "min-h-[100px]"
                        }`}
                        maxLength={POST_BODY_MAX_LENGTH}
                        name="body"
                        onChange={(event) => setBody(event.target.value)}
                        placeholder={
                          mode === "photo"
                            ? "What do you want to say about these photos?"
                            : mode === "video"
                              ? "What do you want to say about this video?"
                              : "What do you want to share with the community?"
                        }
                        ref={textareaRef}
                        value={body}
                      />
                      <FormError id={bodyErrorId} className="mt-torch-8">{state.errors?.body}</FormError>
                    </div>
                  </div>
                  <input name="tags" type="hidden" value="" />
                  {mode === "photo" && selectedPhotoPreviews.length === 1 ? (
                    <div className="mt-torch-12 overflow-hidden rounded-torch-input">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        alt=""
                        className="max-h-80 w-full object-cover"
                        src={selectedPhotoPreviews[0]}
                      />
                    </div>
                  ) : null}
                  {mode === "photo" && selectedPhotoPreviews.length > 1 ? (
                    <div className={`mt-torch-12 grid gap-torch-4 overflow-hidden rounded-torch-input ${selectedPhotoPreviews.length === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
                      {selectedPhotoPreviews.slice(0, 3).map((previewUrl) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          alt=""
                          className={`block w-full object-cover ${selectedPhotoPreviews.length === 2 ? "h-[200px]" : "h-40"}`}
                          key={previewUrl}
                          src={previewUrl}
                        />
                      ))}
                    </div>
                  ) : null}
                  {mode === "video" && selectedVideo ? (
                    <div className="mt-torch-12 overflow-hidden rounded-torch-input bg-black">
                      <video
                        className="block max-h-[220px] w-full"
                        controls
                        src={selectedVideo.objectUrl}
                      >
                        <track kind="captions" />
                      </video>
                    </div>
                  ) : null}
                  <FormError className="mt-torch-12">{state.status === "error" ? state.message : null}</FormError>
                </div>

                {mode === "text" ? <div className={styles.mediaTools}>
                  <button disabled={pending} onClick={() => changeComposerMedia("photo")} type="button"><PhotoIcon />Photo</button>
                  <button disabled={pending} onClick={() => changeComposerMedia("video")} type="button"><VideoIcon />Video</button>
                </div> : null}
                <footer key="compose" className={`${mode === "text" ? styles.textFooter : ""} flex shrink-0 items-center justify-end gap-torch-12 border-t border-weldoo-border-light px-torch-20 py-torch-12`}>
                  <span
                    id={counterId}
                    className={
                      characterCount > POST_BODY_MAX_LENGTH
                        ? "mr-auto text-size-meta font-semibold text-red-600"
                        : "mr-auto text-size-meta font-medium text-weldoo-muted"
                    }
                  >
                    {characterCount} / {POST_BODY_MAX_LENGTH}
                  </span>
                  <button
                    className="h-torch-button rounded-full bg-torch-gradient-indigo px-torch-20 text-size-ui font-semibold text-white shadow-weldoo-md transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                    disabled={(mode !== "video" || videoPublishingEnabled) && !canSubmit}
                    onClick={mode === "video" && !videoPublishingEnabled ? closeComposer : undefined}
                    type={mode === "video" && !videoPublishingEnabled ? "button" : "submit"}
                  >
                    {mode === "video" && !videoPublishingEnabled ? "Close preview" : pending ? "Publishing…" : "Post"}
                  </button>
                </footer>
              </>
            )}
          </form>
        </dialog>,
        document.body,
      )
    : null;

  return (
    <>
      <section className={`${styles.desktopTrigger} rounded-weldoo-md border border-weldoo-border-light bg-white px-torch-16 py-torch-16 shadow-weldoo-sm transition hover:shadow-weldoo-md`}>
        <div className="mb-torch-12 flex items-center gap-torch-12">
          <ComposerAvatar avatarUrl={avatarUrl} initial={initial} />
          <button
            className="h-10 min-w-0 flex-1 cursor-pointer rounded-full border-[1.5px] border-weldoo-border-light bg-weldoo-bg-strong px-torch-16 text-left text-sm leading-torch-1-4 tracking-[-0.01em] text-weldoo-muted transition hover:border-[var(--torch-border-focus)] hover:bg-weldoo-bg"
            data-premium="post" onClick={() => openComposer("text")}
            type="button"
          >
            Share something with the community...
          </button>
        </div>

        <AutoDismissNotice
          className="mb-torch-12"
          message={state.status === "success" ? state.message : null}
        />

        <div className="flex flex-wrap items-center justify-center gap-0">
          <ComposerActionButton icon={<PhotoIcon />} onClick={() => openComposer("photo")}>
            Photo
          </ComposerActionButton>
          <ComposerActionButton icon={<VideoIcon />} onClick={() => openComposer("video")}>
            Video {!videoPublishingEnabled ? <span className="text-size-badge text-weldoo-muted">Preview</span> : null}
          </ComposerActionButton>
        </div>
      </section>
      <button aria-label="Create post" className={styles.fab} data-premium="post" onClick={() => openComposer("text")} type="button">
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
      </button>
      {modal}
    </>
  );
}
