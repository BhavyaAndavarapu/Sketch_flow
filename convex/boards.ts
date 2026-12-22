import { v } from "convex/values";

import { resolveBoardAccess } from "./access";
import { query } from "./_generated/server";

export const get = query({
  args: {
    orgId: v.string(),
    search: v.optional(v.string()),
    favorites: v.optional(v.string()),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    if (args.favorites) {
      const favoritedBoards = await ctx.db
        .query("userFavorites")
        .withIndex("by_user_org", (q) =>
          q
            .eq("userId", identity.subject)
            .eq("orgId", args.orgId)
        )
        .order("desc")
        .collect();

      const resolvedFavorites = await Promise.all(
        favoritedBoards.map(async (fav) => {
          const board = await ctx.db.get(fav.boardId);
          if (!board) return null;

          const access = await resolveBoardAccess(
            ctx,
            board,
            identity.subject,
            args.orgId,
            identity.email ?? args.email,
          );

          if (access === "none") return null;

          return {
            ...board,
            isFavorite: true,
            access,
            isOwner: board.authorId === identity.subject,
          };
        })
      );

      return resolvedFavorites.filter(
        (board): board is NonNullable<typeof board> => board !== null
      );
    }

    const title = args.search as string;
    let boards = [];

    if (title) {
      boards = await ctx.db
        .query("boards")
        .withSearchIndex("search_title", (q) =>
          q
            .search("title", title)
            .eq("orgId", args.orgId)
        )
        .collect();
    } else {
      boards = await ctx.db
        .query("boards")
        .withIndex("by_org", (q) => q.eq("orgId", args.orgId))
        .order("desc")
        .collect();
    }

    const boardsWithMeta = await Promise.all(
      boards.map(async (board) => {
        const access = await resolveBoardAccess(
          ctx,
          board,
          identity.subject,
          args.orgId,
          identity.email ?? args.email,
        );

        if (access === "none") {
          return null;
        }

        const favorite = await ctx.db
          .query("userFavorites")
          .withIndex("by_user_board", (q) =>
            q
              .eq("userId", identity.subject)
              .eq("boardId", board._id)
          )
          .unique();

        return {
          ...board,
          isFavorite: !!favorite,
          access,
          isOwner: board.authorId === identity.subject,
        };
      })
    );

    return boardsWithMeta.filter(
      (board): board is NonNullable<typeof board> => board !== null
    );
  },
});
