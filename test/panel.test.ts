// The panel's element tree against a stand-in React that records elements
// instead of rendering them: which controls it builds and the text it shows.
// Hooks hand back their initial values, or the ones a test queues.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";
import { PaintPanel } from "../src/Panel";
import { PAINT_TOOL } from "../src/Overlay";
import { layersPatch, type Layer } from "../src/layers";
import { initRuntime } from "../src/runtime";
import { initStore, store } from "../src/store";
import { paintLayersCss } from "../src/styles";
import type {
  BrushTipContribution,
  BrushTipPickerProps,
  ButtonProps,
  CanvasTool,
  ColourFieldProps,
  ListProps,
  ListRowProps,
  SafelightAPI,
  TextProps,
  ToggleProps,
  UITokens,
} from "../src/safelight";
import { fakeStore } from "./fake-store";
import { fakeI18n } from "./fake-i18n";

interface El {
  type: unknown;
  props: Record<string, unknown>;
  children: unknown[];
}

const isEl = (n: unknown): n is El => typeof n === "object" && n !== null && "type" in n && "children" in n;

function all(node: unknown): El[] {
  if (Array.isArray(node)) return node.flatMap(all);
  if (!isEl(node)) return [];
  return [node, ...all(node.props.label), ...all(node.props.children), ...all(node.children)];
}

function text(node: unknown): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  return isEl(node) ? text(node.props.children) + text(node.children) : "";
}

const Button: ComponentType<ButtonProps> = () => null;
const Toggle: ComponentType<ToggleProps> = () => null;
const List: ComponentType<ListProps> = () => null;
const ListRow: ComponentType<ListRowProps> = () => null;
const BrushTipPicker: ComponentType<BrushTipPickerProps> = () => null;
const Select = () => null;
// Core's list (api.develop.blendModes), in its order.
const BLEND_MODES = [
  "Normal",
  "Multiply",
  "Screen",
  "Overlay",
  "Darken",
  "Lighten",
  "Colour Dodge",
  "Colour Burn",
  "Hard Light",
  "Soft Light",
  "Difference",
  "Exclusion",
  "Hue",
  "Saturation",
  "Colour",
  "Luminosity",
].map((label) => ({ id: label.toLowerCase(), label }));
const ColourField: ComponentType<ColourFieldProps> = () => null;
const Text: ComponentType<TextProps> = () => null;
const Panel = () => null;
const Slider = () => null;

let bag: Record<string, unknown>;
let tips: BrushTipContribution[];
let queued: unknown[];
let committed: string[];
let details: (string | undefined)[];
let hovered: unknown[];
let effects: (() => unknown)[];
let canvasHeld: boolean;
let pickHeld: boolean;
let tools: (CanvasTool | null)[];
let refs: { current: unknown }[];
let refAt: number;
let escapes: (() => void)[];

function useRef<T>(init: T): { current: T } {
  if (refAt >= refs.length) refs.push({ current: init });
  return refs[refAt++] as { current: T };
}

function useState<T>(init: T): [T, (next: T) => void] {
  return [queued.length > 0 ? (queued.shift() as T) : init, (next) => void hovered.push(next)];
}

beforeEach(() => {
  bag = {};
  tips = [];
  queued = [];
  committed = [];
  details = [];
  hovered = [];
  effects = [];
  canvasHeld = true;
  pickHeld = false;
  tools = [];
  refs = [];
  refAt = 0;
  escapes = [];
  const develop = {
    get paramBag() {
      return bag;
    },
    setDynParams: (patch: Record<string, unknown>) => {
      bag = { ...bag, ...patch };
    },
    commitEdit: async (label: string, options?: { detail?: string }) => void (committed.push(label), details.push(options?.detail)),
  };
  const useDevelopStore = Object.assign(
    <U>(selector: (s: { paramBag: Record<string, unknown> }) => U) => selector({ paramBag: bag }),
    { getState: () => develop },
  );
  const api = {
    react: {
      createElement: (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): El => ({
        type,
        props: props ?? {},
        children,
      }),
      useState,
      useRef,
      useEffect: (effect: () => unknown) => void effects.push(effect),
    },
    ui: {
      tokens: {},
      Button,
      Toggle,
      Select,
      ColourField,
      Text,
      List,
      ListRow,
      onEscape: (handler: () => void) => {
        escapes.push(handler);
        return () => void escapes.splice(escapes.indexOf(handler), 1);
      },
    },
    components: { Panel, Slider },
    i18n: fakeI18n().i18n,
    stores: {
      create: fakeStore,
      useDevelopStore,
    },
    develop: {
      brush: { defaults: { size: 0.1, feather: 0.5, opacity: 1, flow: 1 } },
      useBrushTips: () => tips,
      useCanvasToolHeld: () => canvasHeld,
      usePickDragHeld: () => pickHeld,
      setCanvasTool: (tool: CanvasTool | null) => void tools.push(tool),
      BrushTipPicker,
      blendModes: BLEND_MODES,
    },
  };
  // Only what the panel reads is stood in, so the shape is cast once here.
  initRuntime(api as unknown as SafelightAPI);
  initStore();
});

