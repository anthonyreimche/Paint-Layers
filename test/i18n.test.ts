/// <reference types="vite/client" />
// Paint Layers in the interface's language (Safelight 3.2.11, #326). Its text
// is keyed by the English: the panel reads it through api.i18n, and what it
// registers (the panel's title) Safelight translates under the same key. Every
// locale file translates every key the extension shows. Layer names, the blend
// modes' names (core's) and Undo's step names stay as they are.

import { beforeEach, describe, expect, it } from "vitest";
import type { ComponentType } from "react";
import { activate, deactivate } from "../src/index";
import { PaintPanel } from "../src/Panel";
import { layersPatch, MAX_LAYERS, type Layer } from "../src/layers";
import { initRuntime } from "../src/runtime";
import { initStore, store } from "../src/store";
import type {
  BrushTipContribution,
  ButtonProps,
  ListRowProps,
  PanelContribution,
  SafelightAPI,
  ToggleProps,
} from "../src/safelight";
import manifest from "../safelight.json";
import { fakeI18n } from "./fake-i18n";
import { fakeStore } from "./fake-store";

const LOCALES = import.meta.glob<Record<string, string>>("../locales/*.json", { eager: true, import: "default" });
const locale = (code: string): Record<string, string> => LOCALES[`../locales/${code}.json`];
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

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
const ListRow: ComponentType<ListRowProps> = () => null;
const Panel = () => null;
const Slider = () => null;
const kit = { Button, Toggle, ListRow, Select: () => null, ColourField: () => null, Text: () => null, List: () => null };
const BLEND_MODES = [{ id: "normal", label: "Normal" }];
const FOG: BrushTipContribution = { id: "tb.fog", label: "Fog", alpha: { width: 1, height: 1, data: new Uint8Array([255]) } };

let bag: Record<string, unknown>;
let tips: BrushTipContribution[];

/** The panel's stand-in API in `language`: hooks hand back their initial
 *  values and elements are recorded, not rendered. */
function speak(language = "en", messages: Record<string, string> = {}) {
  const { i18n, asked } = fakeI18n(language, messages);
  const useDevelopStore = Object.assign(
    <U>(selector: (s: { paramBag: Record<string, unknown> }) => U) => selector({ paramBag: bag }),
    { getState: () => ({ paramBag: bag }) },
  );
  const api = {
    react: {
      createElement: (type: unknown, props: Record<string, unknown> | null, ...children: unknown[]): El => ({
        type,
        props: props ?? {},
        children,
      }),
      useState: <T>(init: T): [T, () => void] => [init, () => {}],
      useRef: <T>(init: T) => ({ current: init }),
      useEffect: () => {},
    },
    i18n,
    ui: { tokens: {}, ...kit, onEscape: () => () => {} },
    components: { Panel, Slider },
    stores: { create: fakeStore, useDevelopStore },
    develop: {
      brush: { defaults: { size: 0.1, feather: 0.5, opacity: 1, flow: 1 } },
      useBrushTips: () => tips,
      useCanvasToolHeld: () => true,
      usePickDragHeld: () => false,
      setCanvasTool: () => {},
      BrushTipPicker: () => null,
      blendModes: BLEND_MODES,
    },
  };
  // Only what the panel reads is stood in, so the shape is cast once here.
  initRuntime(api as unknown as SafelightAPI);
  initStore();
  return asked;
}

const layer = (id: string, name: string): Layer => ({
  id,
  name,
  dabs: [{ x: 0.5, y: 0.5, radius: 0.1, erase: false, feather: 0, opacity: 1, flow: 1, color: [1, 0, 0] }],
  mode: 0,
  opacity: 1,
  visible: true,
});

beforeEach(() => {
  bag = {};
  tips = [];
});

/** Each state the panel has: brush off and on, round and textured, painting
 *  and erasing, with no layers, an unnamed one, and the most it takes. */
