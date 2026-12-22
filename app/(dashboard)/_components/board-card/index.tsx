"use client";

import { toast } from "sonner";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@clerk/nextjs";
import { Eye, MoreHorizontal, Star } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import { api } from "@/convex/_generated/api";
import { Actions } from "@/components/actions";
import { Skeleton } from "@/components/ui/skeleton";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { cn } from "@/lib/utils";

import { Footer } from "./footer";
import { Overlay } from "./overlay";

interface BoardCardProps {
  id: string;
  title: string;
  authorName: string;
  authorId: string;
  createdAt: number;
  imageUrl: string;
  orgId: string;
  isFavorite: boolean;
  access: "edit" | "view";
  isOwner: boolean;
}

export const BoardCard = ({
  id,
  title,
  authorId,
  authorName,
  createdAt,
  imageUrl,
  orgId,
  isFavorite,
  access,
  isOwner,
}: BoardCardProps) => {
  const { userId } = useAuth();

  const authorLabel = userId === authorId ? "You" : authorName;
  const createdAtLabel = formatDistanceToNow(createdAt, {
    addSuffix: true,
  });

  const {
    mutate: onFavorite,
    pending: pendingFavorite,
  } = useApiMutation(api.board.favorite);
  const {
    mutate: onUnfavorite,
    pending: pendingUnfavorite,
  } = useApiMutation(api.board.unfavorite);

  const toggleFavorite = () => {
    if (isFavorite) {
      onUnfavorite({ id })
        .catch(() => toast.error("Failed to remove star"));
    } else {
      onFavorite({ id, orgId })
        .catch(() => toast.error("Failed to star canvas"));
    }
  };

  const handleQuickStar = (
    event: React.MouseEvent<HTMLButtonElement, MouseEvent>
  ) => {
    event.stopPropagation();
    event.preventDefault();
    toggleFavorite();
  };

  return (
    <Link href={`/board/${id}`}>
      <div className="group aspect-[16/10] border border-stone-200/90 bg-white rounded-2xl flex flex-col justify-between overflow-hidden shadow-sm hover:shadow-lg hover:shadow-slate-900/5 hover:border-teal-300 hover:-translate-y-0.5 transition-all duration-200">
        <div className="relative flex-1 bg-stone-50 overflow-hidden">
          <Image
            src={imageUrl}
            alt={title}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
          />
          <Overlay />

          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            {isFavorite && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-semibold text-slate-950 shadow-sm">
                <Star className="h-2.5 w-2.5 fill-slate-950" />
                Starred
              </span>
            )}
            {access === "view" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/75 backdrop-blur-sm px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                <Eye className="h-2.5 w-2.5" />
                View only
              </span>
            )}
          </div>

          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
            <button
              type="button"
              disabled={pendingFavorite || pendingUnfavorite}
              onClick={handleQuickStar}
              aria-label={isFavorite ? "Remove star" : "Star canvas"}
              className="h-8 w-8 rounded-full bg-slate-950/65 hover:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center outline-none transition-colors"
            >
              <Star
                className={cn(
                  "h-3.5 w-3.5 text-white",
                  isFavorite && "fill-amber-400 text-amber-400"
                )}
              />
            </button>
            <Actions
              id={id}
              title={title}
              canEdit={access === "edit"}
              isOwner={isOwner}
              side="right"
            >
              <button
                type="button"
                aria-label="Canvas options"
                className="h-8 w-8 rounded-full bg-slate-950/65 hover:bg-slate-950/85 backdrop-blur-sm flex items-center justify-center outline-none transition-colors"
              >
                <MoreHorizontal className="h-4 w-4 text-white" />
              </button>
            </Actions>
          </div>
        </div>
        <Footer
          isFavorite={isFavorite}
          title={title}
          authorLabel={authorLabel}
          createdAtLabel={createdAtLabel}
          onClick={toggleFavorite}
          disabled={pendingFavorite || pendingUnfavorite}
        />
      </div>
    </Link>
  );
};

BoardCard.Skeleton = function BoardCardSkeleton() {
  return (
    <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-stone-200/70">
      <Skeleton className="h-full w-full" />
    </div>
  );
};
