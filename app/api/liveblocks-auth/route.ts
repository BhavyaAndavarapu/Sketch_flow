import { auth, currentUser } from "@clerk/nextjs";
import { Liveblocks } from "@liveblocks/node";
import { ConvexHttpClient } from "convex/browser";

import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

const liveblocks = new Liveblocks({
  secret: process.env.LIVEBLOCKS_SECRET_KEY!,
});

export async function POST(request: Request) {
  const authorization = await auth();
  const user = await currentUser();

  if (!authorization || !user) {
    return new Response("Unauthorized", { status: 403 });
  }

  const { room } = await request.json();

  if (!room || typeof room !== "string") {
    return new Response("Invalid room", { status: 400 });
  }

  const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);
  const convexToken = await authorization.getToken({ template: "convex" });

  if (convexToken) {
    convex.setAuth(convexToken);
  }

  const primaryEmail =
    user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId)
      ?.emailAddress ?? user.emailAddresses[0]?.emailAddress;

  let accessResult;
  try {
    accessResult = await convex.query(api.board.getMyAccess, {
      id: room as Id<"boards">,
      orgId: authorization.orgId ?? undefined,
      email: primaryEmail,
    });
  } catch {
    return new Response("Unauthorized", { status: 403 });
  }

  if (!accessResult || !accessResult.exists || accessResult.access === "none") {
    return new Response("Unauthorized", { status: 403 });
  }

  const userInfo = {
    name: user.firstName || user.username || "Teammate",
    picture: user.imageUrl,
  };

  const session = liveblocks.prepareSession(user.id, { userInfo });

  if (accessResult.access === "edit") {
    session.allow(room, session.FULL_ACCESS);
  } else {
    session.allow(room, session.READ_ACCESS);
  }

  const { status, body } = await session.authorize();
  return new Response(body, { status });
}
