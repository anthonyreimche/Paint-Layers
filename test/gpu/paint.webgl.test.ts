// The stage on the real renderer (run via `npm run test:gpu`): it compiles with
// core's paint texture, an unpainted photo is a bit-exact no-op, a painted
// layer composites as core's CPU reference of its blend modes says for every
// mode, by the mode numbers layers painted before 1.3.0 stored, layers stack
// bottom to top, and pixels no layer covers keep their full range.
//
// Read at "pre-output" in the perceptual space: float32 `c` as every stage
// left it, sign and headroom intact, so the base frame (no stage) is the `c`
// the stage received and the CPU mirror starts from it.

import { describe, expect, it } from "vitest";
import { buildStage, PARAM, paramKey } from "@paint/stage";
import { MODE, blend, type BlendModeId, type Rgb } from "@/rendering/blend-modes";
import { CURRENT_PROCESS_VERSION } from "@/catalog/types";
import {
  OPEN_PROBE,
  type Frame,
  floatImage,
  identityParams,
  rendererBuildError,
  withRenderer,
} from "@/rendering/webgl/webgl.test-support";

/** The mode numbers Paint Layers 1.2.1 stored, from its own blend table:
 *  core's numbering must keep each one's meaning. */
const STORED: Readonly<Record<BlendModeId, number>> = {
  normal: 0,
  multiply: 1,
  screen: 2,
  overlay: 3,
  darken: 4,
  lighten: 5,
  colorDodge: 6,
  colorBurn: 7,
  hardLight: 8,
  softLight: 9,
  difference: 10,
  exclusion: 11,
  hue: 12,
  saturation: 13,
  color: 14,
  luminosity: 15,
};

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

/** One layer over `c`, as the stage's plComposite lays it: the blend sees `c`
 *  clamped to 0–1, mixed in by coverage times opacity. */
function compositeLayer(c: Rgb, paint: readonly [number, number, number, number], mode: number, opacity: number): Rgb {
  const a = paint[3] * clamp01(opacity);
  if (a <= 0) return c;
  const b = blend(mode, [clamp01(c[0]), clamp01(c[1]), clamp01(c[2])], [paint[0], paint[1], paint[2]]);
  return [c[0] + (b[0] - c[0]) * a, c[1] + (b[1] - c[1]) * a, c[2] + (b[2] - c[2]) * a];
}

const W = 64;
const H = 16;
const STAGE = buildStage();

// Columns of differing colour, some past white and below black, so the blend
// sees its clamp and an unpainted pixel shows any clip.
const SOURCE = floatImage(W, H, (x, y) => {
  const t = x / (W - 1);
  return [0.05 + 1.3 * t, 0.9 - 0.8 * t + 0.02 * y, x % 8 === 0 ? -0.08 : 0.35 + 0.3 * Math.sin(x)];
});

// Exact in the RGBA8 paint texture.
const q = (v: number): number => Math.round(v * 255) / 255;
const COLOUR: Rgb = [q(0.85), q(0.3), q(0.6)];

const dab = (x: number, radius: number, color: Rgb) => ({
  x,
  y: 0.5,
  radius,
  erase: false,
  feather: 0,
  opacity: 1,
  flow: 1,
  strokeStart: true,
  color: [color[0], color[1], color[2]],
});

/** Covers the whole 4:1 frame. */
const FULL = (color: Rgb) => [dab(0.5, 3, color)];

/** The first `n` slots shown, as the panel writes a listed layer; an empty
 *  slot's uniform default hides it. */
const shown = (n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [paramKey("visible", i), true]));

function frame(bag: Record<string, unknown> | null): Frame {
  return withRenderer({ stages: bag ? [STAGE] : [], pipeline: OPEN_PROBE }, (renderer) => {
    renderer.setImage(SOURCE);
    renderer.setParams(identityParams({ processVersion: CURRENT_PROCESS_VERSION }));
    if (bag) renderer.setContributedParams(bag);
    const f = renderer.readFloatFrame("pre-output", Infinity, { encoding: "perceptual" });
    if (!f) throw new Error("readFloatFrame returned null");
    return f;
  });
}

const pixel = (f: Frame, x: number, y: number): Rgb => {
  const o = (y * f.width + x) * 4;
  return [f.data[o], f.data[o + 1], f.data[o + 2]];
};

