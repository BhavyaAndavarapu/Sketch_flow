"use client";

import Link from "next/link";
import Image from "next/image";
import { FolderKanban, Sparkles, Star } from "lucide-react";
import { OrganizationSwitcher } from "@clerk/nextjs";
import { useSearchParams } from "next/navigation";

import { cn } from "@/lib/utils";
import { List } from "./sidebar/list";
import { NewButton } from "./sidebar/new-button";

export const OrgSidebar = () => {
  const searchParams = useSearchParams();
  const favorites = searchParams.get("favorites");

  return (
    <aside className="hidden lg:flex flex-col justify-between w-[264px] shrink-0 bg-slate-950 text-slate-100 border-r border-slate-800/80 p-5 select-none">
      <div className="space-y-6">
        <Link href="/" className="group flex items-center gap-x-3 px-1">
          <Image
            src="/logo.svg"
            alt="SketchFlow Logo"
            height={38}
            width={38}
            className="transition-transform duration-200 group-hover:scale-105"
          />
          <div className="flex flex-col">
            <div className="flex items-center gap-x-2">
              <span className="font-bold text-lg tracking-tight text-white leading-none">
                SketchFlow
              </span>
              <span className="rounded-md bg-teal-500/15 border border-teal-400/25 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-teal-300">
                Studio
              </span>
            </div>
            <span className="text-[11px] text-slate-400 mt-1">
              Visual Collaboration
            </span>
          </div>
        </Link>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Workspaces
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 px-1">
            <List />
            <NewButton />
          </div>
          <OrganizationSwitcher
            hidePersonal
            appearance={{
              elements: {
                rootBox: {
                  display: "flex",
                  width: "100%",
                },
                organizationSwitcherTrigger: {
                  padding: "8px 10px",
                  width: "100%",
                  borderRadius: "12px",
                  border: "1px solid rgba(148, 163, 184, 0.2)",
                  justifyContent: "space-between",
                  backgroundColor: "rgba(30, 41, 59, 0.7)",
                  color: "#F8FAFC",
                },
              },
            }}
          />
        </div>

        <nav className="space-y-1.5 pt-1">
          <span className="block px-1 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Views
          </span>
          <Link
            href="/"
            className={cn(
              "flex items-center gap-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
              !favorites
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 shadow-sm"
                : "text-slate-300 hover:text-white hover:bg-slate-900"
            )}
          >
            <FolderKanban className="h-4 w-4 shrink-0" />
            All canvases
          </Link>
          <Link
            href={{
              pathname: "/",
              query: { favorites: true },
            }}
            className={cn(
              "flex items-center gap-x-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all",
              favorites
                ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 shadow-sm"
                : "text-slate-300 hover:text-white hover:bg-slate-900"
            )}
          >
            <Star
              className={cn(
                "h-4 w-4 shrink-0",
                favorites && "fill-amber-400 text-amber-400"
              )}
            />
            Starred
          </Link>
        </nav>
      </div>

      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-3.5 space-y-2.5">
        <div className="flex items-center gap-x-2 text-xs font-semibold text-slate-200">
          <Sparkles className="h-3.5 w-3.5 text-teal-400" />
          Canvas Shortcuts
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-400">
          <div className="flex items-center justify-between bg-slate-950/70 rounded-lg px-2 py-1">
            <span>Select</span>
            <kbd className="text-slate-200 font-mono">V</kbd>
          </div>
          <div className="flex items-center justify-between bg-slate-950/70 rounded-lg px-2 py-1">
            <span>Note</span>
            <kbd className="text-slate-200 font-mono">N</kbd>
          </div>
          <div className="flex items-center justify-between bg-slate-950/70 rounded-lg px-2 py-1">
            <span>Draw</span>
            <kbd className="text-slate-200 font-mono">P</kbd>
          </div>
          <div className="flex items-center justify-between bg-slate-950/70 rounded-lg px-2 py-1">
            <span>Undo</span>
            <kbd className="text-slate-200 font-mono">^Z</kbd>
          </div>
        </div>
      </div>
    </aside>
  );
};
