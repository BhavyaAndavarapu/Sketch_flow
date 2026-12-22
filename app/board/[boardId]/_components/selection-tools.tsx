"use client";

import { memo } from "react";
import { LiveObject } from "@liveblocks/client";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  CornerDownRight,
  MoveUpRight,
  Trash2,
  Workflow,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Hint } from "@/components/hint";
import { Camera, Color, LayerType, LineLayer, LineStyle } from "@/types/canvas";
import { useMutation, useSelf, useStorage } from "@/liveblocks.config";
import { useDeleteLayers } from "@/hooks/use-delete-layers";
import { useSelectionBounds } from "@/hooks/use-selection-bounds";

import { ColorPicker } from "./color-picker";

interface SelectionToolsProps {
  camera: Camera;
  setLastUsedColor: (color: Color) => void;
  setLastUsedLineStyle: (style: LineStyle) => void;
}

const LINE_STYLE_OPTIONS: Array<{
  style: LineStyle;
  label: string;
  icon: typeof Workflow;
}> = [
  { style: "elbow", label: "S-curve connector", icon: Workflow },
  { style: "corner", label: "L-bend connector", icon: CornerDownRight },
  { style: "straight", label: "Straight arrow", icon: MoveUpRight },
];

export const SelectionTools = memo(({
  camera,
  setLastUsedColor,
  setLastUsedLineStyle,
}: SelectionToolsProps) => {
  const selection = useSelf((me) => me.presence.selection);

  const selectedLineStyle = useStorage((root) => {
    for (const id of selection) {
      const layer = root.layers.get(id);
      if (layer?.type === LayerType.Line) {
        return layer.lineStyle ?? "elbow";
      }
    }
    return null;
  });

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

  const setLineStyle = useMutation((
    { storage },
    lineStyle: LineStyle,
  ) => {
    const liveLayers = storage.get("layers");
    setLastUsedLineStyle(lineStyle);

    selection.forEach((id) => {
      const layer = liveLayers.get(id);
      if (layer?.get("type") === LayerType.Line) {
        (layer as LiveObject<LineLayer>).set("lineStyle", lineStyle);
      }
    });
  }, [selection, setLastUsedLineStyle]);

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
      {selectedLineStyle && (
        <div className="flex items-center gap-x-1 pr-2 mr-2 border-r border-slate-800">
          {LINE_STYLE_OPTIONS.map(({ style, label, icon: Icon }) => (
            <Hint key={style} label={label}>
              <button
                type="button"
                onClick={() => setLineStyle(style)}
                className={cn(
                  "h-8 w-8 rounded-xl flex items-center justify-center transition-colors",
                  selectedLineStyle === style
                    ? "bg-teal-500 text-slate-950"
                    : "text-slate-300 hover:text-white hover:bg-slate-800"
                )}
              >
                <Icon className="h-4 w-4" />
              </button>
            </Hint>
          ))}
        </div>
      )}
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
