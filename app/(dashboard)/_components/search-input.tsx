"use client";

import qs from "query-string";
import { Search, X } from "lucide-react";
import { useDebounce } from "usehooks-ts";
import { useRouter } from "next/navigation";
import {
  ChangeEvent,
  useEffect,
  useState,
} from "react";

import { Input } from "@/components/ui/input";

export const SearchInput = () => {
  const router = useRouter();
  const [value, setValue] = useState("");
  const debouncedValue = useDebounce(value, 500);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setValue(e.target.value);
  };

  useEffect(() => {
    const url = qs.stringifyUrl({
      url: "/",
      query: {
        search: debouncedValue,
      },
    }, { skipEmptyString: true, skipNull: true });

    router.push(url);
  }, [debouncedValue, router]);

  return (
    <div className="w-full max-w-[480px] relative">
      <Search
        className="absolute top-1/2 left-3.5 transform -translate-y-1/2 text-slate-400 h-4 w-4 pointer-events-none"
      />
      <Input
        className="w-full pl-10 pr-9 h-10 rounded-full bg-white border-stone-200/90 shadow-sm text-sm placeholder:text-slate-400 focus-visible:ring-teal-500/20 focus-visible:border-teal-500 transition-colors"
        placeholder="Search canvases by title..."
        onChange={handleChange}
        value={value}
      />
      {value && (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
