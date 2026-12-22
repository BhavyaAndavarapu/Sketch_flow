"use client";

import { Plus } from "lucide-react";
import { CreateOrganization } from "@clerk/nextjs";

import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Hint } from "@/components/hint";

export const NewButton = () => {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <div className="h-9 w-9 shrink-0">
          <Hint
            label="New workspace"
            side="bottom"
            align="center"
            sideOffset={10}
          >
            <button
              type="button"
              className="bg-slate-800/80 hover:bg-teal-500 border border-slate-700 hover:border-teal-400 h-full w-full rounded-xl flex items-center justify-center text-slate-300 hover:text-slate-950 transition-all duration-150"
            >
              <Plus className="h-4 w-4" />
            </button>
          </Hint>
        </div>
      </DialogTrigger>
      <DialogContent className="p-0 bg-transparent border-none max-w-[480px]">
        <CreateOrganization />
      </DialogContent>
    </Dialog>
  );
};
