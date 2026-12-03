// The panel's look, matching the Masking panel rule for rule: its head row,
// brush box and editor; the buttons, layer rows and tip picker are core's.
// Plain CSS, because the app's Tailwind build never scans an extension.
// `:where()` drops every rule to zero specificity, so a stylesheet that
// restyles the panel wins over them. The `html.sl-larger-text` rules repeat
// core's Accessibility rule for small text.

import type { UITokens } from "./safelight";

const P = "safelight-paint-layers";

export const STYLESHEET_ID = `${P}.styles`;

export const cls = {
  panel: `${P}-panel`,
  head: `${P}-head`,
  brush: `${P}-brush`,
  editor: `${P}-editor`,
  section: `${P}-section`,
  caption: `${P}-caption`,
} as const;

const tint = (color: string, percent: number) => `color-mix(in srgb, ${color} ${percent}%, transparent)`;

export function paintLayersCss(t: UITokens): string {
  return `
:where(.${cls.panel} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${cls.head}) { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
:where(.${cls.brush}) { border-radius: 0.25rem; background-color: ${tint(t.surface2, 50)}; padding: 0.375rem; }
:where(.${cls.brush} > :not(:last-child)) { margin-block: 0 0.125rem; }
:where(.${cls.editor}) { border-top: 1px solid ${t.borderSubtle}; padding-top: 0.5rem; }
:where(.${cls.editor} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${cls.section} > :not(:last-child)) { margin-block: 0 0.375rem; }
:where(.${cls.caption}) { font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: ${t.textMuted}; }
html.sl-larger-text .${cls.caption} { font-size: 12px !important; }
html.sl-larger-text .${cls.caption} { text-transform: none !important; letter-spacing: normal !important; }
`;
}
