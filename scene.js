// Flora Boutique — 3D gift scene (three.js r187, vendored)
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const C = { crimson: 0x9f2934, deep: 0x7a0f1c, blush: 0xf8c7cf, petal: 0xf3b6c1 };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = {
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  inOut: t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

export async function createScene(canvas, opts = {}) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = Math.min(innerWidth, innerHeight) < 600;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 2 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const camBase = new THREE.Vector3(0, 2.15, 7.4);
  const lookAt = new THREE.Vector3(0, 0.55, 0);
  camera.position.copy(camBase);

  scene.add(new THREE.HemisphereLight(0xf3e6ff, 0x2a0a22, 0.6));
  const key = new THREE.DirectionalLight(0xfff6f0, 2.4); key.position.set(3.5, 6, 4.5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xc58bff, 2.4); rim.position.set(-5, 3, -3.5); scene.add(rim);
  const rim2 = new THREE.DirectionalLight(0xe9c8ff, 1.6); rim2.position.set(5, 2, -3); scene.add(rim2);
  const fill = new THREE.DirectionalLight(0xf6eaff, 0.7); fill.position.set(-3, 1, 5); scene.add(fill);

  // ---------- textures ----------
  const [logoWhite, logoCrimson, emblemPlum] = await Promise.all([
    loadImage('assets/emblem-white.png'), loadImage('assets/logo-en-plum.png'), loadImage('assets/emblem-plum.png'),
  ]);
  try { await document.fonts.load('40px Dima'); await document.fonts.load('italic 40px Cormorant'); } catch (e) {}

  function tintedLogo(color, w) {
    const r = logoWhite.height / logoWhite.width, c = document.createElement('canvas');
    c.width = w; c.height = Math.round(w * r);
    const g = c.getContext('2d'); g.drawImage(logoWhite, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function monogramCanvas(bg, mark, size = 1024) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, size, size);
    const lg = tintedLogo(mark, 120), step = size / 4;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) {
      const ox = x * step + (y % 2 ? step / 2 : 0) - step / 2, oy = y * step - step / 2 + 10;
      g.save(); g.translate(ox + step / 2, oy + step / 2); g.rotate(0);
      g.drawImage(lg, -lg.width / 2, -lg.height / 2); g.restore();
    }
    return c;
  }
  const boxMap = new THREE.CanvasTexture(monogramCanvas('#33082f', '#240522'));
  boxMap.colorSpace = THREE.SRGBColorSpace; boxMap.anisotropy = 8;
  const boxRough = new THREE.CanvasTexture(monogramCanvas('#a8a8a8', '#3a3a3a'));
  boxRough.anisotropy = 8;

  function radialTex(stops, size = 256) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const g = c.getContext('2d'); const gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const shadowTex = radialTex([[0, 'rgba(6,0,6,.8)'], [.45, 'rgba(6,0,6,.35)'], [1, 'rgba(6,0,6,0)']]);
  const poolTex = radialTex([[0, 'rgba(205,150,235,.55)'], [.4, 'rgba(160,90,200,.18)'], [1, 'rgba(120,60,160,0)']]);
  const glowTex = radialTex([[0, 'rgba(255,255,255,1)'], [.18, 'rgba(240,225,255,.85)'], [.5, 'rgba(190,140,235,.25)'], [1, 'rgba(170,120,220,0)']]);
  const starTex = (() => {
    const s = 128, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.2, 'rgba(255,230,236,.8)'); gr.addColorStop(1, 'rgba(255,200,210,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(s / 2, 8); g.lineTo(s / 2, s - 8); g.moveTo(8, s / 2); g.lineTo(s - 8, s / 2); g.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const rayTex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
    const v = g.createLinearGradient(0, 256, 0, 0); v.addColorStop(0, 'rgba(248,238,255,1)'); v.addColorStop(.6, 'rgba(200,160,240,.25)'); v.addColorStop(1, 'rgba(200,160,240,0)');
    g.fillStyle = v; g.fillRect(0, 0, 64, 256);
    g.globalCompositeOperation = 'destination-in';
    const h = g.createLinearGradient(0, 0, 64, 0); h.addColorStop(0, 'rgba(0,0,0,0)'); h.addColorStop(.5, 'rgba(0,0,0,1)'); h.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = h; g.fillRect(0, 0, 64, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  function scallopPath(g, x, y, w, h, amp, period) {
    // sinusoidal scalloped rounded rectangle
    const r = Math.min(w, h) * .09, pts = [];
    const per = 2 * (w + h - 4 * r) + 2 * Math.PI * r;
    const N = 400;
    for (let i = 0; i < N; i++) {
      const s = (i / N) * per; let px, py, nx, ny, d = s;
      const seg = [w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2, w - 2 * r, Math.PI * r / 2, h - 2 * r, Math.PI * r / 2];
      let k = 0; while (d > seg[k]) { d -= seg[k]; k++; }
      const a = d / r;
      switch (k) {
        case 0: px = x + r + d; py = y; nx = 0; ny = 1; break;
        case 1: px = x + w - r + Math.sin(a) * r; py = y + r - Math.cos(a) * r; nx = -Math.sin(a); ny = Math.cos(a); break;
        case 2: px = x + w; py = y + r + d; nx = -1; ny = 0; break;
        case 3: px = x + w - r + Math.cos(a) * r; py = y + h - r + Math.sin(a) * r; nx = -Math.cos(a); ny = -Math.sin(a); break;
        case 4: px = x + w - r - d; py = y + h; nx = 0; ny = -1; break;
        case 5: px = x + r - Math.sin(a) * r; py = y + h - r + Math.cos(a) * r; nx = Math.sin(a); ny = -Math.cos(a); break;
        case 6: px = x; py = y + h - r - d; nx = 1; ny = 0; break;
        default: px = x + r - Math.cos(a) * r; py = y + r - Math.sin(a) * r; nx = Math.cos(a); ny = Math.sin(a);
      }
      const off = amp * (1 - Math.cos(2 * Math.PI * s / period)) / 2;
      pts.push([px + nx * off, py + ny * off]);
    }
    g.beginPath(); pts.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.closePath();
  }

  function fitText(g, text, font, maxW, start) {
    let s = start; do { g.font = `${s}px ${font}`; s -= 2; } while (g.measureText(text).width > maxW && s > 14); return s + 2;
  }

  function classicFrame(g, W, H, bg) {
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    rr(4, 4, W - 8, H - 8, 26); const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); g.fillStyle = gr; g.fill();
    rr(22, 22, W - 44, H - 44, 16); g.strokeStyle = bg[2]; g.lineWidth = 3; g.stroke();
    rr(32, 32, W - 64, H - 64, 10); g.strokeStyle = bg[3]; g.lineWidth = 1.5; g.setLineDash([2, 7]); g.stroke(); g.setLineDash([]);
  }
  const tagCanvas = document.createElement('canvas'); tagCanvas.width = 512; tagCanvas.height = 740;
  const tagTex = new THREE.CanvasTexture(tagCanvas); tagTex.colorSpace = THREE.SRGBColorSpace; tagTex.anisotropy = 8;
  function drawTag(name, lang) {
    const g = tagCanvas.getContext('2d'), W = 512, H = 740; g.clearRect(0, 0, W, H);
    classicFrame(g, W, H, ['#fdfaf5', '#efe5ee', '#5b134f', '#b07cc6']);
    g.beginPath(); g.arc(W / 2, 80, 16, 0, Math.PI * 2); g.fillStyle = '#5b134f'; g.fill();
    g.beginPath(); g.arc(W / 2, 80, 9, 0, Math.PI * 2); g.fillStyle = '#e8dcea'; g.fill();
    const ew = 150, eh = ew * emblemPlum.height / emblemPlum.width; g.drawImage(emblemPlum, (W - ew) / 2, 140, ew, eh);
    const lw = 300, lh = lw * logoCrimson.height / logoCrimson.width; g.drawImage(logoCrimson, (W - lw) / 2, 320, lw, lh);
    g.textAlign = 'center'; g.fillStyle = '#7d2c8f'; const ar = lang !== 'en';
    g.font = ar ? '36px Dima, serif' : 'italic 36px Cormorant, serif'; g.fillText(ar ? 'إلى' : 'for', W / 2, 530);
    const nm = (name || (ar ? 'من تُحب' : 'someone special')).slice(0, 40);
    if (ar) { const s = fitText(g, nm, 'Dima, serif', W - 120, 68); g.font = `${s}px Dima, serif`; }
    else { let s = 66; do { g.font = `italic 500 ${s}px Cormorant, serif`; s -= 2; } while (g.measureText(nm).width > W - 120 && s > 14); }
    g.fillStyle = '#5b134f'; g.fillText(nm, W / 2, 615);
    g.font = '22px serif'; g.fillStyle = '#b07cc6'; g.fillText('✦', W / 2, 668);
    tagTex.needsUpdate = true;
  }
  const tagBackCanvas = document.createElement('canvas'); tagBackCanvas.width = 512; tagBackCanvas.height = 740;
  (() => {
    const g = tagBackCanvas.getContext('2d'), W = 512, H = 740;
    classicFrame(g, W, H, ['#5b134f', '#33092e', '#f3e9f0', '#b07cc6']);
    g.beginPath(); g.arc(W / 2, 80, 9, 0, Math.PI * 2); g.fillStyle = '#e8dcea'; g.fill();
    const em = tintedLogo('#f7f0e8', 220); g.drawImage(em, (W - 220) / 2, (H - em.height) / 2 + 20);
  })();
  const tagBackTex = new THREE.CanvasTexture(tagBackCanvas); tagBackTex.colorSpace = THREE.SRGBColorSpace;

  const cardCanvas = document.createElement('canvas'); cardCanvas.width = 1024; cardCanvas.height = 768;
  const cardTex = new THREE.CanvasTexture(cardCanvas); cardTex.colorSpace = THREE.SRGBColorSpace; cardTex.anisotropy = 8;
  function drawCard(name, lang) {
    const g = cardCanvas.getContext('2d'); g.clearRect(0, 0, 1024, 768);
    classicFrame(g, 1024, 768, ['#fdfaf5', '#efe5ee', '#5b134f', '#b07cc6']);
    const ew = 110, eh = ew * emblemPlum.height / emblemPlum.width; g.drawImage(emblemPlum, (1024 - ew) / 2, 90, ew, eh);
    const lw = 360, lh = lw * logoCrimson.height / logoCrimson.width; g.drawImage(logoCrimson, (1024 - lw) / 2, 230, lw, lh);
    g.textAlign = 'center'; const ar = lang !== 'en', nm = (name || '').slice(0, 40);
    g.fillStyle = '#7d2c8f';
    if (ar) { g.font = '40px Dima, serif'; g.fillText('إلى', 512, 510); const s = fitText(g, nm, 'Dima, serif', 760, 84); g.font = `${s}px Dima, serif`; g.fillStyle = '#5b134f'; g.fillText(nm, 512, 610); }
    else { g.font = 'italic 42px Cormorant, serif'; g.fillText('for', 512, 510); let s = 84; do { g.font = `italic 500 ${s}px Cormorant, serif`; s -= 2; } while (g.measureText(nm).width > 760 && s > 14); g.fillStyle = '#5b134f'; g.fillText(nm, 512, 610); }
    cardTex.needsUpdate = true;
  }

  // ---------- materials ----------
  const boxMat = () => new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: boxMap, roughnessMap: boxRough, roughness: 0.9, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color(0x9a50bb), sheenRoughness: 0.45 });
  const satin = () => new THREE.MeshPhysicalMaterial({ color: 0xf0e7dc, roughness: 0.3, metalness: 0.18, sheen: 0.9, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.28, clearcoat: 0.45, clearcoatRoughness: 0.18, side: THREE.DoubleSide });
  const baseMat = boxMat(), lidMat = boxMat();
  const bandMatBase = satin(), bandMatLid = satin(), bowMat = satin();

  // ---------- geometry helpers ----------
  function ribbonStrip(curve, widthVec, width, { segs = 90, puff = 0.025, notch = 0, taper = 0 } = {}) {
    const pts = curve.getSpacedPoints(segs), pos = [], idx = [], uv = [];
    const T = new THREE.Vector3(), Wv = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const p = pts[i]; curve.getTangentAt(i / segs, T);
      Wv.copy(typeof widthVec === 'function' ? widthVec(i / segs) : widthVec);
      Wv.addScaledVector(T, -Wv.dot(T)).normalize();
      N.crossVectors(T, Wv).normalize();
      const w = width * (1 - taper * (i / segs)) / 2;
      const mid = p.clone().addScaledVector(N, puff);
      if (notch && i === segs) mid.addScaledVector(T, -notch);
      pos.push(...p.clone().addScaledVector(Wv, -w).toArray(), ...mid.toArray(), ...p.clone().addScaledVector(Wv, w).toArray());
      uv.push(0, i / segs, .5, i / segs, 1, i / segs);
      if (i < segs) { const a = i * 3; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4, a + 1, a + 4, a + 2, a + 2, a + 4, a + 5); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals(); return geo;
  }

  // ---------- the box ----------
  const W = 1.7, H = 1.12, D = 1.7, LW = 1.79, LH = 0.34, LD = 1.79, RW = 0.25;
  const root = new THREE.Group(); scene.add(root);
  const floatG = new THREE.Group(); root.add(floatG);
  const spin = new THREE.Group(); floatG.add(spin);
  const squash = new THREE.Group(); spin.add(squash);

  const base = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 5, 0.035), baseMat); base.position.y = H / 2; squash.add(base);
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(W * .93, D * .93), new THREE.MeshStandardMaterial({ color: 0xeadff0, emissive: 0xc79ae0, emissiveIntensity: 0, roughness: .8 }));
  inner.rotation.x = -Math.PI / 2; inner.position.y = H + 0.003; squash.add(inner);
  const rimGeo = new THREE.BoxGeometry(W * .935, 0.012, 0.03);
  // base ribbon bands (origin at top so they can retract upward)
  const bbx = new THREE.BoxGeometry(RW, H, D + 0.026); bbx.translate(0, -H / 2, 0);
  const bbz = new THREE.BoxGeometry(W + 0.026, H, RW); bbz.translate(0, -H / 2, 0);
  const bandBX = new THREE.Mesh(bbx, bandMatBase), bandBZ = new THREE.Mesh(bbz, bandMatBase);
  bandBX.position.y = bandBZ.position.y = H - 0.001; squash.add(bandBX, bandBZ);

  const lidG = new THREE.Group(); lidG.position.y = H - 0.13; squash.add(lidG);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(LW, LH, LD, 5, 0.04), lidMat); lid.position.y = LH / 2; lidG.add(lid);
  const lbx = new THREE.Mesh(new THREE.BoxGeometry(RW, LH + 0.022, LD + 0.026), bandMatLid); lbx.position.y = LH / 2;
  const lbz = new THREE.Mesh(new THREE.BoxGeometry(LW + 0.026, LH + 0.022, RW), bandMatLid); lbz.position.y = LH / 2;
  lidG.add(lbx, lbz);

  // bow
  const bowG = new THREE.Group(); bowG.position.y = LH + 0.012; lidG.add(bowG);
  const loopPts = s => [
    [0, 0.03, 0], [0.16, 0.13, 0], [0.38, 0.33, 0.01], [0.62, 0.42, 0.02], [0.8, 0.33, 0.01], [0.78, 0.15, 0], [0.56, 0.06, 0], [0.28, 0.035, 0], [0.04, 0.03, 0],
  ].map(([x, y, z]) => new THREE.Vector3(x * s, y * s, z * s));
  function addLoop(yaw, scale, tilt, lift) {
    const curve = new THREE.CatmullRomCurve3(loopPts(scale), false, 'centripetal');
    const m = new THREE.Mesh(ribbonStrip(curve, new THREE.Vector3(0, 0, 1), RW * .95 * Math.min(1, scale + .1), { puff: 0.03 }), bowMat);
    const g = new THREE.Group(); g.add(m); m.rotation.x = tilt; m.rotation.z = lift; g.rotation.y = yaw; bowG.add(g); return g;
  }
  const loops = [addLoop(0.3, 1, 0.12, 0.08), addLoop(Math.PI + 0.3, 1, -0.12, 0.08), addLoop(Math.PI / 2 + 0.55, .78, 0.1, 0.32), addLoop(-Math.PI / 2 + 0.55, .78, -0.1, 0.32)];
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.15, 32, 20), bowMat); knot.scale.set(1.15, .72, 1.05); knot.position.y = 0.06; bowG.add(knot);
  const knotBand = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.04, 12, 40), bowMat); knotBand.rotation.y = 0.3; knotBand.scale.set(1, .8, 1); knotBand.position.y = 0.06; bowG.add(knotBand);
  function addTail(angle) {
    const dir = new THREE.Vector3(Math.sin(angle), 0, Math.cos(angle));
    const edge = LD / 2 / Math.abs(dir.z), E = dir.clone().multiplyScalar(edge);
    const pts = [
      new THREE.Vector3(0, 0.05, 0), dir.clone().multiplyScalar(.28).setY(0.03), dir.clone().multiplyScalar(.6).setY(0.012),
      E.clone().addScaledVector(dir, -.12).setY(0.008), E.clone().addScaledVector(dir, .02).setY(-0.04).add(new THREE.Vector3(0, 0, .014)),
      new THREE.Vector3(E.x + dir.x * .03, -LH * .55, E.z + .016), new THREE.Vector3(E.x + dir.x * .07, -LH * 1.05, E.z + .02),
    ];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const wv = new THREE.Vector3(dir.z, 0, -dir.x);
    bowG.add(new THREE.Mesh(ribbonStrip(curve, wv, RW * .9, { puff: 0.012, notch: 0.09, segs: 80 }), bowMat));
  }
  addTail(0.48); addTail(-0.48);

  // tag
  const tagG = new THREE.Group(); tagG.position.set(0.0, LH * .35, LD / 2 + 0.07); lidG.add(tagG);
  const tagW = 0.46, tagH = tagW * 740 / 512;
  const tagFront = new THREE.Mesh(new THREE.PlaneGeometry(tagW, tagH), new THREE.MeshStandardMaterial({ map: tagTex, transparent: true, roughness: .75, alphaTest: .05 }));
  const tagBack = new THREE.Mesh(new THREE.PlaneGeometry(tagW, tagH), new THREE.MeshStandardMaterial({ map: tagBackTex, transparent: true, roughness: .6, alphaTest: .05 }));
  tagFront.position.y = tagBack.position.y = -tagH / 2 + 0.05; tagBack.rotation.y = Math.PI; tagBack.position.z = -0.002;
  const tagInner = new THREE.Group(); tagInner.add(tagFront, tagBack); tagInner.rotation.x = -0.12; tagG.add(tagInner);
  const stringCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, LH + 0.08, 0.05), new THREE.Vector3(0, LH + 0.05, LD / 2 - 0.2), new THREE.Vector3(0, LH * .55, LD / 2 + 0.06), new THREE.Vector3(0, LH * .35, LD / 2 + 0.07)]);
  const string = new THREE.Mesh(new THREE.TubeGeometry(stringCurve, 40, 0.008, 6), new THREE.MeshStandardMaterial({ color: 0xd9d0dc, roughness: .3, metalness: .8 }));
  lidG.add(string);

  // contact shadow
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .9 }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.02; shadow.scale.setScalar(.75); root.add(shadow);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .9 }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = -0.03; root.add(pool);

  // glow, rays, light
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  glow.position.y = H + 0.2; glow.scale.setScalar(0.1); squash.add(glow);
  const rays = new THREE.Group(); rays.position.y = H; squash.add(rays);
  const rayMat = new THREE.MeshBasicMaterial({ map: rayTex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide });
  const rayFan = new THREE.Group(); rays.add(rayFan);
  for (let i = 0; i < 9; i++) {
    const g = new THREE.PlaneGeometry(0.42 + (i % 3) * .1, 3.6); g.translate(0, 1.8, 0);
    const m = new THREE.Mesh(g, rayMat); m.rotation.z = (i - 4) * 0.2 + (i % 2 ? .04 : -.04); m.position.x = (i - 4) * 0.08; rayFan.add(m);
  }
  const innerLight = new THREE.PointLight(0xe0b8ff, 0, 6, 1.6); innerLight.position.y = H + 0.4; squash.add(innerLight);

  // rising card
  const card3D = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.02), new THREE.MeshStandardMaterial({ map: cardTex, transparent: true, roughness: .7, side: THREE.DoubleSide, alphaTest: .02 }));
  card3D.visible = false; squash.add(card3D);

  // ---------- petals ----------
  const petalShape = new THREE.Shape(); petalShape.moveTo(0, 0); petalShape.bezierCurveTo(0.075, 0.04, 0.07, 0.17, 0, 0.24); petalShape.bezierCurveTo(-0.07, 0.17, -0.075, 0.04, 0, 0);
  const petalGeo = new THREE.ShapeGeometry(petalShape, 10); petalGeo.translate(0, -0.12, 0);
  { const p = petalGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -x * x * 9 + Math.sin((y + .12) * 9) * 0.02); } petalGeo.computeVertexNormals(); }
  const PN = reduced ? 0 : (small ? 70 : 120);
  const petals = new THREE.InstancedMesh(petalGeo, new THREE.MeshStandardMaterial({ roughness: .55, side: THREE.DoubleSide, envMapIntensity: .7 }), Math.max(PN, 1));
  petals.instanceMatrix.setUsage(THREE.DynamicDrawUsage); petals.frustumCulled = false; scene.add(petals);
  const pal = ['#b07cc6', '#8e4aa8', '#e6d6ee', '#6a1b62', '#f7f0e8', '#c9a6dc'].map(c => new THREE.Color(c));
  const P = [];
  for (let i = 0; i < PN; i++) {
    petals.setColorAt(i, pal[i % pal.length]);
    P.push({ p: new THREE.Vector3((Math.random() - .5) * 12, Math.random() * 8 - 2, -Math.random() * 6 + 1.5), v: new THREE.Vector3(), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), rv: new THREE.Vector3((Math.random() - .5) * 2, (Math.random() - .5) * 2, (Math.random() - .5) * 2), s: .6 + Math.random() * .7, ph: Math.random() * 10, burst: false });
  }
  if (!PN) petals.visible = false;
  const dummy = new THREE.Object3D();

  // sparkles
  const SN = small ? 160 : 300, sPos = new Float32Array(SN * 3), sBase = [];
  for (let i = 0; i < SN; i++) { const v = [(Math.random() - .5) * 10, Math.random() * 6 - 1.5, (Math.random() - .5) * 6 - 1]; sBase.push(v); sPos.set(v, i * 3); }
  const sGeo = new THREE.BufferGeometry(); sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
  const sMat = new THREE.PointsMaterial({ map: starTex, size: 0.07, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff, opacity: .8 });
  const sparkles = new THREE.Points(sGeo, sMat); scene.add(sparkles);

  // ---------- state ----------
  let dropT = -1, mode = 'intro', openT = -1, opened = false, revealCb = null, hopT = -1, lastT = performance.now() / 1000;
  const target = { x: 0, y: 0, s: 1 }, cur = { x: 0, y: 0, s: 1 };
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let yaw = 0.5, yawVel = 0, dragging = false, dragX = 0, dragStart = null, autoSpin = true;
  drawTag('', 'ar'); drawCard('', 'ar');

  function visible() {
    const dist = camBase.distanceTo(lookAt), h = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return { h, w: h * camera.aspect };
  }
  function layout() {
    const { w, h } = visible(), wide = innerWidth > 860;
    if (mode === 'intro') {
      if (wide) Object.assign(target, { x: -w * 0.2, y: -0.25, s: Math.min(1.12, w / 7) });
      else { const s = clamp(w / 3.4, .62, 1); Object.assign(target, { x: 0, y: h * 0.2 - 0.25, s }); }
    } else if (mode === 'studio') Object.assign(target, { x: wide ? w * .3 : 0, y: wide ? -0.6 : h * .18, s: .8 });
    else if (mode === 'gift') { const s = clamp(w / 3.3, .66, 1.08); Object.assign(target, { x: 0, y: -0.55 * s - h * .02, s }); }
    else if (mode === 'letter') { const s = clamp(w / 3.6, .6, 1); Object.assign(target, { x: 0, y: -0.2, s }); }
  }
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < .75 ? 40 : 32; camera.updateProjectionMatrix(); layout();
  }
  addEventListener('resize', resize); resize();
  Object.assign(cur, target);

  // ---------- interaction ----------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function hitBox(e) {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
    return ray.intersectObjects([base, lid, ...bowG.children, tagFront], true).length > 0;
  }
  addEventListener('pointermove', e => {
    pointer.tx = (e.clientX / innerWidth) * 2 - 1; pointer.ty = (e.clientY / innerHeight) * 2 - 1;
    if (dragging) { const dx = e.clientX - dragX; dragX = e.clientX; yawVel = dx * 0.006; yaw += dx * 0.008; }
    if (e.target === canvas && (mode === 'gift' || mode === 'intro') && !opened) canvas.style.cursor = hitBox(e) ? 'pointer' : 'grab';
  }, { passive: true });
  canvas.addEventListener('pointerdown', e => { dragging = true; dragX = e.clientX; dragStart = { x: e.clientX, y: e.clientY, t: performance.now() }; autoSpin = false; });
  addEventListener('pointerup', e => {
    if (!dragging) return; dragging = false;
    const moved = dragStart && Math.hypot(e.clientX - dragStart.x, e.clientY - dragStart.y);
    if (dragStart && moved < 8 && performance.now() - dragStart.t < 500 && e.target === canvas && hitBox(e)) {
      if (mode === 'gift' && !opened) opts.onTap && opts.onTap();
      else if (mode === 'intro') hopT = performance.now() / 1000;
    }
    setTimeout(() => { autoSpin = true; }, 2500);
  });

  // ---------- reset / open ----------
  function resetState() {
    openT = -1; opened = false;
    squash.scale.set(1, 1, 1); squash.rotation.set(0, 0, 0);
    bowG.position.set(0, LH + 0.012, 0); bowG.rotation.set(0, 0, 0); bowG.scale.setScalar(1); bowG.visible = true;
    tagG.scale.setScalar(1); tagG.visible = true; string.visible = true; string.scale.setScalar(1);
    bandBX.scale.set(1, 1, 1); bandBZ.scale.set(1, 1, 1); lbx.scale.set(1, 1, 1); lbz.scale.set(1, 1, 1);
    bandBX.visible = bandBZ.visible = lbx.visible = lbz.visible = true;
    lidG.position.set(0, H - 0.13, 0); lidG.rotation.set(0, 0, 0); lidG.visible = true;
    [lidMat, bandMatLid, bowMat].forEach(m => { m.opacity = 1; m.transparent = false; m.needsUpdate = true; });
    glow.material.opacity = 0; glow.scale.setScalar(.1); rayMat.opacity = 0; innerLight.intensity = 0; inner.material.emissiveIntensity = 0;
    card3D.visible = false; card3D.material.opacity = 1;
    P.forEach(p => { if (p.burst) { p.burst = false; p.p.set((Math.random() - .5) * 12, 6 + Math.random() * 2, -Math.random() * 6 + 1.5); } });
  }
  function burstPetals() {
    const origin = new THREE.Vector3(0, H + .1, 0); squash.localToWorld(origin);
    const n = Math.min(P.length, small ? 50 : 80);
    for (let i = 0; i < n; i++) {
      const p = P[i]; p.burst = true;
      p.p.copy(origin).add(new THREE.Vector3((Math.random() - .5) * .9 * cur.s, 0, (Math.random() - .5) * .9 * cur.s));
      const a = Math.random() * Math.PI * 2, sp = (0.6 + Math.random() * 1.8) * cur.s;
      p.v.set(Math.cos(a) * sp, (3 + Math.random() * 3.2) * cur.s, Math.sin(a) * sp * .7 + .5);
    }
  }
  let burstDone = false, revealDone = false;

  function animateOpen(t) {
    const k = reduced ? 3 : 1; t *= k;
    const ph = (a, b) => clamp((t - a) / (b - a));
    // anticipation
    const a1 = ph(0, .38), a2 = ph(.38, .62);
    const sq = a1 < 1 ? Math.sin(a1 * Math.PI) * .07 : -Math.sin(a2 * Math.PI) * .05;
    squash.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6);
    squash.rotation.z = Math.sin(t * 38) * .02 * (1 - ph(0, .6));
    // ribbon untie
    const u = ease.in(ph(.35, .95));
    bowG.position.y = LH + 0.012 + u * 2.2; bowG.position.x = u * .8; bowG.rotation.y = u * 3.4; bowG.rotation.z = -u * .8; bowG.scale.setScalar(1 - u * .9);
    tagG.scale.setScalar(Math.max(.001, 1 - ease.inOut(ph(.3, .7)))); string.scale.setScalar(Math.max(.001, 1 - ph(.3, .55)));
    const r = ease.inOut(ph(.45, 1.0));
    bandBX.scale.set(1, Math.max(.001, 1 - r), Math.max(.001, 1 - r)); bandBZ.scale.set(Math.max(.001, 1 - r), Math.max(.001, 1 - r), 1);
    lbx.scale.set(1, 1, Math.max(.001, 1 - r)); lbz.scale.set(Math.max(.001, 1 - r), 1, 1);
    if (r >= 1) { bandBX.visible = bandBZ.visible = lbx.visible = lbz.visible = false; bowG.visible = false; }
    // lid lift + fly
    const l1 = ease.back(ph(.9, 1.7)), l2 = ease.in(ph(1.55, 2.5));
    lidG.position.y = H - 0.13 + l1 * 1.25 + l2 * 3.2; lidG.position.z = -l2 * 2.2; lidG.position.x = -l2 * 1.2;
    lidG.rotation.x = -l1 * .55 - l2 * 1.2; lidG.rotation.z = l1 * .28 + l2 * .6;
    if (t > 1.55) { lidMat.transparent = true; lidMat.opacity = 1 - ph(1.8, 2.5); }
    if (t > 2.5) lidG.visible = false;
    // glow
    const g = ease.out(ph(1.0, 2.0)), gFade = ph(3.4, 5);
    glow.material.opacity = g * (1 - gFade * .45); glow.scale.setScalar(.1 + g * 3.4 + Math.sin(t * 2) * .1);
    rayMat.opacity = g * .55 * (1 - gFade * .5); innerLight.intensity = g * 7; inner.material.emissiveIntensity = g * .9;
    rayFan.rotation.z = Math.sin(t * .6) * .12;
    if (t > 1.05 && !burstDone) { burstDone = true; burstPetals(); }
    sMat.size = 0.07 + g * .05 * (1 - gFade); sMat.opacity = .7 + g * .3;
    // card rises
    const c1 = ease.out(ph(1.35, 2.6)), c2 = ease.inOut(ph(2.55, 3.25));
    card3D.visible = t > 1.35 && t < 3.3;
    card3D.position.set(0, H * .5 + c1 * 1.55 + c2 * .2, c2 * 2.6);
    card3D.rotation.set(-Math.PI / 2 * (1 - c1) + Math.sin(t * 2) * .03 * c1, Math.sin(t * 1.4) * .12 * c1 * (1 - c2), 0);
    card3D.scale.setScalar(.45 + c1 * .55 + c2 * .5);
    card3D.material.opacity = 1 - c2;
    if (t > 2.65 && !revealDone) { revealDone = true; revealCb && revealCb(); }
    if (t > 5) opened = true;
  }

  // ---------- loop ----------
  let frameSkip = 0;
  function tick() {
    requestAnimationFrame(tick);
    const now = performance.now() / 1000, dt = Math.min(.05, now - lastT); lastT = now;
    if (mode === 'studio' && (frameSkip++ % 2)) return;
    const f = 1 - Math.exp(-dt * 3.2);
    cur.x += (target.x - cur.x) * f; cur.y += (target.y - cur.y) * f; cur.s += (target.s - cur.s) * f;
    root.position.set(cur.x, cur.y, 0); root.scale.setScalar(cur.s);
    pointer.x += (pointer.tx - pointer.x) * f; pointer.y += (pointer.ty - pointer.y) * f;

    // float + spin
    floatG.position.y = reduced ? 0 : Math.sin(now * 1.1) * .07 + .05;
    shadow.material.opacity = .9 - floatG.position.y * 2.5; shadow.scale.setScalar(.75 - floatG.position.y * .4);
    if (dropT > 0) { const t = clamp((now - dropT) / 1.3); const b = t < .6 ? 1 - ease.in(t / .6) : Math.abs(Math.sin((t - .6) / .4 * Math.PI)) * .08 * (1 - t); floatG.position.y += b * 4.5; floatG.rotation.y = (1 - ease.out(t)) * 1.4; if (t >= 1) { dropT = -1; floatG.rotation.y = 0; } }
    if (!dragging) {
      yawVel *= Math.pow(.05, dt);
      yaw += yawVel;
      if (autoSpin && !reduced) {
        if (mode === 'intro' || mode === 'studio') yaw += dt * .32;
        else { const tgt = Math.round((yaw - .35) / (Math.PI * 2)) * Math.PI * 2 + .35; yaw += (tgt - yaw) * (1 - Math.exp(-dt * 1.4)); }
      }
    }
    spin.rotation.y = yaw + pointer.x * .35;
    spin.rotation.x = pointer.y * .12 + .04;
    if (!reduced) tagInner.rotation.z = Math.sin(now * 1.6) * .07;

    // hop (intro tap)
    if (hopT > 0 && openT < 0) {
      const t = now - hopT, p = clamp(t / .9);
      lidG.position.y = H - 0.13 + Math.sin(p * Math.PI) * .35;
      lidG.rotation.z = Math.sin(p * Math.PI * 3) * .06 * (1 - p);
      bowG.scale.setScalar(1 + Math.sin(p * Math.PI) * .12);
      if (p >= 1) { hopT = -1; lidG.position.y = H - .13; lidG.rotation.z = 0; bowG.scale.setScalar(1); }
    }
    if (openT > 0) animateOpen(now - openT);

    // camera breathing
    camera.position.set(camBase.x + pointer.x * .25, camBase.y - pointer.y * .15, camBase.z - (openT > 0 ? ease.inOut(clamp((now - openT - 1) / 2)) * .8 : 0));
    camera.lookAt(lookAt);

    // petals
    for (let i = 0; i < PN; i++) {
      const p = P[i];
      if (p.burst) {
        p.v.y -= 4.2 * dt * cur.s; p.v.multiplyScalar(Math.pow(.55, dt));
        p.p.addScaledVector(p.v, dt);
        p.r.x += p.rv.x * dt * 3; p.r.y += p.rv.y * dt * 3; p.r.z += p.rv.z * dt * 3;
        if (p.p.y < -3) { p.burst = false; p.p.set((Math.random() - .5) * 12, 6, -Math.random() * 6 + 1.5); }
      } else {
        p.p.y -= (.22 + p.s * .1) * dt; p.p.x += Math.sin(now * .6 + p.ph) * .12 * dt; p.p.z += Math.cos(now * .5 + p.ph) * .05 * dt;
        p.r.x += p.rv.x * dt * .6; p.r.y += p.rv.y * dt * .6; p.r.z += p.rv.z * dt * .4;
        if (p.p.y < -2.6) { p.p.y = 6 + Math.random(); p.p.x = (Math.random() - .5) * 12; }
      }
      dummy.position.copy(p.p); dummy.rotation.copy(p.r); dummy.scale.setScalar(p.s);
      dummy.updateMatrix(); petals.setMatrixAt(i, dummy.matrix);
    }
    if (PN) petals.instanceMatrix.needsUpdate = true;

    // sparkles drift
    for (let i = 0; i < SN; i++) { const b = sBase[i]; sPos[i * 3] = b[0] + Math.sin(now * .3 + i) * .15; sPos[i * 3 + 1] = b[1] + Math.sin(now * .4 + i * 1.7) * .2; }
    sGeo.attributes.position.needsUpdate = true;
    if (openT < 0) sMat.opacity = .45 + Math.sin(now * 1.3) * .2;

    rays.quaternion.copy(camera.quaternion);
    if (rays.parent) { const q = new THREE.Quaternion(); rays.parent.getWorldQuaternion(q); rays.quaternion.premultiply(q.invert()); }
    glow.position.y = H + .25;
    renderer.render(scene, camera);
  }
  tick();

  return {
    setMode(m) { mode = m; if (m !== 'letter' && m !== 'gift') autoSpin = true; layout(); },
    setRecipient(name, lang) { drawTag(name, lang); drawCard(name, lang); },
    open(onReveal) {
      if (openT > 0) return; revealCb = onReveal; burstDone = false; revealDone = false; hopT = -1;
      // face front before opening
      yaw = Math.round((yaw - .35) / (Math.PI * 2)) * Math.PI * 2 + .35; yawVel = 0;
      openT = performance.now() / 1000;
    },
    reset() { resetState(); },
    dropIn() { if (!reduced) dropT = performance.now() / 1000; },
    get isOpen() { return openT > 0; },
  };
}
