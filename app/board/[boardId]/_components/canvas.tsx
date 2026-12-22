"use client";

import { nanoid } from "nanoid";
import { useCallback, useMemo, useState, useEffect } from "react";
import { LiveMap, LiveObject } from "@liveblocks/client";
import { Eye, Grid3X3, LocateFixed } from "lucide-react";

import { 
  useHistory, 
  useCanUndo, 
  useCanRedo,
  useMutation,
  useStorage,
  useOthersMapped,
  useSelf,
} from "@/liveblocks.config";
import { 
  colorToCss,
  connectionIdToColor, 
  findIntersectingLayersWithRectangle, 
  findNearestAnchorPoint,
  getLayerAnchorPoint,
  getLineEndpoints,
  penPointsToPathLayer, 
  pointerEventToCanvasPoint, 
  pointsToLineGeometry,
  resizeBounds,
} from "@/lib/utils";
import { 
  Camera, 
  CanvasMode, 
  CanvasState, 
  Color,
  InsertableLayerType,
  Layer,
  LayerType,
  LineBinding,
  LineLayer,
  LineStyle,
  Point,
  Side,
  XYWH,
} from "@/types/canvas";
import { useDisableScrollBounce } from "@/hooks/use-disable-scroll-bounce";
import { useDeleteLayers } from "@/hooks/use-delete-layers";

import { Info } from "./info";
import { Path } from "./path";
import { Toolbar } from "./toolbar";
import { Participants } from "./participants";
import { LayerPreview } from "./layer-preview";
import { SelectionBox } from "./selection-box";
import { SelectionTools } from "./selection-tools";
import { CursorsPresence } from "./cursors-presence";
import { ConnectorPreview } from "./connector-preview";

const MAX_LAYERS = 100;

function syncConnectedLines(
  liveLayers: LiveMap<string, LiveObject<Layer>>,
  changedIds: Set<string>,
) {
  if (changedIds.size === 0) {
    return;
  }

  liveLayers.forEach((layer) => {
    if (layer.get("type") !== LayerType.Line) {
      return;
    }

    const lineLayer = layer as LiveObject<LineLayer>;
    const startBinding = lineLayer.get("startBinding");
    const endBinding = lineLayer.get("endBinding");

    const startChanged = Boolean(startBinding && changedIds.has(startBinding.layerId));
    const endChanged = Boolean(endBinding && changedIds.has(endBinding.layerId));

    if (!startChanged && !endChanged) {
      return;
    }

    const endpoints = getLineEndpoints(lineLayer.toObject());
    const startTarget = startBinding ? liveLayers.get(startBinding.layerId) : undefined;
    const endTarget = endBinding ? liveLayers.get(endBinding.layerId) : undefined;

    const nextStart = startBinding && startTarget
      ? getLayerAnchorPoint(startTarget.toObject(), startBinding.side)
      : endpoints.start;
    const nextEnd = endBinding && endTarget
      ? getLayerAnchorPoint(endTarget.toObject(), endBinding.side)
      : endpoints.end;

    lineLayer.update(pointsToLineGeometry(nextStart, nextEnd));
  });
}

interface CanvasProps {
  boardId: string;
};

