import { Loader } from "lucide-react";

import { InfoSkeleton } from "./info";
import { ToolbarSkeleton } from "./toolbar";
import { ParticipantsSkeleton } from "./participants";

export const Loading = () => {
  return (
    <main
      className="h-full w-full relative bg-[#F7F7F5] touch-none flex flex-col items-center justify-center"
      style={{
        backgroundImage: "radial-gradient(#CBD5E1 1.25px, transparent 1.25px)",
        backgroundSize: "24px 24px",
      }}
    >
      <Loader className="h-6 w-6 text-teal-600 animate-spin" />
      <p className="mt-2.5 text-xs font-medium text-slate-500">
        Connecting to canvas...
      </p>
      <InfoSkeleton />
      <ParticipantsSkeleton />
      <ToolbarSkeleton />
    </main>
  );
};
