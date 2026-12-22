"use client";

import Image from "next/image";
import {
  useOrganization,
  useOrganizationList,
} from "@clerk/nextjs";

import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";

interface ItemProps {
  id: string;
  name: string;
  imageUrl: string;
}

export const Item = ({
  id,
  name,
  imageUrl,
}: ItemProps) => {
  const { organization } = useOrganization();
  const { setActive } = useOrganizationList();

  const isActive = organization?.id === id;

  const onClick = () => {
    if (!setActive) return;
    setActive({ organization: id });
  };

  return (
    <li className="h-9 w-9 relative shrink-0">
      <Hint
        label={name}
        side="bottom"
        align="center"
        sideOffset={10}
      >
        <Image
          fill
          alt={name}
          src={imageUrl}
          onClick={onClick}
          className={cn(
            "rounded-xl object-cover cursor-pointer opacity-60 hover:opacity-100 hover:scale-105 transition-all duration-150",
            isActive && "opacity-100 ring-2 ring-teal-400 ring-offset-2 ring-offset-slate-950"
          )}
        />
      </Hint>
    </li>
  );
};
