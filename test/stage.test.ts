import { describe, expect, it } from "vitest";
import { layersPatch, MAX_LAYERS, type Layer } from "../src/layers";
import { buildStage, EXT_ID, HELPERS, INLINE_GLSL, MODE_COUNT, PARAM, paramKey, STAGE_ID } from "../src/stage";
import type { ProcessingStageContribution } from "../src/safelight";
import { inlineFetches } from "./fetch-budget";

const MODES: Parameters<typeof buildStage>[0] = [
  { id: "normal", label: "Normal" },
  { id: "multiply", label: "Multiply" },
  { id: "screen", label: "Screen" },
];

describe("stage contract", () => {
  const stage = buildStage(MODES);

  it("runs among the effects, per image, under the extension id", () => {
    expect(EXT_ID).toBe("paint-layers");
    expect(stage.id).toBe("paint-layers.composite");
    expect(stage.id).toBe(STAGE_ID);
    expect(stage.phase).toBe("effects");
    expect(stage.presetScope).toBe("per-image");
  });

  it("declares a space so the photo's full range reaches it and passes on unclipped", () => {
    expect(stage.space).toEqual({ encoding: "perceptual" });
  });

  it("reads one paint texture of layers", () => {
    expect(stage.textures).toEqual([{ key: "layers", kind: "paint" }]);
    expect(PARAM.layers).toBe("paint-layers.composite.layers");
  });

  it("declares a mode, opacity and visibility per layer slot", () => {
    expect(MAX_LAYERS).toBe(4);
    expect(stage.uniforms.map((u) => [u.key, u.glslType, u.default])).toEqual(
      [
        ...[0, 1, 2, 3].flatMap((i) => [
          [`mode${i}`, "int", 0],
          [`opacity${i}`, "float", 1],
          [`visible${i}`, "bool", false],
        ]),
        ["highlight", "int", -1],
        ["highlightStrength", "float", 0],
      ],
    );
    expect(paramKey("opacity", 2)).toBe("paint-layers.composite.opacity2");
  });

  it("has no passes and isn't maskable", () => {
    expect(stage.passes).toBeUndefined();
    expect("mask" in stage).toBe(false);
  });
});

/** Core's dormancy test: every listed uniform, as the bag or its default binds
 *  it, equals the value given. */
function dormant(stage: ProcessingStageContribution, bag: Record<string, unknown>): boolean {
  const rest = stage.dormantWhen;
  if (!rest) return false;
  return Object.entries(rest).every(([key, value]) => {
    const qualified = `${stage.id}.${key}`;
    const bound = qualified in bag ? bag[qualified] : stage.uniforms.find((u) => u.key === key)?.default;
    return bound === value;
  });
}

describe("dormancy", () => {
  const stage = buildStage(MODES);
  const painted = (over: Partial<Layer> = {}): Layer => ({
    id: "a",
    name: "A",
    dabs: [{ x: 0.5, y: 0.5, radius: 0.1, erase: false, feather: 0, opacity: 1, flow: 1, color: [1, 0, 0] }],
    mode: 0,
    opacity: 1,
    visible: true,
    ...over,
  });

  it("names only uniforms the stage declares, the hover tint among them", () => {
    const keys = new Set(stage.uniforms.map((u) => u.key));
    expect(Object.keys(stage.dormantWhen ?? {}).every((k) => keys.has(k))).toBe(true);
    expect(stage.dormantWhen).toMatchObject({ highlight: -1 });
  });

  it("rests on a photo that was never painted", () => {
    expect(dormant(stage, {})).toBe(true);
  });

  it("works on a photo painted before 1.2.1, whose empty slots were written visible", () => {
    const bag = {
      [PARAM.layers]: [{ id: "a", name: "A", dabs: painted().dabs }],
      ...Object.fromEntries([0, 1, 2, 3].map((i) => [paramKey("visible", i), true])),
    };
    expect(dormant(stage, bag)).toBe(false);
  });

  it("works on a photo with a visible layer", () => {
    expect(dormant(stage, layersPatch([painted()]))).toBe(false);
  });

  it("rests once every layer is gone or hidden", () => {
    expect(dormant(stage, layersPatch([]))).toBe(true);
    expect(dormant(stage, layersPatch([painted({ visible: false })]))).toBe(true);
  });

  it("works while a hidden layer's row is hovered, so its tint shows", () => {
    expect(dormant(stage, { ...layersPatch([painted({ visible: false })]), [PARAM.highlight]: 0 })).toBe(false);
  });
});

