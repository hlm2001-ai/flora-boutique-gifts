import * as THREE from 'three';
import * as G from './glsl';

const W = 1080, HT = 1920, FPS = 30;
type K = [number, number][];
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a: number, b: number, x: number) => { const t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** smooth spline through keyframes, no stops in the middle of a camera move */
const sp = (f: number, k: K) => {
  if (f <= k[0][0]) return k[0][1]; const n = k.length; if (f >= k[n - 1][0]) return k[n - 1][1];
  let i = 0; while (f > k[i + 1][0]) i++;
  const m = (j: number) => { if (j === 0 || j === n - 1) return 0; const a = (k[j][1] - k[j - 1][1]) / (k[j][0] - k[j - 1][0]), b = (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = k[i + 1][0] - k[i][0], t = (f - k[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * m(i) + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * m(i + 1);
};
const pp = (x: number, n: number) => { const m = 2 * (n - 1); const y = ((x % m) + m) % m; return y > n - 1 ? m - y : y; };
const pad = (n: number) => String(Math.round(n)).padStart(3, '0');

export class Engine {
  r: THREE.WebGLRenderer; tex = new Map<string, THREE.Texture>(); use = new Map<string, number>(); tick = 0;
  url: (p: string) => string; blank = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  rt: Record<string, THREE.WebGLRenderTarget> = {}; quad: THREE.Mesh; qs = new THREE.Scene(); qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  m: Record<string, THREE.ShaderMaterial> = {}; scenes: Sc[] = [];
  constructor(canvas: HTMLCanvasElement, url: (p: string) => string) {
    this.url = url; this.r = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true, antialias: false, powerPreference: 'high-performance' });
    this.r.setPixelRatio(1); this.r.setSize(W, HT, false); this.r.outputColorSpace = THREE.LinearSRGBColorSpace; this.r.autoClear = true; this.r.setClearColor(0, 1);
    const mk = (w: number, h: number, s = 0) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: s, depthBuffer: s > 0 || w === W / 2 && h === HT / 2 });
    this.rt = { a: mk(W, HT, 4), b: mk(W, HT, 4), mix: mk(W, HT), ref: mk(W / 2, HT / 2), h1: mk(W / 2, HT / 2), st: mk(W / 2, HT / 2), q1: mk(W / 4, HT / 4), q2: mk(W / 4, HT / 4), e1: mk(W / 12, HT / 12), e2: mk(W / 12, HT / 12) };
    const M = (f: string, u: Record<string, unknown>) => new THREE.ShaderMaterial({ vertexShader: G.POST_V, fragmentShader: f, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false });
    this.m = {
      bright: M(G.BRIGHT_F, { uTx: null, uTh: .95 }), blur: M(G.BLUR_F, { uTx: null, uD: new THREE.Vector2() }), star: M(G.STAR_F, { uTx: null, uPx: new THREE.Vector2(2 / W, 2 / HT) }),
      mix: M(G.MIX_F, { uA: null, uB: null, uEmb: null, uP: 0, uMode: 0, uAsp: HT / W }), final: M(G.FINAL_F, { uTx: null, uBl: null, uBw: null, uSt: null, uF: 0, uVig: .9, uExp: 1.15, uIv: 0, uBloom: 1 }),
    };
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.m.mix); this.quad.frustumCulled = false; this.qs.add(this.quad);
    this.scenes = [new Names(this), new Open(this), new Watch(this), new Neck(this), new Finale(this)];
  }
  async load(p: string) {
    this.use.set(p, ++this.tick); if (this.tex.has(p)) return;
    const b = await createImageBitmap(await (await fetch(this.url(p))).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = new THREE.Texture(b); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; this.tex.set(p, t);
  }
  T(p: string) { return this.tex.get(p) ?? this.blank; }
  pass(m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); }
  draw(s: Sc, f: number, to: THREE.WebGLRenderTarget) {
    s.update(f); if (s.floor) { s.floor.visible = false; s.root.scale.y = -1; this.r.setRenderTarget(this.rt.ref); this.r.render(s.scene, s.cam); s.root.scale.y = 1; s.floor.visible = true; (s.floor.material as THREE.ShaderMaterial).uniforms.uRef.value = this.rt.ref.texture; }
    this.r.setRenderTarget(to); this.r.render(s.scene, s.cam);
  }
  async render(f: number) {
    const act = CUTS.filter((c) => f >= c.a && f < c.b); const need = new Set<string>(['img/emblem-pad.png']);
    act.forEach((c) => this.scenes[c.s].needs(f - c.a).forEach((n) => need.add(n))); await Promise.all([...need].map((n) => this.load(n)));
    for (const [k, t] of this.tex) if (k.startsWith('seq/') && !need.has(k) && this.tick - (this.use.get(k) ?? 0) > 24) { (t.image as ImageBitmap).close?.(); t.dispose(); this.tex.delete(k); }
    const A = act[0], B = act[1]; this.draw(this.scenes[A.s], f - A.a, this.rt.a); if (B) this.draw(this.scenes[B.s], f - B.a, this.rt.b);
    const u = this.m.mix.uniforms; u.uA.value = this.rt.a.texture; u.uB.value = (B ? this.rt.b : this.rt.a).texture; u.uEmb.value = this.T('img/emblem-pad.png');
    const p = B ? cl((f - B.a + 1) / (A.b - B.a + 1)) : 0; u.uP.value = p; u.uMode.value = B ? B.t : 0; this.pass(this.m.mix, this.rt.mix);
    const bl = (src: THREE.Texture, a: THREE.WebGLRenderTarget, b: THREE.WebGLRenderTarget, k = 1) => { const q = this.m.blur.uniforms; q.uTx.value = src; q.uD.value.set(k / a.width, 0); this.pass(this.m.blur, b); q.uTx.value = b.texture; q.uD.value.set(0, k / a.height); this.pass(this.m.blur, a); };
    this.m.bright.uniforms.uTx.value = this.rt.mix.texture; const ivory = 1;
    this.m.bright.uniforms.uTh.value = 1.02; this.pass(this.m.bright, this.rt.h1); this.m.star.uniforms.uTx.value = this.rt.h1.texture; this.pass(this.m.star, this.rt.st);
    bl(this.rt.h1.texture, this.rt.q1, this.rt.q2); bl(this.rt.q1.texture, this.rt.e1, this.rt.e2, 1.4);
    const z = this.m.final.uniforms; z.uTx.value = this.rt.mix.texture; z.uBl.value = this.rt.q1.texture; z.uBw.value = this.rt.e1.texture; z.uSt.value = this.rt.st.texture; z.uF.value = f; z.uIv.value = ivory; z.uVig.value = .10; z.uBloom.value = .55;
    this.pass(this.m.final, null); this.r.getContext().finish();
  }
}

