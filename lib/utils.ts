import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

import { 
  Camera, 
  Color, 
  Layer, 
  LayerType, 
  LineBinding,
  LineLayer,
  PathLayer, 
  Point, 
  Side, 
  XYWH
} from "@/types/canvas";

const COLORS = [
  "#DC2626", 
  "#D97706", 
  "#059669", 
  "#7C3AED", 
  "#DB2777"
];

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function connectionIdToColor(connectionId: number): string {
  return COLORS[connectionId % COLORS.length];
};

export function pointerEventToCanvasPoint(
  e: React.PointerEvent,
  camera: Camera,
) {
  return {
    x: Math.round(e.clientX) - camera.x,
    y: Math.round(e.clientY) - camera.y,
  };
};

export function colorToCss(color: Color) {
  return `#${color.r.toString(16).padStart(2, "0")}${color.g.toString(16).padStart(2, "0")}${color.b.toString(16).padStart(2, "0")}`;
}

export function resizeBounds(
  bounds: XYWH, 
  corner: Side, 
  point: Point
): XYWH {
  const result = {
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
  };

  if ((corner & Side.Left) === Side.Left) {
    result.x = Math.min(point.x, bounds.x + bounds.width);
    result.width = Math.abs(bounds.x + bounds.width - point.x);
  }

  if ((corner & Side.Right) === Side.Right) {
    result.x = Math.min(point.x, bounds.x);
    result.width = Math.abs(point.x - bounds.x);
  }

  if ((corner & Side.Top) === Side.Top) {
    result.y = Math.min(point.y, bounds.y + bounds.height);
    result.height = Math.abs(bounds.y + bounds.height - point.y);
  }

  if ((corner & Side.Bottom) === Side.Bottom) {
    result.y = Math.min(point.y, bounds.y);
    result.height = Math.abs(point.y - bounds.y);
  }

  return result;
};

export function findIntersectingLayersWithRectangle(
  layerIds: readonly string[],
  layers: ReadonlyMap<string, Layer>,
  a: Point,
  b: Point,
) {
  const rect = {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y),
  };

  const ids = [];

  for (const layerId of layerIds) {
    const layer = layers.get(layerId);

    if (layer == null) {
      continue;
    }

    const { x, y, height, width } = layer;

    if (
      rect.x + rect.width > x &&
      rect.x < x + width && 
      rect.y + rect.height > y &&
      rect.y < y + height
    ) {
      ids.push(layerId);
    }
  }

  return ids;
};

export function getContrastingTextColor(color: Color) {
  const luminance = 0.299 * color.r + 0.587 * color.g + 0.114 * color.b;

  return luminance > 182 ? "black" : "white";
};

export function penPointsToPathLayer(
  points: number[][],
  color: Color,
): PathLayer {
  if (points.length < 2) {
    throw new Error("Cannot transform points with less than 2 points");
  }

  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;

  for (const point of points) {
    const [x, y] = point;

    if (left > x) {
      left = x;
    }

    if (top > y) {
      top = y;
    }

    if (right < x) {
      right = x;
    }

    if (bottom < y) {
      bottom = y;
    }
  }

  return {
    type: LayerType.Path,
    x: left,
    y: top,
    width: right - left,
    height: bottom - top,
    fill: color,
    points: points
      .map(([x, y, pressure]) => [x - left, y - top, pressure]),
  };
};

export function getSvgPathFromStroke(stroke: number[][]) {
  if (!stroke.length) return "";

  const d = stroke.reduce(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ["M", ...stroke[0], "Q"]
  );

  d.push("Z");
  return d.join(" ");
};

const ANCHOR_SIDES: Side[] = [Side.Top, Side.Right, Side.Bottom, Side.Left];

/**
 * Returns the start and end points of a LineLayer in canvas coordinates.
 */
export function getLineEndpoints(
  layer: Pick<LineLayer, "x" | "y" | "width" | "height" | "flipX" | "flipY">
): { start: Point; end: Point } {
  return {
    start: {
      x: layer.flipX ? layer.x + layer.width : layer.x,
      y: layer.flipY ? layer.y + layer.height : layer.y,
    },
    end: {
      x: layer.flipX ? layer.x : layer.x + layer.width,
      y: layer.flipY ? layer.y : layer.y + layer.height,
    },
  };
}

/**
 * Converts arbitrary start/end points into normalized bounding-box geometry
 * plus directional flip flags for a LineLayer.
 */
export function pointsToLineGeometry(start: Point, end: Point) {
  return {
    x: Math.min(start.x, end.x),
    y: Math.min(start.y, end.y),
    width: Math.abs(end.x - start.x),
    height: Math.abs(end.y - start.y),
    flipX: end.x < start.x,
    flipY: end.y < start.y,
  };
}

/**
 * Computes the midpoint connection port on the given edge of a layer.
 */
