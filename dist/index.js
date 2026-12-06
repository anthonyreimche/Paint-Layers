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
}], w = Array.from({ length: 4 }, (e, t) => t), T = (e) => [
	{
		key: `mode${e}`,
		glslType: "int",
		default: v.mode,
		range: {
			min: 0,
			max: 15,
			step: 1
		},
		label: `Layer ${e + 1} blend mode`
	},
	{
		key: `opacity${e}`,
		glslType: "float",
		default: v.opacity,
		range: {
			min: 0,
			max: 1
		},
		label: `Layer ${e + 1} opacity`
	},
	{
		key: `visible${e}`,
		glslType: "bool",
		default: !1,
		label: `Layer ${e + 1} visible`
	}
], E = "\nvec3 plComposite(vec3 c, vec4 paint, int mode, float opacity) {\n  float a = paint.a * clamp(opacity, 0.0, 1.0);\n  if (a <= 0.0) return c;\n  return mix(c, slBlend(mode, clamp(c, 0.0, 1.0), paint.rgb), a);\n}", [ee, te, ne] = x, re = [...w.map((e) => `if (visible${e}) c = plComposite(c, layers(${e}, srcUv), mode${e}, opacity${e});`), `if (highlight >= 0) c = mix(c, vec3(${ee}, ${te}, ${ne}), layers(highlight, srcUv).a * highlightStrength);`].join("\n");
function ie() {
	return {
		id: _,
		name: "Paint Layers",
		phase: "effects",
		presetScope: "per-image",
		space: { encoding: "perceptual" },
		uniforms: [...w.flatMap(T), ...C],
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
	let t = { [b.layers]: k(e) };
	for (let n = 0; n < 4; n++) {
		let r = e[n];
		t[y("mode", n)] = r ? r.mode : v.mode, t[y("opacity", n)] = r ? r.opacity : v.opacity, t[y("visible", n)] = r ? r.visible : !1;
	}
	return t;
}
function k(e) {
	return e.map(({ id: e, name: t, dabs: n }) => ({
		id: e,
		name: t,
		dabs: n
	}));
}
function A(e) {
	let t = new Set(e.map((e) => e.name)), n = 1;
	for (; t.has(`Layer ${n}`);) n++;
	return `Layer ${n}`;
}
function j(e, t) {
	return e.length >= 4 ? e : [...e, {
		id: t,
		name: A(e),
		dabs: [],
		...v
	}];
}
function M(e, t) {
	return e.filter((e) => e.id !== t);
}
function de(e, t, n) {
	let r = e.findIndex((e) => e.id === t), i = r + n;
	if (r < 0 || i < 0 || i >= e.length) return e;
	let a = [...e];
	return [a[r], a[i]] = [a[i], a[r]], a;
}
function N(e, t, n) {
	return e.map((e) => e.id === t ? {
		...e,
		...n
	} : e);
}
function P(e, t, n) {
	return e.some((e) => e.id === t) ? e.map((e) => e.id === t ? {
		...e,
		dabs: [...e.dabs, ...n]
	} : e) : e;
}
function fe(e, t) {
	return e.find((e) => e.id === t) ?? e[e.length - 1] ?? null;
}
// src/persistence.ts
function F() {
	return n().stores.useDevelopStore.getState();
}
var I = () => le(F().paramBag);
function L() {
	return `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
function R(e) {
	F().setDynParams(ue(e));
}
function z(e, t) {
	R(e), F().commitEdit(t);
}
function pe(e, t) {
	let n = I(), r = fe(n, e);
	if (r) return me(r.id, t), r.id;
	let i = L();
	return R(P(j(n, i), i, t)), i;
}
function me(e, t) {
	F().setDynParams({ [b.layers]: k(P(I(), e, t)) });
}
function B() {
	return F().commitEdit("Paint Stroke");
}
function he() {
	let e = I(), t = L(), n = j(e, t);
	return n === e ? null : (z(n, "Add Paint Layer"), t);
}
function ge(e) {
	z(M(I(), e), "Delete Paint Layer");
}
function _e(e, t) {
	let n = I(), r = de(n, e, t);
	r !== n && z(r, "Move Paint Layer");
}
function V(e, t, n) {
	let r = N(I(), e, t);
	n ? z(r, n) : R(r);
}
function ve(e) {
	F().commitEdit(e);
}
function ye(e) {
	z(N(I(), e, { dabs: [] }), "Clear Paint Layer");
}
async function H() {
	R([]), await F().commitEdit("Reset Paint Layers");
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
function be() {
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
			}, E, Math.random), f = pe(h().getState().activeLayerId, d);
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
			me(r.layerId, l.tipDabs(d, c.tip, u, E, Math.random)), r.last = i, w.current = i;
		},
		onPointerUp: (e) => {
			C.current && (C.current = null, e.currentTarget.releasePointerCapture(e.pointerId), B());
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
	overlay: be,
	zoomable: !0,
	onEscape: () => h().getState().setArmed(!1),
	onAction: (e) => G(e, !0),
	wants: (e) => G(e, !1)
}, q = "safelight-paint-layers", xe = `${q}.styles`, J = {
	panel: `${q}-panel`,
	head: `${q}-head`,
	brush: `${q}-brush`,
	editor: `${q}-editor`,
	section: `${q}-section`,
	caption: `${q}-caption`
}, Se = (e, t) => `color-mix(in srgb, ${e} ${t}%, transparent)`;
function Ce(e) {
	return `
:where(.${J.panel} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${J.head}) { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
:where(.${J.brush}) { border-radius: 0.25rem; background-color: ${Se(e.surface2, 50)}; padding: 0.375rem; }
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
function we() {
	Z += (X - Z) * .3, Math.abs(X - Z) < .01 && (Z = X), n().develop.setViewValues(Z > .002 ? {
		[b.highlight]: Y,
		[b.highlightStrength]: Z
	} : null), Q = Z === X ? null : requestAnimationFrame(we);
}
function Te(e) {
	let t = e !== null && e !== Y && Z > 0;
	e !== null && (Y = e), X = e === null ? 0 : S, Q === null && (t || Z !== X) && (Q = requestAnimationFrame(we));
}
function Ee() {
	Q !== null && cancelAnimationFrame(Q), Q = null, Y = -1, X = 0, Z = 0;
}
// src/Panel.ts
var De = 40, Oe = 1e3;
function ke() {
	let e = n(), { Panel: t, Slider: i } = e.components, { Button: a, Select: o, ColourField: s, Text: c, Toggle: l, List: d, ListRow: f } = e.ui, { BrushTipPicker: p, blendModes: m } = e.develop, g = m.map((e, t) => ({
		value: String(t),
		label: e.label
	})), _ = e.stores.useDevelopStore, v = e.react, y = h()((e) => e.armed), b = h()((e) => e.activeLayerId), x = h()((e) => e.colourHue), S = h()((e) => e.colourSaturation), C = h()((e) => e.colourLightness), w = _((e) => e.paramBag), T = h()((e) => e.brushSize), E = h()((e) => e.brushFeather), ee = h()((e) => e.brushOpacity), te = h()((e) => e.brushFlow), ne = h()((e) => e.brushErase), re = h()((e) => e.tip), ie = h()((e) => e.brushSpacing), D = h()((e) => e.brushScatter), O = h()((e) => e.brushCount), ae = h()((e) => e.brushSizeJitter), oe = h()((e) => e.brushAngle), se = h()((e) => e.brushAngleJitter), ce = h()((e) => e.brushFollowStroke), ue = h()((e) => e.brushFlowJitter), k = e.develop.useBrushTips(), A = e.develop.useCanvasToolHeld(), j = e.develop.usePickDragHeld(), M = v.useRef(!1), de = () => {
		j && (M.current = !0, setTimeout(() => {
			M.current = !1;
		}, 0));
	};
	v.useEffect(() => {
		if (y && j) return e.ui.onEscape(() => e.develop.setCanvasTool(K));
	}, [y, j]), v.useEffect(() => {
		!y || A || j || (M.current ? (M.current = !1, e.develop.setCanvasTool(K)) : h().getState().setArmed(!1));
	}, [
		y,
		A,
		j
	]);
	let N = le(w), P = fe(N, b), [F, I] = v.useState(null), L = F ? N.findIndex((e) => e.id === F) : -1;
	v.useEffect(() => {
		Te(L >= 0 ? L : null);
	}, [L]), v.useEffect(() => () => Te(null), []);
	let R = (e) => h().getState().setActiveLayer(e), z = () => {
		let e = he();
		e && R(e);
	}, pe = (e, t) => {
		let n = e.name || "Untitled";
		return r(f, {
			key: e.id,
			label: n,
			detail: m[e.mode]?.label ?? m[0].label,
			title: "Paint on this layer; double-click to rename",
			selected: e.id === P?.id,
			dimmed: !e.visible,
			visible: e.visible,
			onClick: () => R(e.id),
			onMouseEnter: () => I(e.id),
			onMouseLeave: () => I(null),
			onToggleVisible: () => V(e.id, { visible: !e.visible }, e.visible ? "Hide Paint Layer" : "Show Paint Layer"),
			onRename: (t) => {
				let n = t.slice(0, De).trimEnd();
				n !== e.name && V(e.id, { name: n }, "Rename Paint Layer");
			},
			onRenamingChange: (e) => {
				e || I(null);
			},
			actions: [{
				label: `Move ${n} up`,
				icon: "↑",
				title: "Move up",
				disabled: t === N.length - 1,
				onClick: () => _e(e.id, 1)
			}, {
				label: `Move ${n} down`,
				icon: "↓",
				title: "Move down",
				disabled: t === 0,
				onClick: () => _e(e.id, -1)
			}],
			onRemove: () => ge(e.id),
			removeLabel: `Delete ${n}`
		});
	}, me = (e) => r("div", { className: J.editor }, r("div", { className: J.section }, r("div", { className: J.head }, r("span", { className: J.caption }, "Blending"), r(a, {
		variant: "ghost",
		size: "sm",
		title: "Reset this layer's blend mode and opacity",
		onClick: () => V(e.id, {
			mode: 0,
			opacity: 1
		}, "Reset Paint Layer")
	}, "Reset")), r(o, {
		value: String(e.mode),
		options: g,
		ariaLabel: "Blend mode",
		onChange: (t) => V(e.id, { mode: Number(t) }, "Paint Layer Blend Mode")
	}), r(i, {
		label: "Opacity",
		value: Math.round(e.opacity * 100),
		min: 0,
		max: 100,
		step: 1,
		defaultValue: 100,
		onChange: (t) => V(e.id, { opacity: t / 100 }),
		onCommit: () => ve("Paint Layer Opacity")
	}), r(a, {
		size: "sm",
		full: !0,
		disabled: e.dabs.length === 0,
		onClick: () => ye(e.id)
	}, "Clear Layer"))), B = (e, t, n, a, o, s = 100, c = 100) => r(i, {
		key: e,
		label: e,
		value: Math.round(t * c),
		min: n,
		max: s,
		step: 1,
		defaultValue: a,
		onChange: (e) => {
			o(Math.min(s, Math.max(n, Math.round(e))) / c), h().getState().setBrushPreview(!0);
		},
		onCommit: () => h().getState().setBrushPreview(!1)
	}), H = k.find((e) => e.id === re) ?? null, U = u(H?.brush), W = (e) => G.setBrushDynamics(e), be = () => r("div", { className: J.section }, r("span", { className: J.caption }, "Brush"), r(p, {
		tips: k,
		value: H?.id ?? null,
		roundTitle: k.length === 0 ? "Round. Install Texture Brushes for fog, cloud and other brushes" : "Round",
		onChange: (e, t) => G.pickTip(e, t?.brush)
	})), G = h().getState(), q = N.map((e, t) => ({
		layer: e,
		slot: t
	})).reverse(), xe = N.length >= 4, Se = y ? P ? `${ne ? "Erase from" : "Paint on"} ${P.name || "Untitled"}` : "Paint to add a layer" : `${N.length}/4 layers`;
	return r(t, {
		title: "Paint Layers",
		defaultOpen: !0,
		children: r("div", { className: J.panel }, r(a, {
			full: !0,
			disabled: xe,
			title: xe ? "Layer limit reached (4)" : void 0,
			onClick: z
		}, "+ Add Layer"), r("div", { className: J.head }, r(c, {
			size: "xs",
			tone: "muted",
			truncate: !0,
			title: Se,
			children: Se
		}), r(a, {
			size: "sm",
			onClick: () => G.toggleArmed()
		}, y ? "Done" : "Paint")), y ? r("div", { className: J.brush }, r("div", { onClickCapture: de }, r(s, {
			label: "Colour",
			title: "The colour the brush paints",
			hue: x,
			saturation: S,
			lightness: C,
			onChange: (e) => G.setColourChannels({
				hue: e.hue,
				saturation: e.saturation ?? S,
				lightness: e.lightness ?? C
			}),
			onCommit: () => {
				j && e.develop.setCanvasTool(K);
			}
		})), be(), B("Size", T, 1, 8, (e) => G.setBrushSize(e), 50), H ? null : B("Feather", E, 0, 50, (e) => G.setBrushFeather(e)), B("Opacity", ee, 1, 100, (e) => G.setBrushOpacity(e)), B("Flow", te, 1, 100, (e) => G.setBrushFlow(e)), H ? [
			B("Spacing", ie, 1, Math.round(U.brushSpacing * 100), (e) => W({ brushSpacing: e }), Oe),
			B("Scatter", D, 0, Math.round(U.brushScatter * 100), (e) => W({ brushScatter: e }), Oe),
			B("Count", O, 1, U.brushCount, (e) => W({ brushCount: e }), 16, 1),
			B("Size jitter", ae, 0, Math.round(U.brushSizeJitter * 100), (e) => W({ brushSizeJitter: e })),
			B("Angle", oe, -180, Math.round(U.brushAngle * 180 / Math.PI), (e) => W({ brushAngle: e }), 180, 180 / Math.PI),
			B("Angle jitter", se, 0, Math.round(U.brushAngleJitter * 100), (e) => W({ brushAngleJitter: e })),
			r(l, {
				key: "Follow stroke",
				checked: ce,
				onChange: (e) => W({ brushFollowStroke: e }),
				label: "Follow stroke"
			}),
			B("Flow jitter", ue, 0, Math.round(U.brushFlowJitter * 100), (e) => W({ brushFlowJitter: e }))
		] : null, r(l, {
			checked: ne,
			onChange: (e) => G.setBrushErase(e),
			label: r("span", { title: "Alt erase · [ ] size · ⇧ feather · , . opacity · ⇧, ⇧. flow" }, "Erase"),
			ariaLabel: "Erase"
		})) : null, N.length > 0 ? r(d, {
			ariaLabel: "Paint layers",
			children: q.map(({ layer: e, slot: t }) => pe(e, t))
		}) : null, P ? me(P) : null)
	});
}
// src/index.ts
var $ = null;
function Ae(e) {
	t(e), m(), e.registerStylesheet({
		id: xe,
		css: Ce(e.ui.tokens)
	}), e.registerProcessingStage(ie()), $ = h().subscribe((t, n) => {
		t.armed !== n.armed && e.develop.setCanvasTool(t.armed ? K : null);
	}), e.registerPanel({
		id: `${g}.panel`,
		title: "Paint Layers",
		component: ke,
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
function je() {
	try {
		h().getState().setArmed(!1), Ee(), $?.(), $ = null, n().develop.setCanvasTool(null), n().unregisterProcessingStage(_);
	} catch {}
}
export { Ae as activate, je as deactivate };

//# sourceMappingURL=index.js.map