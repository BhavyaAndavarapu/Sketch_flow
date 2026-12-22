import { Doc } from "./_generated/dataModel";
import { MutationCtx, QueryCtx } from "./_generated/server";

export type BoardAccessLevel = "edit" | "view" | "none";
export type OrgAccessLevel = "edit" | "view" | "private";
export type LinkAccessLevel = "off" | "view" | "edit";

/**
 * Resolves the effective access level ("edit", "view", or "none") for a user
 * on a board based on ownership, explicit per-user overrides, org access,
 * and link sharing settings.
 */
export async function resolveBoardAccess(
  ctx: QueryCtx | MutationCtx,
  board: Doc<"boards">,
  userId: string,
  userOrgId?: string,
  userEmail?: string,
): Promise<BoardAccessLevel> {
  if (board.authorId === userId) {
    return "edit";
  }

  const byUser = await ctx.db
    .query("boardAccess")
    .withIndex("by_board_user", (q) =>
      q.eq("boardId", board._id).eq("userId", userId)
    )
    .unique();

  if (byUser) {
    return byUser.access;
  }

  const normalizedEmail = userEmail?.trim().toLowerCase();
  if (normalizedEmail) {
    const byEmail = await ctx.db
      .query("boardAccess")
      .withIndex("by_board_email", (q) =>
        q.eq("boardId", board._id).eq("userEmail", normalizedEmail)
      )
      .first();

    if (byEmail) {
      return byEmail.access;
    }
  }

  if (userOrgId && board.orgId === userOrgId) {
    const orgAccess: OrgAccessLevel = board.orgAccess ?? "edit";
    if (orgAccess === "edit") return "edit";
    if (orgAccess === "view") return "view";
  }

  const linkAccess: LinkAccessLevel = board.linkAccess ?? "off";
  if (linkAccess === "edit") return "edit";
  if (linkAccess === "view") return "view";

  return "none";
}