export function getLayerAnchorPoint(layer: XYWH, side: Side): Point {
  switch (side) {
    case Side.Top:
      return { x: layer.x + layer.width / 2, y: layer.y };
    case Side.Right:
      return { x: layer.x + layer.width, y: layer.y + layer.height / 2 };
    case Side.Bottom:
      return { x: layer.x + layer.width / 2, y: layer.y + layer.height };
    case Side.Left:
    default:
      return { x: layer.x, y: layer.y + layer.height / 2 };
  }
}

/**
 * Finds the closest shape connection port within `maxDistance` canvas pixels.
 */
export function findNearestAnchorPoint(
  point: Point,
  layerIds: readonly string[],
  layers: ReadonlyMap<string, Layer>,
  maxDistance = 18,
): { point: Point; binding: LineBinding } | null {
  let closest: { point: Point; binding: LineBinding; distance: number } | null = null;

  for (const layerId of layerIds) {
    const layer = layers.get(layerId);
    if (!layer || layer.type === LayerType.Line || layer.type === LayerType.Path) {
      continue;
    }

    for (const side of ANCHOR_SIDES) {
      const anchor = getLayerAnchorPoint(layer, side);
      const distance = Math.hypot(anchor.x - point.x, anchor.y - point.y);

      if (distance <= maxDistance && (!closest || distance < closest.distance)) {
        closest = {
          point: anchor,
          binding: { layerId, side },
          distance,
        };
      }
    }
  }

  return closest ? { point: closest.point, binding: closest.binding } : null;
}

function isHorizontalSide(side?: Side): boolean {
  return side === Side.Left || side === Side.Right;
}

function isVerticalSide(side?: Side): boolean {
  return side === Side.Top || side === Side.Bottom;
}

/**
 * Computes local-space polyline vertices for a LineLayer according to its
 * `lineStyle` ("elbow" S-bend, "corner" single 90-degree bend, or "straight")
 * and any bound shape port directions.
 */
export function getLineRoutePoints(
  layer: Pick<
    LineLayer,
    "width" | "height" | "flipX" | "flipY" | "lineStyle" | "startBinding" | "endBinding"
  >,
): Point[] {
  const x1 = layer.flipX ? layer.width : 0;
  const y1 = layer.flipY ? layer.height : 0;
  const x2 = layer.flipX ? 0 : layer.width;
  const y2 = layer.flipY ? 0 : layer.height;

  const dx = x2 - x1;
  const dy = y2 - y1;
  const style = layer.lineStyle ?? "elbow";

  if (style === "straight" || Math.abs(dx) <= 1 || Math.abs(dy) <= 1) {
    return [{ x: x1, y: y1 }, { x: x2, y: y2 }];
  }

  const startSide = layer.startBinding?.side;
  const endSide = layer.endBinding?.side;

  if (style === "corner") {
    if (isVerticalSide(startSide) || (!startSide && isHorizontalSide(endSide)) || (!startSide && !endSide)) {
      return [{ x: x1, y: y1 }, { x: x1, y: y2 }, { x: x2, y: y2 }];
    }
    return [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }];
  }

  // "elbow": L-shape for perpendicular ports, S-shape for parallel ports or free drags
  if (isHorizontalSide(startSide) && isVerticalSide(endSide)) {
    return [{ x: x1, y: y1 }, { x: x2, y: y1 }, { x: x2, y: y2 }];
  }
  if (isVerticalSide(startSide) && isHorizontalSide(endSide)) {
    return [{ x: x1, y: y1 }, { x: x1, y: y2 }, { x: x2, y: y2 }];
  }

  const useVerticalFirst =
    isVerticalSide(startSide) ||
    isVerticalSide(endSide) ||
    (!isHorizontalSide(startSide) && !isHorizontalSide(endSide) && Math.abs(dy) > Math.abs(dx));

  if (useVerticalFirst) {
    const midY = (y1 + y2) / 2;
    return [
      { x: x1, y: y1 },
      { x: x1, y: midY },
      { x: x2, y: midY },
      { x: x2, y: y2 },
    ];
  }

  const midX = (x1 + x2) / 2;
  return [
    { x: x1, y: y1 },
    { x: midX, y: y1 },
    { x: midX, y: y2 },
    { x: x2, y: y2 },
  ];
}

/**
 * Builds an SVG path string through `points`, rounding 90-degree bends cleanly.
 */
export function buildConnectorSvgPath(points: Point[], radius = 8): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }

  const parts: string[] = [`M ${points[0].x} ${points[0].y}`];

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;

    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    const r = Math.min(radius, len1 / 2, len2 / 2);

    if (r <= 0.5 || len1 === 0 || len2 === 0) {
      parts.push(`L ${curr.x} ${curr.y}`);
      continue;
    }

    const bx = curr.x - (v1x / len1) * r;
    const by = curr.y - (v1y / len1) * r;
    const ax = curr.x + (v2x / len2) * r;
    const ay = curr.y + (v2y / len2) * r;

    parts.push(`L ${bx} ${by} Q ${curr.x} ${curr.y} ${ax} ${ay}`);
  }

  const last = points[points.length - 1];
  parts.push(`L ${last.x} ${last.y}`);
  return parts.join(" ");
}
