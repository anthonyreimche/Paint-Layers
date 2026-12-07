// Writes to the photo's layers. Everything goes through setDynParams, which
// gives undo/redo, the sidecar, photo switches and paste-settings for free;
// core bakes the paint texture per render. A stroke writes live and commits
// once at pointer-up; every other edit commits as it is made, except a slider
// drag, which commits on release.

import type { PaintDab } from "./safelight";
import {
  addLayer,
  appendToLayer,
  deleteLayer,
  layersPatch,
  moveLayer,
  readLayers,
  resolveActive,
  storedLayers,
  updateLayer,
  type Layer,
  type LayerPatch,
} from "./layers";
import { api } from "./runtime";
import { PARAM } from "./stage";

function develop() {
  return api().stores.useDevelopStore.getState();
}

const current = (): readonly Layer[] => readLayers(develop().paramBag);

function newLayerId(): string {
  return `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function write(layers: readonly Layer[]): void {
  develop().setDynParams(layersPatch(layers));
}

function commit(layers: readonly Layer[], label: string, detail: string): void {
  write(layers);
  void develop().commitEdit(label, { detail });
}

const nameOf = (layers: readonly Layer[], id: string): string => layers.find((l) => l.id === id)?.name ?? "";

/** Starts a stroke on the chosen layer (the top one when it is gone, a new one
 *  on a photo without layers) and returns the layer painted. */
export function beginStroke(activeId: string | null, dabs: readonly PaintDab[]): string {
  const layers = current();
  const target = resolveActive(layers, activeId);
  if (target) {
    continueStroke(target.id, dabs);
    return target.id;
  }
  const id = newLayerId();
  write(appendToLayer(addLayer(layers, id), id, dabs));
  return id;
}

/** Appends dabs live: only the layer list changes, so no history entry. */
export function continueStroke(layerId: string, dabs: readonly PaintDab[]): void {
  develop().setDynParams({ [PARAM.layers]: storedLayers(appendToLayer(current(), layerId, dabs)) });
}

export function endStroke(layerId: string): Promise<void> {
  return develop().commitEdit("Paint Stroke", { detail: nameOf(current(), layerId) });
}

/** Adds an empty layer on top; null when all four slots are taken. */
export function addNewLayer(): string | null {
  const layers = current();
  const id = newLayerId();
  const next = addLayer(layers, id);
  if (next === layers) return null;
  commit(next, "Add Paint Layer", nameOf(next, id));
  return id;
}

export function removeLayer(id: string): void {
  const layers = current();
  commit(deleteLayer(layers, id), "Delete Paint Layer", nameOf(layers, id));
}

export function shiftLayer(id: string, delta: 1 | -1): void {
  const layers = current();
  const next = moveLayer(layers, id, delta);
  if (next !== layers) commit(next, "Move Paint Layer", nameOf(next, id));
}

/** Changes a layer's fields: committed under `label`, with the layer's name
 *  and `note` (what it changed to) as the step's detail, or written live for
 *  a drag that commits on release (commitDrag). */
export function setLayer(id: string, patch: LayerPatch, label?: string, note?: string): void {
  const next = updateLayer(current(), id, patch);
  if (!label) {
    write(next);
    return;
  }
  const name = nameOf(next, id);
  commit(next, label, note ? `${name}: ${note}` : name);
}

/** Ends an opacity drag on layer `id`. */
export function commitDrag(label: string, id: string): void {
  const layer = current().find((l) => l.id === id);
  void develop().commitEdit(label, { detail: layer ? `${layer.name}: ${Math.round(layer.opacity * 100)}%` : undefined });
}

export function clearLayer(id: string): void {
  const next = updateLayer(current(), id, { dabs: [] });
  commit(next, "Clear Paint Layer", nameOf(next, id));
}

export async function resetAll(): Promise<void> {
  write([]);
  await develop().commitEdit("Reset Paint Layers", { detail: "All settings" });
}
