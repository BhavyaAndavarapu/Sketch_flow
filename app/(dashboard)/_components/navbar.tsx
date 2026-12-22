"use client";

import Link from "next/link";
import Image from "next/image";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import {
  UserButton,
  OrganizationSwitcher,
  useOrganization,
} from "@clerk/nextjs";

import { api } from "@/convex/_generated/api";
import { useApiMutation } from "@/hooks/use-api-mutation";
import { Button } from "@/components/ui/button";

import { SearchInput } from "./search-input";
import { InviteButton } from "./invite-button";

export const Navbar = () => {
  const router = useRouter();
  const { organization } = useOrganization();
  const { mutate, pending } = useApiMutation(api.board.create);

  const handleQuickCreate = () => {
    if (!organization) return;

    mutate({
      orgId: organization.id,
      title: "Untitled canvas",
    })
      .then((id) => {
        toast.success("Canvas created");
        router.push(`/board/${id}`);
      })
      .catch(() => toast.error("Failed to create canvas"));
  };

  return (
    <header className="sticky top-0 z-10 flex items-center justify-between gap-x-4 px-6 lg:px-8 py-3.5 bg-[#F7F7F5]/85 backdrop-blur-md border-b border-stone-200/80">
      <div className="hidden lg:flex lg:flex-1">
        <SearchInput />
      </div>
      <div className="flex items-center gap-x-3 lg:hidden flex-1 min-w-0">
        <Link href="/" className="shrink-0">
          <Image
            src="/logo.svg"
            alt="SketchFlow Logo"
            width={34}
            height={34}
          />
        </Link>
        <OrganizationSwitcher
          hidePersonal
          appearance={{
            elements: {
              rootBox: {
                display: "flex",
                alignItems: "center",
                width: "100%",
                maxWidth: "280px",
              },
              organizationSwitcherTrigger: {
                padding: "7px 10px",
                width: "100%",
                borderRadius: "10px",
                border: "1px solid #E2E8F0",
                justifyContent: "space-between",
                backgroundColor: "#FFFFFF",
              },
            },
          }}
        />
      </div>
      <div className="flex items-center gap-x-2.5 shrink-0">
        {organization && (
          <>
            <Button
              size="sm"
              disabled={pending}
              onClick={handleQuickCreate}
              className="rounded-xl h-9 px-3.5 bg-teal-600 hover:bg-teal-700 text-white shadow-sm"
            >
              <Plus className="h-4 w-4 mr-1.5" />
              <span className="hidden sm:inline">New canvas</span>
            </Button>
            <InviteButton />
          </>
        )}
        <div className="pl-1 flex items-center">
          <UserButton />
        </div>
      </div>
    </header>
  );
};
