"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { FormError } from "@/components/ui";
import { PostRepost, type RepostOriginal } from "@/components/feed/post-repost";
import { PostShare } from "@/components/feed/post-share";

type FeedPostActionsProps = {
  profileActivity?: boolean;
  canInteract?: boolean;
  canRepost?: boolean;
  repostViewer?: { name?: string | null; avatar?: string | null };
  repostOriginal?: RepostOriginal | null;
  initialIsLiked: boolean;
  initialLikeCount: number;
  commentCount?: number;
  postId: string;
};

type ActionState = {
  message?: string;
  status?: "error" | "success";
};

const actionButtonClass =
  "inline-flex cursor-pointer min-h-11 min-w-0 items-center justify-center gap-torch-6 rounded-torch-input px-torch-6 py-torch-8 text-size-meta font-medium torch-mobile:text-size-ui torch-mobile:font-semibold transition hover:bg-weldoo-bg-strong hover:text-weldoo-indigo active:scale-[0.97] disabled:cursor-wait disabled:opacity-70";

function emitLikeCountChange(postId: string, likeCount: number) {
  window.dispatchEvent(
    new CustomEvent("weldoo:post-like-count", {
      detail: {
        likeCount,
        postId,
      },
    }),
  );
}

export function FeedPostActions({
  profileActivity = false,
  canInteract = true,
  canRepost = false,
  repostViewer,
  repostOriginal,
  initialIsLiked,
  initialLikeCount,
  commentCount = 0,
  postId,
}: FeedPostActionsProps) {
  const router = useRouter();
  const pendingRef = useRef(false);
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<ActionState>({});

  async function submitInteraction(nextActive: boolean) {
    if (pendingRef.current || !canInteract) return;
    pendingRef.current = true; setPending(true); setState({});
    const previousLiked = isLiked, previousCount = likeCount;
    const nextCount = Math.max(0, likeCount + (nextActive ? 1 : -1));
    setIsLiked(nextActive); setLikeCount(nextCount); emitLikeCountChange(postId, nextCount);
    try {
      const response = await fetch(`/api/feed/posts/${postId}/like`, { method: nextActive ? "POST" : "DELETE" });
      const payload = await response.json() as ActionState;
      if (!response.ok || payload.status !== "success") throw new Error(payload.message ?? "Could not update post interaction.");
      router.refresh();
    } catch {
      setIsLiked(previousLiked); setLikeCount(previousCount); emitLikeCountChange(postId, previousCount);
      setState({ message: "Could not update post interaction. Please try again.", status: "error" });
    } finally { pendingRef.current = false; setPending(false); }
  }

  function focusCommentInput() {
    window.dispatchEvent(
      new CustomEvent("weldoo:toggle-comments", {
        detail: {
          focus: true,
          open: true,
          postId,
        },
      }),
    );
  }

  return (
    <div className="w-full">
      <FormError>{state.status === "error" ? state.message : null}</FormError>
      <div className={`grid ${profileActivity || repostOriginal ? "grid-cols-4" : "grid-cols-3"}`}>
        <button
          aria-label="Like"
          aria-busy={pending}
          aria-pressed={isLiked}
          className={`${actionButtonClass} ${
            isLiked ? "text-weldoo-indigo" : "text-weldoo-ink torch-mobile:text-torch-slate"
          }`}
          disabled={pending || !canInteract}
          data-premium="comment" onClick={() => submitInteraction(!isLiked)}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-[18px] w-[18px] torch-mobile:h-5 torch-mobile:w-5"
            fill={isLiked ? "currentColor" : "none"}
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
            <path
              d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </svg>
          <span className="hidden torch-wide:inline">Like</span><span className="torch-wide:hidden">{likeCount}</span>
        </button>
        <button
          aria-label="Comment"
          className={`${actionButtonClass} text-weldoo-ink torch-mobile:text-torch-slate`}
          disabled={!canInteract}
          data-premium="comment" onClick={focusCommentInput}
          type="button"
        >
          <svg
            aria-hidden="true"
            className="h-[18px] w-[18px] torch-mobile:h-5 torch-mobile:w-5"
            fill="none"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M21 15C21 16.1 20.1 17 19 17H7L3 21V5C3 3.9 3.9 3 5 3H19C20.1 3 21 3.9 21 5V15Z"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.8"
            />
          </svg>
          <span className="hidden torch-wide:inline">Comment</span><span className="torch-wide:hidden">{commentCount}</span>
        </button>
        {!profileActivity && repostOriginal ? <PostRepost enabled={canRepost && canInteract} original={repostOriginal} viewer={repostViewer} /> : null}
        {!profileActivity ? <PostShare canSend postId={postId} /> : null}
      </div>
    </div>
  );
}
