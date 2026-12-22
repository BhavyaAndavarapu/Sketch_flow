import {
  buildConnectorSvgPath,
  colorToCss,
  getLineRoutePoints,
} from "@/lib/utils";
import { LineLayer } from "@/types/canvas";

interface LineProps {
  id: string;
  layer: LineLayer;
  onPointerDown: (e: React.PointerEvent, id: string) => void;
  selectionColor?: string;
}

/**
 * Renders an SVG connector arrow supporting S-shaped elbow, L-shaped corner,
 * and straight segments with an expanded transparent hit target.
 */
export const Line = ({
  id,
  layer,
  onPointerDown,
  selectionColor,
}: LineProps) => {
  const { x, y, fill } = layer;
  const strokeColor = fill ? colorToCss(fill) : "#000";

  const routePoints = getLineRoutePoints(layer);
  const start = routePoints[0];
  const end = routePoints[routePoints.length - 1];
  const prev = routePoints[Math.max(0, routePoints.length - 2)];

  let totalLength = 0;
  for (let i = 1; i < routePoints.length; i++) {
    totalLength += Math.hypot(
      routePoints[i].x - routePoints[i - 1].x,
      routePoints[i].y - routePoints[i - 1].y,
    );
  }

  const lastDx = end.x - prev.x;
  const lastDy = end.y - prev.y;
  const lastLength = Math.hypot(lastDx, lastDy);
  const angle = Math.atan2(lastDy, lastDx);

  const hasArrowhead = totalLength > 4 && lastLength > 0;
  const headLength = Math.min(14, Math.max(8, totalLength * 0.2));
  const tipInset = hasArrowhead
    ? Math.min(headLength * 0.65, lastLength * 0.85)
    : 0;

  const shaftPoints = routePoints.map((pt, idx) =>
    idx === routePoints.length - 1 && hasArrowhead
      ? {
          x: pt.x - tipInset * Math.cos(angle),
          y: pt.y - tipInset * Math.sin(angle),
        }
      : pt,
  );

  const fullPath = buildConnectorSvgPath(routePoints);
  const shaftPath = buildConnectorSvgPath(shaftPoints);

  const arrowLeftX = end.x - headLength * Math.cos(angle - Math.PI / 6);
  const arrowLeftY = end.y - headLength * Math.sin(angle - Math.PI / 6);
  const arrowRightX = end.x - headLength * Math.cos(angle + Math.PI / 6);
  const arrowRightY = end.y - headLength * Math.sin(angle + Math.PI / 6);
  const arrowPoints = `${end.x},${end.y} ${arrowLeftX},${arrowLeftY} ${arrowRightX},${arrowRightY}`;

  return (
    <g
      onPointerDown={(e) => onPointerDown(e, id)}
      style={{
        transform: `translate(${x}px, ${y}px)`,
      }}
    >
      <path
        d={fullPath}
        fill="none"
        stroke="transparent"
        strokeWidth={16}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {selectionColor && (
        <>
          <path
            d={shaftPath}
            fill="none"
            stroke={selectionColor}
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity={0.45}
          />
          {hasArrowhead && (
            <polygon
              points={arrowPoints}
              fill={selectionColor}
              stroke={selectionColor}
              strokeWidth={4}
              strokeLinejoin="round"
              opacity={0.45}
            />
          )}
        </>
      )}
      {hasArrowhead ? (
        <>
          <path
            className="drop-shadow-md"
            d={shaftPath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polygon
            className="drop-shadow-md"
            points={arrowPoints}
            fill={strokeColor}
            stroke={strokeColor}
            strokeWidth={1.5}
            strokeLinejoin="round"
          />
        </>
      ) : (
        <circle cx={start.x} cy={start.y} r={2.5} fill={strokeColor} />
      )}
    </g>
  );
};
