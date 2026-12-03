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
function a(e, t, n, r, i) {
	return {
		x: e.x,
		y: e.y,
		radius: t.brushSize,
		erase: r || t.brushErase,
		feather: t.brushFeather,
		opacity: t.brushOpacity,
		flow: t.brushFlow,
		color: [
			n[0],
			n[1],
			n[2]
		],
		...i ? { strokeStart: !0 } : {}
	};
}
function o(e) {
	return e.tip ? e.tip.spacing * 2 : void 0;
}
function s(e, t, n, r, i, o, s, c) {
	let l = n.tip;
	if (!l) return [a(e, n, r, o, s)];
	let u = t.x * i, d = t.y, f = Math.hypot(u, d), p = f > 0 ? u / f : 1, m = f > 0 ? d / f : 0, h = Math.atan2(m, p), g = n.brushSize * 2, _ = [];
	for (let t = 0; t < l.count; t++) {
		let u = l.scatter * g * (2 * c() - 1), d = c(), f = c(), v = c(), y = s && t === 0, b = a({
			x: e.x + -m * u / i,
			y: e.y + p * u
		}, n, r, o, y);
		b.radius = Math.max(n.brushSize * .02, n.brushSize * (1 - l.sizeJitter * d)), b.flow = n.brushFlow * (1 - l.flowJitter * v), b.angle = l.angle + (l.followStroke ? h : 0) + l.angleJitter * Math.PI * (2 * f - 1), y && (b.tip = l.id), _.push(b);
	}
	return _;
}
function c(e, t, n, r, i, a, o = Math.random) {
	let c = t[t.length - 1] ?? e, l = {
		x: c.x - e.x,
		y: c.y - e.y
	};
	return t.flatMap((e, t) => s({
		x: e.x,
		y: e.y
	}, l, n, r, i, a, t === 0, o));
}
function l(e) {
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
function u(e, t, n) {
	let r = t / 100, i = n / 100, a = r * Math.min(i, 1 - i), o = (t) => {
		let n = (t + e / 30) % 12, r = i - a * Math.max(-1, Math.min(n - 3, 9 - n, 1));
		return Math.round(Math.min(1, Math.max(0, r)) * 255).toString(16).padStart(2, "0");
	};
	return `#${o(0)}${o(8)}${o(4)}`;
}
// src/store.ts
var d = {
	brushSpacing: .25,
	brushScatter: 0,
	brushCount: 1,
	brushSizeJitter: 0,
	brushAngle: 0,
	brushAngleJitter: 0,
	brushFollowStroke: !1,
	brushFlowJitter: 0
};
function f(e) {
	return {
		brushSpacing: e?.spacing ?? d.brushSpacing,
		brushScatter: e?.scatter ?? d.brushScatter,
		brushCount: e?.count ?? d.brushCount,
		brushSizeJitter: e?.sizeJitter ?? d.brushSizeJitter,
		brushAngle: e?.angle ?? d.brushAngle,
		brushAngleJitter: e?.angleJitter ?? d.brushAngleJitter,
		brushFollowStroke: e?.followStroke ?? d.brushFollowStroke,
		brushFlowJitter: e?.flowJitter ?? d.brushFlowJitter
	};
}
var p = (e, t, n) => Math.min(n, Math.max(t, e));
function m(e) {
	let t = { ...e };
	return t.brushSpacing !== void 0 && (t.brushSpacing = p(t.brushSpacing, .01, 10)), t.brushScatter !== void 0 && (t.brushScatter = p(t.brushScatter, 0, 10)), t.brushCount !== void 0 && (t.brushCount = p(Math.round(t.brushCount), 1, 16)), t.brushSizeJitter !== void 0 && (t.brushSizeJitter = p(t.brushSizeJitter, 0, 1)), t.brushAngleJitter !== void 0 && (t.brushAngleJitter = p(t.brushAngleJitter, 0, 1)), t.brushFlowJitter !== void 0 && (t.brushFlowJitter = p(t.brushFlowJitter, 0, 1)), t;
}
var h = null;
function g() {
	let { defaults: e } = n().develop.brush;
	return h = n().stores.create((t) => ({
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
		...d,
		setArmed: (e) => t({ armed: e }),
		toggleArmed: () => t((e) => ({ armed: !e.armed })),
		setActiveLayer: (e) => t({ activeLayerId: e }),
		setColourChannels: ({ hue: e, saturation: n, lightness: r }) => t({
			color: u(e, n, r),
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
			...m(f(n))
		}),
		setBrushDynamics: (e) => t(m(e))
	})), h;
}
function _() {
	if (!h) throw Error("[paint-layers] store used before activate()");
	return h;
}
// src/stage.ts
var v = "paint-layers", y = `${v}.composite`, b = {
	mode: 0,
	opacity: 1,
	visible: !0
}, x = (e, t) => `${y}.${e}${t}`, S = {
	layers: `${y}.layers`,
	highlight: `${y}.highlight`,
	highlightStrength: `${y}.highlightStrength`
}, ee = [
	.9,
	.25,
	.25
], C = .5, w = [{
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
}], T = Array.from({ length: 4 }, (e, t) => t), E = (e) => [
	{
		key: `mode${e}`,
		glslType: "int",
		default: b.mode,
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
		default: b.opacity,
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
], D = "\nfloat plLum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }\nfloat plSat(vec3 c) { return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); }\nvec3 plClipColor(vec3 c) {\n  float l = plLum(c);\n  float n = min(c.r, min(c.g, c.b));\n  float x = max(c.r, max(c.g, c.b));\n  vec3 o = c;\n  if (n < 0.0) o = l + (o - l) * (l / (l - n));\n  if (x > 1.0) o = l + (o - l) * ((1.0 - l) / (x - l));\n  return o;\n}\nvec3 plSetLum(vec3 c, float l) { return plClipColor(c + (l - plLum(c))); }\nvec3 plSetSat(vec3 c, float s) {\n  float mx = max(c.r, max(c.g, c.b));\n  float mn = min(c.r, min(c.g, c.b));\n  return mx > mn ? (c - mn) * (s / (mx - mn)) : vec3(0.0);\n}\nfloat plDodge(float cb, float cs) { return cb <= 0.0 ? 0.0 : (cs >= 1.0 ? 1.0 : min(1.0, cb / (1.0 - cs))); }\nfloat plBurn(float cb, float cs) { return cb >= 1.0 ? 1.0 : (cs <= 0.0 ? 0.0 : 1.0 - min(1.0, (1.0 - cb) / cs)); }\nvec3 plHardLight(vec3 cb, vec3 cs) {\n  vec3 s2 = 2.0 * cs - 1.0;\n  return mix(cb + s2 - cb * s2, cb * (2.0 * cs), vec3(lessThanEqual(cs, vec3(0.5))));\n}\nfloat plSoftLight(float cb, float cs) {\n  if (cs <= 0.5) return cb - (1.0 - 2.0 * cs) * cb * (1.0 - cb);\n  float d = cb <= 0.25 ? ((16.0 * cb - 12.0) * cb + 4.0) * cb : sqrt(cb);\n  return cb + (2.0 * cs - 1.0) * (d - cb);\n}\nvec3 plBlend(int mode, vec3 cb, vec3 cs) {\n  if (mode == 1) return cb * cs;\n  if (mode == 2) return cb + cs - cb * cs;\n  if (mode == 3) return plHardLight(cs, cb);\n  if (mode == 4) return min(cb, cs);\n  if (mode == 5) return max(cb, cs);\n  if (mode == 6) return vec3(plDodge(cb.r, cs.r), plDodge(cb.g, cs.g), plDodge(cb.b, cs.b));\n  if (mode == 7) return vec3(plBurn(cb.r, cs.r), plBurn(cb.g, cs.g), plBurn(cb.b, cs.b));\n  if (mode == 8) return plHardLight(cb, cs);\n  if (mode == 9) return vec3(plSoftLight(cb.r, cs.r), plSoftLight(cb.g, cs.g), plSoftLight(cb.b, cs.b));\n  if (mode == 10) return abs(cb - cs);\n  if (mode == 11) return cb + cs - 2.0 * cb * cs;\n  if (mode == 12) return plSetLum(plSetSat(cs, plSat(cb)), plLum(cb));\n  if (mode == 13) return plSetLum(plSetSat(cb, plSat(cs)), plLum(cb));\n  if (mode == 14) return plSetLum(cs, plLum(cb));\n  if (mode == 15) return plSetLum(cb, plLum(cs));\n  return cs;\n}\nvec3 plComposite(vec3 c, vec4 paint, int mode, float opacity) {\n  float a = paint.a * clamp(opacity, 0.0, 1.0);\n  if (a <= 0.0) return c;\n  return mix(c, plBlend(mode, clamp(c, 0.0, 1.0), paint.rgb), a);\n}", [te, ne, re] = ee, ie = [...T.map((e) => `if (visible${e}) c = plComposite(c, layers(${e}, srcUv), mode${e}, opacity${e});`), `if (highlight >= 0) c = mix(c, vec3(${te}, ${ne}, ${re}), layers(highlight, srcUv).a * highlightStrength);`].join("\n");
function ae() {
	return {
		id: y,
		name: "Paint Layers",
		phase: "effects",
		presetScope: "per-image",
		space: { encoding: "perceptual" },
		uniforms: [...T.flatMap(E), ...w],
		textures: [{
			key: "layers",
			kind: "paint"
		}],
		helpers: D,
		glsl: ie,
		dormantWhen: {
			...Object.fromEntries(T.map((e) => [`visible${e}`, !1])),
			highlight: -1
		}
	};
}
// src/blend.ts
var O = [
	{
		id: "normal",
		label: "Normal"
	},
	{
		id: "multiply",
		label: "Multiply"
	},
	{
		id: "screen",
		label: "Screen"
	},
	{
		id: "overlay",
		label: "Overlay"
	},
	{
		id: "darken",
		label: "Darken"
	},
	{
		id: "lighten",
		label: "Lighten"
	},
	{
		id: "colorDodge",
		label: "Colour Dodge"
	},
	{
		id: "colorBurn",
		label: "Colour Burn"
	},
	{
		id: "hardLight",
		label: "Hard Light"
	},
	{
		id: "softLight",
		label: "Soft Light"
	},
	{
		id: "difference",
		label: "Difference"
	},
	{
		id: "exclusion",
		label: "Exclusion"
	},
	{
		id: "hue",
		label: "Hue"
	},
	{
		id: "saturation",
		label: "Saturation"
	},
	{
		id: "color",
		label: "Colour"
	},
	{
		id: "luminosity",
		label: "Luminosity"
	}
];
Object.fromEntries(O.map((e, t) => [e.id, t]));
// src/layers.ts
var k = (e) => typeof e == "number" && Number.isFinite(e), oe = (e) => typeof e == "object" && !!e;
function se(e) {
	if (!oe(e)) return !1;
	let t = e.color;
	return k(e.x) && k(e.y) && k(e.radius) && k(e.feather) && k(e.opacity) && k(e.flow) && typeof e.erase == "boolean" && (e.strokeStart === void 0 || typeof e.strokeStart == "boolean") && (e.tip === void 0 || typeof e.tip == "string") && (e.angle === void 0 || k(e.angle)) && Array.isArray(t) && t.length === 3 && t.every(k);
}
function A(e) {
	return Number.isInteger(e) && k(e) && e >= 0 && e < O.length ? e : b.mode;
}
function ce(e) {
	return k(e) && e >= 0 && e <= 1 ? e : b.opacity;
}
function j(e) {
	return typeof e == "boolean" ? e : k(e) ? e !== 0 : b.visible;
}
function le(e) {
	let t = e[S.layers];
	return Array.isArray(t) ? t.slice(0, 4).map((t, n) => {
		let r = oe(t) ? t : {};
		return {
			id: typeof r.id == "string" && r.id ? r.id : `layer-${n}`,
			name: typeof r.name == "string" ? r.name : `Layer ${n + 1}`,
			dabs: Array.isArray(r.dabs) ? r.dabs.filter(se) : [],
			mode: A(e[x("mode", n)]),
			opacity: ce(e[x("opacity", n)]),
			visible: j(e[x("visible", n)])
		};
	}) : [];
}
function M(e) {
	let t = { [S.layers]: ue(e) };
	for (let n = 0; n < 4; n++) {
		let r = e[n];
		t[x("mode", n)] = r ? r.mode : b.mode, t[x("opacity", n)] = r ? r.opacity : b.opacity, t[x("visible", n)] = r ? r.visible : !1;
	}
	return t;
}
function ue(e) {
	return e.map(({ id: e, name: t, dabs: n }) => ({
		id: e,
		name: t,
		dabs: n
	}));
}
function N(e) {
	let t = new Set(e.map((e) => e.name)), n = 1;
	for (; t.has(`Layer ${n}`);) n++;
	return `Layer ${n}`;
}
function P(e, t) {
	return e.length >= 4 ? e : [...e, {
		id: t,
		name: N(e),
		dabs: [],
		...b
	}];
}
function de(e, t) {
	return e.filter((e) => e.id !== t);
}
function F(e, t, n) {
	let r = e.findIndex((e) => e.id === t), i = r + n;
	if (r < 0 || i < 0 || i >= e.length) return e;
	let a = [...e];
	return [a[r], a[i]] = [a[i], a[r]], a;
}
function I(e, t, n) {
	return e.map((e) => e.id === t ? {
		...e,
		...n
	} : e);
}
function L(e, t, n) {
	return e.some((e) => e.id === t) ? e.map((e) => e.id === t ? {
		...e,
		dabs: [...e.dabs, ...n]
	} : e) : e;
}
function fe(e, t) {
	return e.find((e) => e.id === t) ?? e[e.length - 1] ?? null;
}
// src/persistence.ts
function R() {
	return n().stores.useDevelopStore.getState();
}
var z = () => le(R().paramBag);
function pe() {
	return `layer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
function B(e) {
	R().setDynParams(M(e));
}
function V(e, t) {
	B(e), R().commitEdit(t);
}
function H(e, t) {
	let n = z(), r = fe(n, e);
	if (r) return U(r.id, t), r.id;
	let i = pe();
	return B(L(P(n, i), i, t)), i;
}
function U(e, t) {
	R().setDynParams({ [S.layers]: ue(L(z(), e, t)) });
}
function me() {
	return R().commitEdit("Paint Stroke");
}
function he() {
	let e = z(), t = pe(), n = P(e, t);
	return n === e ? null : (V(n, "Add Paint Layer"), t);
}
function ge(e) {
	V(de(z(), e), "Delete Paint Layer");
}
function _e(e, t) {
	let n = z(), r = F(n, e, t);
	r !== n && V(r, "Move Paint Layer");
}
function W(e, t, n) {
	let r = I(z(), e, t);
	n ? V(r, n) : B(r);
}
function ve(e) {
	R().commitEdit(e);
}
function ye(e) {
	V(I(z(), e, { dabs: [] }), "Clear Paint Layer");
}
async function G() {
	B([]), await R().commitEdit("Reset Paint Layers");
}
// src/Overlay.ts
var be = {
	size: "brushSize",
	feather: "brushFeather",
	opacity: "brushOpacity",
	flow: "brushFlow"
};
function K(e) {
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
	let e = n().react, t = n().stores.useDevelopStore, i = _()((e) => e.armed), u = t((e) => e.photoId), d = _()((e) => e.brushSize), f = _()((e) => e.brushFeather), p = _()((e) => e.brushErase), m = _()((e) => e.brushPreview), h = _()((e) => e.tip), g = !n().develop.useBrushTips().some((e) => e.id === h), { rect: v, imageRect: y, toImage: b } = n().develop.useDevelopOverlay(), [x, S] = e.useState(!1), [ee, C] = e.useState(null), w = e.useRef(null), T = e.useRef(null), E = i && !!v && !!u && !!b, D = y && y.h > 0 ? y.w / y.h : 1;
	return e.useEffect(() => {
		w.current = null, T.current = null;
	}, [u]), E ? r("div", {
		onPointerDown: (e) => {
			if (!E || e.button !== 0 || !b) return;
			let t = n().develop.framePoint(e.currentTarget, e.clientX, e.clientY), r = b(t.x, t.y);
			e.preventDefault(), e.stopPropagation(), e.currentTarget.setPointerCapture(e.pointerId);
			let i = K(_().getState()), u = l(_().getState().color), d = T.current, f = e.shiftKey && d ? c(d, n().develop.brush.lineDabs(d, r, a(r, i, u, e.altKey, !1), D, o(i)), i, u, D, e.altKey) : s(r, {
				x: 0,
				y: 0
			}, i, u, D, e.altKey, !0, Math.random), p = H(_().getState().activeLayerId, f);
			_().getState().setActiveLayer(p), T.current = r, w.current = {
				last: r,
				layerId: p
			}, C(t);
		},
		onPointerMove: (e) => {
			if (!E || !b) return;
			let t = n().develop.framePoint(e.currentTarget, e.clientX, e.clientY);
			C(t), S(e.altKey);
			let r = w.current;
			if (!r) return;
			let i = b(t.x, t.y), a = K(_().getState());
			if (!n().develop.brush.shouldStamp(r.last, i, a.brushSize, D, o(a))) return;
			let c = {
				x: i.x - r.last.x,
				y: i.y - r.last.y
			};
			U(r.layerId, s(i, c, a, l(_().getState().color), D, e.altKey, !1, Math.random)), r.last = i, T.current = i;
		},
		onPointerUp: (e) => {
			w.current && (w.current = null, e.currentTarget.releasePointerCapture(e.pointerId), me());
		},
		onPointerLeave: () => {
			w.current || C(null);
		},
		style: {
			position: "absolute",
			inset: 0,
			touchAction: "none",
			cursor: n().cursors.resolve("crosshair"),
			overflow: "hidden"
		}
	}, r(n().develop.BrushCursor, {
		at: m ? "centre" : ee,
		size: d,
		feather: g ? f : 0,
		erase: x || p
	})) : null;
}
function Se(e, t) {
	let r = _().getState(), i = n().develop.brush.step(e, {
		size: r.brushSize,
		feather: r.brushFeather,
		opacity: r.brushOpacity,
		flow: r.brushFlow
	});
	return i ? (t && _().setState({ [be[i.key]]: i.value }), !0) : !1;
}
var q = {
	overlay: xe,
	zoomable: !0,
	onEscape: () => _().getState().setArmed(!1),
	onAction: (e) => Se(e, !0),
	wants: (e) => Se(e, !1)
}, J = "safelight-paint-layers", Ce = `${J}.styles`, Y = {
	panel: `${J}-panel`,
	head: `${J}-head`,
	brush: `${J}-brush`,
	editor: `${J}-editor`,
	section: `${J}-section`,
	caption: `${J}-caption`
}, we = (e, t) => `color-mix(in srgb, ${e} ${t}%, transparent)`;
function Te(e) {
	return `
:where(.${Y.panel} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${Y.head}) { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
:where(.${Y.brush}) { border-radius: 0.25rem; background-color: ${we(e.surface2, 50)}; padding: 0.375rem; }
:where(.${Y.brush} > :not(:last-child)) { margin-block: 0 0.125rem; }
:where(.${Y.editor}) { border-top: 1px solid ${e.borderSubtle}; padding-top: 0.5rem; }
:where(.${Y.editor} > :not(:last-child)) { margin-block: 0 0.5rem; }
:where(.${Y.section} > :not(:last-child)) { margin-block: 0 0.375rem; }
:where(.${Y.caption}) { font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: ${e.textMuted}; }
html.sl-larger-text .${Y.caption} { font-size: 12px !important; }
html.sl-larger-text .${Y.caption} { text-transform: none !important; letter-spacing: normal !important; }
`;
}
// src/highlight.ts
var X = -1, Z = 0, Q = 0, $ = null;
function Ee() {
	Q += (Z - Q) * .3, Math.abs(Z - Q) < .01 && (Q = Z), n().develop.setViewValues(Q > .002 ? {
		[S.highlight]: X,
		[S.highlightStrength]: Q
	} : null), $ = Q === Z ? null : requestAnimationFrame(Ee);
}
function De(e) {
	let t = e !== null && e !== X && Q > 0;
	e !== null && (X = e), Z = e === null ? 0 : C, $ === null && (t || Q !== Z) && ($ = requestAnimationFrame(Ee));
}
function Oe() {
	$ !== null && cancelAnimationFrame($), $ = null, X = -1, Z = 0, Q = 0;
}
// src/Panel.ts
var ke = O.map((e, t) => ({
	value: String(t),
	label: e.label
})), Ae = 40, je = 1e3;
function Me() {
	let e = n(), { Panel: t, Slider: i } = e.components, { Button: a, Select: o, ColourField: s, Text: c, Toggle: l, List: u, ListRow: d } = e.ui, { BrushTipPicker: p } = e.develop, m = e.stores.useDevelopStore, h = e.react, g = _()((e) => e.armed), v = _()((e) => e.activeLayerId), y = _()((e) => e.colourHue), b = _()((e) => e.colourSaturation), x = _()((e) => e.colourLightness), S = m((e) => e.paramBag), ee = _()((e) => e.brushSize), C = _()((e) => e.brushFeather), w = _()((e) => e.brushOpacity), T = _()((e) => e.brushFlow), E = _()((e) => e.brushErase), D = _()((e) => e.tip), te = _()((e) => e.brushSpacing), ne = _()((e) => e.brushScatter), re = _()((e) => e.brushCount), ie = _()((e) => e.brushSizeJitter), ae = _()((e) => e.brushAngle), k = _()((e) => e.brushAngleJitter), oe = _()((e) => e.brushFollowStroke), se = _()((e) => e.brushFlowJitter), A = e.develop.useBrushTips(), ce = e.develop.useCanvasToolHeld(), j = e.develop.usePickDragHeld(), M = h.useRef(!1), ue = () => {
		j && (M.current = !0, setTimeout(() => {
			M.current = !1;
		}, 0));
	};
	h.useEffect(() => {
		if (g && j) return e.ui.onEscape(() => e.develop.setCanvasTool(q));
	}, [g, j]), h.useEffect(() => {
		!g || ce || j || (M.current ? (M.current = !1, e.develop.setCanvasTool(q)) : _().getState().setArmed(!1));
	}, [
		g,
		ce,
		j
	]);
	let N = le(S), P = fe(N, v), [de, F] = h.useState(null), I = de ? N.findIndex((e) => e.id === de) : -1;
	h.useEffect(() => {
		De(I >= 0 ? I : null);
	}, [I]), h.useEffect(() => () => De(null), []);
	let L = (e) => _().getState().setActiveLayer(e), R = () => {
		let e = he();
		e && L(e);
	}, z = (e, t) => {
		let n = e.name || "Untitled";
		return r(d, {
			key: e.id,
			label: n,
			detail: O[e.mode]?.label ?? "Normal",
			title: "Paint on this layer; double-click to rename",
			selected: e.id === P?.id,
			dimmed: !e.visible,
			visible: e.visible,
			onClick: () => L(e.id),
			onMouseEnter: () => F(e.id),
			onMouseLeave: () => F(null),
			onToggleVisible: () => W(e.id, { visible: !e.visible }, e.visible ? "Hide Paint Layer" : "Show Paint Layer"),
			onRename: (t) => {
				let n = t.slice(0, Ae).trimEnd();
				n !== e.name && W(e.id, { name: n }, "Rename Paint Layer");
			},
			onRenamingChange: (e) => {
				e || F(null);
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
	}, pe = (e) => r("div", { className: Y.editor }, r("div", { className: Y.section }, r("div", { className: Y.head }, r("span", { className: Y.caption }, "Blending"), r(a, {
		variant: "ghost",
		size: "sm",
		title: "Reset this layer's blend mode and opacity",
		onClick: () => W(e.id, {
			mode: 0,
			opacity: 1
		}, "Reset Paint Layer")
	}, "Reset")), r(o, {
		value: String(e.mode),
		options: ke,
		ariaLabel: "Blend mode",
		onChange: (t) => W(e.id, { mode: Number(t) }, "Paint Layer Blend Mode")
	}), r(i, {
		label: "Opacity",
		value: Math.round(e.opacity * 100),
		min: 0,
		max: 100,
		step: 1,
		defaultValue: 100,
		onChange: (t) => W(e.id, { opacity: t / 100 }),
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
			o(Math.min(s, Math.max(n, Math.round(e))) / c), _().getState().setBrushPreview(!0);
		},
		onCommit: () => _().getState().setBrushPreview(!1)
	}), V = A.find((e) => e.id === D) ?? null, H = f(V?.brush), U = (e) => G.setBrushDynamics(e), me = () => r("div", { className: Y.section }, r("span", { className: Y.caption }, "Brush"), r(p, {
		tips: A,
		value: V?.id ?? null,
		roundTitle: A.length === 0 ? "Round. Install Texture Brushes for fog, cloud and other brushes" : "Round",
		onChange: (e, t) => G.pickTip(e, t?.brush)
	})), G = _().getState(), be = N.map((e, t) => ({
		layer: e,
		slot: t
	})).reverse(), K = N.length >= 4, xe = g ? P ? `${E ? "Erase from" : "Paint on"} ${P.name || "Untitled"}` : "Paint to add a layer" : `${N.length}/4 layers`;
	return r(t, {
		title: "Paint Layers",
		defaultOpen: !0,
		children: r("div", { className: Y.panel }, r(a, {
			full: !0,
			disabled: K,
			title: K ? "Layer limit reached (4)" : void 0,
			onClick: R
		}, "+ Add Layer"), r("div", { className: Y.head }, r(c, {
			size: "xs",
			tone: "muted",
			truncate: !0,
			title: xe,
			children: xe
		}), r(a, {
			size: "sm",
			onClick: () => G.toggleArmed()
		}, g ? "Done" : "Paint")), g ? r("div", { className: Y.brush }, r("div", { onClickCapture: ue }, r(s, {
			label: "Colour",
			title: "The colour the brush paints",
			hue: y,
			saturation: b,
			lightness: x,
			onChange: (e) => G.setColourChannels({
				hue: e.hue,
				saturation: e.saturation ?? b,
				lightness: e.lightness ?? x
			}),
			onCommit: () => {
				j && e.develop.setCanvasTool(q);
			}
		})), me(), B("Size", ee, 1, 8, (e) => G.setBrushSize(e), 50), V ? null : B("Feather", C, 0, 50, (e) => G.setBrushFeather(e)), B("Opacity", w, 1, 100, (e) => G.setBrushOpacity(e)), B("Flow", T, 1, 100, (e) => G.setBrushFlow(e)), V ? [
			B("Spacing", te, 1, Math.round(H.brushSpacing * 100), (e) => U({ brushSpacing: e }), je),
			B("Scatter", ne, 0, Math.round(H.brushScatter * 100), (e) => U({ brushScatter: e }), je),
			B("Count", re, 1, H.brushCount, (e) => U({ brushCount: e }), 16, 1),
			B("Size jitter", ie, 0, Math.round(H.brushSizeJitter * 100), (e) => U({ brushSizeJitter: e })),
			B("Angle", ae, -180, Math.round(H.brushAngle * 180 / Math.PI), (e) => U({ brushAngle: e }), 180, 180 / Math.PI),
			B("Angle jitter", k, 0, Math.round(H.brushAngleJitter * 100), (e) => U({ brushAngleJitter: e })),
			r(l, {
				key: "Follow stroke",
				checked: oe,
				onChange: (e) => U({ brushFollowStroke: e }),
				label: "Follow stroke"
			}),
			B("Flow jitter", se, 0, Math.round(H.brushFlowJitter * 100), (e) => U({ brushFlowJitter: e }))
		] : null, r(l, {
			checked: E,
			onChange: (e) => G.setBrushErase(e),
			label: r("span", { title: "Alt erase · [ ] size · ⇧ feather · , . opacity · ⇧, ⇧. flow" }, "Erase"),
			ariaLabel: "Erase"
		})) : null, N.length > 0 ? r(u, {
			ariaLabel: "Paint layers",
			children: be.map(({ layer: e, slot: t }) => z(e, t))
		}) : null, P ? pe(P) : null)
	});
}
// src/index.ts
var Ne = null;
function Pe(e) {
	t(e), g(), e.registerStylesheet({
		id: Ce,
		css: Te(e.ui.tokens)
	}), e.registerProcessingStage(ae()), Ne = _().subscribe((t, n) => {
		t.armed !== n.armed && e.develop.setCanvasTool(t.armed ? q : null);
	}), e.registerPanel({
		id: `${v}.panel`,
		title: "Paint Layers",
		component: Me,
		defaultDock: {
			module: "develop",
			direction: "right",
			order: 9,
			width: 250
		},
		modules: ["develop"],
		onReset: () => void G()
	});
}
function Fe() {
	try {
		_().getState().setArmed(!1), Oe(), Ne?.(), Ne = null, n().develop.setCanvasTool(null), n().unregisterProcessingStage(y);
	} catch {}
}
export { Pe as activate, Fe as deactivate };

//# sourceMappingURL=index.js.map