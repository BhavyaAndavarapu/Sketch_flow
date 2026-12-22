import { v } from "convex/values";

import { resolveBoardAccess } from "./access";
import { mutation, query } from "./_generated/server";

const images = [
  "/placeholders/1.svg",
  "/placeholders/2.svg",
  "/placeholders/3.svg",
  "/placeholders/4.svg",
  "/placeholders/5.svg",
  "/placeholders/6.svg",
  "/placeholders/7.svg",
  "/placeholders/8.svg",
  "/placeholders/9.svg",
  "/placeholders/10.svg",
];

export const create = mutation({
  args: {
    orgId: v.string(),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    const randomImage = images[Math.floor(Math.random() * images.length)];

    const board = await ctx.db.insert("boards", {
      title: args.title,
      orgId: args.orgId,
      authorId: identity.subject,
      authorName: identity.name!,
      imageUrl: randomImage,
      orgAccess: "edit",
      linkAccess: "off",
    });

    return board;
  },
});

export const remove = mutation({
  args: { id: v.id("boards") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    const board = await ctx.db.get(args.id);

    if (!board) {
      throw new Error("Board not found");
    }

    if (board.authorId !== identity.subject) {
      throw new Error("Only the canvas owner can delete it");
    }

    const favorites = await ctx.db
      .query("userFavorites")
      .withIndex("by_board", (q) => q.eq("boardId", args.id))
      .collect();

    for (const favorite of favorites) {
      await ctx.db.delete(favorite._id);
    }

    const accessEntries = await ctx.db
      .query("boardAccess")
      .withIndex("by_board", (q) => q.eq("boardId", args.id))
      .collect();

    for (const entry of accessEntries) {
      await ctx.db.delete(entry._id);
    }

    await ctx.db.delete(args.id);
  },
});

export const update = mutation({
  args: {
    id: v.id("boards"),
    title: v.string(),
    orgId: v.optional(v.string()),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    const board = await ctx.db.get(args.id);

    if (!board) {
      throw new Error("Board not found");
    }

    const access = await resolveBoardAccess(
      ctx,
      board,
      identity.subject,
      args.orgId ?? board.orgId,
      identity.email ?? args.email,
    );

    if (access !== "edit") {
      throw new Error("View-only access: cannot rename canvas");
    }

    const title = args.title.trim();

    if (!title) {
      throw new Error("Title is required");
    }

    if (title.length > 60) {
      throw new Error("Title cannot be longer than 60 characters");
    }

    const updated = await ctx.db.patch(args.id, {
      title,
    });

    return updated;
  },
});

export const favorite = mutation({
  args: { id: v.id("boards"), orgId: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    const board = await ctx.db.get(args.id);

    if (!board) {
      throw new Error("Board not found");
    }

    const userId = identity.subject;

    const existingFavorite = await ctx.db
      .query("userFavorites")
      .withIndex("by_user_board", (q) =>
        q
          .eq("userId", userId)
          .eq("boardId", board._id)
      )
      .unique();

    if (existingFavorite) {
      throw new Error("Board already favorited");
    }

    await ctx.db.insert("userFavorites", {
      userId,
      boardId: board._id,
      orgId: args.orgId,
    });

    return board;
  },
});

export const unfavorite = mutation({
  args: { id: v.id("boards") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    const board = await ctx.db.get(args.id);

    if (!board) {
      throw new Error("Board not found");
    }

    const userId = identity.subject;

    const existingFavorite = await ctx.db
      .query("userFavorites")
      .withIndex("by_user_board", (q) =>
        q
          .eq("userId", userId)
          .eq("boardId", board._id)
      )
      .unique();

    if (!existingFavorite) {
      throw new Error("Favorited board not found");
    }

    await ctx.db.delete(existingFavorite._id);

    return board;
  },
});

export const get = query({
  args: { id: v.id("boards") },
  handler: async (ctx, args) => {
    const board = await ctx.db.get(args.id);

    return board;
  },
});

export const getMyAccess = query({
  args: {
    id: v.id("boards"),
    orgId: v.optional(v.string()),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      return null;
    }

    const board = await ctx.db.get(args.id);

    if (!board) {
      return {
        exists: false as const,
        access: "none" as const,
        isOwner: false,
      };
    }

    const access = await resolveBoardAccess(
      ctx,
      board,
      identity.subject,
      args.orgId,
      identity.email ?? args.email,
    );

    return {
      exists: true as const,
      access,
      isOwner: board.authorId === identity.subject,
      orgId: board.orgId,
      title: access !== "none" ? board.title : undefined,
    };
  },
});