describe("GLSL", () => {
  it("tints the highlighted layer's coverage last, in the masks' hover colour", () => {
    const tint = "if (highlight >= 0) c = mix(c, vec3(0.9, 0.25, 0.25), layers(highlight, srcUv).a * highlightStrength);";
    expect(INLINE_GLSL.endsWith(tint)).toBe(true);
    expect(PARAM.highlight).toBe("paint-layers.composite.highlight");
    expect(PARAM.highlightStrength).toBe("paint-layers.composite.highlightStrength");
  });

  it("composites the four layers bottom to top at source-UV, each behind its visibility", () => {
    const order = [0, 1, 2, 3].map((i) =>
      INLINE_GLSL.indexOf(`if (visible${i}) c = plComposite(c, layers(${i}, srcUv), mode${i}, opacity${i});`),
    );
    expect(order.every((at) => at >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("clamps the base only where a layer covers, and mixes by coverage times opacity", () => {
    expect(HELPERS).toContain("float a = paint.a * clamp(opacity, 0.0, 1.0);");
    expect(HELPERS).toContain("if (a <= 0.0) return c;");
    expect(HELPERS).toContain("return mix(c, slBlend(mode, clamp(c, 0.0, 1.0), paint.rgb), a);");
    expect(INLINE_GLSL).not.toContain("clamp");
  });

  // Layers painted before 1.3.0 store the mode numbers of the blend table
  // Paint Layers kept itself, which is core's order (blend-modes.ts pins it):
  // each layer's number reaches slBlend as stored, so they blend as they did.
  it("blends with core's slBlend, each layer's stored mode number handed on as it is", () => {
    expect(HELPERS).not.toMatch(/if \(mode == /);
    for (const i of [0, 1, 2, 3]) expect(INLINE_GLSL).toContain(`mode${i}, opacity${i})`);
    const stage = buildStage(MODES);
    for (const i of [0, 1, 2, 3]) {
      expect(stage.uniforms.find((u) => u.key === `mode${i}`)).toMatchObject({ glslType: "int", default: 0, range: { min: 0, max: MODE_COUNT - 1 } });
    }
    expect(MODE_COUNT).toBe(16);
  });

  it("names nothing that the host rewrites or provides", () => {
    const helperNames = [...HELPERS.matchAll(/\b(?:float|vec3|vec4)\s+(\w+)\s*\(/g)].map((m) => m[1]);
    expect(helperNames.length).toBeGreaterThan(0);
    for (const name of helperNames) {
      expect(name.startsWith("pl")).toBe(true);
    }
    expect(HELPERS).not.toMatch(/\blayers\b/);
    expect(HELPERS).not.toMatch(/\b(mode|opacity|visible)[0-3]\b/);
  });

  it("is version-independent", () => {
    expect(INLINE_GLSL).not.toContain("#");
    expect(HELPERS).not.toContain("#");
  });
});

describe("GPU cost", () => {
  it("fetches each layer's tile once per pixel, and the hovered layer's while one is tinted", () => {
    expect(inlineFetches(buildStage(MODES))).toBe(5);
    const tinted = INLINE_GLSL.split("\n").filter((line) => line.includes("layers(highlight"));
    expect(tinted).toHaveLength(1);
    expect(tinted[0].startsWith("if (highlight >= 0)")).toBe(true);
  });
});

describe("how each layer's values read in History", () => {
  const stage = buildStage(MODES);

  it("names the blend modes as core's list does, for every slot", () => {
    for (const i of [0, 1, 2, 3]) {
      expect(stage.uniforms.find((u) => u.key === `mode${i}`)?.display).toEqual({ options: ["Normal", "Multiply", "Screen"] });
    }
  });

  it("shows each opacity as the slider does, a percentage", () => {
    for (const i of [0, 1, 2, 3]) {
      expect(stage.uniforms.find((u) => u.key === `opacity${i}`)?.display).toEqual({ scale: 100, unit: "%", decimals: 0 });
    }
  });
});