const layer = (over: Partial<Layer> = {}): Layer => ({
  id: "a",
  name: "Glow",
  dabs: [{ x: 0.5, y: 0.5, radius: 0.1, erase: false, feather: 0, opacity: 1, flow: 1, color: [1, 0, 0] }],
  mode: 0,
  opacity: 1,
  visible: true,
  ...over,
});

const render = (): El[] => {
  refAt = 0;
  return all(PaintPanel());
};
const runEffects = () => {
  for (const effect of effects.splice(0)) effect();
};
const byText = (els: El[], s: string): El[] => els.filter((e) => text(e) === s);

describe("panel controls", () => {
  it("builds Add Layer, Paint, Reset and Clear Layer from the kit's Button", () => {
    bag = layersPatch([layer()]);
    const els = render();
    const [add] = byText(els, "+ Add Layer");
    expect(add.type).toBe(Button);
    expect(add.props).toMatchObject({ full: true, disabled: false });
    const [paint] = byText(els, "Paint");
    expect(paint.type).toBe(Button);
    expect(paint.props).toMatchObject({ size: "sm" });
    const [reset] = byText(els, "Reset");
    expect(reset.type).toBe(Button);
    expect(reset.props).toMatchObject({ variant: "ghost", size: "sm", title: "Reset this layer's blend mode and opacity" });
    const [clear] = byText(els, "Clear Layer");
    expect(clear.type).toBe(Button);
    expect(clear.props).toMatchObject({ size: "sm", full: true, disabled: false });
  });

  it("disables Add Layer at the layer limit and says why", () => {
    bag = layersPatch([0, 1, 2, 3].map((i) => layer({ id: `l${i}`, name: `L${i}` })));
    const [add] = byText(render(), "+ Add Layer");
    expect(add.props).toMatchObject({ disabled: true, title: "Layer limit reached (4)" });
  });

  it("builds Erase and Follow stroke from the kit's Toggle, with no raw checkbox", () => {
    tips = [{ id: "tb.fog", label: "Fog", alpha: { width: 1, height: 1, data: new Uint8Array([255]) } }];
    store().setState({ armed: true, tip: "tb.fog" });
    const els = render();
    const toggles = els.filter((e) => e.type === Toggle);
    expect(toggles.map((t) => text(t.props.label))).toEqual(["Follow stroke", "Erase"]);
    expect(toggles[1].props.ariaLabel).toBe("Erase");
    expect(els.some((e) => e.type === "input")).toBe(false);
  });
});

