"use client";

import { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";

interface ToolButtonProps {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  isActive?: boolean;
  isDisabled?: boolean;
}

export const ToolButton = ({
  label,
  icon: Icon,
  onClick,
  isActive,
  isDisabled,
}: ToolButtonProps) => {
  return (
    <Hint label={label} side="top" sideOffset={14}>
      <button
        type="button"
        disabled={isDisabled}
        onClick={onClick}
        aria-label={label}
        className={cn(
          "h-10 w-10 rounded-xl flex items-center justify-center transition-all duration-150 outline-none",
          isActive
            ? "bg-teal-500 text-slate-950 shadow-sm shadow-teal-500/30"
            : "text-slate-300 hover:text-white hover:bg-slate-800",
          isDisabled && "opacity-35 pointer-events-none"
        )}
      >
        <Icon className="h-[18px] w-[18px]" />
      </button>
    </Hint>
  );
};