const STATES: (() => void)[] = [
  () => {},
  () => store().setState({ armed: true }),
  () => {
    bag = layersPatch([layer("a", "")]);
    store().setState({ armed: true, brushErase: true });
  },
  () => {
    tips = [FOG];
    bag = layersPatch([layer("a", "Glow")]);
    store().setState({ armed: true, tip: FOG.id });
  },
  () => {
    tips = [FOG];
    bag = layersPatch(Array.from({ length: MAX_LAYERS }, (_, i) => layer(`l${i}`, `L${i}`)));
  },
];

/** Every key Paint Layers shows: what it registers, and what its panel asks
 *  for in every state it has. */
function shownKeys(): Set<string> {
  const keys = new Set<string>([manifest.name]);
  const panels: PanelContribution[] = [];
  activate({
    registerStylesheet: () => {},
    registerProcessingStage: () => {},
    unregisterProcessingStage: () => {},
    registerPanel: (c: PanelContribution) => void panels.push(c),
    ui: { tokens: {} },
    stores: { create: fakeStore },
    develop: { blendModes: BLEND_MODES, setCanvasTool: () => {}, brush: { defaults: {}, actions: [], step: () => null } },
  } as unknown as SafelightAPI);
  deactivate();
  for (const p of panels) keys.add(p.title);
  for (const state of STATES) {
    bag = {};
    tips = [];
    const asked = speak();
    state();
    all(PaintPanel());
    for (const k of asked) keys.add(k);
  }
  return keys;
}

describe("Paint Layers in other languages", () => {
  it("declares the languages it ships, and needs the Safelight that reads them", () => {
    const files = Object.keys(LOCALES).map((f) => f.replace(/^\.\.\/locales\/|\.json$/g, "")).sort();
    expect([...manifest.languages.available].sort()).toEqual(files);
    expect(manifest.minAppVersion).toBe("3.2.11");
  });

  it("translates every key it shows, in every language, with the same placeholders", () => {
    const keys = [...shownKeys()].sort();
    for (const code of manifest.languages.available) {
      const table = locale(code);
      expect(keys.filter((k) => !(k in table)), `${code} is missing`).toEqual([]);
      expect(Object.keys(table).filter((k) => !keys.includes(k)), `${code} has unused`).toEqual([]);
      for (const k of keys) expect(placeholders(table[k]), `${code} ${k}`).toEqual(placeholders(k));
    }
  });

  it("labels the panel, its buttons and the brush in the language in use", () => {
    const fr = locale("fr");
    speak("fr", fr);
    tips = [FOG];
    bag = layersPatch([layer("a", "")]);
    store().setState({ armed: true, tip: FOG.id });
    const els = all(PaintPanel());
    const panel = els.find((e) => e.type === Panel);
    expect(panel?.props).toMatchObject({ id: "Paint Layers", title: fr["Paint Layers"] });
    const buttons = els.filter((e) => e.type === Button).map(text);
    expect(buttons).toEqual(expect.arrayContaining([fr["+ Add Layer"], fr.Done, fr.Reset, fr["Clear Layer"]]));
    const sliders = els.filter((e) => e.type === Slider).map((e) => e.props.label);
    expect(sliders).toEqual(expect.arrayContaining([fr.Size, fr.Flow, fr["Size jitter"]]));
    expect(sliders).not.toContain("Size");
    const row = els.find((e) => e.type === ListRow);
    expect(row?.props.label).toBe(fr.Untitled);
    expect(row?.props.removeLabel).toBe(`Supprimer « ${fr.Untitled} »`);
  });

  it("keeps a layer's own name as it is", () => {
    const de = locale("de");
    speak("de", de);
    bag = layersPatch([layer("a", "Layer 1")]);
    store().setState({ armed: true });
    const els = all(PaintPanel());
    expect(els.find((e) => e.type === ListRow)?.props.label).toBe("Layer 1");
    expect(els.some((e) => e.props.title === "Auf „Layer 1“ malen")).toBe(true);
  });
});
