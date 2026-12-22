import { v } from "convex/values";
import { defineSchema, defineTable } from "convex/server";

export default defineSchema({
  boards: defineTable({
    title: v.string(),
    orgId: v.string(),
    authorId: v.string(),
    authorName: v.string(),
    imageUrl: v.string(),
    orgAccess: v.optional(
      v.union(v.literal("edit"), v.literal("view"), v.literal("private"))
    ),
    linkAccess: v.optional(
      v.union(v.literal("off"), v.literal("view"), v.literal("edit"))
    ),
  })
    .index("by_org", ["orgId"])
    .searchIndex("search_title", {
      searchField: "title",
      filterFields: ["orgId"],
    }),
  userFavorites: defineTable({
    orgId: v.string(),
    userId: v.string(),
    boardId: v.id("boards"),
  })
    .index("by_board", ["boardId"])
    .index("by_user_org", ["userId", "orgId"])
    .index("by_user_board", ["userId", "boardId"])
    .index("by_user_board_org", ["userId", "boardId", "orgId"]),
  boardAccess: defineTable({
    boardId: v.id("boards"),
    orgId: v.string(),
    userId: v.string(),
    userEmail: v.optional(v.string()),
    userName: v.optional(v.string()),
    userImageUrl: v.optional(v.string()),
    access: v.union(v.literal("view"), v.literal("edit")),
  })
    .index("by_board", ["boardId"])
    .index("by_board_user", ["boardId", "userId"])
    .index("by_board_email", ["boardId", "userEmail"]),
});
