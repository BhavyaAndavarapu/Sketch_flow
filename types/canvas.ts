export type Color = {
  r: number;
  g: number;
  b: number;
};

export type Camera = {
  x: number;
  y: number;
};

export enum LayerType {
  Rectangle,
  Ellipse,
  Path,
  Text,
  Note,
  Line,
};

export type RectangleLayer = {
  type: LayerType.Rectangle;
  x: number;
  y: number;
  height: number;
  width: number;
  fill: Color;
  value?: string;
};

export type EllipseLayer = {
  type: LayerType.Ellipse;
  x: number;
  y: number;
  height: number;
  width: number;
  fill: Color;
  value?: string;
};

export type PathLayer = {
  type: LayerType.Path;
  x: number;
  y: number;
  height: number;
  width: number;
  fill: Color;
  points: number[][];
  value?: string;
};

export type TextLayer = {
  type: LayerType.Text;
  x: number;
  y: number;
  height: number;
  width: number;
  fill: Color;
  value?: string;
};

export type NoteLayer = {
  type: LayerType.Note;
  x: number;
  y: number;
  height: number;
  width: number;
  fill: Color;
  value?: string;
};

export type LineBinding = {
  layerId: string;
  side: Side;
};

export type LineStyle = "elbow" | "corner" | "straight";

export type LineLayer = {
  type: LayerType.Line;
  x: number;
  y: number;
  height: number;
  width: number;
  fill: Color;
  lineStyle?: LineStyle;
  flipX?: boolean;
  flipY?: boolean;
  startBinding?: LineBinding;
  endBinding?: LineBinding;
  value?: string;
};

export type Point = {
  x: number;
  y: number;
};

export type XYWH = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export enum Side {
  Top = 1,
  Bottom = 2,
  Left = 4,
  Right = 8,
};

export type InsertableLayerType =
  | LayerType.Ellipse
  | LayerType.Rectangle
  | LayerType.Text
  | LayerType.Note
  | LayerType.Line;

export type CanvasState = 
  | {
      mode: CanvasMode.None;
    }
  | {
      mode: CanvasMode.SelectionNet,
      origin: Point;
      current?: Point;
    }
  | {
      mode: CanvasMode.Translating,
      current: Point;
    }
  | {
      mode: CanvasMode.Inserting,
      layerType: InsertableLayerType;
      origin?: Point;
      current?: Point;
      startBinding?: LineBinding;
      endBinding?: LineBinding;
    }
  | {
      mode: CanvasMode.LineEndpoint,
      endpoint: "start" | "end";
    }
  | {
      mode: CanvasMode.Pencil,
    }
  | {
      mode: CanvasMode.Pressing,
      origin: Point;
    }
  | {
      mode: CanvasMode.Resizing,
      initialBounds: XYWH;
      corner: Side;
    };

export enum CanvasMode {
  None,
  Pressing,
  SelectionNet,
  Translating,
  Inserting,
  Resizing,
  Pencil,
  LineEndpoint,
};

export type Layer =
  | RectangleLayer
  | EllipseLayer
  | PathLayer
  | TextLayer
  | NoteLayer
  | LineLayer