"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useAuth, useOrganization, useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { formatDistanceToNow } from "date-fns";
import {
  Eye,
  LayoutGrid,
  MoreHorizontal,
  Plus,
  Rows3,
  Sparkles,
  Star,
} from "lucide-react";

import { api } from "@/convex/_generated/api";
import { cn } from "@/lib/utils";
import { Actions } from "@/components/actions";
import { Button } from "@/components/ui/button";
import { useApiMutation } from "@/hooks/use-api-mutation";

import { BoardCard } from "./board-card";
import { EmptySearch } from "./empty-search";
import { EmptyBoards } from "./empty-boards";
import { EmptyFavorites } from "./empty-favorites";
import { NewBoardButton } from "./new-board-button";

interface BoardListProps {
  orgId: string;
  query: {
    search?: string;
    favorites?: string;
  };
}

export const BoardList = ({
  orgId,
  query,
}: BoardListProps) => {
  const router = useRouter();
  const { userId } = useAuth();
  const { user } = useUser();
  const { organization } = useOrganization();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const data = useQuery(api.boards.get, {
    orgId,
    search: query.search,
    favorites: query.favorites,
    email: user?.primaryEmailAddress?.emailAddress,
  });

  const { mutate: createBoard, pending: creating } = useApiMutation(api.board.create);
  const { mutate: favoriteBoard } = useApiMutation(api.board.favorite);
  const { mutate: unfavoriteBoard } = useApiMutation(api.board.unfavorite);

  const handleHeroCreate = () => {
    createBoard({
      orgId,
      title: "Untitled canvas",
    })
      .then((id) => {
        toast.success("Canvas created");
        router.push(`/board/${id}`);
      })
      .catch(() => toast.error("Failed to create canvas"));
  };

  if (data === undefined) {
    return (
      <div className="space-y-6">
        <div className="h-36 rounded-3xl bg-slate-200/70 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 pb-12">
          <NewBoardButton orgId={orgId} disabled />
          <BoardCard.Skeleton />
          <BoardCard.Skeleton />
          <BoardCard.Skeleton />
        </div>
      </div>
    );
  }

  if (!data?.length && query.search) {
    return <EmptySearch />;
  }

  if (!data?.length && query.favorites) {
    return <EmptyFavorites />;
  }

  if (!data?.length) {
    return <EmptyBoards />;
  }

  const showHero = !query.favorites && !query.search;

  return (
    <div className="space-y-7 pb-12">
      {showHero && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-teal-950 p-6 lg:p-8 text-white shadow-lg shadow-slate-900/10 border border-slate-800/80">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage: "radial-gradient(#5EEAD4 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          />
          <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-x-1.5 rounded-full bg-teal-500/15 border border-teal-400/25 px-3 py-1 text-xs font-medium text-teal-300">
                <Sparkles className="h-3.5 w-3.5" />
                Live Multiplayer Studio
              </div>
              <h1 className="text-2xl lg:text-3xl font-bold tracking-tight">
                {organization?.name || "Team"} Workspace
              </h1>
              <p className="text-sm text-slate-300 max-w-xl">
                Brainstorm diagrams, sticky notes, and freehand flows together in real time across {data.length} {data.length === 1 ? "canvas" : "canvases"}.
              </p>
            </div>
            <Button
              size="lg"
              disabled={creating}
              onClick={handleHeroCreate}
              className="shrink-0 rounded-2xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold shadow-md shadow-teal-500/20"
            >
              <Plus className="h-4 w-4 mr-2" />
              Start blank canvas
            </Button>
          </div>
        </section>
      )}

      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-x-3">
          <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-slate-900">
            {query.favorites ? "Starred canvases" : "All canvases"}
          </h2>
          <span className="inline-flex items-center rounded-full bg-stone-200/80 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
            {data.length}
          </span>
        </div>

        <div className="inline-flex items-center rounded-xl bg-white border border-stone-200/90 p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            className={cn(
              "p-1.5 rounded-lg transition-colors",
              viewMode === "grid"
                ? "bg-teal-600 text-white"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="List view"
            className={cn(
              "p-1.5 rounded-lg transition-colors",
              viewMode === "list"
                ? "bg-teal-600 text-white"
                : "text-slate-500 hover:text-slate-900"
            )}
          >
            <Rows3 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          <NewBoardButton orgId={orgId} />
          {data.map((board) => (
            <BoardCard
              key={board._id}
              id={board._id}
              title={board.title}
              imageUrl={board.imageUrl}
              authorId={board.authorId}
              authorName={board.authorName}
              createdAt={board._creationTime}
              orgId={board.orgId}
              isFavorite={board.isFavorite}
              access={board.access}
              isOwner={board.isOwner}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-sm divide-y divide-stone-100 overflow-hidden">
          {data.map((board) => {
            const authorLabel = userId === board.authorId ? "You" : board.authorName;
            const createdLabel = formatDistanceToNow(board._creationTime, { addSuffix: true });

            const onToggleStar = (e: React.MouseEvent) => {
              e.preventDefault();
              e.stopPropagation();
              if (board.isFavorite) {
                unfavoriteBoard({ id: board._id }).catch(() => toast.error("Failed to remove star"));
              } else {
                favoriteBoard({ id: board._id, orgId: board.orgId }).catch(() => toast.error("Failed to star canvas"));
              }
            };

            return (
              <Link
                key={board._id}
                href={`/board/${board._id}`}
                className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-stone-50/90 transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="relative h-12 w-20 shrink-0 rounded-xl overflow-hidden border border-stone-200 bg-stone-50">
                    <Image
                      src={board.imageUrl}
                      alt={board.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {board.title}
                      </p>
                      {board.access === "view" && (
                        <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-slate-100 border border-stone-200 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          <Eye className="h-2.5 w-2.5" />
                          View only
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {authorLabel} · {createdLabel}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onToggleStar}
                    className="p-2 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 transition-colors"
                  >
                    <Star
                      className={cn(
                        "h-4 w-4",
                        board.isFavorite && "fill-amber-400 text-amber-400"
                      )}
                    />
                  </button>
                  <Actions
                    id={board._id}
                    title={board.title}
                    canEdit={board.access === "edit"}
                    isOwner={board.isOwner}
                    side="left"
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-stone-100 transition-colors"
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </Actions>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
