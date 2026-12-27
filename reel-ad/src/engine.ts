import * as THREE from 'three';
import * as G from './glsl';
import STONES from './stones.json';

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
    this.scenes = [new Names(this), new Show(this), new Orbit(this), new Bridal(this), new Finale(this), new Opening(this)];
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
    const z = this.m.final.uniforms; z.uTx.value = this.rt.mix.texture; z.uBl.value = this.rt.q1.texture; z.uBw.value = this.rt.e1.texture; z.uSt.value = this.rt.st.texture; z.uF.value = f; z.uIv.value = ivory; z.uVig.value = .34; z.uBloom.value = .55;
    this.pass(this.m.final, null); this.r.getContext().finish();
  }
}

/** s = scene, a/b = first/last frame, t = transition in (1 = Flora iris) */
/** light glints, one per real stone found in the photo; added over the picture, the picture itself is untouched */
const glints = (m: THREE.Mesh, k: string, w: number, h: number, size: number) => {
  const pts = (STONES as unknown as Record<string, number[][]>)[k] ?? []; const p: number[] = [], c: number[] = [], s: number[] = [], ix: number[] = [];
  pts.forEach(([x, y, v], i) => { const H = (n: number) => { const t = Math.sin(n) * 43758.5453; return t - Math.floor(t); }, a = H(i * 12.9898 + 1.3), b = (i * .61803) % 1; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, t]) => { p.push((x - .5) * w, (y - .5) * h, .01); c.push(u, t); s.push(a, b, v); }); const o = i * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 3)); g.setIndex(ix);
  const q = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: G.GLINT_V, fragmentShader: G.GLINT_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uT: U(m).uT, uShade: U(m).uShade, uSize: { value: size } } })); q.frustumCulled = false; q.onBeforeRender = () => {}; m.add(q); m.userData.g = q;
};
export const CUTS = [
  { s: 5, a: 0, b: 116, t: 0 }, { s: 0, a: 82, b: 284, t: 1 }, { s: 1, a: 250, b: 602, t: 1 }, { s: 2, a: 568, b: 874, t: 1 }, { s: 3, a: 840, b: 964, t: 1 }, { s: 4, a: 930, b: 1086, t: 1 },
];
export const TOTAL = 1086;
/** the turntable: one direction; it glides to a rest as each piece faces us, then drifts on (k = 1: speed is a pure cosine, never a jolt).
 *  item 0 is in front at frame f0, the next one every `step` frames */
const turn = (f: number, f0: number, step: number, n: number, k = 1) => { const l = -(f - f0) / step * Math.PI * 2 / n; return l - k / n * Math.sin(n * l); };
const U = (m: THREE.Object3D) => ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
const BOX: Record<string, [number, number]> = { filigree: [672, 905], leaf: [648, 929], triple: [605, 880], bow: [827, 1301], wrap: [871, 1384] };

