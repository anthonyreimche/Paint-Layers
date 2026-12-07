// The GPU stage: the photo's paint layers, baked by core into one paint
// texture, composited over `c` bottom (layer 0) to top with core's W3C blend
// modes (slBlend, api.develop.blendModes). It declares a perceptual space so it
// adds no clip of its own: a display stage without one has `c` clipped to
// [0, 1] for it and everything after it, which would cost every unpainted
// pixel its range. On [0, 1] the perceptual encoding is the display encoding,
// so the blend maths sees what it was written for; the base is clamped only
// inside plComposite, where a layer covers.
//
// Identifier rules: uniform and texture keys are rewritten into the stage's
// namespace by whole-identifier replace, so the GLSL below uses `layers`,
// `mode0`…`visible3`, `highlight` and `highlightStrength` only as those, and the helpers' names carry a `pl`
// prefix that no engine helper uses.

import type { BlendModeInfo, ProcessingStageContribution, UniformDeclaration } from "./safelight";

export const EXT_ID = "paint-layers";
export const STAGE_ID = `${EXT_ID}.composite`;

/** The most layers core's paint texture bakes. */
export const MAX_LAYERS = 4;

/** Core's blend modes (api.develop.blendModes): a layer stores its mode's
 *  number, which slBlend takes. */
export const MODE_COUNT = 16;

export const LAYER_DEFAULTS = { mode: 0, opacity: 1, visible: true } as const;

/** A slot no layer fills is hidden, so a photo with no visible layer leaves
 *  the stage dormant. Photos painted before 1.2.1 wrote every slot visible
 *  and so keep the stage, whatever their layers. */
export const EMPTY_SLOT_VISIBLE = false;

export type SlotKey = "mode" | "opacity" | "visible";

/** A layer slot's qualified param-bag key, e.g. "paint-layers.composite.mode2". */
export const paramKey = (key: SlotKey, slot: number): string => `${STAGE_ID}.${key}${slot}`;

export const PARAM = {
  layers: `${STAGE_ID}.layers`,
  /** View-only (api.develop.setViewValues): the layer slot tinted while its
   *  row is hovered, and how strongly, as the masks' coverage is. */
  highlight: `${STAGE_ID}.highlight`,
  highlightStrength: `${STAGE_ID}.highlightStrength`,
} as const;

/** The masks' hover tint: core's coverage colour and its full strength. */
export const HIGHLIGHT_COLOUR = [0.9, 0.25, 0.25] as const;
export const HIGHLIGHT_STRENGTH = 0.5;

const HIGHLIGHT_UNIFORMS: UniformDeclaration[] = [
  {
    key: "highlight",
    glslType: "int",
    default: -1,
    range: { min: -1, max: MAX_LAYERS - 1, step: 1 },
    label: "Highlighted layer",
  },
  { key: "highlightStrength", glslType: "float", default: 0, range: { min: 0, max: 1 }, label: "Highlight strength" },
];

const SLOTS = Array.from({ length: MAX_LAYERS }, (_, i) => i);

const slotUniforms = (i: number, blendModes: readonly BlendModeInfo[]): UniformDeclaration[] => [
  {
    key: `mode${i}`,
    glslType: "int",
    default: LAYER_DEFAULTS.mode,
    range: { min: 0, max: MODE_COUNT - 1, step: 1 },
    label: `Layer ${i + 1} blend mode`,
    display: { options: blendModes.map((m) => m.label) },
  },
  {
    key: `opacity${i}`,
    glslType: "float",
    default: LAYER_DEFAULTS.opacity,
    range: { min: 0, max: 1 },
    label: `Layer ${i + 1} opacity`,
    display: { scale: 100, unit: "%", decimals: 0 },
  },
  { key: `visible${i}`, glslType: "bool", default: EMPTY_SLOT_VISIBLE, label: `Layer ${i + 1} visible` },
];

export const HELPERS = `
vec3 plComposite(vec3 c, vec4 paint, int mode, float opacity) {
  float a = paint.a * clamp(opacity, 0.0, 1.0);
  if (a <= 0.0) return c;
  return mix(c, slBlend(mode, clamp(c, 0.0, 1.0), paint.rgb), a);
}`;

const [hr, hg, hb] = HIGHLIGHT_COLOUR;

export const INLINE_GLSL = [
  ...SLOTS.map((i) => `if (visible${i}) c = plComposite(c, layers(${i}, srcUv), mode${i}, opacity${i});`),
  `if (highlight >= 0) c = mix(c, vec3(${hr}, ${hg}, ${hb}), layers(highlight, srcUv).a * highlightStrength);`,
].join("\n");

export function buildStage(blendModes: readonly BlendModeInfo[]): ProcessingStageContribution {
  return {
    id: STAGE_ID,
    name: "Paint Layers",
    phase: "effects",
    presetScope: "per-image",
    space: { encoding: "perceptual" },
    uniforms: [...SLOTS.flatMap((i) => slotUniforms(i, blendModes)), ...HIGHLIGHT_UNIFORMS],
    textures: [{ key: "layers", kind: "paint" }],
    helpers: HELPERS,
    glsl: INLINE_GLSL,
    // A hovered hidden layer is still tinted, so the hover keeps the stage in.
    dormantWhen: {
      ...Object.fromEntries(SLOTS.map((i) => [`visible${i}`, EMPTY_SLOT_VISIBLE])),
      highlight: -1,
    },
  };
}