export const Canvas = ({
  boardId,
}: CanvasProps) => {
  const layerIds = useStorage((root) => root.layerIds);
  const canWrite = useSelf((me) => me.canWrite);

  const pencilDraft = useSelf((me) => me.presence.pencilDraft);
  const [canvasState, setCanvasState] = useState<CanvasState>({
    mode: CanvasMode.None,
  });
  const [hoverPoint, setHoverPoint] = useState<Point | null>(null);
  const [camera, setCamera] = useState<Camera>({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(true);
  const [lastUsedColor, setLastUsedColor] = useState<Color>({
    r: 13,
    g: 148,
    b: 136,
  });
  const [lastUsedLineStyle, setLastUsedLineStyle] = useState<LineStyle>("elbow");

 

  useDisableScrollBounce();
  const history = useHistory();
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();

  const insertLayer = useMutation((
    { storage, setMyPresence },
    layerType: InsertableLayerType,
    position: Point,
  ) => {
    const liveLayers = storage.get("layers");
    if (liveLayers.size >= MAX_LAYERS) {
      return;
    }

    const liveLayerIds = storage.get("layerIds");
    const layerId = nanoid();
    const layer = new LiveObject({
      type: layerType,
      x: position.x,
      y: position.y,
      height: 100,
      width: 100,
      fill: lastUsedColor,
    });

    liveLayerIds.push(layerId);
    liveLayers.set(layerId, layer);

    setMyPresence({ selection: [layerId] }, { addToHistory: true });
    setCanvasState({ mode: CanvasMode.None });
  }, [lastUsedColor]);

  const insertLine = useMutation((
    { storage, setMyPresence },
    start: Point,
    end: Point,
    startBinding?: LineBinding,
    endBinding?: LineBinding,
  ) => {
    const liveLayers = storage.get("layers");
    if (liveLayers.size >= MAX_LAYERS) {
      return;
    }

    const liveLayerIds = storage.get("layerIds");
    const layerId = nanoid();
    const lineData: LineLayer = {
      type: LayerType.Line,
      ...pointsToLineGeometry(start, end),
      fill: lastUsedColor,
      lineStyle: lastUsedLineStyle,
      ...(startBinding ? { startBinding } : {}),
      ...(endBinding ? { endBinding } : {}),
    };

    liveLayerIds.push(layerId);
    liveLayers.set(layerId, new LiveObject<Layer>(lineData));

    setMyPresence({ selection: [layerId] }, { addToHistory: true });
    setCanvasState({ mode: CanvasMode.None });
  }, [lastUsedColor, lastUsedLineStyle]);

  const startLineInsert = useMutation((
    { storage },
    point: Point,
  ) => {
    const snap = findNearestAnchorPoint(
      point,
      layerIds,
      storage.get("layers").toImmutable(),
    );
    const origin = snap ? snap.point : point;

    setCanvasState({
      mode: CanvasMode.Inserting,
      layerType: LayerType.Line,
      origin,
      current: origin,
      startBinding: snap?.binding,
    });
  }, [layerIds]);

  const updateLineInsert = useMutation((
    { storage },
    point: Point,
  ) => {
    if (
      canvasState.mode !== CanvasMode.Inserting ||
      canvasState.layerType !== LayerType.Line ||
      !canvasState.origin
    ) {
      return;
    }

    const snap = findNearestAnchorPoint(
      point,
      layerIds,
      storage.get("layers").toImmutable(),
    );

    setCanvasState({
      ...canvasState,
      current: snap ? snap.point : point,
      endBinding: snap?.binding,
    });
  }, [canvasState, layerIds]);

  const translateSelectedLayers = useMutation((
    { storage, self },
    point: Point,
  ) => {
    if (canvasState.mode !== CanvasMode.Translating) {
      return;
    }

    const offset = {
      x: point.x - canvasState.current.x,
      y: point.y - canvasState.current.y,
    };

    const liveLayers = storage.get("layers");
    const selectedSet = new Set(self.presence.selection);
    const movedIds = new Set<string>();

    for (const id of self.presence.selection) {
      const layer = liveLayers.get(id);

      if (!layer) {
        continue;
      }

      if (layer.get("type") === LayerType.Line) {
        const lineLayer = layer as LiveObject<LineLayer>;
        const startBinding = lineLayer.get("startBinding");
        const endBinding = lineLayer.get("endBinding");
        const startBoundInSelection = Boolean(startBinding && selectedSet.has(startBinding.layerId));
        const endBoundInSelection = Boolean(endBinding && selectedSet.has(endBinding.layerId));

        if (!startBoundInSelection && !endBoundInSelection) {
          if (startBinding) lineLayer.delete("startBinding");
          if (endBinding) lineLayer.delete("endBinding");
          lineLayer.update({
            x: lineLayer.get("x") + offset.x,
            y: lineLayer.get("y") + offset.y,
          });
        } else {
          if (startBinding && !startBoundInSelection) {
            lineLayer.delete("startBinding");
          }
          if (endBinding && !endBoundInSelection) {
            lineLayer.delete("endBinding");
          }
          const endpoints = getLineEndpoints(lineLayer.toObject());
          const nextStart = startBoundInSelection
            ? endpoints.start
            : { x: endpoints.start.x + offset.x, y: endpoints.start.y + offset.y };
          const nextEnd = endBoundInSelection
            ? endpoints.end
            : { x: endpoints.end.x + offset.x, y: endpoints.end.y + offset.y };
          lineLayer.update(pointsToLineGeometry(nextStart, nextEnd));
        }
        continue;
      }

      layer.update({
        x: layer.get("x") + offset.x,
        y: layer.get("y") + offset.y,
      });
      movedIds.add(id);
    }

    syncConnectedLines(liveLayers, movedIds);
    setCanvasState({ mode: CanvasMode.Translating, current: point });
  }, 
  [
    canvasState,
  ]);

  const unselectLayers = useMutation((
    { self, setMyPresence }
  ) => {
    if (self.presence.selection.length > 0) {
      setMyPresence({ selection: [] }, { addToHistory: true });
    }
  }, []);

  const updateSelectionNet = useMutation((
    { storage, setMyPresence },
    current: Point,
    origin: Point,
  ) => {
    const layers = storage.get("layers").toImmutable();
    setCanvasState({
      mode: CanvasMode.SelectionNet,
      origin,
      current,
    });

    const ids = findIntersectingLayersWithRectangle(
      layerIds,
      layers,
      origin,
      current,
    );

    setMyPresence({ selection: ids });
  }, [layerIds]);

  const startMultiSelection = useCallback((
    current: Point,
    origin: Point,
  ) => {
    if (
      Math.abs(current.x - origin.x) + Math.abs(current.y - origin.y) > 5
    ) {
      setCanvasState({
        mode: CanvasMode.SelectionNet,
        origin,
        current,
      });
    }
  }, []);

  const continueDrawing = useMutation((
    { self, setMyPresence },
    point: Point,
    e: React.PointerEvent,
  ) => {
    const { pencilDraft } = self.presence;

    if (
      canvasState.mode !== CanvasMode.Pencil ||
      e.buttons !== 1 ||
      pencilDraft == null
    ) {
      return;
    }

    setMyPresence({
      cursor: point,
      pencilDraft:
        pencilDraft.length === 1 &&
        pencilDraft[0][0] === point.x &&
        pencilDraft[0][1] === point.y
          ? pencilDraft
          : [...pencilDraft, [point.x, point.y, e.pressure]],
    });
  }, [canvasState.mode]);

  const insertPath = useMutation((
    { storage, self, setMyPresence }
  ) => {
    const liveLayers = storage.get("layers");
    const { pencilDraft } = self.presence;

    if (
      pencilDraft == null ||
      pencilDraft.length < 2 ||
      liveLayers.size >= MAX_LAYERS
    ) {
      setMyPresence({ pencilDraft: null });
      return;
    }

    const id = nanoid();
    liveLayers.set(
      id,
      new LiveObject(penPointsToPathLayer(
        pencilDraft,
        lastUsedColor,
      )),
    );

    const liveLayerIds = storage.get("layerIds");
    liveLayerIds.push(id);

    setMyPresence({ pencilDraft: null });
    setCanvasState({ mode: CanvasMode.Pencil });
  }, [lastUsedColor]);

  const startDrawing = useMutation((
    { setMyPresence },
    point: Point,
    pressure: number,
  ) => {
    setMyPresence({
      pencilDraft: [[point.x, point.y, pressure]],
      penColor: lastUsedColor,
    })
  }, [lastUsedColor]);

  const resizeSelectedLayer = useMutation((
    { storage, self },
    point: Point,
  ) => {
    if (canvasState.mode !== CanvasMode.Resizing) {
      return;
    }

    const bounds = resizeBounds(
      canvasState.initialBounds,
      canvasState.corner,
      point,
    );

    const liveLayers = storage.get("layers");
    const targetId = self.presence.selection[0];
    const layer = liveLayers.get(targetId);

    if (layer) {
      layer.update(bounds);
      syncConnectedLines(liveLayers, new Set([targetId]));
    };
  }, [canvasState]);

  const updateLineEndpoint = useMutation((
    { storage, self },
    point: Point,
  ) => {
    if (canvasState.mode !== CanvasMode.LineEndpoint) {
      return;
    }

    const liveLayers = storage.get("layers");
    const layer = liveLayers.get(self.presence.selection[0]);

    if (!layer || layer.get("type") !== LayerType.Line) {
      return;
    }

    const lineLayer = layer as LiveObject<LineLayer>;
    const snap = findNearestAnchorPoint(
      point,
      layerIds,
      liveLayers.toImmutable(),
    );
    const nextPoint = snap ? snap.point : point;
    const endpoints = getLineEndpoints(lineLayer.toObject());

    if (canvasState.endpoint === "start") {
      if (snap) {
        lineLayer.set("startBinding", snap.binding);
      } else {
        lineLayer.delete("startBinding");
      }
      lineLayer.update(pointsToLineGeometry(nextPoint, endpoints.end));
    } else {
      if (snap) {
        lineLayer.set("endBinding", snap.binding);
      } else {
        lineLayer.delete("endBinding");
      }
      lineLayer.update(pointsToLineGeometry(endpoints.start, nextPoint));
    }
  }, [canvasState, layerIds]);

  const onLineEndpointPointerDown = useCallback((
    endpoint: "start" | "end",
  ) => {
    if (!canWrite) return;
    history.pause();
    setCanvasState({
      mode: CanvasMode.LineEndpoint,
      endpoint,
    });
  }, [canWrite, history]);

  const onResizeHandlePointerDown = useCallback((
    corner: Side,
    initialBounds: XYWH,
  ) => {
    if (!canWrite) return;
    history.pause();
    setCanvasState({
      mode: CanvasMode.Resizing,
      initialBounds,
      corner,
    });
  }, [canWrite, history]);

  const onWheel = useCallback((e: React.WheelEvent) => {
    setCamera((camera) => ({
      x: camera.x - e.deltaX,
      y: camera.y - e.deltaY,
    }));
  }, []);

  const onPointerMove = useMutation((
    { setMyPresence }, 
    e: React.PointerEvent
  ) => {
    e.preventDefault();

    const current = pointerEventToCanvasPoint(e, camera);

    if (!canWrite) {
      setHoverPoint(null);
      setMyPresence({ cursor: current });
      return;
    }

    const isConnectingLine =
      (canvasState.mode === CanvasMode.Inserting && canvasState.layerType === LayerType.Line) ||
      canvasState.mode === CanvasMode.LineEndpoint;

    setHoverPoint(isConnectingLine ? current : null);

    if (canvasState.mode === CanvasMode.Pressing) {
      startMultiSelection(current, canvasState.origin);
    } else if (canvasState.mode === CanvasMode.SelectionNet) {
      updateSelectionNet(current, canvasState.origin);
    } else if (canvasState.mode === CanvasMode.Translating) {
      translateSelectedLayers(current);
    } else if (canvasState.mode === CanvasMode.Resizing) {
      resizeSelectedLayer(current);
    } else if (canvasState.mode === CanvasMode.LineEndpoint) {
      updateLineEndpoint(current);
    } else if (
      canvasState.mode === CanvasMode.Inserting &&
      canvasState.layerType === LayerType.Line &&
      canvasState.origin
    ) {
      updateLineInsert(current);
    } else if (canvasState.mode === CanvasMode.Pencil) {
      continueDrawing(current, e);
    }

    setMyPresence({ cursor: current });
  }, 
  [
    canWrite,
    continueDrawing,
    camera,
    canvasState,
    resizeSelectedLayer,
    translateSelectedLayers,
    startMultiSelection,
    updateLineEndpoint,
    updateLineInsert,
    updateSelectionNet,
  ]);

  const onPointerLeave = useMutation(({ setMyPresence }) => {
    setHoverPoint(null);
    setMyPresence({ cursor: null });
  }, []);

  const onPointerDown = useCallback((
    e: React.PointerEvent,
  ) => {
    if (!canWrite) return;
    const point = pointerEventToCanvasPoint(e, camera);

    if (canvasState.mode === CanvasMode.Inserting) {
      if (canvasState.layerType === LayerType.Line) {
        startLineInsert(point);
      }
      return;
    }

    if (canvasState.mode === CanvasMode.Pencil) {
      startDrawing(point, e.pressure);
      return;
    }

    setCanvasState({ origin: point, mode: CanvasMode.Pressing });
  }, [camera, canWrite, canvasState, setCanvasState, startDrawing, startLineInsert]);

  const onPointerUp = useMutation((
    {},
    e
  ) => {
    if (!canWrite) return;
    const point = pointerEventToCanvasPoint(e, camera);

    if (
      canvasState.mode === CanvasMode.None ||
      canvasState.mode === CanvasMode.Pressing
    ) {
      unselectLayers();
      setCanvasState({
        mode: CanvasMode.None,
      });
    } else if (canvasState.mode === CanvasMode.Pencil) {
      insertPath();
    } else if (canvasState.mode === CanvasMode.Inserting) {
      if (canvasState.layerType === LayerType.Line) {
        const startPoint = canvasState.origin ?? point;
        const endPoint = canvasState.current ?? point;
        const distance = Math.hypot(
          endPoint.x - startPoint.x,
          endPoint.y - startPoint.y,
        );

        if (distance >= 5) {
          insertLine(
            startPoint,
            endPoint,
            canvasState.startBinding,
            canvasState.endBinding,
          );
        } else {
          insertLine(
            startPoint,
            { x: startPoint.x + 120, y: startPoint.y },
            canvasState.startBinding,
          );
        }
        setHoverPoint(null);
      } else {
        insertLayer(canvasState.layerType, point);
      }
    } else {
      setHoverPoint(null);
      setCanvasState({
        mode: CanvasMode.None,
      });
    }

    history.resume();
  }, 
  [
    canWrite,
    setCanvasState,
    camera,
    canvasState,
    history,
    insertLayer,
    insertLine,
    unselectLayers,
    insertPath
  ]);

  const selections = useOthersMapped((other) => other.presence.selection);

  const onLayerPointerDown = useMutation((
    { self, setMyPresence },
    e: React.PointerEvent,
    layerId: string,
  ) => {
    if (
      !canWrite ||
      canvasState.mode === CanvasMode.Pencil ||
      canvasState.mode === CanvasMode.Inserting
    ) {
      return;
    }

    history.pause();
    e.stopPropagation();

    const point = pointerEventToCanvasPoint(e, camera);

    if (!self.presence.selection.includes(layerId)) {
      setMyPresence({ selection: [layerId] }, { addToHistory: true });
    }
    setCanvasState({ mode: CanvasMode.Translating, current: point });
  }, 
  [
    canWrite,
    setCanvasState,
    camera,
    history,
    canvasState.mode,
  ]);

  const layerIdsToColorSelection = useMemo(() => {
    const layerIdsToColorSelection: Record<string, string> = {};

    for (const user of selections) {
      const [connectionId, selection] = user;

      for (const layerId of selection) {
        layerIdsToColorSelection[layerId] = connectionIdToColor(connectionId)
      }
    }

    return layerIdsToColorSelection;
  }, [selections]);

  const deleteLayers = useDeleteLayers();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!canWrite) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const isEditingText =
        target?.isContentEditable ||
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA";

      if (e.key.toLowerCase() === "z" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        if (e.shiftKey) {
          history.redo();
        } else {
          history.undo();
        }
        return;
      }

      if (isEditingText || e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      switch (e.key.toLowerCase()) {
        case "backspace":
        case "delete":
          deleteLayers();
          break;
        case "v":
          setCanvasState({ mode: CanvasMode.None });
          break;
        case "t":
          setCanvasState({ mode: CanvasMode.Inserting, layerType: LayerType.Text });
          break;
        case "n":
          setCanvasState({ mode: CanvasMode.Inserting, layerType: LayerType.Note });
          break;
        case "r":
          setCanvasState({ mode: CanvasMode.Inserting, layerType: LayerType.Rectangle });
          break;
        case "o":
          setCanvasState({ mode: CanvasMode.Inserting, layerType: LayerType.Ellipse });
          break;
        case "l":
          setCanvasState({ mode: CanvasMode.Inserting, layerType: LayerType.Line });
          break;
        case "p":
          setCanvasState({ mode: CanvasMode.Pencil });
          break;
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [canWrite, deleteLayers, history]);

  return (
    <main
      className="h-full w-full relative bg-[#F7F7F5] touch-none overflow-hidden"
      style={
        showGrid
          ? {
              backgroundImage: "radial-gradient(#CBD5E1 1.25px, transparent 1.25px)",
              backgroundSize: "24px 24px",
              backgroundPosition: `${camera.x}px ${camera.y}px`,
            }
          : undefined
      }
    >
      <Info boardId={boardId} canEdit={canWrite} />
      <Participants boardId={boardId} />
      {canWrite ? (
        <>
          <Toolbar
            canvasState={canvasState}
            setCanvasState={setCanvasState}
            canRedo={canRedo}
            canUndo={canUndo}
            undo={history.undo}
            redo={history.redo}
          />
          <SelectionTools
            camera={camera}
            setLastUsedColor={setLastUsedColor}
            setLastUsedLineStyle={setLastUsedLineStyle}
          />
        </>
      ) : (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-x-2 rounded-2xl bg-slate-950/90 backdrop-blur-md border border-slate-800 px-4 py-2.5 text-xs font-medium text-slate-200 shadow-xl">
          <Eye className="h-3.5 w-3.5 text-teal-400" />
          <span>View only — you can pan and inspect this canvas</span>
        </div>
      )}

      <div className="hidden sm:flex absolute bottom-5 left-4 z-10 items-center gap-x-2 bg-white/95 backdrop-blur-md border border-stone-200/90 shadow-lg shadow-slate-900/5 rounded-2xl px-3 py-2 text-xs font-medium text-slate-600">
        <span className="h-2 w-2 rounded-full bg-teal-500" />
        <span>
          {layerIds.length} {layerIds.length === 1 ? "object" : "objects"}
        </span>
      </div>

      <div className="hidden sm:flex absolute bottom-5 right-4 z-10 items-center gap-x-1.5 bg-white/95 backdrop-blur-md border border-stone-200/90 shadow-lg shadow-slate-900/5 rounded-2xl p-1.5">
        <button
          type="button"
          onClick={() => setShowGrid((prev) => !prev)}
          className={`inline-flex items-center gap-x-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors ${
            showGrid
              ? "bg-teal-50 text-teal-700"
              : "text-slate-600 hover:bg-stone-100"
          }`}
        >
          <Grid3X3 className="h-3.5 w-3.5" />
          Grid
        </button>
        {(camera.x !== 0 || camera.y !== 0) && (
          <button
            type="button"
            onClick={() => setCamera({ x: 0, y: 0 })}
            className="inline-flex items-center gap-x-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition-colors"
          >
            <LocateFixed className="h-3.5 w-3.5" />
            Recenter
          </button>
        )}
      </div>

      <svg
        className="h-[100vh] w-[100vw]"
        onWheel={onWheel}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        <g
          style={{
            transform: `translate(${camera.x}px, ${camera.y}px)`
          }}
        >
          {layerIds.map((layerId) => (
            <LayerPreview
              key={layerId}
              id={layerId}
              onLayerPointerDown={onLayerPointerDown}
              selectionColor={layerIdsToColorSelection[layerId]}
              readOnly={!canWrite}
            />
          ))}
          {canWrite && (
            <>
              <SelectionBox
                onResizeHandlePointerDown={onResizeHandlePointerDown}
                onLineEndpointPointerDown={onLineEndpointPointerDown}
              />
              {((canvasState.mode === CanvasMode.Inserting &&
                canvasState.layerType === LayerType.Line) ||
                canvasState.mode === CanvasMode.LineEndpoint) && (
                <ConnectorPreview
                  layerIds={layerIds}
                  hoverPoint={hoverPoint}
                  origin={
                    canvasState.mode === CanvasMode.Inserting
                      ? canvasState.origin
                      : undefined
                  }
                  current={
                    canvasState.mode === CanvasMode.Inserting
                      ? canvasState.current
                      : undefined
                  }
                  startBinding={
                    canvasState.mode === CanvasMode.Inserting
                      ? canvasState.startBinding
                      : undefined
                  }
                  endBinding={
                    canvasState.mode === CanvasMode.Inserting
                      ? canvasState.endBinding
                      : undefined
                  }
                  lineStyle={lastUsedLineStyle}
                  color={lastUsedColor}
                />
              )}
            </>
          )}
          {canvasState.mode === CanvasMode.SelectionNet && canvasState.current != null && (
            <rect
              className="fill-teal-500/10 stroke-teal-600 stroke-[1.5]"
              x={Math.min(canvasState.origin.x, canvasState.current.x)}
              y={Math.min(canvasState.origin.y, canvasState.current.y)}
              width={Math.abs(canvasState.origin.x - canvasState.current.x)}
              height={Math.abs(canvasState.origin.y - canvasState.current.y)}
            />
          )}
          <CursorsPresence />
          {pencilDraft != null && pencilDraft.length > 0 && (
            <Path
              points={pencilDraft}
              fill={colorToCss(lastUsedColor)}
              x={0}
              y={0}
            />
          )}
        </g>
      </svg>
    </main>
  );
};
