import {FreemiumAlternative} from "@/components/plans/freemium";
import Link from "next/link";

import { NetworkInvitationActions } from "@/components/network/network-invitation-actions";
import { MutualConnectionsButton } from "@/components/network/mutual-connections-button";
import { PublicProfileImage } from "@/components/profile/public-profile-image";
import type { NetworkInvitationItem } from "@/lib/network/queries";

type NetworkInvitationsSummaryProps = {
  invitations: NetworkInvitationItem[];
  totalCount?: number;
};

type NetworkInvitationsListProps = {
  invitations: NetworkInvitationItem[];
  mode: "received" | "sent";
  totalCount?: number;
};

function InvitationAvatar({
  invitation,
  size = "summary",
}: {
  invitation: NetworkInvitationItem;
  size?: "page" | "summary";
}) {
  const sizeClass =
    size === "page"
      ? "h-14 w-14 text-size-lead"
      : "h-[52px] w-[52px] text-base";

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-torch-gradient-ocean font-bold text-white ${sizeClass}`}
    >
      <PublicProfileImage width={96} height={96} sizes="48px" className="h-full w-full object-cover" fallback={invitation.initials} src={invitation.avatarUrl} />
    </div>
  );
}

function InvitationInfo({
  invitation,
  mode = "received",
  size = "summary",
  showMessage = false,
}: {
  invitation: NetworkInvitationItem;
  mode?: "received" | "sent";
  size?: "page" | "summary";
  showMessage?: boolean;
}) {
  const sentDate = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
  }).format(new Date(invitation.createdAt));

  return (
    <div className="min-w-0 flex-1">
      <div
        className={[
          "font-bold text-weldoo-ink [overflow-wrap:anywhere]",
          size === "page" ? "text-size-ui leading-torch-1-4" : "text-sm",
        ].join(" ")}
      >
        {invitation.name}
      </div>
      <div
        className={[
          size === "summary" ? "mt-torch-2 truncate" : "mt-torch-2 [overflow-wrap:anywhere]",
          size === "page"
            ? "text-size-caption font-medium leading-torch-1-4 text-torch-slate"
            : "text-xs text-weldoo-muted",
        ].join(" ")}
      >
        {size === "page" ? invitation.role.split(" · ")[0] : invitation.role}
      </div>
      {size === "page" && invitation.role.includes(" · ") ? <p className="text-size-caption leading-torch-1-4 text-weldoo-muted [overflow-wrap:anywhere]">{invitation.role.split(" · ").slice(1).join(" · ")}</p> : null}
      {mode === "sent" ? (
        <div className="mt-torch-4 text-size-caption text-weldoo-muted">Sent {sentDate}</div>
      ) : null}
      {invitation.mutualCount===0?null:mode==="received"?<MutualConnectionsButton count={invitation.mutualCount} name={invitation.name} profileId={invitation.profileId}/>:typeof invitation.mutualCount==="number"?<p className="mt-torch-4 text-size-caption text-weldoo-muted">{invitation.mutualCount} mutual connection{invitation.mutualCount===1?"":"s"}</p>:null}
      {showMessage && invitation.message ? (
        <div className="mt-torch-6 whitespace-pre-wrap text-xs italic leading-torch-1-4 text-torch-slate [overflow-wrap:anywhere]">
          &quot;{invitation.message}&quot;
        </div>
      ) : null}
    </div>
  );
}

export function NetworkInvitationsSummary({
  invitations,
  totalCount = invitations.length,
}: NetworkInvitationsSummaryProps) {
  if (!invitations.length) {
    return null;
  }

  return (
    <section className="rounded-torch-md border border-weldoo-border-light bg-white px-torch-20 py-[18px] shadow-weldoo-sm torch-mobile:mx-torch-16 torch-mobile:rounded-2xl torch-mobile:border-0 torch-mobile:px-torch-16 torch-mobile:py-torch-14">
      <div className="mb-torch-14 flex items-center justify-between gap-torch-12">
        <h2 className="text-size-body font-bold text-weldoo-ink">
          Invitations ({totalCount})
        </h2>
          <Link
            className="inline-flex items-center text-[13px] torch-mobile:min-h-11 font-semibold text-weldoo-indigo transition hover:opacity-70"
            href="/network/invitations"
          >
            Show all
          </Link>
      </div>
      <div>
        {invitations.slice(0, 3).map((invitation, index) => (
          <div
            className={`flex items-center gap-torch-14 torch-mobile:gap-torch-12 py-torch-12 ${
              index < Math.min(invitations.length, 3) - 1
                ? "border-b border-[var(--torch-bg2)]"
                : "pb-0"
            }`}
            data-invitation-id={invitation.connectionId} key={invitation.connectionId}
          >
            <InvitationAvatar invitation={invitation} />
            <InvitationInfo invitation={invitation} />
            <div className="ml-auto shrink-0">
              <NetworkInvitationActions
                inviter={invitation.name} totalCount={totalCount}
                canAccept={invitation.canAccept}
                connectionId={invitation.connectionId}
                density="summary"
                mode="received"
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function NetworkInvitationsList({
  invitations,
  mode,totalCount,
}: NetworkInvitationsListProps) {
  if (!invitations.length) {
    return (
      <div className="py-torch-48 text-center text-sm text-weldoo-muted">
        {mode === "received" ? "No pending invitations" : "No sent invitations"}
      </div>
    );
  }

  return (
    <div>
      {invitations.map((invitation, index) => (
        <div
          className={`flex flex-wrap items-center gap-torch-14 py-torch-16 torch-wide:flex-nowrap ${
            index < invitations.length - 1 ? "border-b border-[var(--torch-bg2)]" : "pb-0"
          }`}
          data-invitation-id={invitation.connectionId} key={invitation.connectionId}
        >
          <InvitationAvatar invitation={invitation} size="page" />
          <InvitationInfo
            invitation={invitation}
            mode={mode}
            size="page"
            showMessage={mode === "received"}
          />
          <div className="ml-auto w-full shrink-0 torch-wide:w-auto">
            {mode === "received" ? <FreemiumAlternative free={<NetworkInvitationActions inviter={invitation.name} totalCount={totalCount} canAccept={invitation.canAccept} connectionId={invitation.connectionId} density="page" mode="received"/>}><button className="min-h-11 rounded-full border-[1.5px] border-weldoo-indigo px-torch-16 text-size-meta font-semibold text-weldoo-indigo disabled:cursor-not-allowed disabled:opacity-50" disabled title="Messaging before accepting an invitation is not available yet." type="button">Send message</button></FreemiumAlternative> : <NetworkInvitationActions connectionId={invitation.connectionId} density="page" mode="sent"/>}
          </div>
        </div>
      ))}
    </div>
  );
}
