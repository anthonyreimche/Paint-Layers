// The overlay's pointer handlers against a stand-in API: where a stroke lays
// dabs is core's brush seam (shouldStamp, lineDabs), so these pin that the
// overlay asks core rather than measuring for itself.

import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PointerEvent as ReactPointerEvent } from "react";
import * as brushModule from "../src/brush";
import { PaintOverlay } from "../src/Overlay";
import { initRuntime } from "../src/runtime";
import { initStore, store } from "../src/store";
import type { BrushDab, BrushPoint, BrushTipContribution, PaintDab, SafelightAPI } from "../src/safelight";
import { fakeStore } from "./fake-store";

const strokes = vi.hoisted(() => ({ begun: [] as PaintDab[][], continued: [] as PaintDab[][] }));

vi.mock("../src/persistence", () => ({
  beginStroke: (_id: string | null, dabs: PaintDab[]) => {
    strokes.begun.push(dabs);
    return "a";
  },
  continueStroke: (_id: string, dabs: PaintDab[]) => void strokes.continued.push(dabs),
  endStroke: async () => {},
}));

interface El {
  type: unknown;
  props: Record<string, unknown>;
}

type Handler = (e: ReactPointerEvent<HTMLDivElement>) => void;

const shouldStamp = vi.fn((_last: BrushPoint | null, _cur: BrushPoint, _size: number, _aspect: number, _spacing?: number) => true);
const lineDabs = vi.fn(
  <D extends Omit<BrushDab, "x" | "y" | "strokeStart">>(_from: BrushPoint, _to: BrushPoint, dab: D, _aspect: number, _spacing?: number) => [
    { ...dab, x: 0.2, y: 0.5, strokeStart: true },
    { ...dab, x: 0.3, y: 0.5 },
  ],
);

let tips: BrushTipContribution[];

beforeEach(() => {
  strokes.begun = [];
  strokes.continued = [];
  shouldStamp.mockClear();
  lineDabs.mockClear();
  tips = [];
  const api = {
    react: {
      createElement: (type: unknown, props: Record<string, unknown> | null): El => ({ type, props: props ?? {} }),
      useState: <T>(init: T): [T, (next: T) => void] => [init, () => {}],
      useRef: <T>(init: T) => ({ current: init }),
      useEffect: () => {},
    },
    stores: {
      create: fakeStore,
      useDevelopStore: <U>(selector: (s: { photoId: string }) => U) => selector({ photoId: "p" }),
    },
    cursors: { resolve: () => "crosshair" },
    develop: {
      brush: { defaults: { size: 0.1, feather: 0.5, opacity: 1, flow: 1 }, shouldStamp, lineDabs },
      useBrushTips: () => tips,
      brushTips: () => tips,
      useDevelopOverlay: () => ({
        rect: { x: 0, y: 0, w: 200, h: 100 },
        imageRect: { x: 0, y: 0, w: 200, h: 100 },
        toImage: (x: number, y: number) => ({ x: x / 200, y: y / 100 }),
      }),
      framePoint: (_el: Element, x: number, y: number) => ({ x, y }),
      BrushCursor: () => null,
    },
  };
  // Only what the overlay reads is stood in, so the shape is cast once here.
  initRuntime(api as unknown as SafelightAPI);
  initStore();
  store().setState({ armed: true });
});

function pointer(clientX: number, clientY: number, shiftKey = false): ReactPointerEvent<HTMLDivElement> {
  const target = { setPointerCapture: () => {}, releasePointerCapture: () => {} };
  const e = {
    button: 0,
    clientX,
    clientY,
    shiftKey,
    altKey: false,
    pointerId: 1,
    currentTarget: target,
    preventDefault: () => {},
    stopPropagation: () => {},
  };
  return e as unknown as ReactPointerEvent<HTMLDivElement>;
}

const handlers = () => {
  const el = PaintOverlay() as El | null;
  if (!el) throw new Error("the overlay drew nothing");
  return { down: el.props.onPointerDown as Handler, move: el.props.onPointerMove as Handler };
};

describe("stroke spacing", () => {
  it("asks core's brush whether to stamp, at the round brush's own spacing", () => {
    const { down, move } = handlers();
    down(pointer(20, 50));
    move(pointer(40, 50));
    expect(shouldStamp).toHaveBeenCalledWith({ x: 0.1, y: 0.5 }, { x: 0.2, y: 0.5 }, 0.1, 2, undefined);
    expect(strokes.continued).toHaveLength(1);
  });

  it("passes a tip's spacing to core as a share of the radius", () => {
    tips = [{ id: "tb.fog", label: "Fog", alpha: { width: 1, height: 1, data: new Uint8Array([255]) } }];
    store().getState().pickTip("tb.fog", { spacing: 0.6 });
    const { down, move } = handlers();
    down(pointer(20, 50));
    move(pointer(40, 50));
    expect(shouldStamp.mock.calls[0][4]).toBeCloseTo(1.2, 9);
  });

  it("lays nothing when core says the pointer hasn't gone far enough", () => {
    shouldStamp.mockReturnValueOnce(false);
    const { down, move } = handlers();
    down(pointer(20, 50));
    move(pointer(21, 50));
    expect(strokes.continued).toHaveLength(0);
  });
});

describe("Shift+click line", () => {
  it("lays the brush's dabs at the steps core's lineDabs gives, as one stroke", () => {
    const { down } = handlers();
    down(pointer(20, 50));
    down(pointer(60, 50, true));
    expect(lineDabs).toHaveBeenCalledTimes(1);
    const [from, to, , aspect, spacing] = lineDabs.mock.calls[0];
    expect([from, to, aspect, spacing]).toEqual([{ x: 0.1, y: 0.5 }, { x: 0.3, y: 0.5 }, 2, undefined]);
    const line = strokes.begun[1];
    expect(line.map((d) => [d.x, d.y])).toEqual([
      [0.2, 0.5],
      [0.3, 0.5],
    ]);
    expect(line.filter((d) => d.strokeStart)).toHaveLength(1);
    expect(line[0].strokeStart).toBe(true);
  });
});

describe("no copies of core's brush", () => {
  it("keeps no stamping or line maths of its own", () => {
    for (const name of ["shouldStamp", "lineDabs", "DAB_SPACING", "dabDistance"]) expect(name in brushModule).toBe(false);
  });
});
