// Session state: whether the brush is on, the layer chosen for painting, the
// brush colour and the brush's own settings. Not part of the photo's edit —
// the layers themselves live in the paramBag (persistence.ts).

import type { AppStore, BrushTipSettings } from "./safelight";
import { hslToHex } from "./brush";
import { api } from "./runtime";

/** The brush a dab is stamped with: size is a radius in image-height units,
 *  the rest 0 to 1. */
export interface BrushSettings {
  brushSize: number;
  brushFeather: number;
  brushOpacity: number;
  brushFlow: number;
  brushErase: boolean;
}

/** The tip dynamics, in the units a tip's own settings use (BrushTipSettings):
 *  fractions of the diameter, 0 to 1 jitters, the angle in radians. */
export interface BrushDynamics {
  brushSpacing: number;
  brushScatter: number;
  brushCount: number;
  brushSizeJitter: number;
  brushAngle: number;
  brushAngleJitter: number;
  brushFollowStroke: boolean;
  brushFlowJitter: number;
}

export const DYNAMICS_DEFAULTS: Readonly<BrushDynamics> = {
  brushSpacing: 0.25,
  brushScatter: 0,
  brushCount: 1,
  brushSizeJitter: 0,
  brushAngle: 0,
  brushAngleJitter: 0,
  brushFollowStroke: false,
  brushFlowJitter: 0,
};

export function dynamicsOf(b: BrushTipSettings | undefined): BrushDynamics {
  return {
    brushSpacing: b?.spacing ?? DYNAMICS_DEFAULTS.brushSpacing,
    brushScatter: b?.scatter ?? DYNAMICS_DEFAULTS.brushScatter,
    brushCount: b?.count ?? DYNAMICS_DEFAULTS.brushCount,
    brushSizeJitter: b?.sizeJitter ?? DYNAMICS_DEFAULTS.brushSizeJitter,
    brushAngle: b?.angle ?? DYNAMICS_DEFAULTS.brushAngle,
    brushAngleJitter: b?.angleJitter ?? DYNAMICS_DEFAULTS.brushAngleJitter,
    brushFollowStroke: b?.followStroke ?? DYNAMICS_DEFAULTS.brushFollowStroke,
    brushFlowJitter: b?.flowJitter ?? DYNAMICS_DEFAULTS.brushFlowJitter,
  };
}

const within = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** `patch` held to the ranges BrushTipSettings gives: a typed value or a tip's
 *  own setting past them would lay thousands of dabs, or none. */
export function clampDynamics(patch: Partial<BrushDynamics>): Partial<BrushDynamics> {
  const out = { ...patch };
  if (out.brushSpacing !== undefined) out.brushSpacing = within(out.brushSpacing, 0.01, 10);
  if (out.brushScatter !== undefined) out.brushScatter = within(out.brushScatter, 0, 10);
  if (out.brushCount !== undefined) out.brushCount = within(Math.round(out.brushCount), 1, 16);
  if (out.brushSizeJitter !== undefined) out.brushSizeJitter = within(out.brushSizeJitter, 0, 1);
  if (out.brushAngleJitter !== undefined) out.brushAngleJitter = within(out.brushAngleJitter, 0, 1);
  if (out.brushFlowJitter !== undefined) out.brushFlowJitter = within(out.brushFlowJitter, 0, 1);
  return out;
}

export interface PaintState extends BrushSettings, BrushDynamics {
  /** The chosen brush tip's id; null is the round brush. Kept while the
   *  extension that registers it is off. */
  tip: string | null;
  armed: boolean;
  activeLayerId: string | null;
  /** The "#rrggbb" the brush paints with, derived from the three below. */
  color: string;
  /** The colour field's channels, kept whole so a grey or a black does not
   *  lose the hue and saturation it was reached from. Degrees, percent,
   *  percent. */
  colourHue: number;
  colourSaturation: number;
  colourLightness: number;
  /** A brush slider is being dragged: the overlay shows the brush at the
   *  view's centre. */
  brushPreview: boolean;
  setArmed(v: boolean): void;
  toggleArmed(): void;
  setActiveLayer(id: string | null): void;
  setColourChannels(c: { hue: number; saturation: number; lightness: number }): void;
  setBrushSize(v: number): void;
  setBrushFeather(v: number): void;
  setBrushOpacity(v: number): void;
  setBrushFlow(v: number): void;
  setBrushErase(v: boolean): void;
  setBrushPreview(v: boolean): void;
  /** Picks a tip (null for Round). A tip loads its own brush settings, each
   *  one it leaves out taking its default; Round leaves the dynamics alone. */
  pickTip(id: string | null, brush?: BrushTipSettings): void;
  setBrushDynamics(patch: Partial<BrushDynamics>): void;
}

let instance: AppStore<PaintState> | null = null;

export function initStore(): AppStore<PaintState> {
  const { defaults: brush } = api().develop.brush;
  instance = api().stores.create<PaintState>((set) => ({
    armed: false,
    activeLayerId: null,
    color: "#ffffff",
    colourHue: 0,
    colourSaturation: 0,
    colourLightness: 100,
    brushSize: brush.size,
    brushFeather: brush.feather,
    brushOpacity: brush.opacity,
    brushFlow: brush.flow,
    brushErase: false,
    brushPreview: false,
    tip: null,
    ...DYNAMICS_DEFAULTS,
    setArmed: (armed) => set({ armed }),
    toggleArmed: () => set((s) => ({ armed: !s.armed })),
    setActiveLayer: (activeLayerId) => set({ activeLayerId }),
    setColourChannels: ({ hue, saturation, lightness }) =>
      set({
        color: hslToHex(hue, saturation, lightness),
        colourHue: hue,
        colourSaturation: saturation,
        colourLightness: lightness,
      }),
    setBrushSize: (brushSize) => set({ brushSize }),
    setBrushFeather: (brushFeather) => set({ brushFeather }),
    setBrushOpacity: (brushOpacity) => set({ brushOpacity }),
    setBrushFlow: (brushFlow) => set({ brushFlow }),
    setBrushErase: (brushErase) => set({ brushErase }),
    setBrushPreview: (brushPreview) => set({ brushPreview }),
    pickTip: (id, brush) => set(id === null ? { tip: null } : { tip: id, ...clampDynamics(dynamicsOf(brush)) }),
    setBrushDynamics: (patch) => set(clampDynamics(patch)),
  }));
  return instance;
}

export function store(): AppStore<PaintState> {
  if (!instance) throw new Error("[paint-layers] store used before activate()");
  return instance;
}
