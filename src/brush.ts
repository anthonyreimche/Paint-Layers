// The brush's pure stroke model: dabs are captured in source-UV with the brush
// settings and colour frozen at paint time. Where they land along a stroke or
// a Shift+click line, and how a brush tip scatters, shrinks, turns and thins
// them, is core's brush seam (api.develop.brush: shouldStamp, lineDabs,
// tipSpacing, tipDabs). The first dab of each stroke carries `strokeStart`, so
// core caps every stroke's opacity on its own and stacks the strokes, and
// names the tip.

import type { BrushTipSettings, PaintDab } from "./safelight";

export interface Point {
  x: number;
  y: number;
}

/** A tip's dynamics as a stroke lays them, each one set: fractions of the
 *  diameter for `spacing` and `scatter`, 0 to 1 for the jitters, radians for
 *  `angle`. */
export interface TipDynamics extends Required<BrushTipSettings> {
  id: string;
}

/** Core's shared brush state (develop-store fields); `tip` is set when the
 *  brush stamps a registered tip, absent for the round brush. */
export interface BrushState {
  brushSize: number;
  brushFeather: number;
  brushOpacity: number;
  brushFlow: number;
  brushErase: boolean;
  tip?: TipDynamics;
}

/** The stored tip settings a stroke reads. */
export interface StoredTip {
  tip: string | null;
  brushSpacing: number;
  brushScatter: number;
  brushCount: number;
  brushSizeJitter: number;
  brushAngle: number;
  brushAngleJitter: number;
  brushFollowStroke: boolean;
  brushFlowJitter: number;
}

/** The dynamics to stroke with: the stored tip when something still registers
 *  it, otherwise none (the round brush; the stored id is kept for when its
 *  extension is back). */
export function resolveTip(s: StoredTip, registeredIds: readonly string[]): TipDynamics | undefined {
  if (s.tip === null || !registeredIds.includes(s.tip)) return undefined;
  return {
    id: s.tip,
    spacing: s.brushSpacing,
    scatter: s.brushScatter,
    count: s.brushCount,
    sizeJitter: s.brushSizeJitter,
    angleJitter: s.brushAngleJitter,
    flowJitter: s.brushFlowJitter,
    angle: s.brushAngle,
    followStroke: s.brushFollowStroke,
  };
}

export type Colour = [number, number, number];

export interface Dab extends PaintDab {
  opacity: number;
  flow: number;
}

/** A dab without its place, as core's lineDabs takes it: the brush and colour
 *  at paint time, and the tip's id when the brush stamps one. */
export type DabStyle = Omit<Dab, "x" | "y" | "strokeStart">;

export function dabStyle(brush: BrushState, colour: Readonly<Colour>, altKey: boolean): DabStyle {
  return {
    radius: brush.brushSize,
    erase: altKey || brush.brushErase,
    feather: brush.brushFeather,
    opacity: brush.brushOpacity,
    flow: brush.brushFlow,
    color: [colour[0], colour[1], colour[2]],
    ...(brush.tip ? { tip: brush.tip.id } : {}),
  };
}

/** A dab of `style` at `p`. Only a stroke's first dab names the tip; the
 *  stroke's other dabs take it from that one. */
export function makeDab(p: Point, style: DabStyle, strokeStart: boolean): Dab {
  const { tip, ...rest } = style;
  return {
    x: p.x,
    y: p.y,
    ...rest,
    color: [style.color[0], style.color[1], style.color[2]],
    ...(strokeStart ? { strokeStart: true, ...(tip === undefined ? {} : { tip }) } : {}),
  };
}

/** A colour input's "#rrggbb" as display-encoded sRGB, 0 to 1; white for
 *  anything else. */
export function hexToRgb(hex: string): Colour {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return [1, 1, 1];
  return [parseInt(m[1], 16) / 255, parseInt(m[2], 16) / 255, parseInt(m[3], 16) / 255];
}

/** HSL (degrees, percent, percent) as the "#rrggbb" the brush paints with. */
export function hslToHex(hue: number, saturation: number, lightness: number): string {
  const s = saturation / 100;
  const l = lightness / 100;
  const a = s * Math.min(l, 1 - l);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(Math.min(1, Math.max(0, v)) * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}