describe("canvas hold", () => {
  const colourField = (els: El[]) => els.filter((e) => e.type === ColourField);

  it("turns the brush off when another tool takes the canvas", () => {
    store().setState({ armed: true });
    canvasHeld = false;
    render();
    runEffects();
    expect(store().getState().armed).toBe(false);
  });

  it("keeps the brush and its colour field while the field's eyedropper holds the canvas", () => {
    store().setState({ armed: true });
    canvasHeld = false;
    pickHeld = true;
    render();
    runEffects();
    expect(store().getState().armed).toBe(true);
    expect(colourField(render())).toHaveLength(1);
  });

  it("takes the canvas back for the brush once the eyedropper has picked", () => {
    store().setState({ armed: true });
    canvasHeld = false;
    pickHeld = true;
    const [field] = colourField(render());
    const props = field.props as unknown as ColourFieldProps;
    props.onChange({ hue: 200, saturation: 50, lightness: 40 });
    props.onCommit?.();
    expect(tools).toEqual([PAINT_TOOL]);
    expect(store().getState()).toMatchObject({ colourHue: 200, colourSaturation: 50, colourLightness: 40 });
  });

  const pickingThenLetGo = (clickInField: boolean) => {
    store().setState({ armed: true });
    canvasHeld = false;
    pickHeld = true;
    const els = render();
    runEffects();
    if (clickInField) {
      const [wrap] = els.filter((e) => typeof e.props.onClickCapture === "function" && colourField(all(e.children)).length === 1);
      (wrap.props.onClickCapture as () => void)();
    }
    pickHeld = false;
    render();
    runEffects();
  };

  it("hands the canvas back to the brush when the eyedropper is clicked off", () => {
    pickingThenLetGo(true);
    expect(store().getState().armed).toBe(true);
    expect(tools).toEqual([PAINT_TOOL]);
  });

  it("hands the canvas back to the brush when Escape cancels the eyedropper", () => {
    store().setState({ armed: true });
    canvasHeld = false;
    pickHeld = true;
    render();
    runEffects();
    expect(escapes).toHaveLength(1);
    escapes[escapes.length - 1]();
    expect(tools).toEqual([PAINT_TOOL]);
    expect(store().getState().armed).toBe(true);
  });

  it("leaves Escape alone while the eyedropper is off", () => {
    store().setState({ armed: true });
    render();
    runEffects();
    expect(escapes).toHaveLength(0);
  });

  it("turns the brush off when another tool takes the canvas from the eyedropper", () => {
    pickingThenLetGo(false);
    expect(store().getState().armed).toBe(false);
    expect(tools).toEqual([]);
  });

  describe("a click in the colour field long before", () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    it("does not count as cancelling a pick that another tool ends later", () => {
      store().setState({ armed: true });
      canvasHeld = false;
      pickHeld = true;
      const els = render();
      runEffects();
      const [wrap] = els.filter((e) => typeof e.props.onClickCapture === "function");
      (wrap.props.onClickCapture as () => void)();
      vi.runAllTimers();
      pickHeld = false;
      render();
      runEffects();
      expect(store().getState().armed).toBe(false);
      expect(tools).toEqual([]);
    });
  });

  it("leaves the canvas alone when the colour changes without a pick", () => {
    store().setState({ armed: true });
    const [field] = colourField(render());
    (field.props as unknown as ColourFieldProps).onCommit?.();
    expect(tools).toEqual([]);
  });
});

describe("status line", () => {
  it("keeps a long layer name to one line, cut with an ellipsis, with the whole of it in the tooltip", () => {
    const name = "Sky glow — a very long layer name that g";
    bag = layersPatch([layer({ name })]);
    store().setState({ armed: true });
    const [status] = render().filter((e) => e.type === Text);
    expect(status.props).toMatchObject({ size: "xs", tone: "muted", truncate: true, title: `Paint on ${name}` });
    expect(text(status)).toBe(`Paint on ${name}`);
  });

  it("counts the layers while the brush is off", () => {
    const [status] = render().filter((e) => e.type === Text);
    expect(text(status)).toBe("0/4 layers");
  });
});

describe("help text", () => {
  it("puts the brush keys in Erase's tooltip, not a caption beside it", () => {
    store().setState({ armed: true });
    const els = render();
    const [erase] = els.filter((e) => e.type === Toggle);
    const label = erase.props.label;
    expect(isEl(label) && label.props.title).toBe("Alt erase · [ ] size · ⇧ feather · , . opacity · ⇧, ⇧. flow");
    expect(els.some((e) => e.type === "span" && text(e).includes("Alt erase") && !e.props.title)).toBe(false);
  });

  it("tells where more brushes come from in the Round tip's tooltip, not a hint line", () => {
    store().setState({ armed: true });
    const els = render();
    expect(els.some((e) => text(e).includes("Install Texture Brushes"))).toBe(false);
    const [picker] = els.filter((e) => e.type === BrushTipPicker);
    expect(picker.props.roundTitle).toBe("Round. Install Texture Brushes for fog, cloud and other brushes");
  });

  it("titles the Round tip plainly once other tips are installed", () => {
    tips = [{ id: "tb.fog", label: "Fog", alpha: { width: 1, height: 1, data: new Uint8Array([255]) } }];
    store().setState({ armed: true });
    const [picker] = render().filter((e) => e.type === BrushTipPicker);
    expect(picker.props.roundTitle).toBe("Round");
  });
});

