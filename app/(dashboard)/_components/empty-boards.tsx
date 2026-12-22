"use client";

import Image from "next/image";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useOrganization } from "@clerk/nextjs";

import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { useApiMutation } from "@/hooks/use-api-mutation";

export const EmptyBoards = () => {
  const router = useRouter();
  const { organization } = useOrganization();
  const { mutate, pending } = useApiMutation(api.board.create);

  const onClick = () => {
    if (!organization) return;

    mutate({
      orgId: organization.id,
      title: "Untitled canvas"
    })
      .then((id) => {
        toast.success("Canvas created");
        router.push(`/board/${id}`);
      })
      .catch(() => toast.error("Failed to create canvas"));
  };

  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-4">
      <div className="rounded-3xl bg-white border border-stone-200/90 shadow-sm p-8 sm:p-10 max-w-md w-full flex flex-col items-center">
        <Image
          src="/note.svg"
          height={150}
          width={180}
          alt="No canvases"
        />
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-5">
          Launch your first canvas
        </h2>
        <p className="text-slate-500 text-sm mt-2">
          Start sketching diagrams, sticky notes, and live ideas with your team
        </p>
        <div className="mt-6">
          <Button disabled={pending} onClick={onClick} size="lg" className="rounded-2xl px-6 bg-teal-600 hover:bg-teal-700 text-white shadow-sm">
            Create canvas
          </Button>
        </div>
      </div>
    </div>
  );
};
