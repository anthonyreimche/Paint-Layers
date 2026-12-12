// The Develop panel, laid out like the Masking panel (styles.ts): the add
// button, a status line with Paint/Done, the brush while it is on, the layer
// list (top layer first, as it stacks), and the chosen layer's blend mode and
// opacity.

import { MAX_LAYERS, readLayers, resolveActive, type Layer } from "./layers";
import {
  addNewLayer,
  clearLayer,
  commitDrag,
  removeLayer,
  setLayer,
  shiftLayer,
} from "./persistence";
import { api, h } from "./runtime";
import { dynamicsOf, store } from "./store";
import { cls } from "./styles";
import { highlightLayer } from "./highlight";
import { PAINT_TOOL } from "./Overlay";

const NAME_LENGTH = 40;

/** The most Spacing and Scatter take, in percent of the diameter: as far as a
 *  tip's own settings go (BrushTipSettings, 10). */
const TIP_SPREAD_MAX = 1000;

export function PaintPanel() {
  const a = api();
  const { Panel, Slider } = a.components;
  const { Button, Select, ColourField, Text, Toggle, List, ListRow } = a.ui;
  const { BrushTipPicker, blendModes } = a.develop;
  const t = a.i18n.useT();
  const modeOptions = blendModes.map((m, i) => ({ value: String(i), label: m.label }));
  const dev = a.stores.useDevelopStore;
  const react = a.react;

  const armed = store()((s) => s.armed);
  const activeId = store()((s) => s.activeLayerId);
  const colourHue = store()((s) => s.colourHue);
  const colourSaturation = store()((s) => s.colourSaturation);
  const colourLightness = store()((s) => s.colourLightness);
  const paramBag = dev((s) => s.paramBag);
  const brushSize = store()((s) => s.brushSize);
  const brushFeather = store()((s) => s.brushFeather);
  const brushOpacity = store()((s) => s.brushOpacity);
  const brushFlow = store()((s) => s.brushFlow);
  const brushErase = store()((s) => s.brushErase);
  const tipId = store()((s) => s.tip);
  const brushSpacing = store()((s) => s.brushSpacing);
  const brushScatter = store()((s) => s.brushScatter);
  const brushCount = store()((s) => s.brushCount);
  const brushSizeJitter = store()((s) => s.brushSizeJitter);
  const brushAngle = store()((s) => s.brushAngle);
  const brushAngleJitter = store()((s) => s.brushAngleJitter);
  const brushFollowStroke = store()((s) => s.brushFollowStroke);
  const brushFlowJitter = store()((s) => s.brushFlowJitter);
  const tips = a.develop.useBrushTips();
  const held = a.develop.useCanvasToolHeld();
  // The colour field's eyedropper holds the canvas as this extension's
  // pick-drag tool, which lets the brush's canvas tool go.
  const picking = a.develop.usePickDragHeld();

  // A click in the colour field while the eyedropper is on, for this turn of
  // the event loop: the eyedropper's own button letting the pick go, which is
  // otherwise just like another tool taking the canvas.
  const cancelledInField = react.useRef(false);
  const noteFieldClick = () => {
    if (!picking) return;
    cancelledInField.current = true;
    setTimeout(() => {
      cancelledInField.current = false;
    }, 0);
  };

  // Escape lets the eyedropper go back to the brush, not past it.
  react.useEffect(() => {
    if (!armed || !picking) return undefined;
    return a.ui.onEscape(() => a.develop.setCanvasTool(PAINT_TOOL));
  }, [armed, picking]);

  // Another tool took the canvas (crop, masks, heal): the brush goes off. The
  // eyedropper clicked off hands it back instead.
  react.useEffect(() => {
    if (!armed || held || picking) return;
    if (cancelledInField.current) {
      cancelledInField.current = false;
      a.develop.setCanvasTool(PAINT_TOOL);
    } else store().getState().setArmed(false);
  }, [armed, held, picking]);

  const layers = readLayers(paramBag);
  const active = resolveActive(layers, activeId);

  // The hovered row's layer is tinted on the image, as a hovered mask is;
  // its slot follows the layer when the list changes under the pointer.
  const [hoveredId, setHoveredId] = react.useState<string | null>(null);
  const hoveredSlot = hoveredId ? layers.findIndex((l) => l.id === hoveredId) : -1;
  react.useEffect(() => {
    highlightLayer(hoveredSlot >= 0 ? hoveredSlot : null);
  }, [hoveredSlot]);
  react.useEffect(() => () => highlightLayer(null), []);

  const select = (id: string) => store().getState().setActiveLayer(id);

  const add = () => {
    const id = addNewLayer();
    if (id) select(id);
  };

  const layerRow = (layer: Layer, slot: number) => {
    const name = layer.name || t("Untitled");
    return h(ListRow, {
      key: layer.id,
      label: name,
      detail: blendModes[layer.mode]?.label ?? blendModes[0].label,
      title: t("Paint on this layer; double-click to rename"),
      selected: layer.id === active?.id,
      dimmed: !layer.visible,
      visible: layer.visible,
      onClick: () => select(layer.id),
      onMouseEnter: () => setHoveredId(layer.id),
      onMouseLeave: () => setHoveredId(null),
      onToggleVisible: () =>
        setLayer(layer.id, { visible: !layer.visible }, layer.visible ? "Hide Paint Layer" : "Show Paint Layer"),
      onRename: (next: string) => {
        const cut = next.slice(0, NAME_LENGTH).trimEnd();
        if (cut !== layer.name) setLayer(layer.id, { name: cut }, "Rename Paint Layer");
      },
      // The name field takes the main button's place, so the pointer leaving
      // the row while renaming never reaches onMouseLeave.
      onRenamingChange: (open: boolean) => {
        if (!open) setHoveredId(null);
      },
      actions: [
        {
          label: t("Move {name} up", { name }),
          icon: "↑",
          title: t("Move up"),
          disabled: slot === layers.length - 1,
          onClick: () => shiftLayer(layer.id, 1),
        },
        {
          label: t("Move {name} down", { name }),
          icon: "↓",
          title: t("Move down"),
          disabled: slot === 0,
          onClick: () => shiftLayer(layer.id, -1),
        },
      ],
      onRemove: () => removeLayer(layer.id),
      removeLabel: t("Delete {name}", { name }),
    });
  };

  const layerEditor = (layer: Layer) =>
    h(
      "div",
      { className: cls.editor },
      h(
        "div",
        { className: cls.section },
        h(
          "div",
          { className: cls.head },
          h("span", { className: cls.caption }, t("Blending")),
          h(
            Button,
            {
              variant: "ghost",
              size: "sm",
              title: t("Reset this layer's blend mode and opacity"),
              onClick: () => setLayer(layer.id, { mode: 0, opacity: 1 }, "Reset Paint Layer", `${blendModes[0].label} · 100%`),
            },
            t("Reset"),
          ),
        ),
        h(Select, {
          value: String(layer.mode),
          options: modeOptions,
          ariaLabel: t("Blend mode"),
          onChange: (v: string) => setLayer(layer.id, { mode: Number(v) }, "Paint Layer Blend Mode", blendModes[Number(v)]?.label),
        }),
        h(Slider, {
          label: t("Opacity"),
          value: Math.round(layer.opacity * 100),
          min: 0,
          max: 100,
          step: 1,
          defaultValue: 100,
          onChange: (v: number) => setLayer(layer.id, { opacity: v / 100 }),
          onCommit: () => commitDrag("Paint Layer Opacity", layer.id),
        }),
        h(
          Button,
          { size: "sm", full: true, disabled: layer.dabs.length === 0, onClick: () => clearLayer(layer.id) },
          t("Clear Layer"),
        ),
      ),
    );

  // Brush settings, shown as percentages like the masking panel does; `scale`
  // is the UI unit per stored unit (degrees for an angle in radians, 1 for a count).
  const brushSlider = (
    label: string,
    value: number,
    min: number,
    defaultValue: number,
    set: (v: number) => void,
    max = 100,
    scale = 100,
  ) =>
    h(Slider, {
      key: label,
      label: t(label),
      value: Math.round(value * scale),
      min,
      max,
      step: 1,
      defaultValue,
      // Core's Slider passes a typed value through as it is.
      onChange: (v: number) => {
        set(Math.min(max, Math.max(min, Math.round(v))) / scale);
        store().getState().setBrushPreview(true);
      },
      onCommit: () => store().getState().setBrushPreview(false),
    });

  // A tip that is no longer registered (its extension is off) shows as Round.
  const pickedTip = tips.find((t) => t.id === tipId) ?? null;
  const tipDefaults = dynamicsOf(pickedTip?.brush);
  const dynamics = (patch: Parameters<typeof d.setBrushDynamics>[0]) => d.setBrushDynamics(patch);

  const tipPicker = () =>
    h(
      "div",
      { className: cls.section },
      h("span", { className: cls.caption }, t("Brush")),
      h(BrushTipPicker, {
        tips,
        value: pickedTip?.id ?? null,
        roundTitle: tips.length === 0 ? t("Round. Install Texture Brushes for fog, cloud and other brushes") : t("Round"),
        onChange: (id, tip) => d.pickTip(id, tip?.brush),
      }),
    );

  const d = store().getState();
  const topFirst = layers.map((layer, slot) => ({ layer, slot })).reverse();
  const atCap = layers.length >= MAX_LAYERS;
  const status = armed
    ? active
      ? t(brushErase ? "Erase from {name}" : "Paint on {name}", { name: active.name || t("Untitled") })
      : t("Paint to add a layer")
    : t("{count}/{max} layers", { count: layers.length, max: MAX_LAYERS });

  return h(Panel, {
    id: "Paint Layers",
    title: t("Paint Layers"),
    defaultOpen: true,
    children: h(
      "div",
      { className: cls.panel },
      h(
        Button,
        { full: true, disabled: atCap, title: atCap ? t("Layer limit reached ({max})", { max: MAX_LAYERS }) : undefined, onClick: add },
        t("+ Add Layer"),
      ),
      h(
        "div",
        { className: cls.head },
        h(Text, { size: "xs", tone: "muted", truncate: true, title: status, children: status }),
        h(Button, { size: "sm", onClick: () => d.toggleArmed() }, armed ? t("Done") : t("Paint")),
      ),
      armed
        ? h(
            "div",
            { className: cls.brush },
            h(
              "div",
              { onClickCapture: noteFieldClick },
              h(ColourField, {
                label: t("Colour"),
                title: t("The colour the brush paints"),
                hue: colourHue,
                saturation: colourSaturation,
                lightness: colourLightness,
                onChange: (c) =>
                  d.setColourChannels({
                    hue: c.hue,
                    saturation: c.saturation ?? colourSaturation,
                    lightness: c.lightness ?? colourLightness,
                  }),
                // A pick lands while the eyedropper still holds the canvas; the
                // brush takes it back to paint on with the picked colour.
                onCommit: () => {
                  if (picking) a.develop.setCanvasTool(PAINT_TOOL);
                },
              }),
            ),
            tipPicker(),
            brushSlider("Size", brushSize, 1, 8, (v) => d.setBrushSize(v), 50),
            pickedTip ? null : brushSlider("Feather", brushFeather, 0, 50, (v) => d.setBrushFeather(v)),
            brushSlider("Opacity", brushOpacity, 1, 100, (v) => d.setBrushOpacity(v)),
            brushSlider("Flow", brushFlow, 1, 100, (v) => d.setBrushFlow(v)),
            pickedTip
              ? [
                  brushSlider("Spacing", brushSpacing, 1, Math.round(tipDefaults.brushSpacing * 100), (v) => dynamics({ brushSpacing: v }), TIP_SPREAD_MAX),
                  brushSlider("Scatter", brushScatter, 0, Math.round(tipDefaults.brushScatter * 100), (v) => dynamics({ brushScatter: v }), TIP_SPREAD_MAX),
                  brushSlider("Count", brushCount, 1, tipDefaults.brushCount, (v) => dynamics({ brushCount: v }), 16, 1),
                  brushSlider("Size jitter", brushSizeJitter, 0, Math.round(tipDefaults.brushSizeJitter * 100), (v) => dynamics({ brushSizeJitter: v })),
                  brushSlider("Angle", brushAngle, -180, Math.round((tipDefaults.brushAngle * 180) / Math.PI), (v) => dynamics({ brushAngle: v }), 180, 180 / Math.PI),
                  brushSlider("Angle jitter", brushAngleJitter, 0, Math.round(tipDefaults.brushAngleJitter * 100), (v) => dynamics({ brushAngleJitter: v })),
                  h(Toggle, {
                    key: "Follow stroke",
                    checked: brushFollowStroke,
                    onChange: (v: boolean) => dynamics({ brushFollowStroke: v }),
                    label: t("Follow stroke"),
                  }),
                  brushSlider("Flow jitter", brushFlowJitter, 0, Math.round(tipDefaults.brushFlowJitter * 100), (v) => dynamics({ brushFlowJitter: v })),
                ]
              : null,
            h(Toggle, {
              checked: brushErase,
              onChange: (v: boolean) => d.setBrushErase(v),
              label: h("span", { title: t("Alt erase · [ ] size · ⇧ feather · , . opacity · ⇧, ⇧. flow") }, t("Erase")),
              ariaLabel: t("Erase"),
            }),
          )
        : null,
      layers.length > 0
        ? h(List, { ariaLabel: t("Paint layers"), children: topFirst.map(({ layer, slot }) => layerRow(layer, slot)) })
        : null,
      active ? layerEditor(active) : null,
    ),
  });
}