describe("brush tips", () => {
  const fog: BrushTipContribution = {
    id: "tb.fog",
    label: "Fog",
    alpha: { width: 1, height: 1, data: new Uint8Array([255]) },
    brush: { spacing: 0.6, count: 3 },
  };

  it("offers the tips in core's picker, with the picked one as its value", () => {
    tips = [fog];
    store().setState({ armed: true, tip: "tb.fog" });
    const els = render();
    const [picker] = els.filter((e) => e.type === BrushTipPicker);
    expect(picker.props).toMatchObject({ tips, value: "tb.fog" });
    expect(els.some((e) => e.type === "img" || e.props["aria-label"] === "Fog")).toBe(false);
  });

  it("shows a tip that is no longer registered as the round brush", () => {
    store().setState({ armed: true, tip: "tb.gone" });
    const [picker] = render().filter((e) => e.type === BrushTipPicker);
    expect(picker.props.value).toBeNull();
  });

  it("runs Spacing and Scatter to 10 times the diameter, as far as a tip's settings may go", () => {
    const rain: BrushTipContribution = { ...fog, id: "tb.rain", brush: { scatter: 2.5 } };
    tips = [rain];
    store().getState().pickTip("tb.rain", rain.brush);
    store().setState({ armed: true });
    const sliders = render().filter((e) => e.type === Slider);
    const spacing = sliders.find((s) => s.props.label === "Spacing");
    const scatter = sliders.find((s) => s.props.label === "Scatter");
    expect(spacing?.props).toMatchObject({ min: 1, max: 1000 });
    expect(scatter?.props).toMatchObject({ min: 0, max: 1000, value: 250, defaultValue: 250 });
  });

  const typeInto = (label: string, v: number) => {
    const slider = render().find((e) => e.type === Slider && e.props.label === label);
    (slider?.props.onChange as (v: number) => void)(v);
  };

  it("holds a typed value to the slider's range, as a tip's settings allow", () => {
    tips = [fog];
    store().getState().pickTip("tb.fog", fog.brush);
    store().setState({ armed: true });
    typeInto("Count", 500);
    typeInto("Spacing", 1200);
    expect(store().getState()).toMatchObject({ brushCount: 16, brushSpacing: 10 });
    typeInto("Spacing", 0);
    typeInto("Count", 2.6);
    typeInto("Scatter", -40);
    typeInto("Size jitter", 250);
    typeInto("Angle", 400);
    expect(store().getState()).toMatchObject({
      brushSpacing: 0.01,
      brushCount: 3,
      brushScatter: 0,
      brushSizeJitter: 1,
      brushAngle: Math.PI,
    });
  });

  it("holds the round brush's typed values to their sliders' ranges", () => {
    store().setState({ armed: true });
    typeInto("Size", 500);
    typeInto("Opacity", 0);
    typeInto("Flow", 300);
    typeInto("Feather", -5);
    expect(store().getState()).toMatchObject({ brushSize: 0.5, brushOpacity: 0.01, brushFlow: 1, brushFeather: 0 });
  });

  it("keeps a tip's own settings within the brush tip ranges", () => {
    store().getState().pickTip("tb.wild", { spacing: 0, scatter: 40, count: 99, sizeJitter: 3, flowJitter: -1 });
    expect(store().getState()).toMatchObject({
      brushSpacing: 0.01,
      brushScatter: 10,
      brushCount: 16,
      brushSizeJitter: 1,
      brushFlowJitter: 0,
    });
    store().getState().setBrushDynamics({ brushCount: 500, brushAngleJitter: 7 });
    expect(store().getState()).toMatchObject({ brushCount: 16, brushAngleJitter: 1 });
  });

  it("loads a picked tip's own settings, and Round clears the tip", () => {
    tips = [fog];
    store().setState({ armed: true });
    const [picker] = render().filter((e) => e.type === BrushTipPicker);
    const onChange = picker.props.onChange as BrushTipPickerProps["onChange"];
    onChange("tb.fog", fog);
    expect(store().getState()).toMatchObject({ tip: "tb.fog", brushSpacing: 0.6, brushCount: 3 });
    onChange(null, null);
    expect(store().getState().tip).toBeNull();
  });
});

