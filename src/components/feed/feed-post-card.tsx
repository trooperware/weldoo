import { PostVideo } from "@/components/feed/post-video";
import { AccountTypeBadge } from "@/components/ui/account-type-badge";
import { ActionMenu } from "@/components/ui/action-menu";
import { EventFeedPreview } from "@/components/events/event-feed-preview";
import type { SharedEventPreview } from "@/lib/events/feed-sharing";
import type { ReactNode } from "react";
import Link from "next/link";

import { FeedComments } from "@/components/feed/feed-comments";
import { FeedPostActions } from "@/components/feed/feed-post-actions";
import { FeedPostCounts } from "@/components/feed/feed-post-counts";
import { PostImageCarousel } from "@/components/feed/post-image-carousel";
import { PostOwnerControls } from "@/components/feed/post-owner-controls";
import { ReportContentButton } from "@/components/feed/report-content-button";
import { formatPostDate } from "@/lib/feed/post-date";
import { RepostPreview, type RepostOriginal } from "@/components/feed/post-repost";
import { PostText } from "@/components/feed/post-text";
import { PostSaveMenu } from "@/components/feed/post-save-menu";
import { PostShare } from "@/components/feed/post-share";
import { Avatar, Badge } from "@/components/ui";
import type { Tables } from "@/types/database";

type PostRow = Tables<"posts">;
type CommentRow = Tables<"comments">;
type ProfileRow = Tables<"profiles">;

export type FeedComment = {
  author: Pick<ProfileRow, "avatar_url" | "display_name" | "headline" | "id"> | null;
  canDelete: boolean;
  comment: CommentRow;
};

export type FeedPost = {
  author: Pick<
    ProfileRow,
    "avatar_url" | "display_name" | "headline" | "id" | "profile_type"
  > & { publicProfileHref: string | null } | null;
  repost?: { original: FeedPost | null };
  sharedEvent?: { event: SharedEventPreview | null };
  renderedAt: number;
  canManage: boolean;
  canInteract: boolean;
  canRepost?: boolean;
  commentCount: number;
  comments: FeedComment[];
  isLiked: boolean;
  isSaved: boolean;
  likeCount: number;
  post: PostRow;
};

type FeedPostCardProps = {
  item: FeedPost;
  activityHeader?: ReactNode;
  activityComments?: ReactNode;
  activityLayout?: boolean;
  profileActivity?: boolean;
  viewerAvatarUrl?: string | null;
  viewerDisplayName?: string | null;
  viewerHeadline?: string | null;
  viewerInitial?: string;
};

