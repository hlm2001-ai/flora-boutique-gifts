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
    this.scenes = [new Boxes(this), new Bust(this), new Macro(this), new Fan(this), new Collection(this), new Hero(this), new Finale(this)];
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
    this.m.bright.uniforms.uTx.value = this.rt.mix.texture; const iv = (x?: typeof A) => (x && x.s === 6 ? 1 : 0); const ivory = B ? iv(A) * (1 - p) + iv(B) * p : iv(A);
    this.m.bright.uniforms.uTh.value = .95 + ivory * .6; this.pass(this.m.bright, this.rt.h1); this.m.star.uniforms.uTx.value = this.rt.h1.texture; this.pass(this.m.star, this.rt.st);
    bl(this.rt.h1.texture, this.rt.q1, this.rt.q2); bl(this.rt.q1.texture, this.rt.e1, this.rt.e2, 1.4);
    const z = this.m.final.uniforms; z.uTx.value = this.rt.mix.texture; z.uBl.value = this.rt.q1.texture; z.uBw.value = this.rt.e1.texture; z.uSt.value = this.rt.st.texture; z.uF.value = f; z.uIv.value = ivory; z.uVig.value = .85 - .55 * ivory; z.uBloom.value = 1 - .55 * ivory;
    this.pass(this.m.final, null); this.r.getContext().finish();
  }
}

/** s = scene, a/b = first/last frame, t = transition in (1 Flora iris, 2 light bar, 3 dissolve) */
export const CUTS = [
  { s: 0, a: 0, b: 238, t: 0 }, { s: 1, a: 216, b: 296, t: 1 }, { s: 2, a: 280, b: 346, t: 2 }, { s: 3, a: 330, b: 408, t: 3 },
  { s: 4, a: 388, b: 580, t: 1 }, { s: 5, a: 562, b: 706, t: 3 }, { s: 6, a: 682, b: 840, t: 1 },
];
export const TOTAL = 840;

