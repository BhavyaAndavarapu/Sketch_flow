"use client";

import { memo } from "react";

import { LayerType, Side, XYWH } from "@/types/canvas";
import { useSelf, useStorage } from "@/liveblocks.config";
import { useSelectionBounds } from "@/hooks/use-selection-bounds";

interface SelectionBoxProps {
  onResizeHandlePointerDown: (corner: Side, initialBounds: XYWH) => void;
}

const HANDLE_SIZE = 10;

interface HandleSpec {
  side: Side;
  cursor: string;
  xFactor: number;
  yFactor: number;
}

const RESIZE_HANDLES: HandleSpec[] = [
  { side: Side.Top + Side.Left, cursor: "nwse-resize", xFactor: 0, yFactor: 0 },
  { side: Side.Top, cursor: "ns-resize", xFactor: 0.5, yFactor: 0 },
  { side: Side.Top + Side.Right, cursor: "nesw-resize", xFactor: 1, yFactor: 0 },
  { side: Side.Right, cursor: "ew-resize", xFactor: 1, yFactor: 0.5 },
  { side: Side.Bottom + Side.Right, cursor: "nwse-resize", xFactor: 1, yFactor: 1 },
  { side: Side.Bottom, cursor: "ns-resize", xFactor: 0.5, yFactor: 1 },
  { side: Side.Bottom + Side.Left, cursor: "nesw-resize", xFactor: 0, yFactor: 1 },
  { side: Side.Left, cursor: "ew-resize", xFactor: 0, yFactor: 0.5 },
];

export const SelectionBox = memo(({
  onResizeHandlePointerDown,
}: SelectionBoxProps) => {
  const soleLayerId = useSelf((me) =>
    me.presence.selection.length === 1 ? me.presence.selection[0] : null
  );

  const isShowingHandles = useStorage((root) =>
    soleLayerId && root.layers.get(soleLayerId)?.type !== LayerType.Path
  );

  const bounds = useSelectionBounds();

  if (!bounds) {
    return null;
  }

  return (
    <>
      <rect
        className="fill-transparent stroke-teal-600 stroke-[1.5] pointer-events-none"
        style={{
          transform: `translate(${bounds.x}px, ${bounds.y}px)`,
        }}
        x={0}
        y={0}
        width={bounds.width}
        height={bounds.height}
      />
      {isShowingHandles && RESIZE_HANDLES.map((handle) => {
        const tx = bounds.x + bounds.width * handle.xFactor - HANDLE_SIZE / 2;
        const ty = bounds.y + bounds.height * handle.yFactor - HANDLE_SIZE / 2;

        return (
          <rect
            key={handle.side}
            className="fill-white stroke-[1.5] stroke-teal-600"
            x={0}
            y={0}
            rx={HANDLE_SIZE}
            style={{
              cursor: handle.cursor,
              width: `${HANDLE_SIZE}px`,
              height: `${HANDLE_SIZE}px`,
              transform: `translate(${tx}px, ${ty}px)`,
            }}
            onPointerDown={(e) => {
              e.stopPropagation();
              onResizeHandlePointerDown(handle.side, bounds);
            }}
          />
        );
      })}
    </>
  );
});

SelectionBox.displayName = "SelectionBox";
