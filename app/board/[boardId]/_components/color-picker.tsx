"use client";

import { Color } from "@/types/canvas";
import { colorToCss } from "@/lib/utils";

interface ColorPickerProps {
  onChange: (color: Color) => void;
}

const STUDIO_SWATCHES: Color[] = [
  { r: 13, g: 148, b: 136 },   // Teal
  { r: 244, g: 63, b: 94 },    // Coral Rose
  { r: 254, g: 240, b: 138 },  // Sticky Yellow
  { r: 16, g: 185, b: 129 },   // Emerald
  { r: 14, g: 165, b: 233 },   // Sky
  { r: 245, g: 158, b: 11 },   // Amber
  { r: 139, g: 92, b: 246 },   // Violet
  { r: 15, g: 23, b: 42 },     // Midnight
  { r: 226, g: 232, b: 240 },  // Mist
  { r: 255, g: 255, b: 255 },  // White
];

export const ColorPicker = ({
  onChange,
}: ColorPickerProps) => {
  return (
    <div
      className="grid grid-cols-5 gap-1.5 items-center pr-2.5 mr-2 border-r border-slate-800"
    >
      {STUDIO_SWATCHES.map((swatch, idx) => (
        <ColorButton
          key={idx}
          color={swatch}
          onClick={onChange}
        />
      ))}
    </div>
  );
};

interface ColorButtonProps {
  onClick: (color: Color) => void;
  color: Color;
}

const ColorButton = ({
  onClick,
  color,
}: ColorButtonProps) => {
  return (
    <button
      type="button"
      className="w-6 h-6 items-center flex justify-center hover:scale-110 transition-transform duration-150"
      onClick={() => onClick(color)}
    >
      <div
        className="h-6 w-6 rounded-full border border-white/25 shadow-sm"
        style={{ background: colorToCss(color) }}
      />
    </button>
  );
};
