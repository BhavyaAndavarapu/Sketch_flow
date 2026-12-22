"use client";

import Link from "next/link";
import Image from "next/image";
import { Eye, Menu, Pencil } from "lucide-react";
import { useOrganization, useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";

import { Hint } from "@/components/hint";
import { api } from "@/convex/_generated/api";
import { Actions } from "@/components/actions";
import { Button } from "@/components/ui/button";
import { Id } from "@/convex/_generated/dataModel";
import { useRenameModal } from "@/store/use-rename-modal";

interface InfoProps {
  boardId: string;
  canEdit?: boolean;
}

const TabSeparator = () => {
  return <div className="h-5 w-[1px] bg-stone-200 mx-1.5" />;
};

export const Info = ({
  boardId,
  canEdit = true,
}: InfoProps) => {
  const { onOpen } = useRenameModal();
  const { organization } = useOrganization();
  const { user } = useUser();

  const data = useQuery(api.board.getAccessDetails, {
    id: boardId as Id<"boards">,
    orgId: organization?.id,
    email: user?.primaryEmailAddress?.emailAddress,
  });

  if (!data) return <InfoSkeleton />;

  const editable = canEdit && data.myAccess === "edit";

  return (
    <div className="absolute top-4 left-4 z-10 bg-white/95 backdrop-blur-md border border-stone-200/90 rounded-2xl px-2.5 h-12 flex items-center shadow-lg shadow-slate-900/5">
      <Hint label="Back to workspace" side="bottom" sideOffset={10}>
        <Button asChild variant="board" className="px-2 rounded-xl h-9">
          <Link href="/">
            <Image
              src="/logo.svg"
              alt="SketchFlow logo"
              height={28}
              width={28}
            />
            <span className="font-bold text-base ml-2 text-slate-900 tracking-tight hidden sm:inline">
              SketchFlow
            </span>
          </Link>
        </Button>
      </Hint>
      <TabSeparator />
      {editable ? (
        <Hint label="Rename canvas" side="bottom" sideOffset={10}>
          <Button
            variant="board"
            className="group text-sm font-semibold text-slate-800 px-2.5 h-9 rounded-xl max-w-[200px]"
            onClick={() => onOpen(data.boardId, data.title)}
          >
            <span className="truncate">{data.title}</span>
            <Pencil className="h-3 w-3 ml-1.5 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
          </Button>
        </Hint>
      ) : (
        <div className="flex items-center gap-2 px-2.5 h-9 max-w-[240px]">
          <span className="text-sm font-semibold text-slate-800 truncate">
            {data.title}
          </span>
          <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-slate-100 border border-stone-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            <Eye className="h-3 w-3" />
            View only
          </span>
        </div>
      )}
      <TabSeparator />
      <Actions
        id={data.boardId}
        title={data.title}
        canEdit={editable}
        isOwner={data.isOwner}
        side="bottom"
        sideOffset={10}
      >
        <div>
          <Hint label="Canvas options" side="bottom" sideOffset={10}>
            <Button size="icon" variant="board" className="rounded-xl h-9 w-9">
              <Menu className="h-4 w-4" />
            </Button>
          </Hint>
        </div>
      </Actions>
    </div>
  );
};

export const InfoSkeleton = () => {
  return (
    <div
      className="absolute top-4 left-4 bg-white/95 backdrop-blur-md border border-stone-200/90 rounded-2xl px-2.5 h-12 flex items-center shadow-lg shadow-slate-900/5 w-[310px]"
    />
  );
};