export const getAccessDetails = query({
  args: {
    id: v.id("boards"),
    orgId: v.optional(v.string()),
    email: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    const board = await ctx.db.get(args.id);

    if (!board) {
      return null;
    }

    const myAccess = await resolveBoardAccess(
      ctx,
      board,
      identity.subject,
      args.orgId,
      identity.email ?? args.email,
    );

    if (myAccess === "none") {
      return null;
    }

    const isOwner = board.authorId === identity.subject;
    const entries = isOwner
      ? await ctx.db
          .query("boardAccess")
          .withIndex("by_board", (q) => q.eq("boardId", board._id))
          .collect()
      : [];

    return {
      boardId: board._id,
      title: board.title,
      authorId: board.authorId,
      authorName: board.authorName,
      orgId: board.orgId,
      orgAccess: board.orgAccess ?? ("edit" as const),
      linkAccess: board.linkAccess ?? ("off" as const),
      myAccess,
      isOwner,
      entries,
    };
  },
});

export const updateAccessSettings = mutation({
  args: {
    id: v.id("boards"),
    orgAccess: v.optional(
      v.union(v.literal("edit"), v.literal("view"), v.literal("private"))
    ),
    linkAccess: v.optional(
      v.union(v.literal("off"), v.literal("view"), v.literal("edit"))
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    const board = await ctx.db.get(args.id);

    if (!board) {
      throw new Error("Board not found");
    }

    if (board.authorId !== identity.subject) {
      throw new Error("Only the canvas owner can change access settings");
    }

    const patch: {
      orgAccess?: "edit" | "view" | "private";
      linkAccess?: "off" | "view" | "edit";
    } = {};

    if (args.orgAccess !== undefined) {
      patch.orgAccess = args.orgAccess;
    }
    if (args.linkAccess !== undefined) {
      patch.linkAccess = args.linkAccess;
    }

    await ctx.db.patch(args.id, patch);
  },
});

export const setUserAccess = mutation({
  args: {
    id: v.id("boards"),
    targetUserId: v.optional(v.string()),
    email: v.optional(v.string()),
    name: v.optional(v.string()),
    imageUrl: v.optional(v.string()),
    access: v.union(v.literal("view"), v.literal("edit")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    const board = await ctx.db.get(args.id);

    if (!board) {
      throw new Error("Board not found");
    }

    if (board.authorId !== identity.subject) {
      throw new Error("Only the canvas owner can manage member access");
    }

    const normalizedEmail = args.email?.trim().toLowerCase();
    const resolvedUserId = args.targetUserId?.trim() || (normalizedEmail ? `email:${normalizedEmail}` : "");

    if (!resolvedUserId) {
      throw new Error("User ID or email is required");
    }

    if (resolvedUserId === board.authorId) {
      throw new Error("Cannot override the canvas owner's access");
    }

    let existing = args.targetUserId
      ? await ctx.db
          .query("boardAccess")
          .withIndex("by_board_user", (q) =>
            q.eq("boardId", board._id).eq("userId", resolvedUserId)
          )
          .unique()
      : null;

    if (!existing && normalizedEmail) {
      existing = await ctx.db
        .query("boardAccess")
        .withIndex("by_board_email", (q) =>
          q.eq("boardId", board._id).eq("userEmail", normalizedEmail)
        )
        .first();
    }

    if (existing) {
      await ctx.db.patch(existing._id, {
        userId: args.targetUserId?.trim() || existing.userId,
        ...(normalizedEmail ? { userEmail: normalizedEmail } : {}),
        ...(args.name ? { userName: args.name } : {}),
        ...(args.imageUrl ? { userImageUrl: args.imageUrl } : {}),
        access: args.access,
      });
      return existing._id;
    }

    return await ctx.db.insert("boardAccess", {
      boardId: board._id,
      orgId: board.orgId,
      userId: resolvedUserId,
      ...(normalizedEmail ? { userEmail: normalizedEmail } : {}),
      ...(args.name ? { userName: args.name } : {}),
      ...(args.imageUrl ? { userImageUrl: args.imageUrl } : {}),
      access: args.access,
    });
  },
});

export const removeUserAccess = mutation({
  args: {
    id: v.id("boards"),
    accessId: v.optional(v.id("boardAccess")),
    targetUserId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();

    if (!identity) {
      throw new Error("Unauthorized");
    }

    const board = await ctx.db.get(args.id);

    if (!board) {
      throw new Error("Board not found");
    }

    if (board.authorId !== identity.subject) {
      throw new Error("Only the canvas owner can manage member access");
    }

    if (args.accessId) {
      const entry = await ctx.db.get(args.accessId);
      if (entry && entry.boardId === board._id) {
        await ctx.db.delete(entry._id);
      }
      return;
    }

    if (args.targetUserId) {
      const entry = await ctx.db
        .query("boardAccess")
        .withIndex("by_board_user", (q) =>
          q.eq("boardId", board._id).eq("userId", args.targetUserId!)
        )
        .unique();
      if (entry) {
        await ctx.db.delete(entry._id);
      }
    }
  },
});
