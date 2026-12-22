"use client";

import { memo } from "react";

import { findNearestAnchorPoint, pointsToLineGeometry } from "@/lib/utils";
import { useStorage } from "@/liveblocks.config";
import { Color, LayerType, LineBinding, LineStyle, Point } from "@/types/canvas";

import { Line } from "./line";

interface ConnectorPreviewProps {
  layerIds: readonly string[];
  hoverPoint: Point | null;
  origin?: Point;
  current?: Point;
  startBinding?: LineBinding;
  endBinding?: LineBinding;
  lineStyle: LineStyle;
  color: Color;
}

/**
 * Renders live anchor-port snapping highlights and an in-progress arrow preview
 * only while the user is actively inserting or reconnecting a connector arrow.
 */
export const ConnectorPreview = memo(({
  layerIds,
  hoverPoint,
  origin,
  current,
  startBinding,
  endBinding,
  lineStyle,
  color,
}: ConnectorPreviewProps) => {
  const layers = useStorage((root) => root.layers);

  const snap = hoverPoint
    ? findNearestAnchorPoint(hoverPoint, layerIds, layers)
    : null;

  return (
    <>
      {origin && current && (
        <g className="pointer-events-none opacity-80">
          <Line
            id="connector-preview"
            layer={{
              type: LayerType.Line,
              ...pointsToLineGeometry(origin, current),
              lineStyle,
              startBinding,
              endBinding,
              fill: color,
            }}
            onPointerDown={() => {}}
          />
        </g>
      )}
      {snap && (
        <circle
          cx={snap.point.x}
          cy={snap.point.y}
          r={7}
          className="fill-teal-500/25 stroke-teal-600 stroke-2 pointer-events-none"
        />
      )}
    </>
  );
});

ConnectorPreview.displayName = "ConnectorPreview";
