"use client";

import { toast } from "sonner";
import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";
import { api } from "@/convex/_generated/api";
import { useApiMutation } from "@/hooks/use-api-mutation";

interface NewBoardButtonProps {
  orgId: string;
  disabled?: boolean;
}

export const NewBoardButton = ({
  orgId,
  disabled,
}: NewBoardButtonProps) => {
  const router = useRouter();
  const { mutate, pending } = useApiMutation(api.board.create);

  const onClick = () => {
    mutate({
      orgId,
      title: "Untitled canvas",
    })
      .then((id) => {
        toast.success("Canvas created");
        router.push(`/board/${id}`);
      })
      .catch(() => toast.error("Failed to create canvas"));
  };

  return (
    <button
      type="button"
      disabled={pending || disabled}
      onClick={onClick}
      className={cn(
        "group col-span-1 aspect-[16/10] rounded-2xl border-2 border-dashed border-teal-500/40 bg-gradient-to-br from-teal-50/70 via-white to-emerald-50/50 hover:border-teal-600 hover:from-teal-50 hover:to-cyan-50/70 flex flex-col items-center justify-center p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200",
        (pending || disabled) && "opacity-60 hover:translate-y-0 hover:shadow-sm cursor-not-allowed"
      )}
    >
      <div className="h-11 w-11 rounded-2xl bg-teal-600 group-hover:bg-teal-700 group-hover:scale-105 transition-all duration-200 flex items-center justify-center shadow-sm">
        <Plus className="h-5 w-5 text-white stroke-[2.4]" />
      </div>
      <p className="mt-3 text-sm text-slate-900 font-semibold tracking-tight">
        New canvas
      </p>
      <p className="mt-0.5 text-xs text-slate-500">
        Create blank board
      </p>
    </button>
  );
};