export function FeedPostCard({
  item,
  activityHeader,
  activityComments,
  activityLayout = false,
  profileActivity = false,
  viewerAvatarUrl,
  viewerDisplayName,
  viewerHeadline,
  viewerInitial,
}: FeedPostCardProps) {
  const {
    author,
    canInteract,
    canManage,
    renderedAt,
    commentCount,
    comments,
    isLiked,
    isSaved,
    likeCount,
    post,
  } = item;
  const originalItem = item.repost ? item.repost.original : item;
  const repostOriginal: RepostOriginal | null = originalItem ? { id: originalItem.post.id, author: originalItem.author?.display_name || "Weldoo member", headline: originalItem.author?.headline, avatar: originalItem.author?.avatar_url, body: originalItem.post.body, videoPath: originalItem.post.video_path, image: originalItem.post.image_urls?.[0] ?? originalItem.post.image_url } : null;
  const authorHref = author?.publicProfileHref;
  const displayName = author?.display_name.trim() || "Weldoo member";
  const initials = displayName.slice(0, 1).toUpperCase();
  const imageUrls =
    Array.isArray(post.image_urls) && post.image_urls.length > 0
      ? post.image_urls
      : post.image_url
        ? [post.image_url]
        : [];

  return (
    <article data-feed-post-id={post.id} aria-label={`Post by ${displayName}`} className={`overflow-hidden rounded-weldoo-md border border-weldoo-border-light bg-white torch-mobile:rounded-none torch-mobile:border-x-0 transition hover:border-[var(--torch-border-strong)] torch-wide:hover:shadow-torch-md ${activityLayout ? "torch-mobile:rounded-none torch-mobile:border-x-0" : ""}`}>
      {activityHeader}
      <header className="flex items-start gap-torch-12 px-torch-16 pt-torch-16 torch-mobile:px-torch-16 torch-mobile:pt-torch-16">
        {authorHref ? (
          <Link prefetch={false} aria-label={`View ${displayName}'s profile`} className="shrink-0 rounded-full" href={authorHref}>
            <Avatar className="h-12 w-12 torch-mobile:h-11 torch-mobile:w-11 text-size-body! shadow-torch-cta! torch-mobile:shadow-none!" initials={initials} src={author?.avatar_url} />
          </Link>
        ) : (
          <Avatar className="h-12 w-12 torch-mobile:h-11 torch-mobile:w-11 text-size-body! shadow-torch-cta! torch-mobile:shadow-none!" initials={initials} src={author?.avatar_url} />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-torch-8">
            {authorHref ? (
              <Link prefetch={false}
                className="text-size-body torch-mobile:text-size-body font-bold leading-torch-1-2 tracking-[-0.01em] text-weldoo-ink [overflow-wrap:anywhere] hover:text-weldoo-indigo"
                href={authorHref}
              >
                {displayName}
              </Link>
            ) : (
              <span className="text-size-body torch-mobile:text-size-body font-bold leading-torch-1-2 tracking-[-0.01em] text-weldoo-ink [overflow-wrap:anywhere]">
                {displayName}
              </span>
            )}
            <AccountTypeBadge type={author?.profile_type} />
          </div>
          {author?.headline ? (
            <p className="truncate text-size-meta leading-torch-1-4 text-weldoo-slate torch-mobile:text-size-meta">
              {author.headline}
            </p>
          ) : null}
          <p className="text-size-caption text-weldoo-muted">
            <time dateTime={post.created_at}>
              {formatPostDate(post.created_at, renderedAt)}
            </time>
          </p>
        </div>
        {canInteract && activityLayout && !profileActivity ? (
          <ActionMenu label="Post options" title="Post">
              <PostSaveMenu initialIsSaved={isSaved} key={`${post.id}:${isSaved}`} postId={post.id}/>
              {canManage ? (
                <PostOwnerControls compact defaultValues={{ videoPath: post.video_path, body: post.body, imageUrl: imageUrls[0], imageUrls, tags: post.tags }} postId={post.id} />
              ) : (
                <ReportContentButton compact postId={post.id} targetLabel="post" targetType="post" />
              )}
          </ActionMenu>
        ) : null}
      </header>

      {post.body.trim() || (!profileActivity && post.tags.length > 0) || item.repost || item.sharedEvent ? <div className="px-torch-16 py-torch-12 torch-mobile:px-torch-16 torch-mobile:pt-torch-10">
        {item.repost ? <p className="mb-torch-8 text-xs font-semibold text-weldoo-muted">Reposted</p> : null}
        {post.body.trim() ? profileActivity ? <p className="whitespace-pre-wrap text-size-body font-normal leading-torch-1-2 text-weldoo-ink [overflow-wrap:anywhere] torch-mobile:leading-torch-1-2">{post.body}</p> : <PostText body={post.body} /> : null}
        {item.repost ? <RepostPreview original={repostOriginal} /> : null}
        {item.sharedEvent ? <EventFeedPreview event={item.sharedEvent.event}/> : null}

        {!profileActivity && post.tags.length > 0 ? (
          <div className="mt-torch-12 flex flex-wrap gap-torch-8">
            {post.tags.map((tag) => (
              <Badge key={tag} variant="info">
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}
      </div> : null}

      <PostImageCarousel imageUrls={imageUrls} />
      <PostVideo path={post.video_path}/>
      {activityComments}

      <FeedPostCounts
        profileActivity={profileActivity}
        key={`${post.id}:${likeCount}:${commentCount}`}
        commentCount={commentCount}
        initialLikeCount={likeCount}
        postId={post.id}
      />
      {canInteract || profileActivity ? (
        <>
          <div className="mx-torch-16 h-px bg-weldoo-border-light" />
          <div className="px-torch-10 pb-torch-6 pt-torch-4 torch-mobile:px-torch-8 torch-mobile:py-0">
            <FeedPostActions
              canRepost={item.canRepost === true}
              profileActivity={profileActivity}
              canInteract={canInteract}
              repostViewer={{ name: viewerDisplayName, avatar: viewerAvatarUrl }}
              repostOriginal={repostOriginal}
              initialIsLiked={isLiked}
              initialLikeCount={likeCount}
              commentCount={commentCount}
              key={`${post.id}:${isLiked ? "liked" : "not-liked"}:${isSaved ? "saved" : "not-saved"}:${likeCount}`}
              postId={post.id}
            />
          </div>
        </>
      ) : <div className="mx-torch-16 flex justify-end border-t border-weldoo-border-light py-torch-4"><PostShare postId={post.id} /></div>}
      <FeedComments
        canComment={canInteract}
        commentCount={commentCount}
        comments={comments}
        postId={post.id}
        viewerAvatarUrl={viewerAvatarUrl}
        viewerDisplayName={viewerDisplayName}
        viewerHeadline={viewerHeadline}
        viewerInitial={viewerInitial}
      />
    </article>
  );
}
