import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

interface FooterProps {
  title: string;
  authorLabel: string;
  createdAtLabel: string;
  isFavorite: boolean;
  onClick: () => void;
  disabled: boolean;
}

export const Footer = ({
  title,
  authorLabel,
  createdAtLabel,
  isFavorite,
  onClick,
  disabled,
}: FooterProps) => {
  const handleClick = (
    event: React.MouseEvent<HTMLButtonElement, MouseEvent>
  ) => {
    event.stopPropagation();
    event.preventDefault();
    onClick();
  };

  const initial = authorLabel?.[0]?.toUpperCase() || "Y";

  return (
    <div className="relative bg-white px-3.5 py-2.5 border-t border-stone-100 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="h-7 w-7 rounded-full bg-teal-50 border border-teal-200/70 text-teal-700 text-xs font-bold flex items-center justify-center shrink-0">
          {initial}
        </div>
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-slate-900 truncate">
            {title}
          </p>
          <p className="text-[11px] text-slate-500 truncate">
            {authorLabel} · {createdAtLabel}
          </p>
        </div>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={handleClick}
        aria-label={isFavorite ? "Remove star" : "Star canvas"}
        className={cn(
          "p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-50 transition-all shrink-0",
          !isFavorite && "opacity-0 group-hover:opacity-100",
          isFavorite && "opacity-100",
          disabled && "cursor-not-allowed opacity-75"
        )}
      >
        <Star
          className={cn(
            "h-4 w-4",
            isFavorite && "fill-amber-400 text-amber-400"
          )}
        />
      </button>
    </div>
  );
};