/** Worst channel error against `want` over the interior (tile edges aside). */
function worst(got: Frame, base: Frame, want: (c: Rgb) => Rgb): number {
  let err = 0;
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      const expected = want(pixel(base, x, y));
      const actual = pixel(got, x, y);
      for (let ch = 0; ch < 3; ch++) err = Math.max(err, Math.abs(actual[ch] - expected[ch]));
    }
  }
  return err;
}

describe("paint layers on the GPU", () => {
  it("compiles with the paint texture", () => {
    expect(rendererBuildError({ stages: [STAGE] })).toBeNull();
  });

  it("is a bit-exact no-op with no layers", () => {
    expect(frame({}).data).toEqual(frame(null).data);
  });

  it("tints a highlighted layer's coverage toward the masks' hover red, hidden or not", () => {
    const base = frame(null);
    const out = frame({
      [PARAM.layers]: [{ id: "a", name: "A", dabs: FULL(COLOUR) }],
      [paramKey("visible", 0)]: false,
      [PARAM.highlight]: 0,
      [PARAM.highlightStrength]: 0.5,
    });
    const red: Rgb = [0.9, 0.25, 0.25];
    const err = worst(out, base, (c) => [0, 1, 2].map((ch) => c[ch] + (red[ch] - c[ch]) * 0.5) as Rgb);
    expect(err).toBeLessThan(5e-3);
  });

  it("is a bit-exact no-op with its one layer hidden", () => {
    const hidden = frame({
      [PARAM.layers]: [{ id: "a", name: "A", dabs: FULL(COLOUR) }],
      [paramKey("visible", 0)]: false,
    });
    expect(hidden.data).toEqual(frame(null).data);
  });

  it("numbers the modes as layers painted before 1.3.0 stored them", () => {
    for (const [id, n] of Object.entries(STORED)) expect(MODE[id as BlendModeId], id).toBe(n);
  });

  for (const id of Object.keys(STORED) as BlendModeId[]) {
    it(`composites a ${id} layer at 60 % as core's reference does`, () => {
      const base = frame(null);
      const out = frame({
        [PARAM.layers]: [{ id: "a", name: "A", dabs: FULL(COLOUR) }],
        ...shown(1),
        [paramKey("mode", 0)]: STORED[id],
        [paramKey("opacity", 0)]: 0.6,
      });
      const err = worst(out, base, (c) => compositeLayer(c, [...COLOUR, 1], STORED[id], 0.6));
      console.log(`[paint-gpu] ${id}: max error ${err.toExponential(2)}`);
      expect(err).toBeLessThan(5e-3);
    });
  }

  it("stacks layers bottom to top", () => {
    const grey: Rgb = [q(0.5), q(0.5), q(0.5)];
    const base = frame(null);
    const out = frame({
      [PARAM.layers]: [
        { id: "a", name: "A", dabs: FULL(COLOUR) },
        { id: "b", name: "B", dabs: FULL(grey) },
      ],
      ...shown(2),
      [paramKey("mode", 0)]: MODE.normal,
      [paramKey("opacity", 0)]: 0.5,
      [paramKey("mode", 1)]: MODE.multiply,
    });
    const err = worst(out, base, (c) =>
      compositeLayer(compositeLayer(c, [...COLOUR, 1], MODE.normal, 0.5), [...grey, 1], MODE.multiply, 1),
    );
    console.log(`[paint-gpu] two layers: max error ${err.toExponential(2)}`);
    expect(err).toBeLessThan(5e-3);
  });

  it("leaves pixels no layer covers exactly as they were, past white and below black", () => {
    const base = frame(null);
    // Radius 1.2 image heights at x 0.25 on a 4:1 frame reaches x 0.55.
    const out = frame({
      [PARAM.layers]: [{ id: "a", name: "A", dabs: [dab(0.25, 1.2, COLOUR)] }],
      ...shown(1),
      [paramKey("mode", 0)]: MODE.multiply,
    });
    let overRange = 0;
    let changed = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const b = pixel(base, x, y);
        const o = pixel(out, x, y);
        if (x > 0.65 * W) {
          expect(o).toEqual(b);
          if (b.some((v) => v > 1 || v < 0)) overRange++;
        } else if (x < 0.4 * W && o.some((v, ch) => Math.abs(v - b[ch]) > 1e-3)) {
          changed++;
        }
      }
    }
    expect(overRange).toBeGreaterThan(0);
    expect(changed).toBeGreaterThan(0);
  });
});
