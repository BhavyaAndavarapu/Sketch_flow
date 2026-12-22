"use client";

import { Share2 } from "lucide-react";
import { useOrganization, useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";

import { Hint } from "@/components/hint";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { connectionIdToColor } from "@/lib/utils";
import { useOthers, useSelf } from "@/liveblocks.config";
import { useShareModal } from "@/store/use-share-modal";

import { UserAvatar } from "./user-avatar";

const MAX_SHOWN_USERS = 2;

interface ParticipantsProps {
  boardId: string;
}

export const Participants = ({ boardId }: ParticipantsProps) => {
  const users = useOthers();
  const currentUser = useSelf();
  const { organization } = useOrganization();
  const { user } = useUser();
  const { onOpen: onOpenShare } = useShareModal();

  const board = useQuery(api.board.getAccessDetails, {
    id: boardId as Id<"boards">,
    orgId: organization?.id,
    email: user?.primaryEmailAddress?.emailAddress,
  });

  const hasMoreUsers = users.length > MAX_SHOWN_USERS;
  const activeCount = users.length + (currentUser ? 1 : 0);

  return (
    <div className="absolute h-12 top-4 right-4 z-10 bg-white/95 backdrop-blur-md border border-stone-200/90 rounded-2xl px-3 flex items-center gap-x-2.5 shadow-lg shadow-slate-900/5">
      <div className="hidden sm:flex items-center gap-x-1.5 pr-1">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
        </span>
        <span className="text-xs font-medium text-slate-600">
          {activeCount} live
        </span>
      </div>

      <div className="flex -space-x-1.5">
        {users.slice(0, MAX_SHOWN_USERS).map(({ connectionId, info }) => (
          <UserAvatar
            borderColor={connectionIdToColor(connectionId)}
            key={connectionId}
            src={info?.picture}
            name={info?.name}
            fallback={info?.name?.[0] || "T"}
          />
        ))}

        {currentUser && (
          <UserAvatar
            borderColor={connectionIdToColor(currentUser.connectionId)}
            src={currentUser.info?.picture}
            name={`${currentUser.info?.name} (You)`}
            fallback={currentUser.info?.name?.[0]}
          />
        )}

        {hasMoreUsers && (
          <UserAvatar
            name={`${users.length - MAX_SHOWN_USERS} more`}
            fallback={`+${users.length - MAX_SHOWN_USERS}`}
          />
        )}
      </div>

      <div className="h-5 w-[1px] bg-stone-200 mx-0.5" />

      <Hint label="Share & access" side="bottom" sideOffset={10}>
        <button
          type="button"
          onClick={() => onOpenShare(boardId, board?.title || "Canvas")}
          className="inline-flex items-center gap-x-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white px-2.5 py-1.5 text-xs font-semibold transition-colors shadow-sm"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Share</span>
        </button>
      </Hint>
    </div>
  );
};

export const ParticipantsSkeleton = () => {
  return (
    <div className="absolute h-12 top-4 right-4 bg-white/95 backdrop-blur-md border border-stone-200/90 rounded-2xl p-3 flex items-center shadow-lg shadow-slate-900/5 w-[170px]" />
  );
};
