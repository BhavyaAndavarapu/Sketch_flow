import Image from "next/image";
import { CreateOrganization } from "@clerk/nextjs";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";

export const EmptyOrg = () => {
  return (
    <div className="h-full flex flex-col items-center justify-center text-center px-4">
      <div className="rounded-3xl bg-white border border-stone-200/90 shadow-sm p-8 sm:p-10 max-w-md w-full flex flex-col items-center">
        <Image
          src="/elements.svg"
          alt="Create a workspace"
          height={180}
          width={240}
        />
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 mt-6">
          Welcome to SketchFlow
        </h2>
        <p className="text-slate-500 text-sm mt-2">
          Create a team workspace to start collaborating on infinite canvases
        </p>
        <div className="mt-6">
          <Dialog>
            <DialogTrigger asChild>
              <Button size="lg" className="rounded-2xl px-6 bg-teal-600 hover:bg-teal-700 text-white shadow-sm">
                Create workspace
              </Button>
            </DialogTrigger>
            <DialogContent className="p-0 bg-transparent border-none max-w-[480px]">
              <CreateOrganization />
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  );
};