/** One world for the whole film: a studio in the logo's own plum, a glossy floor and pearl-edged round stages. */
abstract class Sc {
  scene = new THREE.Scene(); root = new THREE.Group(); cam = new THREE.PerspectiveCamera(32, W / HT, .1, 120); floor?: THREE.Mesh; bg: THREE.Mesh;
  L = { uEmb: { value: null as THREE.Texture | null }, uT: { value: 0 }, uScr: { value: new THREE.Vector2(W, HT) }, uC: { value: new THREE.Vector2(.5, .5) }, uEm: { value: new THREE.Vector3(1.25, 0, 0) } };
  constructor(public e: Engine) {
    this.scene.add(this.root); this.bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ vertexShader: 'void main(){gl_Position=vec4(position.xy,.99999,1.);}', fragmentShader: G.BACK_F, uniforms: this.L, depthWrite: false })); this.bg.frustumCulled = false; this.bg.renderOrder = -10; this.scene.add(this.bg);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({ vertexShader: G.PROD_V, fragmentShader: G.GLOSS_F, uniforms: { ...this.L, uRef: { value: null }, uP: { value: Array.from({ length: 7 }, () => new THREE.Vector3(0, 0, 0)) } } })); this.floor.rotation.x = -Math.PI / 2; this.floor.renderOrder = -5; this.scene.add(this.floor);
  }
  flower = this.bloom();
  /** the logo's flower as a real sculpted form: two rings of curved satin petals far behind the products */
  bloom() {
    const g = new THREE.Group(); const m = new THREE.ShaderMaterial({ vertexShader: G.LID_V, fragmentShader: G.PETAL_F, side: THREE.DoubleSide, uniforms: this.L });
    const petal = (len: number, wd: number, lift: number, cup: number) => { const N = 48, M = 28, p: number[] = [], uv: number[] = [], ix: number[] = [];
      for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = i / N, v = j / M * 2 - 1; const w = wd * Math.pow(Math.sin(Math.PI * Math.pow(u, .82)), .85) * (1 - .25 * u); p.push(v * w, .25 + u * len, lift * u * u * u - .5 * u + cup * v * v * w * (.35 + u) + .10 * Math.exp(-v * v * 60) * Math.sin(Math.PI * u)); uv.push(j / M, u); }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); return q; };
    const ring = (n: number, geo: THREE.BufferGeometry, off: number, z: number) => { for (let i = 0; i < n; i++) { const o = new THREE.Mesh(geo, m); o.rotation.z = off + i * Math.PI * 2 / n; o.position.z = z; o.renderOrder = -3; g.add(o); } };
    ring(4, petal(7.4, 2.7, 2.2, .30), Math.PI / 4, -1.4); ring(4, petal(5.6, 2.2, 2.0, .34), 0, 0); ring(4, petal(2.9, 1.15, 1.5, .4), Math.PI / 4, .9); this.root.add(g); return g;
  }
  abstract needs(f: number): string[]; abstract update(f: number): void;
  base(f: number, spin: number) { this.L.uEmb.value = this.e.T('img/emblem-pad.png'); this.L.uT.value = f / FPS; this.L.uEm.value.y = spin; this.flower.rotation.set(Math.sin(f * .012) * .10, Math.sin(f * .009 + spin * .5) * .22, spin * .5 + f * .0012); }
  /** orbit camera: distance, elevation, look-at height */
  look(d: number, el: number, y: number, x = 0) { this.cam.position.set(x, y + Math.sin(el) * d, Math.cos(el) * d); this.cam.lookAt(0, y, 0); this.cam.updateMatrixWorld(); const k = (d + 7) / 24; this.flower.scale.setScalar(k); this.flower.position.set(0, y + 1.2 * k - 7 * Math.tan(el) * .5, -7); }
  prod(w: number, res: [number, number], o: Partial<{ cut: number; gain: number; tw: number; cell: number; gamma: number; sway: number; top: number; bot: number }> = {}) {
    const m = new THREE.ShaderMaterial({ vertexShader: G.PROD_V, fragmentShader: G.PROD_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: this.L.uT, uA: { value: null }, uB: { value: null }, uMix: { value: 0 }, uCut: { value: o.cut ?? 1 }, uGain: { value: o.gain ?? 1.5 }, uTw: { value: o.tw ?? 1.4 }, uCell: { value: o.cell ?? 14 }, uGamma: { value: o.gamma ?? 2 }, uSway: { value: o.sway ?? 0 }, uSweep: { value: -1 }, uOp: { value: 1 }, uEnds: { value: new THREE.Vector2(o.bot ?? 0, o.top ?? 0) }, uRes: { value: new THREE.Vector2(...res) }, uShade: { value: 1 }, uPure: { value: 0 } } });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, w * res[1] / res[0]), m);
  }
  /** an untouched product photo: original pixels, original colours, only light added on facets that already shine */
  photo(k: string, w: number) { const m = this.prod(w, SET[k], { tw: 1.5, cell: 11 }); U(m).uPure.value = 1; m.userData.h = w * SET[k][1] / SET[k][0]; glints(m, `set_${k}`, w, m.userData.h, k === 'bridal' ? .26 : .32); this.root.add(m); return m; }
  stand(m: THREE.Mesh, k: string, x: number, y: number, z: number, order: number, sweep: number) { m.quaternion.copy(this.cam.quaternion); m.position.set(x, y, z).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(this.cam.quaternion), m.userData.h / 2 - .04); m.renderOrder = order; m.userData.g.renderOrder = order + .001; this.set(m, `img/set_${k}.png`); U(m).uSweep.value = sweep; }
  set(m: THREE.Mesh, a: string, b = a, mix = 0) { const u = U(m); u.uA.value = this.e.T(a); u.uB.value = this.e.T(b); u.uMix.value = mix; }
  ped(r: number, h: number) { const m = new THREE.ShaderMaterial({ vertexShader: G.LID_V, fragmentShader: G.STAGE_F, uniforms: { ...this.L, uR: { value: r }, uC0: { value: new THREE.Vector3() } } }); const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 128, 1), m); o.userData.h = h; this.root.add(o); return o; }
  place(p: THREE.Mesh, i: number, x: number, y0: number, z: number) { p.position.set(x, y0 + p.userData.h / 2, z); U(p).uC0.value.set(x, 0, z); if (i >= 0) U(this.floor!).uP.value[i].set(x, z, U(p).uR.value); }
}
/** the real open boxes on a turning ring; `th` brings box k to the front at th = -k*72deg */
class Ring {
  it: { m: THREE.Mesh; p: THREE.Mesh; a: number; k: string; h: number }[]; disc: THREE.Mesh;
  constructor(public s: Sc, public R: number, public w: number, keys = ['wrap', 'filigree', 'bow', 'leaf', 'triple']) {
    this.disc = s.ped(R + w * .86, .16);
    this.it = keys.map((k, i) => { const [bw, bh] = BOX[k]; const m = s.prod(w, [bw, bh], { gain: 1.5, tw: 1.9, cell: bw > 800 ? 17 : 12, gamma: 1.85 }); glints(m, k, w, w * bh / bw, .24); s.root.add(m); return { m, p: s.ped(w * .66, .2), a: i * Math.PI * 2 / keys.length, k, h: w * bh / bw }; });
  }
  needs() { return this.it.map((i) => `img/${i.k}.png`); }
  update(th: number, dim = .62) {
    this.s.place(this.disc, 0, 0, 0, 0); const cq = this.s.cam.quaternion, up = new THREE.Vector3(0, 1, 0).applyQuaternion(cq);
    this.it.forEach((o) => { const a = o.a + th, x = Math.sin(a) * this.R, z = Math.cos(a) * this.R; this.s.place(o.p, -1, x, .16, z); o.m.quaternion.copy(cq); o.m.position.set(x, .36, z + this.w * .36).addScaledVector(up, o.h / 2 - .05); o.m.renderOrder = 10 + z; o.m.userData.g.renderOrder = 10.001 + z; this.s.set(o.m, `img/${o.k}.png`);
      const n = Math.atan2(Math.sin(a), Math.cos(a)), fr = .5 + .5 * Math.cos(a); U(o.m).uShade.value = dim + (1 - dim) * fr * fr; U(o.m).uSweep.value = .5 - n * 1.5; });
  }
}
/** 1+2 — the gift boxes, their engraved names facing us one after the other */
class Names extends Sc {
  disc = this.ped(4.75, .16); it = ['shahd', 'aisha', 'hawra', 'shahd', 'aisha', 'hawra'].map((n, i) => { const g = new THREE.Group(); const mat = (map: string, uv: number[], name: number) => { const m = new THREE.ShaderMaterial({ vertexShader: G.LID_V, fragmentShader: G.GIFT_F, uniforms: { ...this.L, uMap: { value: null }, uUV: { value: new THREE.Vector4(...(uv as [number, number, number, number])) }, uName: { value: name }, uSweep: { value: -1 }, uShade: { value: 1 } } }); m.userData.map = map; return m; };
    const sd = mat('img/front.png', [.01, .02, .98, .94], 0), top = mat(`img/lid_${n}.png`, [.014, .014, .972, .972], 1); const b = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.3, .74), [sd, sd, sd, sd, top, sd]); b.position.y = 1.15; g.add(b); this.root.add(g); return { n, g, ms: [sd, top], p: this.ped(1.5, .2), a: i * Math.PI / 3 }; });
  needs() { return ['img/front.png', ...this.it.map((i) => `img/lid_${i.n}.png`)]; }
  update(f: number) {
    const th = turn(f, 34, 62, 6);
    this.base(f, -f * .006); this.look(sp(f, [[0, 17.2], [202, 16.4]]), sp(f, [[0, .15], [202, .19]]), 2.05); this.place(this.disc, 0, 0, 0, 0);
    this.it.forEach((o) => { const a = o.a + th, x = Math.sin(a) * 3.0, z = Math.cos(a) * 3.0; this.place(o.p, -1, x, .16, z); o.g.position.set(x, .36, z); o.g.rotation.y = a * .9; const n = Math.atan2(Math.sin(a), Math.cos(a)); o.ms.forEach((m) => { m.uniforms.uMap.value = this.e.T(m.userData.map); m.uniforms.uSweep.value = .55 - n * 2.2; }); });
  }
}
const SET: Record<string, [number, number]> = { daisy: [1021, 1426], lace: [1043, 1407], vee: [849, 1422], drop: [898, 1453], leafs: [942, 1379], three: [914, 1295], royal: [895, 1517], bridal: [1118, 1310] };
/** complete jewellery sets, straight from the shop's own photos, on the turning ring */
class Sets {
  it: { m: THREE.Mesh; p: THREE.Mesh; a: number; k: string }[]; disc: THREE.Mesh;
  constructor(public s: Sc, public R: number, w: number, keys: string[]) { this.disc = s.ped(R + w * .72, .16); this.it = keys.map((k, i) => ({ m: s.photo(k, w), p: s.ped(w * .58, .2), a: i * Math.PI * 2 / keys.length, k })); }
  needs() { return this.it.map((i) => `img/set_${i.k}.png`); }
  update(th: number, dim: number) { this.s.place(this.disc, 0, 0, 0, 0); this.it.forEach((o) => { const a = o.a + th, x = Math.sin(a) * this.R, z = Math.cos(a) * this.R, n = Math.atan2(Math.sin(a), Math.cos(a)), fr = .5 + .5 * Math.cos(a); this.s.place(o.p, -1, x, .16, z); this.s.stand(o.m, o.k, x, .36, z + U(o.p).uR.value * .55, 10 + z, .5 - n * 1.5); U(o.m).uShade.value = dim + (1 - dim) * fr * fr; }); }
}
/** 3 — each set stops at the front, large and sharp */
class Show extends Sc {
  r = new Sets(this, 3.3, 2.7, ['daisy', 'drop', 'lace', 'royal', 'leafs']); needs() { return this.r.needs(); }
  update(f: number) { const th = turn(f, 30, 68, 5); this.base(f, -f * .006); this.look(sp(f, [[0, 17.6], [352, 16.4]]), .20, 2.3); this.r.update(th, .6); }
}
/** 4 — the turning circle: five open boxes orbit one complete set */
class Orbit extends Sc {
  r = new Ring(this, 3.15, 1.6); cp = this.ped(1.62, .7); w = this.photo('three', 3.3);
  needs() { return ['img/set_three.png', ...this.r.needs()]; }
  update(f: number) {
    const th = turn(f, 32, 58, 5); this.base(f, -f * .006); this.look(sp(f, [[0, 17.8], [306, 16.6]]), .27, 2.75); this.r.update(th, .6); this.place(this.cp, -1, 0, .16, 0);
    this.stand(this.w, 'three', 0, .86, .9, 10, f / 100);
  }
}
/** 5 — the bridal case alone on the stage */
class Bridal extends Sc {
  d1 = this.ped(3.0, .22); d2 = this.ped(2.25, .26); b = this.photo('bridal', 3.9);
  needs() { return ['img/set_bridal.png']; }
  update(f: number) { this.base(f, f * .007); this.look(sp(f, [[0, 17.4], [130, 15.8]]), .24, sp(f, [[0, 2.95], [132, 3.0]]), sp(f, [[0, -.5], [132, .4]])); this.place(this.d1, 0, 0, 0, 0); this.place(this.d2, -1, 0, .22, 0); this.stand(this.b, 'bridal', 0, .48, 1.2, 10, f / 90); }
}
/** 6 — the sets keep turning under the logo */
class Finale extends Sc {
  r = new Sets(this, 3.5, 2.35, ['vee', 'leafs', 'royal', 'daisy', 'drop']); needs() { return this.r.needs(); }
  update(f: number) { const th = turn(f, 44, 112, 5, 0); this.base(f, f * .004); this.L.uEm.value.z = 0; this.look(sp(f, [[0, 26.0], [156, 24.8]]), .24, 4.75); this.r.update(th, .72); }
}
/** 0 — the opening: the crystal watch, real footage at real speed, alone in the light */
class Opening extends Sc {
  d1 = this.ped(2.7, .22); d2 = this.ped(1.75, .26); w = this.prod(4.5, [960, 1304], { tw: 2.4, cell: 15 });
  constructor(e: Engine) { super(e); U(this.w).uPure.value = 1; this.root.add(this.w); }
  id(f: number) { return `seq/w8/${pad(cl(f + 41, 41, 200))}.webp`; } needs(f: number) { return [this.id(f)]; }
  update(f: number) {
    this.base(f, f * .008); this.look(sp(f, [[0, 15.3], [112, 16.6]]), .13, sp(f, [[0, 3.78], [112, 3.8]])); this.place(this.d1, 0, 0, 0, 0); this.place(this.d2, -1, 0, .22, 0);
    const cx = sp(f, [[0, 362], [19, 379], [59, 445], [112, 530], [116, 534]]); this.w.quaternion.copy(this.cam.quaternion); this.w.position.set((480 - cx) / 960 * 4.5, 3.36, 0); this.w.renderOrder = 10; this.set(this.w, this.id(f)); U(this.w).uSweep.value = -.2 + f / 80;
  }
}
