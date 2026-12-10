"use client";

import { useEffect, useState } from "react";

import { useFreemium } from "@/components/plans/freemium";
import { FeedCommentTrigger } from "@/components/feed/feed-comment-trigger";

type FeedPostCountsProps = {
  profileActivity?: boolean;
  commentCount: number;
  initialLikeCount: number;
  /** On small screens the action buttons already show the counts. */
  actionsVisible?: boolean;
  postId: string;
};

type LikeCountEvent = CustomEvent<{
  likeCount: number;
  postId: string;
}>;

type CommentCountEvent = CustomEvent<{
  delta: number;
  postId: string;
}>;

export function FeedPostCounts({
  profileActivity = false,
  commentCount,
  initialLikeCount,
  actionsVisible = false,
  postId,
}: FeedPostCountsProps) {
  // Freemium members cannot use the actions, so they keep this row to read comments.
  const hideOnMobile = !useFreemium() && actionsVisible;
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [visibleCommentCount, setVisibleCommentCount] = useState(commentCount);

  useEffect(() => {
    function handleLikeCountChange(event: Event) {
      const detail = (event as LikeCountEvent).detail;

      if (detail?.postId !== postId) return;

      setLikeCount(Math.max(0, detail.likeCount));
    }

    window.addEventListener("weldoo:post-like-count", handleLikeCountChange);

    return () => {
      window.removeEventListener("weldoo:post-like-count", handleLikeCountChange);
    };
  }, [postId]);

  useEffect(() => {
    function handleCommentCountChange(event: Event) {
      const detail = (event as CommentCountEvent).detail;

      if (detail?.postId !== postId) return;

      setVisibleCommentCount((currentCount) =>
        Math.max(0, currentCount + detail.delta),
      );
    }

    window.addEventListener("weldoo:post-comment-count", handleCommentCountChange);

    return () => {
      window.removeEventListener("weldoo:post-comment-count", handleCommentCountChange);
    };
  }, [postId]);

  if (profileActivity) return <footer className="flex items-center justify-between px-torch-16 py-torch-8 text-xs text-weldoo-muted"><span aria-label={likeCount+" "+(likeCount===1?"like":"likes")}>{likeCount} {likeCount===1?"like":"likes"}</span><span>{visibleCommentCount} {visibleCommentCount===1?"comment":"comments"}</span></footer>;

  return (
    <footer className={`flex items-center justify-between px-torch-16 py-torch-8 torch-mobile:px-torch-16 torch-mobile:pt-torch-10 torch-mobile:pb-torch-6 torch-mobile:text-size-meta text-xs tracking-[-0.01em] text-weldoo-muted ${hideOnMobile ? "torch-mobile:hidden" : ""}`}>
      <div className="flex min-h-[18px] items-center">
        {likeCount > 0 ? (
          <span aria-label={`${likeCount} ${likeCount === 1 ? "like" : "likes"}`} className="flex items-center gap-torch-2">
            <svg
              aria-hidden="true"
              className="h-3.5 w-3.5"
              fill="var(--torch-indigo)"
              stroke="var(--torch-indigo)"
              strokeWidth="1.5"
              viewBox="0 0 24 24"
            >
              <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z" />
            </svg>
            <span>{likeCount}</span>
          </span>
        ) : null}
      </div>
      <FeedCommentTrigger commentCount={visibleCommentCount} postId={postId} />
    </footer>
  );
}