/** s = scene, a/b = first/last frame, t = transition in (1 = Flora iris) */
export const CUTS = [
  { s: 0, a: 0, b: 212, t: 0 }, { s: 1, a: 190, b: 412, t: 1 }, { s: 2, a: 390, b: 560, t: 1 }, { s: 3, a: 538, b: 690, t: 1 }, { s: 4, a: 668, b: 810, t: 1 },
];
export const TOTAL = 810;
const U = (m: THREE.Object3D) => ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
const BOX: Record<string, [number, number]> = { filigree: [672, 905], leaf: [648, 929], triple: [605, 880], bow: [827, 1301], wrap: [871, 1384] };

/** One world for the whole film: a studio in the logo's own plum, a glossy floor and pearl-edged round stages. */
abstract class Sc {
  scene = new THREE.Scene(); root = new THREE.Group(); cam = new THREE.PerspectiveCamera(32, W / HT, .1, 120); floor?: THREE.Mesh; bg: THREE.Mesh;
  L = { uEmb: { value: null as THREE.Texture | null }, uT: { value: 0 }, uScr: { value: new THREE.Vector2(W, HT) }, uC: { value: new THREE.Vector2(.5, .5) }, uEm: { value: new THREE.Vector3(1.25, 0, .5) } };
  constructor(public e: Engine) {
    this.scene.add(this.root); this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(position.xy,.99999,1.);}', fragmentShader: G.BACK_F, uniforms: this.L, depthWrite: false })); this.bg.frustumCulled = false; this.bg.renderOrder = -10; this.scene.add(this.bg);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({ vertexShader: G.PROD_V, fragmentShader: G.GLOSS_F, uniforms: { ...this.L, uRef: { value: null }, uP: { value: Array.from({ length: 7 }, () => new THREE.Vector3(0, 0, 0)) } } })); this.floor.rotation.x = -Math.PI / 2; this.floor.renderOrder = -5; this.scene.add(this.floor);
  }
  abstract needs(f: number): string[]; abstract update(f: number): void;
  base(f: number, spin: number) { this.L.uEmb.value = this.e.T('img/emblem-pad.png'); this.L.uT.value = f / FPS; this.L.uEm.value.y = spin; }
  /** orbit camera: distance, elevation, look-at height */
  look(d: number, el: number, y: number, x = 0) { this.cam.position.set(x, y + Math.sin(el) * d, Math.cos(el) * d); this.cam.lookAt(0, y, 0); this.cam.updateMatrixWorld(); }
  prod(w: number, res: [number, number], o: Partial<{ cut: number; gain: number; tw: number; cell: number; gamma: number; sway: number; top: number; bot: number }> = {}) {
    const m = new THREE.ShaderMaterial({ vertexShader: G.PROD_V, fragmentShader: G.PROD_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: this.L.uT, uA: { value: null }, uB: { value: null }, uMix: { value: 0 }, uCut: { value: o.cut ?? 1 }, uGain: { value: o.gain ?? 1.5 }, uTw: { value: o.tw ?? 1.4 }, uCell: { value: o.cell ?? 14 }, uGamma: { value: o.gamma ?? 2 }, uSway: { value: o.sway ?? 0 }, uSweep: { value: -1 }, uOp: { value: 1 }, uEnds: { value: new THREE.Vector2(o.bot ?? 0, o.top ?? 0) }, uRes: { value: new THREE.Vector2(...res) }, uShade: { value: 1 } } });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, w * res[1] / res[0]), m);
  }
  set(m: THREE.Mesh, a: string, b = a, mix = 0) { const u = U(m); u.uA.value = this.e.T(a); u.uB.value = this.e.T(b); u.uMix.value = mix; }
  ped(r: number, h: number) { const m = new THREE.ShaderMaterial({ vertexShader: G.LID_V, fragmentShader: G.STAGE_F, uniforms: { ...this.L, uR: { value: r }, uC0: { value: new THREE.Vector3() } } }); const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 128, 1), m); o.userData.h = h; this.root.add(o); return o; }
  place(p: THREE.Mesh, i: number, x: number, y0: number, z: number) { p.position.set(x, y0 + p.userData.h / 2, z); U(p).uC0.value.set(x, 0, z); if (i >= 0) U(this.floor!).uP.value[i].set(x, z, U(p).uR.value); }
}
/** the real open boxes on a turning ring; `th` brings box k to the front at th = -k*72deg */
class Ring {
  it: { m: THREE.Mesh; p: THREE.Mesh; a: number; k: string; h: number }[]; disc: THREE.Mesh;
  constructor(public s: Sc, public R: number, public w: number, keys = ['wrap', 'filigree', 'bow', 'leaf', 'triple']) {
    this.disc = s.ped(R + w * .86, .16);
    this.it = keys.map((k, i) => { const [bw, bh] = BOX[k]; const m = s.prod(w, [bw, bh], { gain: 1.5, tw: 1.2, cell: bw > 800 ? 17 : 12, gamma: 1.85 }); s.root.add(m); return { m, p: s.ped(w * .66, .2), a: i * Math.PI * 2 / keys.length, k, h: w * bh / bw }; });
  }
  needs() { return this.it.map((i) => `img/${i.k}.png`); }
  update(th: number, dim = .62) {
    this.s.place(this.disc, 0, 0, 0, 0); const cq = this.s.cam.quaternion, up = new THREE.Vector3(0, 1, 0).applyQuaternion(cq);
    this.it.forEach((o) => { const a = o.a + th, x = Math.sin(a) * this.R, z = Math.cos(a) * this.R; this.s.place(o.p, -1, x, .16, z); o.m.quaternion.copy(cq); o.m.position.set(x, .36, z + this.w * .36).addScaledVector(up, o.h / 2 - .05); o.m.renderOrder = 10 + z; this.s.set(o.m, `img/${o.k}.png`);
      const n = Math.atan2(Math.sin(a), Math.cos(a)), fr = .5 + .5 * Math.cos(a); U(o.m).uShade.value = dim + (1 - dim) * fr * fr; U(o.m).uSweep.value = .5 - n * 1.5; });
  }
}
const D72 = Math.PI * 2 / 5, D120 = Math.PI * 2 / 3;
/** 1+2 — the gift boxes, their engraved names facing us one after the other */
class Names extends Sc {
  disc = this.ped(3.9, .16); it = ['shahd', 'aisha', 'hawra'].map((n, i) => { const g = new THREE.Group(); const mat = (map: string, uv: number[], name: number) => { const m = new THREE.ShaderMaterial({ vertexShader: G.LID_V, fragmentShader: G.GIFT_F, uniforms: { ...this.L, uMap: { value: null }, uUV: { value: new THREE.Vector4(...(uv as [number, number, number, number])) }, uName: { value: name }, uSweep: { value: -1 }, uShade: { value: 1 } } }); m.userData.map = map; return m; };
    const sd = mat('img/front.png', [.01, .02, .98, .94], 0), top = mat(`img/lid_${n}.png`, [.014, .014, .972, .972], 1); const b = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.3, .74), [sd, sd, sd, sd, top, sd]); b.position.y = 1.15; g.add(b); this.root.add(g); return { n, g, ms: [sd, top], p: this.ped(1.62, .2), a: i * D120 }; });
  needs() { return ['img/front.png', ...this.it.map((i) => `img/lid_${i.n}.png`)]; }
  update(f: number) {
    const th = sp(f, [[0, .55], [44, .07], [92, -.06], [126, -D120 + .07], [150, -D120 - .05], [178, -2 * D120 + .06], [212, -2 * D120 - .06]]);
    this.base(f, th * .35); const d = sp(f, [[0, 11.8], [80, 13.2], [120, 15.2], [212, 14.4]]); this.look(d, sp(f, [[0, .10], [80, .16], [212, .19]]), sp(f, [[0, 2.0], [90, 1.95], [212, 1.95]])); this.place(this.disc, 0, 0, 0, 0);
    this.it.forEach((o) => { const a = o.a + th, x = Math.sin(a) * 2.0, z = Math.cos(a) * 2.0; this.place(o.p, -1, x, .16, z); o.g.position.set(x, .36, z); o.g.rotation.y = a * .9; const n = Math.atan2(Math.sin(a), Math.cos(a)); o.ms.forEach((m) => { m.uniforms.uMap.value = this.e.T(m.userData.map); m.uniforms.uSweep.value = .55 - n * 2.2; }); });
  }
}
/** 3 — each open box stops at the front, large and sharp */
class Open extends Sc {
  r = new Ring(this, 2.7, 2.0); needs() { return this.r.needs(); }
  update(f: number) { const k: K = [[0, .5]]; for (let i = 0; i < 5; i++) k.push([20 + i * 42, -i * D72 + .05], [42 + i * 42, -i * D72 - .05]); const th = sp(f, k); this.base(f, th * .35); this.look(sp(f, [[0, 16], [34, 13.6], [222, 12.8]]), .27, 1.85); this.r.update(th, .5); }
}
/** 4 — the turning circle around the watch */
class Watch extends Sc {
  r = new Ring(this, 3.0, 1.6); cp = this.ped(1.15, .9); w = this.prod(3.5, [840, 1254], { gain: 1.0, tw: 1.2, cell: 18, gamma: 2.0, bot: .1, top: .07 });
  constructor(e: Engine) { super(e); this.root.add(this.w); }
  id(f: number) { return `seq/watchc/${pad(cl(f + 10, 0, 187))}.webp`; } needs(f: number) { return [this.id(f), ...this.r.needs()]; }
  update(f: number) {
    const th = sp(f, [[0, -.5], [60, .35], [170, 2.1]]); this.base(f, th * .35); this.look(sp(f, [[0, 15], [50, 18.4], [170, 17.4]]), sp(f, [[0, .20], [60, .30], [170, .27]]), sp(f, [[0, 3.1], [170, 3.2]])); this.r.update(th, .6); this.place(this.cp, -1, 0, .16, 0);
    this.w.quaternion.copy(this.cam.quaternion); this.w.position.set(0, 3.75 + Math.sin(f * .03) * .05, .2); this.w.renderOrder = 10; this.set(this.w, this.id(f)); U(this.w).uSweep.value = -.3 + ((f - 22) / 90 % 1.6) * 1.5;
  }
}
/** 5 — the necklace alone, floating above a turning pearl circle */
class Neck extends Sc {
  d1 = this.ped(2.5, .22); d2 = this.ped(1.7, .26); n = this.prod(4.9, [1272, 1488], { cut: 0, gain: 1.12, tw: 1.6, cell: 17, gamma: 1.95, sway: .0008, top: .27 });
  constructor(e: Engine) { super(e); this.root.add(this.n); }
  idx(f: number) { return pp(f * .42, 44); } needs(f: number) { const i = Math.floor(this.idx(f)); return [`seq/neck/${pad(i)}.jpg`, `seq/neck/${pad(Math.min(43, i + 1))}.jpg`]; }
  update(f: number) {
    const t = f / 30; this.base(f, t * .22); this.L.uEm.value.x = 1.05; this.look(sp(f, [[0, 17.6], [152, 15.6]]), .15, sp(f, [[0, 3.1], [152, 3.2]]), sp(f, [[0, -.9], [152, .7]])); this.place(this.d1, 0, 0, 0, 0); this.place(this.d2, -1, 0, .22, 0);
    const i = this.idx(f), q = this.needs(f); this.set(this.n, q[0], q[1], i % 1); this.n.position.set(0, 3.85 + Math.sin(t * .8) * .06, 0); this.n.rotation.set(-.04, Math.sin(t * .62 - .9) * .22, Math.sin(t * .5) * .012); this.n.renderOrder = 10; U(this.n).uSweep.value = -.2 + ((f - 14) / 75 % 1.5) * 1.5;
  }
}
/** 6 — the whole collection keeps turning under the logo */
class Finale extends Sc {
  r = new Ring(this, 2.9, 1.75); needs() { return this.r.needs(); }
  update(f: number) { const th = sp(f, [[0, -.9], [60, -.05], [142, .28]]); this.base(f, f * .004); this.L.uEm.value.z = 0; this.look(sp(f, [[0, 22], [142, 20.6]]), .27, 3.95); this.r.update(th, .66); }
}