abstract class Sc {
  scene = new THREE.Scene(); root = new THREE.Group(); cam = new THREE.PerspectiveCamera(32, W / HT, .1, 120); floor?: THREE.Mesh; L: Record<string, { value: any }>;
  constructor(public e: Engine) { this.scene.add(this.root); this.L = { uEmb: { value: null }, uG: { value: new THREE.Vector4(0, 0, 3, 0) }, uGp: { value: new THREE.Vector3(1, 1.5, .1) }, uS: { value: new THREE.Vector4(0, 0, 4, 0) }, uAmb: { value: .05 }, uT: { value: 0 } }; }
  abstract needs(f: number): string[]; abstract update(f: number): void;
  base(f: number) { this.L.uEmb.value = this.e.T('img/emblem-pad.png'); this.L.uT.value = f / FPS; }
  look(px: number, py: number, pz: number, x: number, y: number, z: number, roll = 0) { this.cam.position.set(px, py, pz); this.cam.up.set(Math.sin(roll), Math.cos(roll), 0); this.cam.lookAt(x, y, z); }
  silk(w: number, h: number, wall: boolean, o: Partial<{ col: number[]; tint: number[]; scale: number; depth: number; spec: number; refl: number }> = {}) {
    const m = new THREE.ShaderMaterial({ vertexShader: G.SILK_V, fragmentShader: G.SILK_F, uniforms: { ...this.L, uSize: { value: new THREE.Vector2(w, h) }, uScale: { value: o.scale ?? .5 }, uDepth: { value: o.depth ?? .8 }, uSpec: { value: o.spec ?? .6 }, uRefl: { value: o.refl ?? .3 }, uWall: { value: wall ? 1 : 0 }, uCol: { value: new THREE.Vector3(...(o.col ?? [.05, .048, .055])) }, uTint: { value: new THREE.Vector3(...(o.tint ?? [.86, .88, .95])) }, uBox: { value: Array.from({ length: 7 }, () => new THREE.Vector4(0, 0, 1, 0)) }, uNB: { value: 0 }, uShadowDir: { value: new THREE.Vector2(.5, .45) } } });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); if (!wall) q.rotation.x = -Math.PI / 2; return q;
  }
  prod(w: number, h: number, res: [number, number], o: Partial<{ cut: number; gain: number; tw: number; cell: number; gamma: number; fadeY: number; sway: number }> = {}) {
    const m = new THREE.ShaderMaterial({ vertexShader: G.PROD_V, fragmentShader: G.PROD_F, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: this.L.uT, uA: { value: null }, uB: { value: null }, uMix: { value: 0 }, uCut: { value: o.cut ?? 0 }, uGain: { value: o.gain ?? 1.5 }, uTw: { value: o.tw ?? 1.6 }, uCell: { value: o.cell ?? 22 }, uGamma: { value: o.gamma ?? 2 }, uSway: { value: o.sway ?? 0 }, uFocus: { value: 10 }, uDof: { value: 0 }, uSweep: { value: -1 }, uBand: { value: 1 }, uOp: { value: 1 }, uFadeY: { value: o.fadeY ?? 0 }, uRes: { value: new THREE.Vector2(...res) }, uShade: { value: new THREE.Vector3(1, 1, 1) } } });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  }
  dust(n: number, box: [number, number, number], size = .5, op = .10) {
    const g = new THREE.BufferGeometry(); const p = new Float32Array(n * 3), d = new Float32Array(n * 4); let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < n; i++) { p[i * 3] = (r() - .5) * box[0]; p[i * 3 + 1] = (r() - .5) * box[1]; p[i * 3 + 2] = (r() - .5) * box[2]; d[i * 4] = .3 + r(); d[i * 4 + 1] = r(); d[i * 4 + 2] = .3 + .7 * r(); d[i * 4 + 3] = size * (.3 + r() * r() * 1.6); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aD', new THREE.BufferAttribute(d, 4));
    const m = new THREE.ShaderMaterial({ vertexShader: G.DUST_V, fragmentShader: G.DUST_F, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uT: this.L.uT, uOp: { value: op } } });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 9; this.scene.add(o); return o;
  }
  water(size: number, rip: number, str: number) {
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ vertexShader: G.PROD_V, fragmentShader: G.FLOOR_F.replace('varying vec2 vU;', 'varying vec2 vU;varying float vD;'), uniforms: { ...this.L, uRef: { value: null }, uScr: { value: new THREE.Vector2(W, HT) }, uRip: { value: rip }, uStr: { value: str } } })); this.floor.rotation.x = -Math.PI / 2; this.scene.add(this.floor);
  }
  glow(w: number, h: number) { const m = this.cone(w, h); (m.material as THREE.ShaderMaterial).fragmentShader = 'varying vec2 vU; uniform float uI; void main(){ float r=length(vU-.5)*2.; float a=exp(-r*r*16.)*.75+exp(-r*5.)*.22; a*=smoothstep(1.,.6,r); gl_FragColor=vec4(vec3(1.,.95,.86)*a*uI,0.); }'; (m.material as THREE.ShaderMaterial).depthTest = false; m.renderOrder = 8; return m; }
  cone(w: number, h: number) { const m = new THREE.ShaderMaterial({ vertexShader: G.POST_V.replace('vec4(position.xy,0.,1.)', 'projectionMatrix*modelViewMatrix*vec4(position,1.)'), fragmentShader: G.CONE_F, transparent: true, depthWrite: false, side: 2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uI: { value: .1 }, uT: this.L.uT } }); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); }
}
const U = (m: THREE.Object3D) => ((m as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;

/** 1+2 — one unbroken take: flower-light finds the first box, the camera lifts and glides over the engraved names, the last lid opens */
class Boxes extends Sc {
  gl: THREE.Mesh; sk: THREE.Mesh; lids: { g: THREE.Group; top: THREE.Group; ms: THREE.ShaderMaterial[]; glow: THREE.ShaderMaterial }[] = [];
  P = [{ n: 'shahd', x: 0, z: 0, r: .10 }, { n: 'aisha', x: .35, z: -5.6, r: -.09 }, { n: 'hawra', x: -.10, z: -11.2, r: .06 }, { n: 'wijdan', x: .5, z: -16.4, r: -.12 }];
  constructor(e: Engine) {
    super(e); this.sk = this.silk(46, 46, false, { scale: .42, depth: 1.05, spec: .85, col: [.055, .053, .060] }); this.sk.position.z = -9; this.root.add(this.sk);
    const Hh = .64, base = Hh * .38, lidH = Hh - base;
    this.P.forEach((q, i) => {
      const g = new THREE.Group(); g.position.set(q.x, 0, q.z); g.rotation.y = q.r; const ms: THREE.ShaderMaterial[] = [];
      const mat = (map: string, uv: number[], gain: number, name: number) => { const m = new THREE.ShaderMaterial({ vertexShader: G.LID_V, fragmentShader: G.LID_F, side: THREE.DoubleSide, uniforms: { ...this.L, uMap: { value: null }, uUV: { value: new THREE.Vector4(...(uv as [number, number, number, number])) }, uGain: { value: gain }, uName: { value: name }, uFocus: { value: 8 }, uDof: { value: 0 }, uSweep: { value: -1 }, uIn: { value: 0 } } }); m.userData.map = map; ms.push(m); return m; };
      const inn = new THREE.ShaderMaterial({ transparent: false, vertexShader: G.LID_V, uniforms: { uI: { value: 0 } }, side: 2, fragmentShader: 'varying vec2 vU; uniform float uI; void main(){ vec2 q=(vU-.5)*2.; float r=dot(q,q); gl_FragColor=vec4(vec3(1.,.96,.88)*(uI*1.2*exp(-r*2.4)),1.); }' });
      const gn = q.n === 'wijdan' ? .7 : 1.5;
      const sd = (uv: number[]) => mat('img/front.png', uv, .20, 0);
      const Bx = (h: number, uv: number[], topM: THREE.Material, botM: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(2, h, 2), [sd(uv), sd(uv), topM, botM, sd(uv), sd(uv)]);
      const b = Bx(base, [.01, .01, .98, .35], inn, sd([0, 0, .1, .1])); b.position.y = base / 2; g.add(b);
      const top = new THREE.Group(); top.position.set(0, base, -1); const l = Bx(lidH, [.01, .37, .98, .61], mat(`img/lid_${q.n}.png`, [.012, .012, .976, .976], gn, 1), inn); l.position.set(0, lidH / 2, 1); top.add(l); g.add(top);
      this.root.add(g); this.lids.push({ g, top, ms, glow: inn }); const u = U(this.sk).uBox.value; u[i].set(q.x, q.z, 1.0, -q.r);
    }); U(this.sk).uNB.value = 4; this.gl = this.glow(9, 9); this.scene.add(this.gl); U(this.sk).uShadowDir.value.set(.55, .35); this.dust(46, [8, 7, 22], .30, .07);
  }
  needs() { return ['img/front.png', ...this.P.map((q) => `img/lid_${q.n}.png`)]; }
  update(f: number) {
    this.base(f); const L = this.L;
    const Z: K = [[0, 0], [86, -.05], [112, -.9], [140, -5.3], [157, -5.75], [186, -11.0], [205, -11.2], [240, -11.2]]; const tz = sp(f, Z), tx = sp(f, [[0, 0], [100, 0], [142, .35], [157, .30], [188, -.1], [240, -.1]]);
    const el = sp(f, [[0, .36], [88, .50], [130, 1.05], [196, 1.02], [240, .80]]), az = sp(f, [[0, -.42], [90, .10], [150, -.10], [200, .08], [240, .0]]), d = sp(f, [[0, 7.6], [88, 8.7], [130, 9.6], [196, 9.0], [240, 6.6]]);
    const ty = .25; const off = sp(f, [[0, .75], [90, .95], [140, 1.35], [200, 1.2], [240, .2]]);
    this.look(tx + Math.sin(az) * Math.cos(el) * d, ty + Math.sin(el) * d, tz + off + Math.cos(az) * Math.cos(el) * d, tx, ty - .15, tz + off, 0);
    L.uG.value.set(sp(f, [[0, -1.5], [34, -.05], [92, .1], [146, .45], [160, .4], [190, -.1]]), sp(f, [[0, 2.1], [34, .55], [90, .1], [112, -1.2], [142, -5.5], [157, -5.8], [188, -11.1]]), sp(f, [[0, 2.6], [40, 3.9], [140, 4.6], [240, 5]]), sp(f, [[0, -.9], [60, .1], [150, .9], [240, 1.7]]));
    L.uGp.value.set(sp(f, [[0, 5.2], [30, 3.2], [100, 2.4], [146, 2.5], [205, 2.3], [240, 1.2]]), sp(f, [[0, 1.6], [40, 2.6], [100, 3.4], [200, 3.6]]), .18);
    L.uS.value.set(L.uG.value.x, L.uG.value.y, 4.2, .18 + .24 * ss(6, 50, f)); L.uAmb.value = .05;
    this.gl.position.set(-.1, 1.0, -11.2); this.gl.quaternion.copy(this.cam.quaternion); U(this.gl).uI.value = Math.pow(ss(200, 232, f), 1.8) * 1.5;
    const op = ss(200, 238, f); const camP = this.cam.position;
    this.lids.forEach((b, i) => {
      const o = i === 2 ? op : 0; b.top.rotation.x = -o * 1.75; b.glow.uniforms.uI.value = ss(200, 222, f) * (i === 2 ? .8 : 0);
      const dist = camP.distanceTo(new THREE.Vector3(tx, .64, tz)); const st = [26, 118, 172, 400][i];
      b.ms.forEach((m) => { m.uniforms.uMap.value = this.e.T(m.userData.map); m.uniforms.uFocus.value = dist; m.uniforms.uDof.value = .85; m.uniforms.uSweep.value = -.4 + (f - st) / 42 * 1.9; });
    });
  }
}
/** 3a — real footage, graded, on a slow push */
class Bust extends Sc {
  p = this.prod(6.7, 10, [1152, 1720], { gain: 1.05, gamma: 2.3, tw: 1.5, cell: 30, fadeY: .42 });
  constructor(e: Engine) { super(e); (this.p.material as THREE.ShaderMaterial).uniforms.uCut.value = 0; this.root.add(this.p); this.dust(20, [6, 9, 6], .28, .05).position.z = 4; }
  id(f: number) { return `seq/bust/${pad(cl(f, 0, 84))}.jpg`; }
  needs(f: number) { return [this.id(f)]; }
  update(f: number) { this.base(f); const u = U(this.p); u.uA.value = this.e.T(this.id(f)); u.uB.value = u.uA.value; u.uSweep.value = -.3 + f / 80 * 1.9; u.uBand.value = .8; this.p.position.y = 2.75; const d = sp(f, [[0, 15.4], [80, 13.0]]); this.look(sp(f, [[0, -1.6], [80, .9]]), -.3, d, sp(f, [[0, -.1], [80, .15]]), sp(f, [[0, .15], [80, -.25]]), 0, sp(f, [[0, -.05], [80, .03]])); }
}
/** 3b — macro glide along the stones */
class Macro extends Sc {
  p = this.prod(12, 10, [1584, 1320], { gain: 1.25, tw: 1.7, cell: 26, gamma: 2.0, sway: .0009 });
  constructor(e: Engine) { super(e); this.root.add(this.p); this.p.rotation.set(-.30, .42, .50); this.p.position.y = 1.9; this.dust(26, [7, 9, 7], .5, .06).position.z = 4; }
  id(f: number) { return `seq/macro/${pad(cl(f * .8, 0, 54))}.jpg`; }
  needs(f: number) { return [this.id(f)]; }
  update(f: number) { this.base(f); const u = U(this.p); u.uA.value = this.e.T(this.id(f)); u.uB.value = u.uA.value; u.uSweep.value = -.1 + f / 66 * 1.4; u.uFocus.value = sp(f, [[0, 16], [66, 14.9]]); u.uDof.value = .26; this.look(sp(f, [[0, -1.4], [66, 1.5]]), sp(f, [[0, -1.5], [66, -.3]]), 16.4, sp(f, [[0, -.9], [66, 1.0]]), sp(f, [[0, -.9], [66, -.35]]), 0); }
}
/** 3c — the set laid on black glass */
class Fan extends Sc {
  p = this.prod(9, 11, [1440, 1760], { gain: 1.55, tw: 2.0, cell: 20, gamma: 1.95, sway: .0007 });
  constructor(e: Engine) { super(e); this.root.add(this.p); this.p.rotation.x = -.72; this.p.position.y = 1.35; this.dust(26, [7, 9, 7], .4, .06).position.z = 3; }
  idx(f: number) { return pp(f * .55, 32) + 20; }
  needs(f: number) { const i = this.idx(f); return [`seq/fan/${pad(Math.floor(i))}.jpg`, `seq/fan/${pad(Math.min(51, Math.floor(i) + 1))}.jpg`]; }
  update(f: number) { this.base(f); const u = U(this.p), i = this.idx(f), n = this.needs(f); u.uA.value = this.e.T(n[0]); u.uB.value = this.e.T(n[1]); u.uMix.value = i % 1; u.uSweep.value = -.15 + f / 78 * 1.6; u.uFocus.value = sp(f, [[0, 13], [78, 14.5]]); u.uDof.value = .28; this.look(sp(f, [[0, .4], [78, 1.1]]), sp(f, [[0, 1.0], [78, 2.6]]), sp(f, [[0, 14.0], [78, 17.0]]), sp(f, [[0, 0], [78, .55]]), sp(f, [[0, .1], [78, -.5]]), 0, sp(f, [[0, .10], [78, -.02]])); }
}
const BOX: Record<string, [number, number]> = { filigree: [672, 905], leaf: [648, 929], triple: [605, 880], bow: [827, 1301], wrap: [871, 1384] };
/** 4 — a turning stage: five real open boxes orbit the watch */
class Collection extends Sc {
  watch = this.prod(3.0, 4.48, [840, 1254], { gain: 1.12, tw: 1.4, cell: 18, gamma: 2.1 }); it: { m: THREE.Mesh; ped: THREE.Mesh; a: number; k: string; h: number }[] = []; cp: THREE.Mesh; wall: THREE.Mesh; con: THREE.Mesh;
  ped(r: number, h: number) { const m = new THREE.ShaderMaterial({ vertexShader: G.LID_V.replace('varying float vD;', '').replace('vD=-e.z;', ''), fragmentShader: G.PED_F, uniforms: { ...this.L, uR: { value: r }, uC: { value: new THREE.Vector3(.16, .155, .17) }, uC0: { value: new THREE.Vector3() } } }); return new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 96, 1), m); }
  constructor(e: Engine) {
    super(e); this.wall = this.silk(34, 24, true, { scale: .34, depth: .9, spec: .5, col: [.05, .048, .056] }); this.wall.position.set(0, 8, -9); this.root.add(this.wall);
    this.cp = this.ped(1.25, .7); this.cp.position.y = .35; this.root.add(this.cp); this.watch.position.set(0, 3.55, 0); this.root.add(this.watch); this.watch.renderOrder = 2;
    ['bow', 'filigree', 'leaf', 'wrap', 'triple'].forEach((k, i) => { const [w, h] = BOX[k]; const s = 1.72 / w; const m = this.prod(w * s, h * s, [w, h], { cut: 1, gain: 1.45, tw: 1.3, cell: k === 'bow' || k === 'wrap' ? 17 : 12, gamma: 2.1 }); const p = this.ped(1.12, .3); this.root.add(m, p); this.it.push({ m, ped: p, a: i * Math.PI * 2 / 5, k, h: h * s }); });
    this.water(40, .10, 1.0); this.con = this.cone(7, 11); this.con.position.set(0, 6.2, -.8); this.root.add(this.con); this.dust(40, [9, 8, 9], .35, .08).position.y = 3;
  }
  id(f: number) { return `seq/watch/${pad(cl(f - 2, 0, 187))}.jpg`; }
  needs(f: number) { return [this.id(f), ...this.it.map((i) => `img/${i.k}.png`)]; }
  update(f: number) {
    this.base(f); const L = this.L; const th = sp(f, [[0, -.55], [60, .45], [130, 1.75], [192, 2.75]]); const R = 3.0;
    L.uG.value.set(Math.sin(f * .02) * .8, 0 + Math.cos(f * .02) * .6, 9, f * .006); L.uGp.value.set(.75, 3.2, .35); L.uS.value.set(0, 2.2, 3.6, .75); L.uAmb.value = .05;
    const ly = sp(f, [[0, 1.9], [60, 3.0], [192, 2.95]]); const d = sp(f, [[0, 11], [60, 16.2], [192, 18.2]]), el = sp(f, [[0, .20], [80, .34], [192, .30]]);
    this.look(sp(f, [[0, 1.0], [100, -.4], [192, 0]]), ly + Math.sin(el) * d, Math.cos(el) * d, 0, ly, 0); const cq = this.cam.quaternion, fd = d - 1.5;
    this.watch.quaternion.copy(cq); this.watch.position.y = 3.72 + Math.sin(f / 30 * .9) * .06; const w = U(this.watch); w.uA.value = this.e.T(this.id(f)); w.uB.value = w.uA.value; w.uSweep.value = -.3 + ((f - 20) / 90 % 1.6) * 1.5; w.uFocus.value = d; w.uDof.value = .02;
    this.it.forEach((o) => { const a = o.a + th, x = Math.sin(a) * R, z = Math.cos(a) * R; o.ped.position.set(x, .15, z); U(o.ped).uC0.value.set(x, 0, z); o.m.quaternion.copy(cq); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(cq); o.m.position.set(x, .30, z + .62).addScaledVector(up, o.h / 2 - .06); o.m.renderOrder = z > 0 ? 4 : 1;
      const u = U(o.m); u.uA.value = this.e.T(`img/${o.k}.png`); u.uB.value = u.uA.value; const fr = .5 + .5 * Math.cos(a); u.uFocus.value = d - 2.4; u.uDof.value = .30; u.uShade.value.setScalar(.22 + .95 * fr * fr); u.uSweep.value = -.3 + ((a / 6.283 + 1.12) % 1) * 5 % 1.7; });
    U(this.cp).uC0.value.set(0, 0, 0); U(this.wall).uShadowDir.value.set(0, 0); U(this.con).uI.value = .055; this.con.quaternion.copy(cq);
  }
}
/** 5 — the hero: floating over still black water; every glint comes from the stabilised footage */
class Hero extends Sc {
  n = this.prod(4.55, 5.32, [1272, 1488], { gain: 1.42, tw: 2.3, cell: 17, gamma: 1.95, sway: .0010 }); wall: THREE.Mesh; con: THREE.Mesh;
  constructor(e: Engine) { super(e); this.wall = this.silk(30, 26, true, { scale: .30, depth: .85, spec: .55, col: [.075, .045, .078], tint: [.86, .80, .92] }); this.wall.position.set(0, 7, -7); this.root.add(this.wall, this.n); this.water(40, .22, 1.15); this.con = this.cone(8, 12); this.root.add(this.con); this.dust(44, [8, 8, 9], .4, .09).position.y = 3.5; }
  idx(f: number) { return pp(f * .42, 44); }
  needs(f: number) { const i = Math.floor(this.idx(f)); return [`seq/neck/${pad(i)}.jpg`, `seq/neck/${pad(Math.min(43, i + 1))}.jpg`]; }
  update(f: number) {
    this.base(f); const L = this.L, t = f / 30; L.uG.value.set(Math.sin(t * .35) * .5, 4.9, 8.6, .12 * t); L.uGp.value.set(.95 * ss(0, 30, f), 2.6, .25); L.uS.value.set(0, 3, 5, .16); L.uAmb.value = .03;
    const u = U(this.n), i = this.idx(f), q = this.needs(f); u.uA.value = this.e.T(q[0]); u.uB.value = this.e.T(q[1]); u.uMix.value = i % 1; u.uSweep.value = -.2 + ((f - 14) / 75 % 1.5) * 1.5; u.uBand.value = .9;
    this.n.position.set(0, 3.75 + Math.sin(t * .8) * .06, 0); this.n.rotation.set(-.06, Math.sin(t * .62 - .9) * .24, Math.sin(t * .5) * .012);
    const d = sp(f, [[0, 17.2], [80, 15.8], [144, 14.9]]); const ly = sp(f, [[0, 2.75], [144, 2.9]]); this.look(sp(f, [[0, -1.0], [144, .7]]), sp(f, [[0, 3.4], [144, 3.9]]), d, 0, ly, 0); this.con.position.set(0, 6.4, -1.5); U(this.con).uI.value = .05;
  }
}
/** 6 — black opens into ivory */
class Finale extends Sc {
  wall: THREE.Mesh; it: { m: THREE.Mesh; k: string; x: number; y: number; h: number; s: number }[] = [];
  constructor(e: Engine) {
    super(e); this.wall = this.silk(12, 16, true, { scale: .42, depth: .26, spec: .06, refl: .0, col: [1.02, .955, .845], tint: [1, .97, .92] }); this.root.add(this.wall);
    ([['filigree', -1.62, -1.62, 1.50, 10], ['wrap', 1.62, -1.70, 1.50, 10], ['bow', 0, -2.28, 1.95, 0]] as [string, number, number, number, number][]).forEach(([k, x, y, wd, dl]) => { const [w, h] = BOX[k], s = wd / w; const m = this.prod(wd, h * s, [w, h], { cut: 1, gain: 1.2, tw: 1.5, cell: k === 'filigree' ? 12 : 17, gamma: 2.0 }); m.position.z = k === 'bow' ? .9 : .5; m.renderOrder = k === 'bow' ? 3 : 2; m.userData.w = wd; this.root.add(m); this.it.push({ m, k, x, y, h: h * s, s: dl }); });
  }
  needs() { return this.it.map((i) => `img/${i.k}.png`); }
  update(f: number) {
    this.base(f); const L = this.L, t = f / 30; L.uG.value.set(-.4 + t * .16, 1.6, 9.5, .25 + t * .05); L.uGp.value.set(.42, 3.4, .10); L.uS.value.set(0, .5, 5, .22); L.uAmb.value = .66; const u = U(this.wall); u.uNB.value = 3; u.uShadowDir.value.set(.22, -.26);
    this.it.forEach((o, i) => { const a = ss(4 + o.s, 44 + o.s, f); const y = o.y - (1 - a) * 1.1 + Math.sin(t * .8 + i * 2) * .012; o.m.position.x = o.x * (.9 + .1 * a); o.m.position.y = y; const q = U(o.m); q.uA.value = this.e.T(`img/${o.k}.png`); q.uB.value = q.uA.value; q.uOp.value = ss(2 + o.s, 24 + o.s, f); q.uSweep.value = -.3 + ((f - 30 - i * 14) / 80 % 1.6) * 1.5; const b = u.uBox.value[i]; b.set(o.m.position.x, y - .05, .70 * o.m.userData.w / 1.5, 0); });
    this.look(0, 0, sp(f, [[0, 17.6], [158, 16.74]]), 0, 0, 0);
  }
}
