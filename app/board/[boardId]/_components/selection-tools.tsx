"use client";

import { memo } from "react";
import { ArrowDownToLine, ArrowUpToLine, Trash2 } from "lucide-react";

import { Hint } from "@/components/hint";
import { Camera, Color } from "@/types/canvas";
import { useMutation, useSelf } from "@/liveblocks.config";
import { useDeleteLayers } from "@/hooks/use-delete-layers";
import { useSelectionBounds } from "@/hooks/use-selection-bounds";

import { ColorPicker } from "./color-picker";

interface SelectionToolsProps {
  camera: Camera;
  setLastUsedColor: (color: Color) => void;
}

export const SelectionTools = memo(({
  camera,
  setLastUsedColor,
}: SelectionToolsProps) => {
  const selection = useSelf((me) => me.presence.selection);

  const moveToFront = useMutation(({ storage }) => {
    const liveLayerIds = storage.get("layerIds");
    const indices: number[] = [];

    const arr = liveLayerIds.toImmutable();

    for (let i = 0; i < arr.length; i++) {
      if (selection.includes(arr[i])) {
        indices.push(i);
      }
    }

    for (let i = indices.length - 1; i >= 0; i--) {
      liveLayerIds.move(
        indices[i],
        arr.length - 1 - (indices.length - 1 - i)
      );
    }
  }, [selection]);

  const moveToBack = useMutation(({ storage }) => {
    const liveLayerIds = storage.get("layerIds");
    const indices: number[] = [];

    const arr = liveLayerIds.toImmutable();

    for (let i = 0; i < arr.length; i++) {
      if (selection.includes(arr[i])) {
        indices.push(i);
      }
    }

    for (let i = 0; i < indices.length; i++) {
      liveLayerIds.move(indices[i], i);
    }
  }, [selection]);

  const setFill = useMutation((
    { storage },
    fill: Color,
  ) => {
    const liveLayers = storage.get("layers");
    setLastUsedColor(fill);

    selection.forEach((id) => {
      liveLayers.get(id)?.set("fill", fill);
    });
  }, [selection, setLastUsedColor]);

  const deleteLayers = useDeleteLayers();
  const selectionBounds = useSelectionBounds();

  if (!selectionBounds) {
    return null;
  }

  const x = selectionBounds.width / 2 + selectionBounds.x + camera.x;
  const y = selectionBounds.y + camera.y;

  return (
    <div
      className="absolute z-10 p-2 rounded-2xl bg-slate-950/95 backdrop-blur-md text-white shadow-2xl shadow-slate-950/25 border border-slate-800 flex items-center select-none"
      style={{
        transform: `translate(
          calc(${x}px - 50%),
          calc(${y - 16}px - 100%)
        )`,
      }}
    >
      <ColorPicker onChange={setFill} />
      <div className="flex items-center gap-x-1">
        <Hint label="Bring forward">
          <button
            type="button"
            onClick={moveToFront}
            className="h-8 w-8 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ArrowUpToLine className="h-4 w-4" />
          </button>
        </Hint>
        <Hint label="Send backward">
          <button
            type="button"
            onClick={moveToBack}
            className="h-8 w-8 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ArrowDownToLine className="h-4 w-4" />
          </button>
        </Hint>
      </div>
      <div className="flex items-center pl-2 ml-2 border-l border-slate-800">
        <Hint label="Delete">
          <button
            type="button"
            onClick={deleteLayers}
            className="h-8 w-8 rounded-xl flex items-center justify-center text-rose-400 hover:text-white hover:bg-rose-600 transition-colors"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </Hint>
      </div>
    </div>
  );
});

SelectionTools.displayName = "SelectionTools";