describe("layer list", () => {
  const rows = (els: El[]) => els.filter((e) => e.type === ListRow);
  const two = () =>
    layersPatch([layer({ id: "a", name: "Glow" }), layer({ id: "b", name: "Shade", mode: 3, visible: false })]);

  it("lists the layers top first as the kit's rows in the kit's list", () => {
    bag = two();
    const [list] = render().filter((e) => e.type === List);
    expect(list.props.ariaLabel).toBe("Paint layers");
    expect(rows(all(list.props.children)).map((r) => r.props.label)).toEqual(["Shade", "Glow"]);
  });

  it("names each row's blend mode as its detail, marks the chosen layer and dims a hidden one", () => {
    bag = two();
    store().setState({ activeLayerId: "a" });
    const [shade, glow] = rows(render());
    expect(shade.props).toMatchObject({ detail: "Overlay", selected: false, dimmed: true, visible: false });
    expect(glow.props).toMatchObject({ detail: "Normal", selected: true, dimmed: false, visible: true });
  });

  it("offers core's blend modes by their numbers, the numbers layers store", () => {
    bag = two();
    store().setState({ activeLayerId: "b" });
    const [select] = render().filter((e) => e.type === Select);
    expect(select.props.options).toEqual(BLEND_MODES.map((m, i) => ({ value: String(i), label: m.label })));
    expect(select.props.value).toBe("3");
  });

  it("chooses a row's layer when it is clicked", () => {
    bag = two();
    const [shade] = rows(render());
    (shade.props.onClick as () => void)();
    expect(store().getState().activeLayerId).toBe("b");
  });

  it("shows or hides a layer from the row's eye button as one undo step", () => {
    bag = two();
    const [shade] = rows(render());
    (shade.props.onToggleVisible as () => void)();
    expect(committed).toEqual(["Show Paint Layer"]);
    expect(details).toEqual(["Shade"]);
    expect(rows(render())[0].props.visible).toBe(true);
  });

  it("renames in place, keeping a name to 40 characters", () => {
    bag = two();
    const [, glow] = rows(render());
    (glow.props.onRename as (name: string) => void)("x".repeat(50));
    expect(committed).toEqual(["Rename Paint Layer"]);
    expect(rows(render())[1].props.label).toBe("x".repeat(40));
  });

  it("keeps a cut name's end clean, and makes no undo step when the cut name is the old one", () => {
    bag = layersPatch([layer({ id: "a", name: "x".repeat(40) }), layer({ id: "b", name: "Shade" })]);
    const [shade, glow] = rows(render());
    (glow.props.onRename as (name: string) => void)("x".repeat(45));
    expect(committed).toEqual([]);
    (shade.props.onRename as (name: string) => void)(`${"a".repeat(39)} b`);
    expect(committed).toEqual(["Rename Paint Layer"]);
    expect(rows(render())[0].props.label).toBe("a".repeat(39));
  });

  it("offers Move up and Move down, each off at its end of the stack, and Delete", () => {
    bag = two();
    const [shade, glow] = rows(render());
    const moves = (r: El) =>
      (r.props.actions as { label: string; icon?: unknown; title?: string; disabled?: boolean }[]).map((a) => [
        a.label,
        a.icon,
        a.title,
        a.disabled,
      ]);
    expect(moves(shade)).toEqual([
      ["Move Shade up", "↑", "Move up", true],
      ["Move Shade down", "↓", "Move down", false],
    ]);
    expect(moves(glow)).toEqual([
      ["Move Glow up", "↑", "Move up", false],
      ["Move Glow down", "↓", "Move down", true],
    ]);
    expect(glow.props.removeLabel).toBe("Delete Glow");
    (glow.props.onRemove as () => void)();
    expect(rows(render()).map((r) => r.props.label)).toEqual(["Shade"]);
  });

  it("tints the hovered row's layer on the image", () => {
    bag = two();
    const [shade] = rows(render());
    (shade.props.onMouseEnter as () => void)();
    (shade.props.onMouseLeave as () => void)();
    expect(hovered).toEqual(["b", null]);
  });

  it("drops the tint when renaming ends, since the name field swallowed the pointer's leaving", () => {
    bag = two();
    const [shade] = rows(render());
    (shade.props.onMouseEnter as () => void)();
    const renaming = shade.props.onRenamingChange as (open: boolean) => void;
    renaming(true);
    expect(hovered).toEqual(["b"]);
    renaming(false);
    expect(hovered).toEqual(["b", null]);
  });
});

describe("stylesheet", () => {
  const tokens = new Proxy({}, { get: (_, key) => `var(--${String(key)})` }) as UITokens;

  it("takes every colour from the theme", () => {
    expect(paintLayersCss(tokens)).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i);
  });
});
