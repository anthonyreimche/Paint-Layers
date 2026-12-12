// src/runtime.ts
var e = null;
function t(t) {
	e = t;
}
function n() {
	if (!e) throw Error("[paint-layers] api() called before activate()");
	return e;
}
function r(e, t, ...r) {
	return n().react.createElement(e, t, ...r);
}
// src/brush.ts
function i(e, t) {
	if (e.tip !== null && t.includes(e.tip)) return {
		id: e.tip,
		spacing: e.brushSpacing,
		scatter: e.brushScatter,
		count: e.brushCount,
		sizeJitter: e.brushSizeJitter,
		angleJitter: e.brushAngleJitter,
		flowJitter: e.brushFlowJitter,
		angle: e.brushAngle,
		followStroke: e.brushFollowStroke
	};
}
function a(e, t, n) {
	return {
		radius: e.brushSize,
		erase: n || e.brushErase,
		feather: e.brushFeather,
		opacity: e.brushOpacity,
		flow: e.brushFlow,
		color: [
			t[0],
			t[1],
			t[2]
		],
		...e.tip ? { tip: e.tip.id } : {}
	};
}
function o(e, t, n) {
	let { tip: r, ...i } = t;
	return {
		x: e.x,
		y: e.y,
		...i,
		color: [
			t.color[0],
			t.color[1],
			t.color[2]
		],
		...n ? {
			strokeStart: !0,
			...r === void 0 ? {} : { tip: r }
		} : {}
	};
}
function s(e) {
	let t = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(e);
	return t ? [
		parseInt(t[1], 16) / 255,
		parseInt(t[2], 16) / 255,
		parseInt(t[3], 16) / 255
	] : [
		1,
		1,
		1
	];
}
function c(e, t, n) {
	let r = t / 100, i = n / 100, a = r * Math.min(i, 1 - i), o = (t) => {
		let n = (t + e / 30) % 12, r = i - a * Math.max(-1, Math.min(n - 3, 9 - n, 1));
		return Math.round(Math.min(1, Math.max(0, r)) * 255).toString(16).padStart(2, "0");
	};
	return `#${o(0)}${o(8)}${o(4)}`;
}
// src/store.ts
var l = {
	brushSpacing: .25,
	brushScatter: 0,
	brushCount: 1,
	brushSizeJitter: 0,
	brushAngle: 0,
	brushAngleJitter: 0,
	brushFollowStroke: !1,
	brushFlowJitter: 0
};
function u(e) {
	return {
		brushSpacing: e?.spacing ?? l.brushSpacing,
		brushScatter: e?.scatter ?? l.brushScatter,
		brushCount: e?.count ?? l.brushCount,
		brushSizeJitter: e?.sizeJitter ?? l.brushSizeJitter,
		brushAngle: e?.angle ?? l.brushAngle,
		brushAngleJitter: e?.angleJitter ?? l.brushAngleJitter,
		brushFollowStroke: e?.followStroke ?? l.brushFollowStroke,
		brushFlowJitter: e?.flowJitter ?? l.brushFlowJitter
	};
}
var d = (e, t, n) => Math.min(n, Math.max(t, e));
function f(e) {
	let t = { ...e };
	return t.brushSpacing !== void 0 && (t.brushSpacing = d(t.brushSpacing, .01, 10)), t.brushScatter !== void 0 && (t.brushScatter = d(t.brushScatter, 0, 10)), t.brushCount !== void 0 && (t.brushCount = d(Math.round(t.brushCount), 1, 16)), t.brushSizeJitter !== void 0 && (t.brushSizeJitter = d(t.brushSizeJitter, 0, 1)), t.brushAngleJitter !== void 0 && (t.brushAngleJitter = d(t.brushAngleJitter, 0, 1)), t.brushFlowJitter !== void 0 && (t.brushFlowJitter = d(t.brushFlowJitter, 0, 1)), t;
}
var p = null;
function m() {
	let { defaults: e } = n().develop.brush;
	return p = n().stores.create((t) => ({
		armed: !1,
		activeLayerId: null,
		color: "#ffffff",
		colourHue: 0,
		colourSaturation: 0,
		colourLightness: 100,
		brushSize: e.size,
		brushFeather: e.feather,
		brushOpacity: e.opacity,
		brushFlow: e.flow,
		brushErase: !1,
		brushPreview: !1,
		tip: null,
		...l,
		setArmed: (e) => t({ armed: e }),
		toggleArmed: () => t((e) => ({ armed: !e.armed })),
		setActiveLayer: (e) => t({ activeLayerId: e }),
		setColourChannels: ({ hue: e, saturation: n, lightness: r }) => t({
			color: c(e, n, r),
			colourHue: e,
			colourSaturation: n,
			colourLightness: r
		}),
		setBrushSize: (e) => t({ brushSize: e }),
		setBrushFeather: (e) => t({ brushFeather: e }),
		setBrushOpacity: (e) => t({ brushOpacity: e }),
		setBrushFlow: (e) => t({ brushFlow: e }),
		setBrushErase: (e) => t({ brushErase: e }),
		setBrushPreview: (e) => t({ brushPreview: e }),
		pickTip: (e, n) => t(e === null ? { tip: null } : {
			tip: e,
			...f(u(n))
		}),
		setBrushDynamics: (e) => t(f(e))
	})), p;
}
function h() {
	if (!p) throw Error("[paint-layers] store used before activate()");
	return p;
}
// src/stage.ts
var g = "paint-layers", _ = `${g}.composite`, v = {
	mode: 0,
	opacity: 1,
	visible: !0
}, y = (e, t) => `${_}.${e}${t}`, b = {
	layers: `${_}.layers`,
	highlight: `${_}.highlight`,
	highlightStrength: `${_}.highlightStrength`
}, x = [
	.9,
	.25,
	.25
], S = .5, C = [{
	key: "highlight",
	glslType: "int",
	default: -1,
	range: {
		min: -1,
		max: 3,
		step: 1
	},
	label: "Highlighted layer"
}, {
	key: "highlightStrength",
	glslType: "float",
	default: 0,
	range: {
		min: 0,
		max: 1
	},
	label: "Highlight strength"
}], w = Array.from({ length: 4 }, (e, t) => t), T = (e, t) => [
	{
		key: `mode${e}`,
		glslType: "int",
		default: v.mode,
		range: {
			min: 0,
			max: 15,
			step: 1
		},
		label: `Layer ${e + 1} blend mode`,
		display: { options: t.map((e) => e.label) }
	},
	{
		key: `opacity${e}`,
		glslType: "float",
		default: v.opacity,
		range: {
			min: 0,
			max: 1
		},
		label: `Layer ${e + 1} opacity`,
		display: {
			scale: 100,
			unit: "%",
			decimals: 0
		}
	},
	{
		key: `visible${e}`,
		glslType: "bool",
		default: !1,
		label: `Layer ${e + 1} visible`
	}
], E = "\nvec3 plComposite(vec3 c, vec4 paint, int mode, float opacity) {\n  float a = paint.a * clamp(opacity, 0.0, 1.0);\n  if (a <= 0.0) return c;\n  return mix(c, slBlend(mode, clamp(c, 0.0, 1.0), paint.rgb), a);\n}", [ee, te, ne] = x, re = [...w.map((e) => `if (visible${e}) c = plComposite(c, layers(${e}, srcUv), mode${e}, opacity${e});`), `if (highlight >= 0) c = mix(c, vec3(${ee}, ${te}, ${ne}), layers(highlight, srcUv).a * highlightStrength);`].join("\n");
function ie(e) {
	return {
		id: _,
		name: "Paint Layers",
		phase: "effects",
		presetScope: "per-image",
		space: { encoding: "perceptual" },
		uniforms: [...w.flatMap((t) => T(t, e)), ...C],
		textures: [{
			key: "layers",
			kind: "paint"
		}],
		helpers: E,
		glsl: re,
		dormantWhen: {
			...Object.fromEntries(w.map((e) => [`visible${e}`, !1])),
			highlight: -1
		}
	};
}
// src/layers.ts
var D = (e) => typeof e == "number" && Number.isFinite(e), O = (e) => typeof e == "object" && !!e;
function ae(e) {
	if (!O(e)) return !1;
	let t = e.color;
	return D(e.x) && D(e.y) && D(e.radius) && D(e.feather) && D(e.opacity) && D(e.flow) && typeof e.erase == "boolean" && (e.strokeStart === void 0 || typeof e.strokeStart == "boolean") && (e.tip === void 0 || typeof e.tip == "string") && (e.angle === void 0 || D(e.angle)) && Array.isArray(t) && t.length === 3 && t.every(D);
}
function oe(e) {
	return Number.isInteger(e) && D(e) && e >= 0 && e < 16 ? e : v.mode;
}
function se(e) {
	return D(e) && e >= 0 && e <= 1 ? e : v.opacity;
}
function ce(e) {
	return typeof e == "boolean" ? e : D(e) ? e !== 0 : v.visible;
}
function le(e) {
	let t = e[b.layers];
	return Array.isArray(t) ? t.slice(0, 4).map((t, n) => {
		let r = O(t) ? t : {};
		return {
			id: typeof r.id == "string" && r.id ? r.id : `layer-${n}`,
			name: typeof r.name == "string" ? r.name : `Layer ${n + 1}`,
			dabs: Array.isArray(r.dabs) ? r.dabs.filter(ae) : [],
			mode: oe(e[y("mode", n)]),
			opacity: se(e[y("opacity", n)]),
			visible: ce(e[y("visible", n)])
		};
	}) : [];
}
function ue(e) {
	let t = { [b.layers]: de(e) };
	for (let n = 0; n < 4; n++) {
		let r = e[n];
		t[y("mode", n)] = r ? r.mode : v.mode, t[y("opacity", n)] = r ? r.opacity : v.opacity, t[y("visible", n)] = r ? r.visible : !1;
	}
	return t;
}
function de(e) {
	return e.map(({ id: e, name: t, dabs: n }) => ({
		id: e,
		name: t,
		dabs: n
	}));
}
function k(e) {
	let t = new Set(e.map((e) => e.name)), n = 1;
	for (; t.has(`Layer ${n}`);) n++;
	return `Layer ${n}`;
}
function A(e, t) {
	return e.length >= 4 ? e : [...e, {
		id: t,
		name: k(e),
		dabs: [],
		...v
	}];
}
function j(e, t) {
	return e.filter((e) => e.id !== t);
}
function M(e, t, n) {
	let r = e.findIndex((e) => e.id === t), i = r + n;
	if (r < 0 || i < 0 || i >= e.length) return e;
	let a = [...e];
	return [a[r], a[i]] = [a[i], a[r]], a;
}
function fe(e, t, n) {
	return e.map((e) => e.id === t ? {
		...e,
		...n
	} : e);
}
function N(e, t, n) {
	return e.some((e) => e.id === t) ? e.map((e) => e.id === t ? {
		...e,
		dabs: [...e.dabs, ...n]
	} : e) : e;
}
function pe(e, t) {
	return e.find((e) => e.id === t) ?? e[e.length - 1] ?? null;
}
// src/persistence.ts
function P() {
	return n().stores.useDevelopStore.getState();
}
var F = () => le(P().paramBag);
function I() {
	return `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
function L(e) {
	P().setDynParams(ue(e));
}
function R(e, t, n) {
	L(e), P().commitEdit(t, { detail: n });
}
var z = (e, t) => e.find((e) => e.id === t)?.name ?? "";
function me(e, t) {
	let n = F(), r = pe(n, e);
	if (r) return he(r.id, t), r.id;
	let i = I();
	return L(N(A(n, i), i, t)), i;
}
function he(e, t) {
	P().setDynParams({ [b.layers]: de(N(F(), e, t)) });
}
function B(e) {
	return P().commitEdit("Paint Stroke", { detail: z(F(), e) });
}
function ge() {
	let e = F(), t = I(), n = A(e, t);
	return n === e ? null : (R(n, "Add Paint Layer", z(n, t)), t);
}
function _e(e) {
	let t = F();
	R(j(t, e), "Delete Paint Layer", z(t, e));
}
function ve(e, t) {
	let n = F(), r = M(n, e, t);
	r !== n && R(r, "Move Paint Layer", z(r, e));
}
function V(e, t, n, r) {
	let i = fe(F(), e, t);
	if (!n) {
		L(i);
		return;
	}
	let a = z(i, e);
	R(i, n, r ? `${a}: ${r}` : a);
}
function ye(e, t) {
	let n = F().find((e) => e.id === t);
	P().commitEdit(e, { detail: n ? `${n.name}: ${Math.round(n.opacity * 100)}%` : void 0 });
}
function be(e) {
	let t = fe(F(), e, { dabs: [] });
	R(t, "Clear Paint Layer", z(t, e));
}
async function H() {
	L([]), await P().commitEdit("Reset Paint Layers", { detail: "All settings" });
}
// src/Overlay.ts
var U = {
	size: "brushSize",
	feather: "brushFeather",
	opacity: "brushOpacity",
	flow: "brushFlow"
};
function W(e) {
	let { brushSize: t, brushFeather: r, brushOpacity: a, brushFlow: o, brushErase: s } = e, c = i(e, n().develop.brushTips().map((e) => e.id));
	return {
		brushSize: t,
		brushFeather: r,
		brushOpacity: a,
		brushFlow: o,
		brushErase: s,
		...c ? { tip: c } : {}
	};
}
function xe() {
	let e = n().react, t = n().stores.useDevelopStore, i = h()((e) => e.armed), c = t((e) => e.photoId), l = h()((e) => e.brushSize), u = h()((e) => e.brushFeather), d = h()((e) => e.brushErase), f = h()((e) => e.brushPreview), p = h()((e) => e.tip), m = !n().develop.useBrushTips().some((e) => e.id === p), { rect: g, imageRect: _, toImage: v } = n().develop.useDevelopOverlay(), [y, b] = e.useState(!1), [x, S] = e.useState(null), C = e.useRef(null), w = e.useRef(null), T = i && !!g && !!c && !!v, E = _ && _.h > 0 ? _.w / _.h : 1;
	return e.useEffect(() => {
		C.current = null, w.current = null;
	}, [c]), T ? r("div", {
		onPointerDown: (e) => {
			if (!T || e.button !== 0 || !v) return;
			let t = n().develop.framePoint(e.currentTarget, e.clientX, e.clientY), r = v(t.x, t.y);
			e.preventDefault(), e.stopPropagation(), e.currentTarget.setPointerCapture(e.pointerId);
			let i = W(h().getState()), c = a(i, s(h().getState().color), e.altKey), l = n().develop.brush, u = w.current, d = e.shiftKey && u ? l.lineDabs(u, r, c, E, l.tipSpacing(i.tip)).flatMap((e) => l.tipDabs(e, i.tip, {
				x: r.x - u.x,
				y: r.y - u.y
			}, E, Math.random)) : l.tipDabs(o(r, c, !0), i.tip, {
				x: 0,
				y: 0
			}, E, Math.random), f = me(h().getState().activeLayerId, d);
			h().getState().setActiveLayer(f), w.current = r, C.current = {
				last: r,
				layerId: f
			}, S(t);
		},
		onPointerMove: (e) => {
			if (!T || !v) return;
			let t = n().develop.framePoint(e.currentTarget, e.clientX, e.clientY);
			S(t), b(e.altKey);
			let r = C.current;
			if (!r) return;
			let i = v(t.x, t.y), c = W(h().getState()), l = n().develop.brush;
			if (!l.shouldStamp(r.last, i, c.brushSize, E, l.tipSpacing(c.tip))) return;
			let u = {
				x: i.x - r.last.x,
				y: i.y - r.last.y
			}, d = o(i, a(c, s(h().getState().color), e.altKey), !1);
			he(r.layerId, l.tipDabs(d, c.tip, u, E, Math.random)), r.last = i, w.current = i;
		},
		onPointerUp: (e) => {
			let t = C.current;
			t && (C.current = null, e.currentTarget.releasePointerCapture(e.pointerId), B(t.layerId));
		},
		onPointerLeave: () => {
			C.current || S(null);
		},
		style: {
			position: "absolute",
			inset: 0,
			touchAction: "none",
			cursor: n().cursors.resolve("crosshair"),
			overflow: "hidden"
		}
	}, r(n().develop.BrushCursor, {
		at: f ? "centre" : x,
		size: l,
		feather: m ? u : 0,
		erase: y || d
	})) : null;
}
function G(e, t) {
	let r = h().getState(), i = n().develop.brush.step(e, {
		size: r.brushSize,
		feather: r.brushFeather,
		opacity: r.brushOpacity,
		flow: r.brushFlow
	});
	return i ? (t && h().setState({ [U[i.key]]: i.value }), !0) : !1;
}
var K = {
	overlay: xe,
	zoomable: !0,
	onEscape: () => h().getState().setArmed(!1),
	onAction: (e) => G(e, !0),
	wants: (e) => G(e, !1)
}, q = "safelight-paint-layers", Se = `${q}.styles`, J = {
	panel: `${q}-panel`,
	head: `${q}-head`,
	brush: `${q}-brush`,
	editor: `${q}-editor`,
	section: `${q}-section`,
	caption: `${q}-caption`
}, Ce = (e, t) => `color-mix(in srgb, ${e} ${t}%, transparent)`;
function we(e) {
	return `
:where(.${J.panel} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${J.head}) { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
:where(.${J.brush}) { border-radius: 0.25rem; background-color: ${Ce(e.surface2, 50)}; padding: 0.375rem; }
:where(.${J.brush} > :not(:last-child)) { margin-block: 0 0.125rem; }
:where(.${J.editor}) { border-top: 1px solid ${e.borderSubtle}; padding-top: 0.5rem; }
:where(.${J.editor} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${J.section} > :not(:last-child)) { margin-block: 0 0.375rem; }
:where(.${J.caption}) { font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: ${e.textMuted}; }
html.sl-larger-text .${J.caption} { font-size: 12px !important; }
html.sl-larger-text .${J.caption} { text-transform: none !important; letter-spacing: normal !important; }
`;
}
// src/highlight.ts
var Y = -1, X = 0, Z = 0, Q = null;
function Te() {
	Z += (X - Z) * .3, Math.abs(X - Z) < .01 && (Z = X), n().develop.setViewValues(Z > .002 ? {
		[b.highlight]: Y,
		[b.highlightStrength]: Z
	} : null), Q = Z === X ? null : requestAnimationFrame(Te);
}
function Ee(e) {
	let t = e !== null && e !== Y && Z > 0;
	e !== null && (Y = e), X = e === null ? 0 : S, Q === null && (t || Z !== X) && (Q = requestAnimationFrame(Te));
}
function De() {
	Q !== null && cancelAnimationFrame(Q), Q = null, Y = -1, X = 0, Z = 0;
}
// src/Panel.ts
var Oe = 40, ke = 1e3;
function Ae() {
	let e = n(), { Panel: t, Slider: i } = e.components, { Button: a, Select: o, ColourField: s, Text: c, Toggle: l, List: d, ListRow: f } = e.ui, { BrushTipPicker: p, blendModes: m } = e.develop, g = e.i18n.useT(), _ = m.map((e, t) => ({
		value: String(t),
		label: e.label
	})), v = e.stores.useDevelopStore, y = e.react, b = h()((e) => e.armed), x = h()((e) => e.activeLayerId), S = h()((e) => e.colourHue), C = h()((e) => e.colourSaturation), w = h()((e) => e.colourLightness), T = v((e) => e.paramBag), E = h()((e) => e.brushSize), ee = h()((e) => e.brushFeather), te = h()((e) => e.brushOpacity), ne = h()((e) => e.brushFlow), re = h()((e) => e.brushErase), ie = h()((e) => e.tip), D = h()((e) => e.brushSpacing), O = h()((e) => e.brushScatter), ae = h()((e) => e.brushCount), oe = h()((e) => e.brushSizeJitter), se = h()((e) => e.brushAngle), ce = h()((e) => e.brushAngleJitter), ue = h()((e) => e.brushFollowStroke), de = h()((e) => e.brushFlowJitter), k = e.develop.useBrushTips(), A = e.develop.useCanvasToolHeld(), j = e.develop.usePickDragHeld(), M = y.useRef(!1), fe = () => {
		j && (M.current = !0, setTimeout(() => {
			M.current = !1;
		}, 0));
	};
	y.useEffect(() => {
		if (b && j) return e.ui.onEscape(() => e.develop.setCanvasTool(K));
	}, [b, j]), y.useEffect(() => {
		!b || A || j || (M.current ? (M.current = !1, e.develop.setCanvasTool(K)) : h().getState().setArmed(!1));
	}, [
		b,
		A,
		j
	]);
	let N = le(T), P = pe(N, x), [F, I] = y.useState(null), L = F ? N.findIndex((e) => e.id === F) : -1;
	y.useEffect(() => {
		Ee(L >= 0 ? L : null);
	}, [L]), y.useEffect(() => () => Ee(null), []);
	let R = (e) => h().getState().setActiveLayer(e), z = () => {
		let e = ge();
		e && R(e);
	}, me = (e, t) => {
		let n = e.name || g("Untitled");
		return r(f, {
			key: e.id,
			label: n,
			detail: m[e.mode]?.label ?? m[0].label,
			title: g("Paint on this layer; double-click to rename"),
			selected: e.id === P?.id,
			dimmed: !e.visible,
			visible: e.visible,
			onClick: () => R(e.id),
			onMouseEnter: () => I(e.id),
			onMouseLeave: () => I(null),
			onToggleVisible: () => V(e.id, { visible: !e.visible }, e.visible ? "Hide Paint Layer" : "Show Paint Layer"),
			onRename: (t) => {
				let n = t.slice(0, Oe).trimEnd();
				n !== e.name && V(e.id, { name: n }, "Rename Paint Layer");
			},
			onRenamingChange: (e) => {
				e || I(null);
			},
			actions: [{
				label: g("Move {name} up", { name: n }),
				icon: "↑",
				title: g("Move up"),
				disabled: t === N.length - 1,
				onClick: () => ve(e.id, 1)
			}, {
				label: g("Move {name} down", { name: n }),
				icon: "↓",
				title: g("Move down"),
				disabled: t === 0,
				onClick: () => ve(e.id, -1)
			}],
			onRemove: () => _e(e.id),
			removeLabel: g("Delete {name}", { name: n })
		});
	}, he = (e) => r("div", { className: J.editor }, r("div", { className: J.section }, r("div", { className: J.head }, r("span", { className: J.caption }, g("Blending")), r(a, {
		variant: "ghost",
		size: "sm",
		title: g("Reset this layer's blend mode and opacity"),
		onClick: () => V(e.id, {
			mode: 0,
			opacity: 1
		}, "Reset Paint Layer", `${m[0].label} · 100%`)
	}, g("Reset"))), r(o, {
		value: String(e.mode),
		options: _,
		ariaLabel: g("Blend mode"),
		onChange: (t) => V(e.id, { mode: Number(t) }, "Paint Layer Blend Mode", m[Number(t)]?.label)
	}), r(i, {
		label: g("Opacity"),
		value: Math.round(e.opacity * 100),
		min: 0,
		max: 100,
		step: 1,
		defaultValue: 100,
		onChange: (t) => V(e.id, { opacity: t / 100 }),
		onCommit: () => ye("Paint Layer Opacity", e.id)
	}), r(a, {
		size: "sm",
		full: !0,
		disabled: e.dabs.length === 0,
		onClick: () => be(e.id)
	}, g("Clear Layer")))), B = (e, t, n, a, o, s = 100, c = 100) => r(i, {
		key: e,
		label: g(e),
		value: Math.round(t * c),
		min: n,
		max: s,
		step: 1,
		defaultValue: a,
		onChange: (e) => {
			o(Math.min(s, Math.max(n, Math.round(e))) / c), h().getState().setBrushPreview(!0);
		},
		onCommit: () => h().getState().setBrushPreview(!1)
	}), H = k.find((e) => e.id === ie) ?? null, U = u(H?.brush), W = (e) => G.setBrushDynamics(e), xe = () => r("div", { className: J.section }, r("span", { className: J.caption }, g("Brush")), r(p, {
		tips: k,
		value: H?.id ?? null,
		roundTitle: k.length === 0 ? g("Round. Install Texture Brushes for fog, cloud and other brushes") : g("Round"),
		onChange: (e, t) => G.pickTip(e, t?.brush)
	})), G = h().getState(), q = N.map((e, t) => ({
		layer: e,
		slot: t
	})).reverse(), Se = N.length >= 4, Ce = b ? P ? g(re ? "Erase from {name}" : "Paint on {name}", { name: P.name || g("Untitled") }) : g("Paint to add a layer") : g("{count}/{max} layers", {
		count: N.length,
		max: 4
	});
	return r(t, {
		id: "Paint Layers",
		title: g("Paint Layers"),
		defaultOpen: !0,
		children: r("div", { className: J.panel }, r(a, {
			full: !0,
			disabled: Se,
			title: Se ? g("Layer limit reached ({max})", { max: 4 }) : void 0,
			onClick: z
		}, g("+ Add Layer")), r("div", { className: J.head }, r(c, {
			size: "xs",
			tone: "muted",
			truncate: !0,
			title: Ce,
			children: Ce
		}), r(a, {
			size: "sm",
			onClick: () => G.toggleArmed()
		}, g(b ? "Done" : "Paint"))), b ? r("div", { className: J.brush }, r("div", { onClickCapture: fe }, r(s, {
			label: g("Colour"),
			title: g("The colour the brush paints"),
			hue: S,
			saturation: C,
			lightness: w,
			onChange: (e) => G.setColourChannels({
				hue: e.hue,
				saturation: e.saturation ?? C,
				lightness: e.lightness ?? w
			}),
			onCommit: () => {
				j && e.develop.setCanvasTool(K);
			}
		})), xe(), B("Size", E, 1, 8, (e) => G.setBrushSize(e), 50), H ? null : B("Feather", ee, 0, 50, (e) => G.setBrushFeather(e)), B("Opacity", te, 1, 100, (e) => G.setBrushOpacity(e)), B("Flow", ne, 1, 100, (e) => G.setBrushFlow(e)), H ? [
			B("Spacing", D, 1, Math.round(U.brushSpacing * 100), (e) => W({ brushSpacing: e }), ke),
			B("Scatter", O, 0, Math.round(U.brushScatter * 100), (e) => W({ brushScatter: e }), ke),
			B("Count", ae, 1, U.brushCount, (e) => W({ brushCount: e }), 16, 1),
			B("Size jitter", oe, 0, Math.round(U.brushSizeJitter * 100), (e) => W({ brushSizeJitter: e })),
			B("Angle", se, -180, Math.round(U.brushAngle * 180 / Math.PI), (e) => W({ brushAngle: e }), 180, 180 / Math.PI),
			B("Angle jitter", ce, 0, Math.round(U.brushAngleJitter * 100), (e) => W({ brushAngleJitter: e })),
			r(l, {
				key: "Follow stroke",
				checked: ue,
				onChange: (e) => W({ brushFollowStroke: e }),
				label: g("Follow stroke")
			}),
			B("Flow jitter", de, 0, Math.round(U.brushFlowJitter * 100), (e) => W({ brushFlowJitter: e }))
		] : null, r(l, {
			checked: re,
			onChange: (e) => G.setBrushErase(e),
			label: r("span", { title: g("Alt erase · [ ] size · ⇧ feather · , . opacity · ⇧, ⇧. flow") }, g("Erase")),
			ariaLabel: g("Erase")
		})) : null, N.length > 0 ? r(d, {
			ariaLabel: g("Paint layers"),
			children: q.map(({ layer: e, slot: t }) => me(e, t))
		}) : null, P ? he(P) : null)
	});
}
// src/index.ts
var $ = null;
function je(e) {
	t(e), m(), e.registerStylesheet({
		id: Se,
		css: we(e.ui.tokens)
	}), e.registerProcessingStage(ie(e.develop.blendModes)), $ = h().subscribe((t, n) => {
		t.armed !== n.armed && e.develop.setCanvasTool(t.armed ? K : null);
	}), e.registerPanel({
		id: `${g}.panel`,
		title: "Paint Layers",
		component: Ae,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 9,
			width: 250
		},
		modules: ["develop"],
		onReset: () => void H()
	});
}
function Me() {
	try {
		h().getState().setArmed(!1), De(), $?.(), $ = null, n().develop.setCanvasTool(null), n().unregisterProcessingStage(_);
	} catch {}
}
export { je as activate, Me as deactivate };

//# sourceMappingURL=index.js.map