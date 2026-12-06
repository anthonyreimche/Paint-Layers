import { describe, expect, it } from "vitest";
import { dabStyle, hexToRgb, makeDab, resolveTip, type BrushState, type TipDynamics } from "../src/brush";

const brush: BrushState = {
  brushSize: 0.08,
  brushFeather: 0.5,
  brushOpacity: 0.7,
  brushFlow: 0.4,
  brushErase: false,
};
const RED: [number, number, number] = [1, 0, 0];
const TIP: TipDynamics = {
  id: "tb.fog",
  spacing: 0.5,
  scatter: 0,
  count: 1,
  sizeJitter: 0,
  angleJitter: 0,
  flowJitter: 0,
  angle: 0,
  followStroke: false,
};

describe("makeDab", () => {
  it("captures the brush settings and colour at paint time", () => {
    expect(makeDab({ x: 0.3, y: 0.6 }, dabStyle(brush, RED, false), false)).toEqual({
      x: 0.3,
      y: 0.6,
      radius: 0.08,
      erase: false,
      feather: 0.5,
      opacity: 0.7,
      flow: 0.4,
      color: [1, 0, 0],
    });
  });

  it("marks the first dab of a stroke", () => {
    expect(makeDab({ x: 0, y: 0 }, dabStyle(brush, RED, false), true).strokeStart).toBe(true);
    expect("strokeStart" in makeDab({ x: 0, y: 0 }, dabStyle(brush, RED, false), false)).toBe(false);
  });

  it("copies the colour rather than sharing it", () => {
    const colour: [number, number, number] = [0.2, 0.4, 0.6];
    const dab = makeDab({ x: 0, y: 0 }, dabStyle(brush, colour, false), false);
    colour[0] = 1;
    expect(dab.color).toEqual([0.2, 0.4, 0.6]);
  });

  it("erases from Alt or from the Erase toggle", () => {
    expect(dabStyle(brush, RED, true).erase).toBe(true);
    expect(dabStyle({ ...brush, brushErase: true }, RED, false).erase).toBe(true);
  });

  it("names the tip on the dab that starts the stroke only", () => {
    const style = dabStyle({ ...brush, tip: TIP }, RED, false);
    expect(style.tip).toBe("tb.fog");
    expect(makeDab({ x: 0, y: 0 }, style, true)).toMatchObject({ tip: "tb.fog", strokeStart: true });
    expect("tip" in makeDab({ x: 0, y: 0 }, style, false)).toBe(false);
    expect("tip" in dabStyle(brush, RED, false)).toBe(false);
  });
});

describe("brush colour", () => {
  it("reads a colour input's hex as display-encoded 0–1", () => {
    expect(hexToRgb("#ff8000")).toEqual([1, 128 / 255, 0]);
    expect(hexToRgb("#FFFFFF")).toEqual([1, 1, 1]);
  });

  it("reads anything else as white", () => {
    expect(hexToRgb("red")).toEqual([1, 1, 1]);
    expect(hexToRgb("#fff")).toEqual([1, 1, 1]);
  });
});

describe("resolving the tip", () => {
  const stored = {
    tip: "tb.fog" as string | null,
    brushSpacing: 0.3,
    brushScatter: 0.1,
    brushCount: 2,
    brushSizeJitter: 0.2,
    brushAngle: 0.5,
    brushAngleJitter: 0.4,
    brushFollowStroke: true,
    brushFlowJitter: 0.6,
  };

  it("gives the stored dynamics when the tip is registered", () => {
    expect(resolveTip(stored, ["a", "tb.fog"])).toEqual({
      id: "tb.fog",
      spacing: 0.3,
      scatter: 0.1,
      count: 2,
      sizeJitter: 0.2,
      angle: 0.5,
      angleJitter: 0.4,
      followStroke: true,
      flowJitter: 0.6,
    });
  });

  it("is round when the tip is unset or its extension is off", () => {
    expect(resolveTip({ ...stored, tip: null }, ["tb.fog"])).toBeUndefined();
    expect(resolveTip(stored, ["other"])).toBeUndefined();
  });
});
