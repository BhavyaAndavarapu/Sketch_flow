"use client";

import { toast } from "sonner";
import { Link2, Pencil, ShieldCheck, Trash2 } from "lucide-react";
import { DropdownMenuContentProps } from "@radix-ui/react-dropdown-menu";

import { ConfirmModal } from "@/components/confirm-modal";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { api } from "@/convex/_generated/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { Button } from "@/components/ui/button";
import { useRenameModal } from "@/store/use-rename-modal";
import { useShareModal } from "@/store/use-share-modal";

interface ActionsProps {
  children: React.ReactNode;
  side?: DropdownMenuContentProps["side"];
  sideOffset?: DropdownMenuContentProps["sideOffset"];
  id: string;
  title: string;
  canEdit?: boolean;
  isOwner?: boolean;
}

export const Actions = ({
  children,
  side,
  sideOffset,
  id,
  title,
  canEdit = true,
  isOwner = true,
}: ActionsProps) => {
  const { onOpen: onOpenRename } = useRenameModal();
  const { onOpen: onOpenShare } = useShareModal();
  const { mutate, pending } = useApiMutation(api.board.remove);

  const onCopyLink = () => {
    navigator.clipboard
      .writeText(`${window.location.origin}/board/${id}`)
      .then(() => toast.success("Share link copied"))
      .catch(() => toast.error("Failed to copy link"));
  };

  const onDelete = () => {
    mutate({ id })
      .then(() => toast.success("Canvas deleted"))
      .catch(() => toast.error("Failed to delete canvas"));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {children}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        onClick={(e) => e.stopPropagation()}
        side={side}
        sideOffset={sideOffset}
        className="w-56 rounded-xl p-1.5 border-stone-200/90 shadow-lg"
      >
        <DropdownMenuItem
          onClick={() => onOpenShare(id, title)}
          className="px-3 py-2.5 cursor-pointer rounded-lg text-slate-700"
        >
          <ShieldCheck className="h-4 w-4 mr-2.5 text-slate-500" />
          Share & access
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={onCopyLink}
          className="px-3 py-2.5 cursor-pointer rounded-lg text-slate-700"
        >
          <Link2 className="h-4 w-4 mr-2.5 text-slate-500" />
          Copy share link
        </DropdownMenuItem>
        {canEdit && (
          <DropdownMenuItem
            onClick={() => onOpenRename(id, title)}
            className="px-3 py-2.5 cursor-pointer rounded-lg text-slate-700"
          >
            <Pencil className="h-4 w-4 mr-2.5 text-slate-500" />
            Rename canvas
          </DropdownMenuItem>
        )}
        {isOwner && (
          <>
            <DropdownMenuSeparator className="my-1" />
            <ConfirmModal
              header="Delete canvas?"
              description="This permanently deletes the canvas and all layers inside it."
              disabled={pending}
              onConfirm={onDelete}
            >
              <Button
                variant="ghost"
                className="px-3 py-2.5 cursor-pointer text-sm w-full justify-start font-normal rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4 mr-2.5" />
                Delete
              </Button>
            </ConfirmModal>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
