"use client";

import Link from "next/link";
import { Component, ReactNode, useState } from "react";
import { ClientSideSuspense } from "@liveblocks/react";
import { LiveMap, LiveList, LiveObject } from "@liveblocks/client";
import { useOrganization, useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { ArrowLeft, Lock } from "lucide-react";

import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { Layer } from "@/types/canvas";
import { RoomProvider, useErrorListener } from "@/liveblocks.config";
import { Button } from "@/components/ui/button";

interface RoomProps {
  children: ReactNode;
  roomId: string;
  fallback: NonNullable<ReactNode> | null;
}

function AccessDeniedView({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <main className="h-full w-full flex items-center justify-center bg-[#F7F7F5] px-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200/90 shadow-sm p-8 text-center space-y-4">
        <div className="mx-auto h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-700">
          <Lock className="h-5 w-5" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          <p className="text-sm text-slate-500">{description}</p>
        </div>
        <Button asChild className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white">
          <Link href="/">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to workspace
          </Link>
        </Button>
      </div>
    </main>
  );
}

class RoomErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <AccessDeniedView
          title="Unable to open canvas"
          description="This canvas does not exist or you do not have permission to view it."
        />
      );
    }

    return this.props.children;
  }
}

function LiveblocksGuard({ children }: { children: ReactNode }) {
  const [authError, setAuthError] = useState(false);

  useErrorListener(() => {
    setAuthError(true);
  });

  if (authError) {
    return (
      <AccessDeniedView
        title="Access denied"
        description="Ask the canvas owner to grant you view or edit access."
      />
    );
  }

  return <>{children}</>;
}

function RoomInner({ children, roomId, fallback }: RoomProps) {
  const { organization } = useOrganization();
  const { user } = useUser();

  const accessData = useQuery(api.board.getMyAccess, {
    id: roomId as Id<"boards">,
    orgId: organization?.id,
    email: user?.primaryEmailAddress?.emailAddress,
  });

  if (accessData === undefined) {
    return <>{fallback}</>;
  }

  if (!accessData || !accessData.exists) {
    return (
      <AccessDeniedView
        title="Canvas not found"
        description="This canvas may have been deleted or the link is invalid."
      />
    );
  }

  if (accessData.access === "none") {
    return (
      <AccessDeniedView
        title="You need access"
        description="Ask the canvas owner to grant you view or edit access."
      />
    );
  }

  return (
    <RoomProvider
      key={`${roomId}-${accessData.access}`}
      id={roomId}
      initialPresence={{
        cursor: null,
        selection: [],
        pencilDraft: null,
        penColor: null,
      }}
      initialStorage={{
        layers: new LiveMap<string, LiveObject<Layer>>(),
        layerIds: new LiveList(),
      }}
    >
      <LiveblocksGuard>
        <ClientSideSuspense fallback={fallback}>
          {() => children}
        </ClientSideSuspense>
      </LiveblocksGuard>
    </RoomProvider>
  );
}

export const Room = (props: RoomProps) => {
  return (
    <RoomErrorBoundary>
      <RoomInner {...props} />
    </RoomErrorBoundary>
  );
};
