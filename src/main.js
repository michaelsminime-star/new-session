import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as M from './model.js';
const { W, D, REAR, SITE, CAT, PALLET, BEAM_T, fmt, ftin } = M;
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LS = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };

// ---------- state, undo ----------
const sim = { mode: null, keys: {}, yaw: 0, pitch: 0, px: 120, py: 640, held: null, f: null, v: 0, chase: true, msg: '', msgT: 0 };
let sel = null, tab = 'sel', undo = [], redo = [], view = { labels: true, over: true, walls: false, plan: false, room: true };
const S = () => M.S;
const snap = () => JSON.stringify(M.S);
function commit(before) { undo.push(before); if (undo.length > 200) undo.shift(); redo = []; refresh(); }
function act(fn) { const b = snap(); const r = fn(); M.resolve(); commit(b); return r; }
function doUndo() { if (!undo.length) return; redo.push(snap()); M.setState(JSON.parse(undo.pop())); refresh(); }
function doRedo() { if (!redo.length) return; undo.push(snap()); M.setState(JSON.parse(redo.pop())); refresh(); }
let toastT; function toast(msg, bad) { const t = $('#toast'); t.textContent = msg; t.className = bad ? 'bad' : ''; t.style.display = 'block'; clearTimeout(toastT); toastT = setTimeout(() => t.style.display = 'none', bad ? 6000 : 3500); }

// ---------- three setup ----------
const el = $('#view'), renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); el.prepend(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xdfe5ea);
const hemi = new THREE.HemisphereLight(0xffffff, 0x8a8f96, 1.9); scene.add(hemi); const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-300, 900, 900); scene.add(sun);
const pcam = new THREE.PerspectiveCamera(32, 1, 10, 9000), ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000);
ocam.up.set(0, 0, -1);
const pctl = new OrbitControls(pcam, renderer.domElement), octl = new OrbitControls(ocam, renderer.domElement);
pctl.maxPolarAngle = Math.PI / 2 - 0.02; octl.enableRotate = false; octl.screenSpacePanning = true;
octl.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
for (const c of [pctl, octl]) c.addEventListener('change', draw);
const cam = () => view.plan ? ocam : pcam;
function fit() {
  pctl.target.set(W / 2, 20, D / 2 - 20); pcam.position.set(-330, 560, D + 330); pctl.update();
  octl.target.set(W / 2, 0, D / 2); ocam.position.set(W / 2, 3000, D / 2); ocam.zoom = 1; size(); octl.update();
}
function size() {
  const w = el.clientWidth, h = el.clientHeight; renderer.setSize(w, h); pcam.aspect = w / h; pcam.updateProjectionMatrix();
  const span = Math.max((D + 110) / h, (W + 110) / w); ocam.left = -w * span / 2; ocam.right = w * span / 2; ocam.top = h * span / 2; ocam.bottom = -h * span / 2; ocam.updateProjectionMatrix(); draw();
}
let pending = false; function draw() { if (pending) return; pending = true; requestAnimationFrame(() => { pending = false; renderer.render(scene, cam()); }); }
window.addEventListener('resize', size);

// ---------- mesh helpers (three: x = X, y = Z up, z = Y) ----------
const UNIT = new THREE.BoxGeometry(1, 1, 1), EDGE = new THREE.EdgesGeometry(UNIT), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 20), PLANE = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const mats = {}; function mat(c, op = 1) { const k = c + '|' + op; return mats[k] || (mats[k] = new THREE.MeshLambertMaterial({ color: c, transparent: op < 1, opacity: op, depthWrite: op >= 1 })); }
const lmats = {}; function lmat(c) { return lmats[c] || (lmats[c] = new THREE.LineBasicMaterial({ color: c })); }
function B(g, w, h, d, x, z, y, c, op = 1, edge = false) { const m = new THREE.Mesh(UNIT, mat(c, op)); m.scale.set(w, h, d); m.position.set(x, z + h / 2, y); g.add(m); if (edge) { const e = new THREE.LineSegments(EDGE, lmat(edge === true ? 0x333a42 : edge)); e.scale.copy(m.scale); e.position.copy(m.position); g.add(e); } return m; }
function C(g, dia, len, x, z, y, c, axis = 'x') { const m = new THREE.Mesh(CYL, mat(c)); m.scale.set(dia, len, dia); if (axis === 'x') m.rotation.z = Math.PI / 2; else if (axis === 'y') m.rotation.x = Math.PI / 2; m.position.set(x, z, y); g.add(m); return m; }
function flat(g, r, c, op, z = 0.4) { const m = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: op, depthWrite: false })); m.scale.set(r.x1 - r.x0, 1, r.y1 - r.y0); m.position.set((r.x0 + r.x1) / 2, z, (r.y0 + r.y1) / 2); g.add(m); return m; }
function outline(g, r, c, z = 0.6) { const p = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map(v => new THREE.Vector3(v[0], z, v[1])); g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p), lmat(c))); }
const texs = {}; function label(g, text, x, z, y, hgt = 9, color = '#17212b', bg = 'rgba(255,255,255,.82)') {
  const k = text + color + bg; let t = texs[k];
  if (!t) { const cv = document.createElement('canvas'), cx = cv.getContext('2d'); const f = '600 44px -apple-system,Helvetica,Arial,sans-serif'; cx.font = f; cv.width = Math.ceil(cx.measureText(text).width) + 28; cv.height = 60; cx.font = f; cx.fillStyle = bg; cx.fillRect(0, 0, cv.width, 60); cx.fillStyle = color; cx.textBaseline = 'middle'; cx.fillText(text, 14, 32); t = texs[k] = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.asp = cv.width / 60; }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(hgt * t.asp, hgt, 1); s.position.set(x, z, y); s.renderOrder = 10; g.add(s); return s;
}

function drawLogo(c, cx, cy, k) { // drawn approximation of the Landrone logo, centred at (cx, cy), about 520 × 300 units × k
  c.save(); c.translate(cx, cy); c.scale(k, k);
  const gr = c.createLinearGradient(0, -150, 0, -10); gr.addColorStop(0, '#ffd23c'); gr.addColorStop(1, '#f0641e'); c.fillStyle = gr; c.beginPath(); c.arc(0, -10, 140, Math.PI, 0); c.closePath(); c.fill();
  c.fillStyle = '#141a2e'; c.fillRect(-34, -96, 68, 12); c.fillRect(-9, -104, 18, 26); for (const sx of [-1, 1]) { c.fillRect(sx * 62 - 26, -108, 52, 5); c.fillRect(sx * 62 - 3, -106, 6, 16); c.fillRect(sx * 34 - (sx > 0 ? 0 : 30), -94, 30, 5); c.fillRect(sx * 22 - 2, -80, 4, 16); } c.fillRect(-30, -66, 60, 4);
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 96px "Arial Black",Impact,Helvetica,Arial,sans-serif'; c.fillText('LANDRONE', 0, 78, 480);
  c.font = '700 27px Helvetica,Arial,sans-serif'; c.fillText('AGRICULTURAL DRONE SUPPLY', 0, 116, 470); c.restore();
}
function contours(c, Wd, H, y0, n) { c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = Math.max(2, H / 400); for (let j = 0; j < n; j++) { const cx = Wd * (0.15 + 0.7 * ((j * 0.37) % 1)), cy = y0 + (H - y0) * (0.25 + 0.5 * ((j * 0.61) % 1)); for (let i = 1; i < 6; i++) { c.beginPath(); c.ellipse(cx, cy, i * H * 0.035, i * H * 0.022, j * 0.9, 0, 7); c.stroke(); } } }
const logoMats = {}; function logoMat(asp) { // table-cloth panel
  const k = asp.toFixed(2); if (logoMats[k]) return logoMats[k];
  const H = 512, Wd = Math.round(H * asp), cv = document.createElement('canvas'); cv.width = Wd; cv.height = H; const c = cv.getContext('2d');
  c.fillStyle = '#141a2e'; c.fillRect(0, 0, Wd, H); c.strokeStyle = 'rgba(255,255,255,.10)'; c.lineWidth = 2;
  for (let i = 1; i < 7; i++) { c.beginPath(); c.ellipse(Wd * 0.16, H * 0.72, i * 34, i * 24, 0.5, 0, 7); c.stroke(); c.beginPath(); c.ellipse(Wd * 0.86, H * 0.3, i * 30, i * 22, -0.4, 0, 7); c.stroke(); }
  drawLogo(c, Wd / 2, H * 0.5, Math.min(Wd / 520, H / 420));
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return logoMats[k] = new THREE.MeshLambertMaterial({ map: t });
}
function backdropMat(type, asp) { const k = type + asp.toFixed(2); if (logoMats[k]) return logoMats[k];
  const H = 1024, Wd = Math.round(H * asp), cv = document.createElement('canvas'); cv.width = Wd; cv.height = H; const c = cv.getContext('2d');
  c.fillStyle = '#141a2e'; c.fillRect(0, 0, Wd, H); contours(c, Wd, H, H * 0.45, type === 'backdrop10' ? 5 : 3);
  if (type === 'backdrop10') drawLogo(c, Wd / 2, H * 0.24, Wd / 1100);
  else { c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = 'italic 900 ' + Wd * 0.2 + 'px Helvetica,Arial,sans-serif'; c.fillText('DJI', Wd / 2, H * 0.2); c.font = '500 ' + Wd * 0.105 + 'px Helvetica,Arial,sans-serif'; c.fillText('AGRICULTURE', Wd / 2, H * 0.27, Wd * 0.8); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return logoMats[k] = new THREE.MeshLambertMaterial({ map: t });
}

// ---------- static shell ----------
const shell = new THREE.Group(), objRoot = new THREE.Group(), overRoot = new THREE.Group(), labelRoot = new THREE.Group(); scene.add(shell, objRoot, overRoot, labelRoot);
function gridTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#f4f5f6'; c.fillRect(0, 0, 256, 256); const u = 256 / 4;
  for (let i = 0; i <= 4; i++) { c.strokeStyle = i % 4 === 0 ? '#9aa5b0' : i % 2 === 0 ? '#c3cbd3' : '#dde2e7'; c.lineWidth = i % 4 === 0 ? 3 : 1.5; c.beginPath(); c.moveTo(i * u, 0); c.lineTo(i * u, 256); c.moveTo(0, i * u); c.lineTo(256, i * u); c.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 24, D / 24); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const floorTex = gridTex();
function buildShell() {
  shell.clear(); const inSim = !!sim.mode, full = view.walls || inSim; const st = S().settings, wh = full ? SITE.ceilZ : 30, EST = 0xf3c77a, T = 6;
  const f = new THREE.Mesh(PLANE, new THREE.MeshLambertMaterial({ map: floorTex })); f.scale.set(W, 1, D); f.position.set(W / 2, 0, D / 2); shell.add(f);
  const wop = view.walls && !inSim ? 0.16 : 1, wc = inSim ? 0xeceeef : 0xc9d0d6;
  B(shell, W + 2 * T, wh, T, W / 2, 0, -T / 2, wc, wop, true); B(shell, T, wh, D, -T / 2, 0, D / 2, wc, wop, true); B(shell, T, wh, D, W + T / 2, 0, D / 2, wc, wop, true);
  const g = SITE.garage; B(shell, g.x0 + T, wh, T, (g.x0 - T) / 2, 0, D + T / 2, wc, wop, true); B(shell, W + T - g.x1, wh, T, (g.x1 + W + T) / 2, 0, D + T / 2, wc, wop, true);
  B(shell, g.x1 - g.x0, 1.5, T, (g.x0 + g.x1) / 2, 0, D + T / 2, EST, 1);
  if (inSim) { B(shell, W + 2 * T, 2, D + 2 * T, W / 2, SITE.ceilZ, D / 2, 0xe3e5e7); B(shell, g.x1 - g.x0, 168, 2, (g.x0 + g.x1) / 2, 0, D + 1, 0xd5d8db, 1, true); B(shell, g.x1 - g.x0, wh - 168, T, (g.x0 + g.x1) / 2, 168, D + T / 2, wc); for (let z = 24; z < 168; z += 24) B(shell, g.x1 - g.x0, 0.6, 0.6, (g.x0 + g.x1) / 2, z, D - 0.2, 0xaab1b8); }
  for (const r of SITE.fixed.filter(r => r.slope)) { // stair wall: open nook with a sloping ceiling at the bathroom end, solid wall beyond it
    const nl = r.nookEnd - r.y0, xm = (r.x0 + r.x1) / 2, wd = r.x1 - r.x0, top = full ? r.h : 36, wallCol = inSim ? 0xe6e8ea : EST, op = inSim ? 1 : 0.55;
    if (r.y1 - r.nookEnd > 0.5) B(shell, wd, top, r.y1 - r.nookEnd, xm, 0, (r.nookEnd + r.y1) / 2, wallCol, op, 0xb26a00); // solid part
    if (nl > 0.5) {
      const len = Math.hypot(nl, r.nookH), so = new THREE.Mesh(UNIT, mat(inSim ? 0x7d8288 : 0xd9a441, inSim ? 1 : 0.9)); so.scale.set(wd - 1, 2, len); so.position.set(xm, r.nookH / 2, (r.y0 + r.nookEnd) / 2); so.rotation.x = Math.atan2(r.nookH, nl); if (full || r.nookH <= 36) shell.add(so);
      if (full) { const X = r.x0, v = [X, r.nookH, r.y0, X, r.nookH, r.nookEnd, X, 0, r.nookEnd, X, r.nookH, r.y0, X, r.h, r.y0, X, r.h, r.nookEnd, X, r.nookH, r.y0, X, r.h, r.nookEnd, X, r.nookH, r.nookEnd];
        const g3 = new THREE.BufferGeometry(); g3.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g3.computeVertexNormals(); shell.add(new THREE.Mesh(g3, new THREE.MeshLambertMaterial({ color: wallCol, side: THREE.DoubleSide, transparent: !inSim, opacity: op, depthWrite: inSim })));
        const bk = new THREE.BufferGeometry(); bk.setAttribute('position', new THREE.Float32BufferAttribute([r.x1 - 0.4, 0, r.y0, r.x1 - 0.4, r.nookH, r.y0, r.x1 - 0.4, 0, r.nookEnd], 3)); bk.computeVertexNormals(); if (inSim) shell.add(new THREE.Mesh(bk, new THREE.MeshLambertMaterial({ color: 0x9da2a8, side: THREE.DoubleSide })));
        B(shell, wd, r.h - r.nookH, 1, xm, r.nookH, r.y0 + 0.5, wallCol, op); }
      if (!inSim) { const nk = { x0: r.x0, x1: r.x1, y0: r.y0, y1: r.nookEnd }; flat(shell, nk, 0xf3c77a, 0.4, 0.3); outline(shell, nk, 0xb26a00, 0.5); for (let y = r.y0 + 12; y < r.nookEnd; y += 12) { const hh = M.stairClear(r, y); if (Math.abs(hh - 36) < 5 || Math.abs(hh - 72) < 5) outline(shell, { x0: r.x0, x1: r.x1, y0: y, y1: y }, 0xb26a00, 0.5); } }
    }
  }
  for (const r of SITE.fixed.filter(r => !r.slope)) { const h = full ? r.h : Math.min(r.h, r.id === 'bath' ? 60 : 36); B(shell, r.x1 - r.x0, h, r.y1 - r.y0, (r.x0 + r.x1) / 2, 0, (r.y0 + r.y1) / 2, r.est ? EST : inSim ? 0xe6e8ea : 0xb9c2ca, inSim ? (r.est ? 0.93 : 1) : r.est ? 0.55 : 0.85, r.est ? 0xb26a00 : true); }
  B(shell, 3, full ? 84 : 61, 32, 173, 0, 334, 0x2c3138); // bathroom door (offset/width unmeasured)
  if (st.mezz) { B(shell, W, 4, D - REAR, W / 2, SITE.mezzZ, (REAR + D) / 2, inSim ? 0xcfd3d7 : EST, inSim ? 1 : 0.16, 0xb26a00); }
  if (view.over) for (const z of SITE.zones) { flat(shell, z, 0x8fb7ff, 0.45); outline(shell, z, 0x2d62c9); }
  if (view.labels && !inSim) {
    const L = (t, x, y, h = 10, est) => label(shell, t, x, 2, y, h, est ? '#8a5200' : '#17212b', est ? 'rgba(255,236,200,.9)' : 'rgba(255,255,255,.85)');
    L('21′ 6″  (258″) measured', W / 2, -22, 11); L('60′ 0″  (720″) measured', -34, D / 2, 11); L('Rear zone 25′ 10″', -30, REAR / 2, 9); L('REAR WALL', W / 2, -38, 8); L('FRONT · garage door (opening est.)', (g.x0 + g.x1) / 2, D + 24, 9, true);
    L('Bathroom 7′ × 8′', 216, 358, 8); { const r = SITE.fixed.find(q => q.slope); L('Nook under stairs (est.)', 237, (r.y0 + r.nookEnd) / 2, 6.5, true); L('Stair wall (est.)', 237, (r.nookEnd + r.y1) / 2, 6.5, true); } L('Entry (depth est.)', 216, 663, 8, true); L('14′ 6″ clear', 87, 358, 8);
    if (view.walls && !inSim) label(shell, 'Ceiling ≈ 30 ft (approx., user-reported)', W / 2, SITE.ceilZ + 10, 40, 10, '#8a5200', 'rgba(255,236,200,.9)');
    if (st.mezz) label(shell, 'Mezzanine above (est. 144″, unmeasured)', W / 2, SITE.mezzZ + 12, D - 60, 9, '#8a5200', 'rgba(255,236,200,.9)');
  }
}

// ---------- object meshes ----------
const COL = { t100: 0x2e7d5b, t70p: 0x2f6fb0, t50: 0x8e5bb5, t25p: 0xc9772b };
function palletMesh(g, pw, pd, z) { for (const x of [-pw / 2 + 2, 0, pw / 2 - 2]) B(g, 3.5, 3.5, pd, x, z, 0, 0xb08a55); for (let i = 0; i < 5; i++) B(g, pw, 1, 4.5, 0, z + 3.5, -pd / 2 + 2.25 + i * (pd - 4.5) / 4, 0xc9a56b); B(g, pw, 1, pd, 0, z, 0, 0xb08a55, 0.0001); }
function buildObj(o) {
  const g = new THREE.Group(); g.userData.id = o.id; g.position.set(o.x, M.baseZ(o), o.y); g.rotation.y = -o.rot * Math.PI / 180;
  const { w, d, h } = o;
  if (o.kind === 'rack') {
    const u = o.upright, col = 0x2f5d9b;
    for (const sx of [-1, 1]) { const x = sx * (w / 2 - u / 2); for (const sy of [-1, 1]) B(g, u, h, u, x, 0, sy * (d / 2 - u / 2), col); for (let z = 6; z < h; z += 42) B(g, 1.5, 1.5, d - 2 * u, x, z, 0, col); }
    for (const b of o.beams) { for (const sy of [-1, 1]) B(g, w - 2 * u, BEAM_T, 2, 0, b - BEAM_T, sy * (d / 2 - 1), 0xe8821a); B(g, w - 2 * u, 0.6, d - 4, 0, b - 0.6, 0, 0x9aa5b0, 0.45); }
    B(g, w, h, d, 0, 0, 0, 0xffffff, 0.0001); // pick volume
  } else if (o.kind === 'shelf') {
    const chrome = !!o.wheels;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) { B(g, chrome ? 1.1 : 1.5, h - (chrome ? 4 : 0), chrome ? 1.1 : 1.5, sx * (w / 2 - 0.75), chrome ? 4 : 0, sy * (d / 2 - 0.75), chrome ? 0xd4d8dc : 0x4a525b); if (chrome) C(g, 4, 1.4, sx * (w / 2 - 0.75), 2, sy * (d / 2 - 0.75), 0x2c3138); }
    for (const z of o.levels) { if (chrome) { B(g, w, 1, d, 0, z - 1, 0, 0xcfd3d7, 0.35, 0xaeb4ba); for (let x = -w / 2 + 3; x < w / 2; x += 3) B(g, 0.3, 0.3, d, x, z - 0.3, 0, 0xc4c9ce); } else B(g, w, 1.5, d, 0, z - 1.5, 0, o.type === 'ezrect' ? 0xc9b48a : o.type === 'cat77' ? 0xf2b300 : 0x7d8791, 1, true); }
    B(g, w, h, d, 0, 0, 0, 0xffffff, 0.0001);
  } else if (o.type === 'foldtable') {
    const cloth = new THREE.Mesh(UNIT, [logoMat(d / (h - 0.6)), logoMat(d / (h - 0.6)), mat(0x141a2e), mat(0x141a2e), logoMat(w / (h - 0.6)), logoMat(w / (h - 0.6))]); cloth.scale.set(w + 0.6, h - 0.6, d + 0.6); cloth.position.set(0, (h - 0.6) / 2 + 0.3, 0); g.add(cloth);
    B(g, w + 0.8, 0.5, d + 0.8, 0, h - 0.5, 0, 0x141a2e, 1, 0x0b0f1c);
  } else if (o.kind === 'bench') {
    B(g, w, 2.5, d, 0, h - 2.5, 0, 0xc8a46a, 1, true); for (const sx of [-1, 1]) for (const sy of [-1, 1]) B(g, 2.5, h - 2.5, 2.5, sx * (w / 2 - 2), 0, sy * (d / 2 - 2), 0xf2b300); B(g, w - 6, 1.5, d - 5, 0, 8, 0, 0x4a525b);
  } else if (o.kind === 'cabinet') {
    B(g, w, h - 4, d, 0, 4, 0, 0xb3261e, 1, true); for (let i = 1; i < 5; i++) B(g, w - 4, 0.6, 0.6, 0, 4 + i * (h - 4) / 5, d / 2, 0x1d2530); B(g, w, 1.5, d, 0, h - 1.5, 0, 0x2c3138);
  } else if (o.kind === 'truck') { // nose toward local +y
    const bw = w - 10; B(g, bw, 26, d, 0, 14, 0, 0xf2f3f4, 1, true); B(g, bw - 4, h - 40, d * 0.34, 0, 40, d * 0.1, 0xf2f3f4, 1, true); B(g, bw - 2, 3, d * 0.34 + 2, 0, 52, d * 0.1, 0x2c3138, 0.9);
    B(g, bw, 16, d * 0.2, 0, 40, d * 0.4 - 2, 0xf2f3f4, 1, true); B(g, bw - 8, 1, d * 0.3, 0, 22, -d * 0.33, 0x2c3138);
    for (const sx of [-1, 1]) { for (const y of [d * 0.3, -d * 0.3]) C(g, 32, 10, sx * (bw / 2 - 4), 16, y, 0x1d2530); const mo = Math.max(w, o.mirrors || w) / 2; B(g, mo - bw / 2 + 1, 2, 2, sx * (bw / 2 + (mo - bw / 2) / 2), 48, d * 0.21, 0x2c3138); B(g, 3, 9, 7, sx * (mo - 1.5), 44, d * 0.21, 0x2c3138); }
    B(g, bw, 3, 0.6, 0, 26, -d / 2, 0xb3261e);
  } else if (o.kind === 'forklift') { // forks toward local -y
    const L = M.forkLength(o), heel = -L / 2 + o.forkLen, bl = L - o.forkLen, cy = heel + bl / 2, z = o.forkZ, OR = 0xe2572b;
    B(g, w, 30, bl - 10, 0, 6, cy + 5, OR, 1, true); B(g, w - 2, 14, bl * 0.3, 0, 36, heel + bl * 0.82, 0x3a4048, 1, true); C(g, 12, w - 6, 0, 56, heel + bl * 0.84, 0xd9dcdf);
    for (const sx of [-1, 1]) { for (const y of [heel + 14, heel + bl * 0.55]) B(g, 2, o.h - 36, 2, sx * (w / 2 - 2), 36, y, 0x2c3138); C(g, 22, 7, sx * (w / 2 - 3.5), 11, heel + 12, 0x1d2530); C(g, 18, 6, sx * (w / 2 - 3), 9, heel + bl - 14, 0x1d2530); }
    B(g, w - 2, 2, bl * 0.5, 0, o.h - 2, heel + bl * 0.33, 0x2c3138); B(g, 18, 8, 16, 0, 36, heel + bl * 0.42, 0x1d2530);
    const mastH = Math.max(o.h, z + 30); for (const sx of [-1, 1]) { B(g, 3, o.h, 4, sx * 11, 2, heel + 3, 0x2c3138); if (z > 20) B(g, 2.2, mastH - 10, 3, sx * 8, 10, heel + 3, 0x4a525b); }
    B(g, 30, 16, 2, 0, z + 1, heel - 0.5, 0x2c3138); for (const sx of [-1, 1]) B(g, 4, 1.8, o.forkLen, sx * 10, z, heel - o.forkLen / 2, 0x55606b, 1, true);
    B(g, w, o.h, bl, 0, 0, cy, 0xffffff, 0.0001); // pick volume
  } else if (o.kind === 'backdrop') { // printed face toward local +y
    const m = new THREE.Mesh(UNIT, [mat(0x141a2e), mat(0x141a2e), mat(0x141a2e), mat(0x141a2e), backdropMat(o.type, w / (h - 1)), mat(0x0e1322)]); m.scale.set(w, h - 1, 1.5); m.position.set(0, (h - 1) / 2 + 1, 0); g.add(m);
    for (const sx of [-1, 1]) { B(g, 1.5, 1.5, d, sx * (w / 2 - 3), 0, 0, 0xb9bfc5); B(g, 1.5, h, 1.5, sx * (w / 2 - 0.75), 0, -1.2, 0xb9bfc5); } B(g, w, d > 4 ? 3 : 1, d, 0, 0, 0, 0xffffff, 0.0001);
  } else if (o.kind === 'light') { // softbox faces local +y
    const r = Math.min(w, d) / 2, hz = h - 16, P = 28; C(g, 1.4, h - 26, 0, (h - 26) / 2 + 12, 0, 0x1d2530, 'v');
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, m = new THREE.Mesh(UNIT, mat(0x1d2530)); m.scale.set(r * 1.12, 1, 1); m.position.set(Math.cos(a) * r / 2, 7, Math.sin(a) * r / 2); m.rotation.y = -a; m.rotation.z = (a > 1.6 && a < 4.7 ? -1 : 1) * 0; g.add(m); const l = new THREE.Mesh(UNIT, mat(0x1d2530)); l.scale.set(1, 13, 1); l.position.set(Math.cos(a) * r * 0.5, 13, Math.sin(a) * r * 0.5); g.add(l); }
    B(g, P, P, 8, 0, hz - P / 2, -1, 0x1d2530); const face = new THREE.Mesh(UNIT, new THREE.MeshBasicMaterial({ color: o.on ? 0xffffff : 0x9aa0a6 })); face.scale.set(P, P, 0.6); face.position.set(0, hz, 3.4); g.add(face);
    if (o.on) { const sp = new THREE.SpotLight(0xfff4e0, 3.2, 420, 1.0, 0.7, 0); sp.position.set(0, hz, 4); sp.target.position.set(0, hz - 30, 200); g.add(sp, sp.target); const glow = new THREE.PointLight(0xfff4e0, 0.5, 90, 0); glow.position.set(0, hz, 14); g.add(glow); }
    B(g, w, h, d, 0, 0, 0, 0xffffff, 0.0001);
  } else if (o.kind === 'zone') {
    const zc = o.type === 'shootzone' ? [0x6fa8ff, 0x1f55b5] : [0xffd54a, 0xb58900];
    B(g, w, 0.5, d, 0, 0.15, 0, zc[0], 0.4, zc[1]); for (let x = -w / 2 + 12; x < w / 2; x += 24) B(g, 1.5, 0.3, d, x, 0.7, 0, zc[1], 0.5);
  } else if (o.kind === 'site') {
    B(g, w, h - 18, 1.5, 0, 18, -d / 2 + 0.75, 0xb7773f, 1, true); B(g, 24, 40, d - 2, -w / 4, 26, 0, 0x8a939b, 1, true); B(g, 16, 22, d - 3, w / 5, 48, 0, 0x8a939b, 1, true); B(g, 22, 22, d, w / 4, 100, 0, 0x8a939b, 1, true);
  } else if (o.kind === 'pallet') { palletMesh(g, w, d, 0);
  } else { // loads / custom
    let z = 0; if (o.pallet) { const p = M.palletDims(o); palletMesh(g, p.w, p.d, 0); z = PALLET.h; }
    if (o.type === 'dronecart') {
      B(g, w, 1.5, d, 0, 8, 0, 0xd9bd8a, 1, 0x8a6d3b); for (const sx of [-1, 1]) for (const sy of [-1, 1]) { C(g, 8, 3, sx * (w / 2 - 6), 4, sy * (d / 2 - 7), 0x2c3138); B(g, 2, 2, 2, sx * (w / 2 - 6), 7, sy * (d / 2 - 7), 0x8a939b); }
      const u = Math.min(w, d), top = h - 9.5; for (const sx of [-1, 1]) { for (const sy of [-1, 1]) B(g, 1.6, top * 0.55, 1.6, sx * u * 0.2, 9.5, sy * u * 0.2, 0x1d2530); B(g, 1.6, 1.6, u * 0.44, sx * u * 0.2, 9.5, 0, 0x1d2530); }
      B(g, u * 0.36, top * 0.3, u * 0.4, 0, 9.5 + top * 0.22, 0, 0xf1f2ee, 1, 0x9aa5b0); B(g, u * 0.42, top * 0.2, u * 0.46, 0, 9.5 + top * 0.55, 0, 0xb9bfc5, 1, true); C(g, 6, top * 0.22, 0, 9.5 + top * 0.86, -u * 0.08, 0x8a939b, 'v');
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { B(g, 3, 3, u * 0.3, sx * u * 0.3, 9.5 + top * 0.6, sy * u * 0.14, 0x2c3138); C(g, 8, 5, sx * u * 0.3, 9.5 + top * 0.66, sy * u * 0.32, 0xd9dcdf, 'v'); B(g, 1, 0.6, u * 0.34, sx * u * 0.3 + sy * 1.5, 9.5 + top * 0.74, sy * u * 0.15, 0x1d2530); }
      B(g, w, h, d, 0, 0, 0, 0xffffff, 0.0001);
    } else if (o.type === 't100open') {
      const r = Math.min(w, d) / 2, bz = h * 0.42; B(g, w * 0.2, h * 0.5, d * 0.2, 0, bz - h * 0.3, 0, 0xf1f2ee, 1, 0x9aa5b0); B(g, w * 0.26, h * 0.22, d * 0.3, 0, bz + h * 0.2, 0, 0x3a4048, 1, true); B(g, w * 0.1, h * 0.14, d * 0.12, 0, bz + h * 0.2, -d * 0.2, 0xe2572b);
      for (const sy of [-1, 1]) { B(g, w * 0.5, 1.5, 1.5, 0, 0, sy * d * 0.14, 0x1d2530); for (const sx of [-1, 1]) B(g, 1.5, bz, 1.5, sx * w * 0.2, 0, sy * d * 0.14, 0x1d2530); }
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const x = sx * r * 0.7, y = sy * r * 0.7, len = Math.hypot(x, y), m = new THREE.Mesh(UNIT, mat(0x2c3138)); m.scale.set(len, 3, 3); m.position.set(x / 2, bz + h * 0.25, y / 2); m.rotation.y = -Math.atan2(y, x); g.add(m);
        C(g, 7, h * 0.25, x, bz + h * 0.32, y, 0x8a939b, 'v'); C(g, r * 0.58, 0.5, x, bz + h * 0.5, y, 0x1d2530, 'v').material = mat(0x1d2530, 0.35); }
      B(g, w, h, d, 0, 0, 0, 0xffffff, 0.0001);
    } else if (o.type === 'roadrunner') {
      for (const sy of [-1, 1]) B(g, w, 4, 4, 0, z, sy * (d / 2 - 2), 0x1d2530); for (const sx of [-1, 1]) { B(g, 4, 4, d, sx * (w / 2 - 2), z, 0, 0x1d2530); for (const sy of [-1, 1]) B(g, 3, h * 0.6, 3, sx * (w / 2 - 1.5), z, sy * (d / 2 - 1.5), 0x1d2530); }
      B(g, w * 0.55, h * 0.62, d * 0.8, -w * 0.18, z + 5, 0, 0xf1f2ee, 1, 0x9aa5b0); B(g, w * 0.22, h * 0.3, d * 0.5, w * 0.3, z + 5, -d * 0.15, 0xf1f2ee, 1, 0x9aa5b0); B(g, w, 3, d, 0, z + h * 0.6, 0, 0x1d2530, 0.85);
      for (const y of [-d * 0.2, d * 0.2]) C(g, h * 0.3, 6, w * 0.25, z + h * 0.8, y, 0x2456c8, 'y'); B(g, w, h, d, 0, z, 0, 0xffffff, 0.0001);
    } else {
      B(g, w, h, d, 0, z, 0, o.kind === 'custom' ? 0x9aa5b0 : o.type === 'bin' ? 0x3d7ec7 : o.battery ? 0x4a525b : 0xc9a46c, 1, true);
      if (COL[o.type]) { B(g, w + 0.4, Math.min(8, h * 0.25), d + 0.4, 0, z + h * 0.55, 0, COL[o.type]); }
      else if (o.battery) B(g, w + 0.3, 2, d + 0.3, 0, z + h * 0.6, 0, 0xe8821a);
      else if (o.kind === 'load' && o.type !== 'bin') B(g, 2.5, 0.3, d, 0, z + h, 0, 0xd9c7a3);
    }
  }
  return g;
}

let confIds = new Set(), lastM = null, groups = {};
function syncObj(o) { if (groups[o.id]) objRoot.remove(groups[o.id]); objRoot.add(groups[o.id] = buildObj(o)); }
function rebuildObjects() {
  objRoot.clear(); overRoot.clear(); labelRoot.clear(); groups = {};
  for (const o of S().objects) {
    objRoot.add(groups[o.id] = buildObj(o));
    const e = M.env(o), z = M.baseZ(o), a = M.aabb(o);
    if (view.labels && (!o.at || o.kind !== 'load' || !o.hand) && !(o.kind === 'load' && o.hand && e.h < 12)) {
      const short = o.name.replace('Double-pallet rack · ', 'Rack ').replace('DJI ', '').replace(' (boxed)', '').replace(' (position est.)', ' (est.)');
      label(labelRoot, short, o.x, z + (o.kind === 'rack' || o.kind === 'shelf' ? o.h : e.h) + 8, o.y, ['rack', 'truck', 'forklift'].includes(o.kind) ? 11 : 8, o.est ? '#8a5200' : '#17212b');
    }
    if (!o.at && confIds.has(o.id)) { flat(overRoot, a, 0xe53935, 0.38, 0.5); outline(overRoot, a, 0xb3261e, 0.8); }
    if (view.over && !o.at) {
      if (o.kind === 'rack') { const zn = M.accessZone(o); const c = { x0: Math.max(0, zn.x0), x1: Math.min(W, zn.x1), y0: Math.max(0, zn.y0), y1: Math.min(D, zn.y1) };
        flat(overRoot, c, zn.ok ? 0x4caf50 : 0xe53935, 0.13, 0.25); outline(overRoot, c, zn.ok ? 0x2e7d32 : 0xb3261e, 0.35);
        const mx = zn.n[0] ? (zn.n[0] > 0 ? a.x1 + zn.dist / 2 : a.x0 - zn.dist / 2) : o.x, my = zn.n[1] ? (zn.n[1] > 0 ? a.y1 + zn.dist / 2 : a.y0 - zn.dist / 2) : o.y;
        if (view.labels) label(overRoot, `aisle ${ftin(zn.dist)}`, mx, 3, my, 7.5, zn.ok ? '#1b6b2c' : '#b3261e'); }
      if (o.kind === 'truck' && o.mirrors > o.w) { const bp = M.backInPath(o), c = { x0: Math.max(0, bp.mirror.x0), x1: Math.min(W, bp.mirror.x1), y0: Math.max(0, bp.mirror.y0), y1: Math.min(D, bp.mirror.y1) }; flat(overRoot, c, 0x9aa5b0, 0.16, 0.22); outline(overRoot, c, 0x5b6876, 0.3); outline(overRoot, M.mirrorRect(o), 0x2c3138, 0.9); }
      if (o.kind === 'site' && o.keepClear) { const k = M.keepZone(o); flat(overRoot, k, 0x8fb7ff, 0.45); outline(overRoot, k, 0x2d62c9); }
      if (o.pallet) { const oh = M.overhang(o); if (oh.w > 0 || oh.d > 0) outline(overRoot, a, 0xe39a1c, 0.7); }
    }
  }
  overRoot.visible = labelRoot.visible = !sim.mode;
  const s = sel && M.byId(sel); if (s) { const e = M.env(s), g = new THREE.Group(); g.position.set(s.x, M.baseZ(s), s.y); g.rotation.y = -s.rot * Math.PI / 180;
    const h = Math.max(e.h, s.kind === 'forklift' ? s.forkZ + 4 : 0); const b = new THREE.LineSegments(EDGE, new THREE.LineBasicMaterial({ color: 0xff8a00, depthTest: false })); b.scale.set(e.w + 2, h + 2, e.d + 2); b.position.y = h / 2; b.renderOrder = 9; g.add(b); overRoot.add(g);
    if (s.at) return;
    const gp = M.gaps(s), a = M.aabb(s), seg = (x0, y0, x1, y1, dd) => { if (dd.dist < 0.5) return; overRoot.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, 1, y0), new THREE.Vector3(x1, 1, y1)]), new THREE.LineBasicMaterial({ color: 0xff8a00, depthTest: false }))); label(overRoot, fmt(dd.dist) + '″', (x0 + x1) / 2, 4, (y0 + y1) / 2, 6.5, '#7a3d00', 'rgba(255,240,215,.92)'); };
    seg(a.x0, s.y, a.x0 - gp.left.dist, s.y, gp.left); seg(a.x1, s.y, a.x1 + gp.right.dist, s.y, gp.right); seg(s.x, a.y0, s.x, a.y0 - gp.rear.dist, gp.rear); seg(s.x, a.y1, s.x, a.y1 + gp.front.dist, gp.front);
  }
}

// ---------- refresh ----------
function refresh(light) {
  M.resolve(); lastM = M.metrics(); confIds = new Set(lastM.conflicts.filter(c => c.sev === 'err').flatMap(c => c.ids));
  if (sel && !M.byId(sel)) sel = null;
  if (!light) buildShell(); rebuildObjects(); draw();
  if (!light) { renderPanel(); LS.set('landrone.autosave2', M.S); }
  renderStatus(); $('#bundo').disabled = !undo.length; $('#bredo').disabled = !redo.length;
}
function renderStatus() {
  const m = lastM, f = v => Math.round(v).toLocaleString();
  $('#status').innerHTML = `<span><b>${esc(S().name)}</b></span><span>Floor area <b>${f(m.floor)} sq ft</b> (measured)</span><span>Equipment footprint <b>${f(m.equip)}</b> · vehicles <b>${f(m.vehicles)}</b> · floor loads <b>${f(m.loads)}</b> sq ft</span>
  <span>Repair area <b>${f(m.repair)}</b> · shooting area <b>${f(m.shoot)} sq ft</b></span><span>Rack pallet positions <b>${m.occ}/${m.pos}</b> used <span class="muted">(theoretical)</span> · floor bays for carts <b>${m.inBays}/${m.bays}</b></span><span>Narrowest rack aisle <b>${m.minAisle === null ? '—' : ftin(m.minAisle)}</b></span>
  <span>Major items placed <b>${m.placed}/${m.tgt}</b>, stored on racks <b>${m.stored}</b></span><span class="${m.errs ? 'err' : 'ok'}"><b>${m.errs}</b> conflicts</span><span class="${m.warns ? 'warn' : 'ok'}"><b>${m.warns}</b> warnings</span><span class="muted">Planning aid only — not an engineering or safety certification</span>`;
}

// ---------- catalogue ----------
function renderCatalog() {
  const cats = {}; for (const [k, c] of Object.entries(CAT)) (cats[c.cat] || (cats[c.cat] = [])).push([k, c]);
  $('#left').innerHTML = Object.entries(cats).map(([n, items]) => `<h3>${n}</h3>` + items.map(([k, c]) => `<button class="cat" data-add="${k}" title="${esc(c.note || '')}">${esc(c.name)}<small>${fmt(c.w)} × ${fmt(c.d)} × ${fmt(c.h)}″${c.weight ? ' · ' + c.weight + ' lb' : ''}${c.est ? ' <span class="e">· est.</span>' : ''}</small></button>`).join('')).join('') + '<p class="muted" style="margin:10px">Click to add. New items land in the nearest free floor spot to the view centre. W × D × H in inches.</p>';
}
function addItem(type) {
  act(() => { const o = M.make(type); const t = sim.mode ? { x: sim.px - Math.sin(sim.yaw) * 80, z: sim.py - Math.cos(sim.yaw) * 80 } : cam() === pcam ? pctl.target : octl.target; S().objects.push(o); const ok = M.freeSpot(o, Math.min(W, Math.max(0, t.x)), Math.min(D, Math.max(0, t.z))); if (!sim.mode) { sel = o.id; tab = 'sel'; } else say('Added ' + o.name + ' — click the view to keep walking'); if (!ok) toast('No free floor spot found — placed overlapping, move it manually.', true); });
}
$('#left').addEventListener('click', e => { const b = e.target.closest('[data-add]'); if (b) addItem(b.dataset.add); });

// ---------- right panel ----------
const TABS = [['sel', 'Selection'], ['fork', 'Forklift'], ['inv', 'Inventory'], ['chk', 'Checks'], ['lay', 'Layouts'], ['notes', 'Notes']];
const fld = (l, k, v, extra = '') => `<label class="f">${l}<input type="number" step="any" data-k="${k}" value="${v}" ${extra}></label>`;
const tagOf = o => o.est ? '<span class="tag e">estimated</span>' : '';
function levelOptions(p) { return (p.kind === 'rack' ? M.rackLevels(p) : p.levels).map((z, i) => `<option value="${i}">L${i} · ${fmt(z)}″${p.kind === 'rack' && i === 0 ? ' (floor)' : ''}</option>`).join(''); }
function renderPanel() {
  const nErr = lastM.errs + lastM.warns;
  $('#tabs').innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}${k === 'chk' && nErr ? `<span class="n">${nErr}</span>` : ''}</button>`).join('');
  const P = $('#panel'), keep = P.scrollTop; P.innerHTML = ({ sel: pSel, fork: pFork, inv: pInv, chk: pChk, lay: pLay, notes: pNotes })[tab](); P.scrollTop = keep;
}
function pSel() {
  const o = sel && M.byId(sel); if (!o) return '<p class="muted">Nothing selected. Click an object in the view, or add one from the catalogue on the left.</p>' + settingsHtml();
  const c = CAT[o.type] || {}, e = M.env(o), a = M.aabb(o), par = o.at && M.byId(o.at.id); let h = `<h4>${esc(c.cat || 'Object')} ${tagOf(o)}</h4><label class="f">Name<input data-k="name" type="text" value="${esc(o.name)}"></label>`;
  if (c.note) h += `<div class="note">${esc(c.note)}</div>`;
  if (par) h += `<div class="note">${o.at.fork ? 'Carried on' : o.at.bed ? 'Loaded on the bed of' : 'Stored on'} <b>${esc(par.name)}</b>${o.at.fork || o.at.bed ? '' : `, level ${o.at.level}${o.at.slot !== undefined ? ', position ' + (o.at.slot + 1) : ''}`} at ${fmt(M.baseZ(o))}″. <button data-act="detach">Take down to floor</button></div>`;
  else h += `<div class="row">${fld('Left edge X ″', 'x0', fmt(a.x0), 'step="6"')}${fld('Rear edge Y ″', 'y0', fmt(a.y0), 'step="6"')}<label class="f">Rotation<select data-k="rot">${[0, 90, 180, 270].map(r => `<option ${o.rot === r ? 'selected' : ''}>${r}</option>`).join('')}</select></label></div>`;
  h += `<div class="row">${fld('Width ″', 'w', o.w)}${fld(o.kind === 'forklift' ? 'Length ″' : 'Depth ″', 'd', o.d)}${fld('Height ″', 'h', o.h)}</div>`;
  if (o.kind === 'load' || o.kind === 'pallet') h += `<div class="row">${fld('Weight lb', 'weight', o.weight ?? '')}</div>`;
  h += `<div class="row"><button data-act="rot">⟳ Rotate 90° (R)</button><button data-act="dup">Duplicate</button><button data-act="del">Remove</button></div>`;
  h += `<h4>Measurements</h4><table><tr><td>Occupied envelope</td><td>${fmt(e.w)} × ${fmt(e.d)} × ${fmt(e.h)}″</td></tr><tr><td>Floor footprint</td><td>${(M.foot(o)[0] * M.foot(o)[1] / 144).toFixed(1)} sq ft</td></tr><tr><td>Centre</td><td>X ${fmt(o.x)}, Y ${fmt(o.y)}</td></tr>`;
  if (!o.at) { const g = M.gaps(o); h += ['left', 'right', 'rear', 'front'].map(k => `<tr><td>Clear to ${k}</td><td>${fmt(g[k].dist)}″ (${ftin(g[k].dist)}) → ${esc(g[k].what)}</td></tr>`).join(''); }
  h += '</table>';
  if (o.kind === 'load') {
    h += `<h4>Handling</h4><label><input type="checkbox" data-k="pallet" ${o.pallet ? 'checked' : ''}> On a 40 × 42 pallet (adds ${PALLET.h}″, assumed)</label>`;
    if (o.pallet) { const oh = M.overhang(o); h += `<div class="${oh.w || oh.d ? 'warn' : 'ok'}">Overhang per side: ${fmt(oh.w)}″ (width) / ${fmt(oh.d)}″ (depth)${oh.w || oh.d ? ' — cargo is larger than the pallet; support unverified' : ''}</div>`; }
    h += `<div class="muted">${M.isLiftable(o) ? 'Forklift can lift this' + (o.forkPockets && !o.pallet ? ' (fork pockets assumed)' : '') + '.' : 'Not forklift-liftable until palletised.'}</div>`;
    if (!o.at && !o.cart) { const rs = S().objects.filter(p => p.kind === 'rack' && !p.at);
      h += `<h4>Put on a pallet rack</h4>` + (rs.length ? `<div class="row"><select id="rp">${rs.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select><select id="rl"></select><select id="rs"></select></div><div class="row"><button data-act="rackput">Place on this rack position</button></div><div class="muted">Puts it straight there without driving the forklift. Top level is the last one in the list. Something too wide for one position is placed across two. It checks size only, not weight rating or whether the forklift can really reach.</div>` : '<div class="muted">No pallet racks in the layout.</div>'); }
    if (M.isHand(o) && !o.at) { const ps = S().objects.filter(p => p.kind === 'shelf' || p.kind === 'bench');
      h += ps.length ? `<div class="row"><select id="hp">${ps.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select><select id="hl"></select><button data-act="hand">Place by hand</button></div>` : '<div class="muted">Add a hand shelf or workbench to place this by hand.</div>'; }
  }
  if (o.kind === 'rack') {
    const L = M.rackLevels(o), A = M.rackAisle(o);
    h += `<h4>Rack bays & beam levels <span class="tag e">provisional</span></h4><div class="row">${fld('Upright width ″', 'upright', o.upright)}${fld('Positions per level', 'slots', o.slots, 'min="1" max="4" step="1"')}</div>
    <div class="muted">Clear beam ${fmt(M.rackClear(o))}″ → ${fmt(M.rackClear(o) / o.slots)}″ per position (needs load + ${S().settings.sideClr}″). Clear aisle: ${A.sides.map(s => `${fmt(s.dist)}″ to ${esc(s.what)}`).join(' / ')}.</div>
    <label><input type="checkbox" data-k="floorClear" ${o.floorClear ? 'checked' : ''}> Keep the floor level clear for rolling drone carts</label>
    <table><tr><th>Level</th><th>Beam top ″</th><th>Clear ht</th><th>Loads</th></tr>` + L.map((z, li) => { const ls = []; for (let si = 0; si < o.slots; si++) { const l = M.slotLoad(o, li, si); if (l && l.at.slot !== si) continue; if (l) { const f = M.slotFit(o, li, l), sp = l.at.span || 1; ls.push(`<span class="${f.lvl === 'no' ? 'err' : f.lvl === 'warn' ? 'warn' : 'ok'}" title="${esc(f.msgs.join('; '))}">P${si + 1}${sp > 1 ? '–' + (si + sp) : ''}: ${esc(l.name)}</span>`); } else ls.push(`<span class="muted">P${si + 1}: empty</span>`); }
      const wt = M.children(o).filter(c => c.at.level === li).reduce((s, c) => s + (c.weight || 0), 0), ch = M.clearHeight(o, li);
      return `<tr><td>L${li}</td><td>${li === 0 ? (o.floorClear ? 'floor · carts only' : 'floor') : `<input type="number" step="1" data-k="beam:${li - 1}" value="${z}"> <button data-act="delbeam:${li - 1}" title="Remove level">×</button>`}</td><td>${ch === Infinity ? 'open' : fmt(ch) + '″'}</td><td>${ls.join('<br>')}${wt ? `<br><span class="muted">${wt} lb (beam rating not supplied)</span>` : ''}</td></tr>`; }).join('') + `</table><div class="row"><button data-act="addbeam">+ Add beam level</button></div>`;
    const types = ['t100', 't70p', 't50', 't25p', 'roadrunner'];
    h += `<h4>What fits where (palletised, one per position)</h4><table><tr><th></th>${L.map((z, i) => `<th>L${i}</th>`).join('')}</tr>` + types.map(t => { const probe = { ...M.make(t), rot: o.rot }; S().seq--; return `<tr><td>${CAT[t].name}</td>` + L.map((z, li) => { let sp = 1, f = M.slotFit(o, li, probe, 1); while (f.lvl === 'no' && /too wide/.test(f.msgs[0]) && sp < o.slots) f = M.slotFit(o, li, probe, ++sp); return `<td class="${f.lvl === 'no' ? 'err' : f.lvl === 'warn' ? 'warn' : 'ok'}" title="${esc(f.msgs.join('; '))}">${f.lvl === 'no' ? '✕' : f.lvl === 'warn' ? '△' : '✓'}${f.lvl !== 'no' && sp > 1 ? ' ×' + sp : ''}</td>`; }).join('') + '</tr>'; }).join('') + '</table><div class="muted">✓ fits by dimensions · △ fits with caveats (hover) · ✕ does not fit · ×2 means it takes two positions side by side. Width-wise orientation; rotate the load to test the other way. A dimensional fit is not a load-rating or safety approval.</div>';
  }
  if (o.kind === 'shelf' || o.kind === 'bench') {
    h += `<h4>${o.kind === 'bench' ? 'Work surface' : 'Shelf levels (hand-load only)'}</h4><table><tr><th>Level</th><th>Height ″</th><th>Items</th></tr>` + o.levels.map((z, li) => { const it = M.children(o).filter(c => c.at.level === li); return `<tr><td>L${li}</td><td><input type="number" data-k="lvl:${li}" value="${z}"></td><td>${it.length ? it.map(i => esc(i.name)).join(', ') : '<span class="muted">empty</span>'}</td></tr>`; }).join('') + '</table>';
    if (o.kind === 'shelf') h += '<div class="note">Hand-loaded shelving. Never load with the forklift regardless of the advertised shelf rating.</div>';
  }
  if (o.kind === 'forklift') h += `<h4>Forklift</h4><div class="row">${fld('Fork length ″ (assumed)', 'forkLen', o.forkLen)}${fld('Max lift ″', 'maxLift', o.maxLift)}</div><label><input type="checkbox" data-k="forksIncluded" ${o.forksIncluded ? 'checked' : ''}> Measured length already includes the forks <span class="tag e">unconfirmed</span></label><div class="muted">Overall modelled length: ${fmt(M.forkLength(o))}″. Use the Forklift tab to drive, lift and place.</div>`;
  if (o.kind === 'truck') { const mr = M.mirrorRect(o), onb = M.children(o); h += `<h4>Truck</h4><div class="row">${fld('Width across open mirrors ″', 'mirrors', o.mirrors ?? o.w)}${fld('Bed floor height ″', 'bedZ', o.bedZ ?? 34)}</div><div class="row">${fld('Load sticks out past tailgate ″', 'bedOver', o.bedOver || 0)}<label class="f">Load direction<select data-k="loadAcross"><option value="0" ${o.loadAcross ? '' : 'selected'}>Long side along the truck</option><option value="1" ${o.loadAcross ? 'selected' : ''}>Long side across the truck</option></select></label></div><div class="muted">Mirror tips are ${fmt(mr.x0)}″ from the left wall and ${fmt(W - mr.x1)}″ from the right wall. The grey strip on the floor is the path it backs in along with mirrors out.</div><div class="note">${onb.length ? 'On the bed: <b>' + onb.map(c => esc(c.name)).join(', ') + '</b> — top at ' + fmt(Math.max(...onb.map(c => M.baseZ(c) + M.env(c).h))) + '″, ' + (() => { const a = M.aabb(onb[0]), b = M.aabb(o); return fmt(Math.max(0, b.x0 - a.x0, a.x1 - b.x1)) + '″ past each side of the body'; })() + '. Select it to take it down.' : 'Nothing on the bed.'} <button data-act="loadrr">Put a Road Runner on the bed</button></div>`; }
  if (o.kind === 'light') h += `<h4>Light</h4><label><input type="checkbox" data-k="on" ${o.on ? 'checked' : ''}> Switched on</label><div class="muted">It lights whatever the white face points at; rotate the stand to aim it. Untick “Room lights” in the top bar to see the effect clearly.</div>`;
  if (o.kind === 'site') h += `<h4>Keep-clear</h4><div class="row">${fld('Clear depth in front ″', 'keepClear', o.keepClear || 0)}</div>`;
  return h;
}
function settingsHtml() { const st = S().settings; return `<h4>Under-stair nook (estimated — edit to match)</h4><div class="row">${fld('Nook length along the wall ″', 'set:nookLen', st.nookLen)}${fld('Nook height at the bathroom end ″', 'set:nookH', st.nookH)}</div><div class="muted">The nook starts at the bathroom wall and its ceiling slopes down to the floor; the rest of the wall to the entry is solid.</div><h4>Planning assumptions (editable)</h4><div class="row">${fld('Required stacking aisle ″', 'set:reqAisle', st.reqAisle ?? '', `placeholder="unknown → ${M.naiveAisle()}"`)}${fld('Side clearance per position ″', 'set:sideClr', st.sideClr)}</div><div class="row">${fld('Lift-off clearance ″', 'set:liftClr', st.liftClr)}${fld('Max depth overhang ″/side', 'set:maxOverhang', st.maxOverhang)}</div><div class="muted">Until the forklift’s right-angle stacking aisle is supplied, aisles are compared against a naive lower bound (truck body + 48″ load + 12″ = ${M.naiveAisle()}″). That is not a manufacturer figure.</div>`; }
function pFork() {
  const fs = S().objects.filter(o => o.kind === 'forklift'); if (!fs.length) return '<p class="muted">No forklift in the layout. Add one from Vehicles.</p>';
  let f = fs.find(o => o.id === sel) || fs.find(o => o.id === pFork.id) || fs[0]; pFork.id = f.id; const c = M.forkLoad(f), racks = S().objects.filter(o => o.kind === 'rack' && !o.at);
  let h = `<h4>${esc(f.name)}</h4>` + (fs.length > 1 ? `<select id="fsel">${fs.map(o => `<option value="${o.id}" ${o === f ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select>` : '');
  h += `<div class="note"><b>${c ? 'CARRYING: ' + esc(c.name) : 'Forks empty'}</b>${c ? ` — ${c.weight || '?'} lb, envelope ${fmt(M.env(c).w)} × ${fmt(M.env(c).d)} × ${fmt(M.env(c).h)}″. Rated capacity at this height: unknown.` : ''}</div>
  <div class="pad"><button data-fk="tl">⟲ Turn left</button><button data-fk="fwd">▲ Forward 6″</button><button data-fk="tr">⟳ Turn right</button><button data-fk="sl">◀ Sidestep</button><button data-fk="rev">▼ Reverse 6″</button><button data-fk="sr">Sidestep ▶</button></div>
  <div class="muted">Keys with forklift selected: arrows move 6″, <kbd>R</kbd> turns, <kbd>[</kbd>/<kbd>]</kbd> forks down/up, <kbd>P</kbd> pick up, <kbd>O</kbd> set down. Driving is blocked by walls, equipment, loads and rack beams. Turning is a 90° pivot and sidestep is a planning simplification — real turning geometry needs the manufacturer’s specs.</div>
  <h4>Fork height: <span id="fzv">${fmt(f.forkZ)}</span>″ <span class="muted">(max ${f.maxLift}″)</span></h4><input type="range" id="fz" min="0" max="${f.maxLift}" step="1" value="${f.forkZ}">
  <div class="row"><button data-fk="z0">Floor</button><button data-fk="z-">−6″</button><button data-fk="z+">+6″</button></div>
  <div class="row"><button data-fk="pick" ${c ? 'disabled' : ''}>Pick up load at forks</button><button data-fk="drop" ${c ? '' : 'disabled'}>Set down / place here</button></div>`;
  h += `<h4>Align to a rack bay (shortcut)</h4>` + (racks.length ? `<div class="row"><select id="ar">${racks.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select><select id="al"></select><select id="as"></select></div><div class="row"><button data-fk="align">Align forklift to this position</button></div><div class="muted">Teleports the forklift square to the bay from its more open side and sets the fork height. It does <b>not</b> check that a real route or turn exists.</div>` : '<div class="muted">No pallet racks in the layout.</div>');
  h += `<h4>Liftable loads on the floor</h4>` + (S().objects.filter(o => M.isLiftable(o) && !o.at).map(o => `<div class="chk info" data-sel="${o.id}">${esc(o.name)} — ${fmt(M.env(o).w)} × ${fmt(M.env(o).d)} × ${fmt(M.env(o).h)}″</div>`).join('') || '<div class="muted">None. Add drones / Road Runners from the catalogue or the Inventory tab.</div>');
  return h;
}
function pInv() {
  const m = lastM, keys = [...new Set([...Object.keys(S().targets), ...Object.keys(m.inv)])];
  let h = `<h4>Inventory to place</h4><div class="note">Target counts are editable. The default 5/5/5/5 drone mix is a placeholder — the real model mix was not specified (≈20 drones + 3 Road Runner V1).</div><table><tr><th>Item</th><th>Target</th><th>In scene</th><th>Stored</th><th>Unplaced</th><th></th></tr>`;
  for (const k of keys) { const t = S().targets[k] ?? 0, i = m.inv[k] || { scene: 0, stored: 0 }, rem = t - i.scene; h += `<tr><td>${esc(CAT[k]?.name || k)}</td><td><input type="number" min="0" step="1" data-k="tgt:${k}" value="${t}"></td><td>${i.scene}</td><td>${i.stored}</td><td class="${rem > 0 ? 'warn' : 'ok'}">${Math.max(0, rem)}</td><td><button data-add="${k}">+1</button></td></tr>`; }
  h += `</table><div class="row"><button data-act="addall">Add all unplaced to the floor</button></div><div class="muted">“Stored” = on a rack or shelf. “In scene” includes items on the floor or forks. Items are added palletised where that is the catalogue default.</div>`;
  h += `<h4>Space summary</h4><table><tr><td>Interior floor area</td><td>${m.floor.toFixed(0)} sq ft <span class="tag m">measured</span></td></tr><tr><td>Rear storage zone</td><td>${(W * REAR / 144).toFixed(1)} sq ft</td></tr><tr><td>Racks & shelving footprint</td><td>${m.equip.toFixed(0)} sq ft</td></tr><tr><td>Marked repair area</td><td>${m.repair.toFixed(0)} sq ft</td></tr><tr><td>Marked shooting area</td><td>${m.shoot.toFixed(0)} sq ft</td></tr><tr><td>Vehicles footprint</td><td>${m.vehicles.toFixed(0)} sq ft</td></tr><tr><td>Loads standing on floor</td><td>${m.loads.toFixed(0)} sq ft</td></tr><tr><td>Rack pallet positions (beam levels × positions)</td><td>${m.pos} theoretical, ${m.occ} occupied</td></tr><tr><td>Rack floor bays kept clear for carts</td><td>${m.bays}, ${m.inBays} in use</td></tr><tr><td>Narrowest clear rack aisle</td><td>${m.minAisle === null ? '—' : fmt(m.minAisle) + '″ (' + ftin(m.minAisle) + ')'}</td></tr></table>
  <div class="muted">Floor area, load footprint and clear aisle width are different things: a rack position existing does not mean a given crate fits it, and a footprint fitting does not mean the forklift can reach it.</div>`;
  h += `<h4>Rack occupancy</h4>` + (S().objects.filter(o => o.kind === 'rack').map(r => `<div class="chk info" data-sel="${r.id}">${esc(r.name)}: ${M.children(r).length}/${M.rackLevels(r).length * r.slots} positions</div>`).join('') || '<div class="muted">No racks.</div>');
  return h;
}
function pChk() {
  const c = lastM.conflicts, ord = { err: 0, warn: 1, info: 2 };
  return `<h4>Conflicts & warnings</h4>` + ([...c].sort((a, b) => ord[a.sev] - ord[b.sev]).map(x => `<div class="chk ${x.sev}" data-sel="${x.ids[0] || ''}">${esc(x.msg)}</div>`).join('') || '<div class="ok">No geometric conflicts detected.</div>') +
    `<div class="note">These are simple box-geometry checks. Passing them does <b>not</b> mean a layout is operationally safe: swept turning paths, rack ratings and anchoring, forklift capacity at height, sprinklers, egress and pedestrian routes are not modelled.</div>` + settingsHtml();
}
function pLay() {
  const saved = LS.get('landrone.layouts') || {};
  return `<h4>Current layout</h4><label class="f">Name<input type="text" data-k="layname" value="${esc(S().name)}"></label><div class="row"><button data-act="save">Save to this browser</button><button data-act="export">Export JSON file</button><button data-act="import">Import…</button></div>
  <div class="muted">Work is auto-saved in this browser as you go. Export a JSON file to back up or move between browsers/computers.</div>
  <h4>Saved layouts</h4>` + (Object.keys(saved).map(n => `<div class="row"><b style="flex:1">${esc(n)}</b><button data-load="${esc(n)}">Load</button><button data-dellay="${esc(n)}">×</button></div>`).join('') || '<div class="muted">None saved yet.</div>') +
    `<div class="row"><button data-act="compare">Compare saved layouts & presets</button></div>
  <h4>Start from a planning alternative</h4>${[['A', 'A · Rear racks + separate repair bay'], ['B', 'B · Deep Road Runner bay + rack + repair bay'], ['C', 'C · Maximum racks, repair bay shares the aisle'], ['E', 'Empty shell (truck, forklift, panel only)']].map(([k, n]) => `<button class="cat" data-preset="${k}">${n}</button>`).join('')}
  <div class="muted">Presets are starting points to compare, not recommendations. Loading one replaces the current layout (undo restores it).</div>`;
}
function pNotes() {
  return `<h4>Measured (from you)</h4><ul><li>Interior 21′ 6″ × 60′ 0″ (258 × 720″), 1,290 sq ft</li><li>Rear wall → bathroom rear wall 25′ 10″ (310″); bathroom → front wall 26′ 2″</li><li>Entry partition is in line with the shop-facing bathroom wall (X = 174″) — confirmed on floor plan A-01</li><li>Bathroom 7′ wide × 8′ deep; 14′ 6″ clear beside it</li><li>Forklift 132 × 36″, max fork height 170″</li></ul>
  <h4>Estimated / placeholder — shown in amber</h4><ul><li>Stair wall between the bathroom and the entry: flat wall 3½ ft out from the side wall, with an open nook under the stair at the bathroom end (about 9 ft long, about 7 ft high at the bathroom, ceiling sloping to the floor) and solid wall from there to the entry. Layout from your video; every size is an estimate you can edit under “Under-stair nook”.</li><li>Entry depth (Y 606–720) and its door, overhead-door opening (drawn 12 ft wide), mezzanine edge and 144″ underside — all from floor plan A-01’s dashed “still to measure” items</li><li>Bathroom height, door width and offset along the wall</li><li>Electrical panel board: seen in your video on the rear-zone wall; its wall, position and size are guessed. Drag it to where it really is.</li><li>Ceiling about 30 ft (360″) — your approximate figure; shown with “Full walls”. Lights, sprinklers and door tracks below it are not modelled</li><li>Drones on rolling carts: about 4 × 4 × 4 ft each (your estimate from the photo)</li><li>GMC Sierra: 81″ body, 96″ across the open mirrors, 240″ long, 78″ high, 34″ bed floor — typical figures from memory, not measured. Modelled backed in tail-first with mirrors out and a Road Runner on the bed, sitting crosswise and sticking out about 6″ past each side (your figure).</li><li>Forklift: fork length 42″, whether 132″ includes forks, mast/guard height, capacity, turning radius</li><li>All pallet-rack footprints, 3″ uprights, 4″ beams, beam elevations; frames are drawn 10 ft (120″) tall at your request — confirm the frame heights Direct Warehouse actually stocks</li><li>T100 / T70P crate envelopes; Road Runner V1 depth, height, weight and fork pockets (its 93″ width comes from your “6″ past each side of the truck”)</li><li>Pallet height 5.5″; 4″ side and lift-off clearances; wire decking on beams</li></ul>
  <h4>Seen in the walkthrough videos (not measured)</h4><ul><li>Toyota LPG forklift (Masonlift dealer decal) — the data plate will give model, capacity and mast heights</li><li>Truck parks nose-to-door on the garage side; forklift beside it</li><li>Mezzanine edge roughly at the bathroom’s rear wall; rear zone is full height</li><li>Sprinkler pipe hanging into the under-stair nook (not modelled); sprinkler riser and fire extinguisher on the bathroom wall</li><li>Existing wire shelving, wooden rolling table, IBC tote and a Road Runner on the floor in the rear zone</li></ul>
  <h4>Still needed for a faithful model</h4><ol><li>Forklift model / data-plate photo; is 132″ with forks? fork length; lowered mast height</li><li>Truck year, cab, bed, length, width with mirrors, height</li><li>Garage door opening width, height, distance from left wall</li><li>Stair and entrance footprint; mezzanine underside height and where its edge is</li><li>Bathroom door width and distance from the rear corner</li><li>Electrical panel location and width; any other wall obstructions</li><li>Road Runner V1 length × width × height and how it is lifted</li><li>Actual T100 / T70P crate sizes; drone count per model</li><li>Rack quote from Direct Warehouse: frame depth/height, beam length, ratings</li></ol>
  <div class="note"><b>Planning only.</b> Before ordering or installing racking or operating the forklift in any layout, have a qualified rack installer/engineer and the forklift supplier verify rack sizes, load ratings and anchoring, the forklift’s stacking aisle and capacity at height, real crate and Road Runner dimensions/weights, and floor, ceiling, sprinkler, electrical and egress constraints. Battery storage needs its own fire/storage review. Costco shelf ratings do not authorise forklift loading.</div>`;
}

// ---------- panel events ----------
function fillHand() { const p = $('#hp') && M.byId($('#hp').value); if (p) $('#hl').innerHTML = levelOptions(p); }
function fillAlign() { const r = $('#ar') && M.byId($('#ar').value); if (!r) return; const pl = $('#al').value, ps = $('#as').value; $('#al').innerHTML = levelOptions(r); $('#as').innerHTML = Array.from({ length: r.slots }, (_, i) => `<option value="${i}">Position ${i + 1}</option>`).join(''); if (pl && pl < M.rackLevels(r).length) $('#al').value = pl; if (ps && ps < r.slots) $('#as').value = ps; }
function fillRackPut() { const r = $('#rp') && M.byId($('#rp').value); if (!r) return; const L = M.rackLevels(r); $('#rl').innerHTML = levelOptions(r); $('#rl').value = String(L.length - 1); $('#rs').innerHTML = Array.from({ length: r.slots }, (_, i) => `<option value="${i}">Position ${i + 1}</option>`).join(''); const free = Array.from({ length: r.slots }, (_, i) => i).find(i => !M.slotLoad(r, L.length - 1, i)); if (free !== undefined) $('#rs').value = String(free); }
const afterPanel = () => { fillHand(); fillAlign(); fillRackPut(); };
const _rp = renderPanel; // wrap to populate dependent selects
function renderPanelX() { _rp(); afterPanel(); }
$('#tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; renderPanelX(); } });
$('#panel').addEventListener('change', e => {
  const t = e.target, k = t.dataset.k; if (t.id === 'hp') return fillHand(); if (t.id === 'rp') return fillRackPut(); if (t.id === 'rl' || t.id === 'rs') return; if (t.id === 'ar') return fillAlign(); if (t.id === 'fsel') { pFork.id = t.value; sel = t.value; return refresh(); }
  if (!k) return; const v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? parseFloat(t.value) : t.value, o = sel && M.byId(sel);
  act(() => {
    if (k === 'layname') S().name = v || 'Untitled';
    else if (k.startsWith('set:')) { const kk = k.slice(4); S().settings[kk] = isFinite(v) && v >= 0 ? v : (kk === 'reqAisle' ? null : M.DEFAULT_SETTINGS[kk]); }
    else if (k.startsWith('tgt:')) S().targets[k.slice(4)] = Math.max(0, Math.round(v) || 0);
    else if (!o) return;
    else if (k === 'name') o.name = v;
    else if (k === 'x0' && isFinite(v)) { o.x += Math.round(v / 6) * 6 - M.aabb(o).x0; }
    else if (k === 'y0' && isFinite(v)) { o.y += Math.round(v / 6) * 6 - M.aabb(o).y0; }
    else if (k === 'rot') { o.rot = +v; M.snapObj(o); }
    else if (['w', 'd', 'h'].includes(k) && v > 0) { const a = M.aabb(o); o[k] = v; if (o.kind === 'shelf' && k === 'h') o.levels = M.shelfLevels(v, o.levels.length); if (o.kind === 'bench' && k === 'h') o.levels = [v]; if (!o.at) { const b = M.aabb(o); o.x += a.x0 - b.x0; o.y += a.y0 - b.y0; } }
    else if (k === 'weight') o.weight = isFinite(v) ? v : undefined;
    else if (k === 'pallet') { const a = M.aabb(o); if (o.at && !o.at.fork && !v) { toast('Take the load down before removing its pallet.', true); return; } o.pallet = v; if (!o.at) { const b = M.aabb(o); o.x += a.x0 - b.x0; o.y += a.y0 - b.y0; } }
    else if (k === 'forksIncluded') o.forksIncluded = v;
    else if (k === 'on') o.on = v;
    else if (k === 'floorClear') o.floorClear = v;
    else if (k === 'loadAcross') o.loadAcross = v === '1';
    else if (k === 'bedOver' && isFinite(v)) o.bedOver = v;
    else if (['upright', 'forkLen', 'maxLift', 'keepClear', 'mirrors', 'bedZ'].includes(k) && v >= 0 && k !== 'bedOver') { o[k] = v; if (k === 'maxLift') o.forkZ = Math.min(o.forkZ, v); }
    else if (k === 'slots') { o.slots = Math.max(1, Math.min(4, Math.round(v) || 1)); const out = M.children(o).filter(c => c.at.slot + (c.at.span || 1) - 1 >= o.slots); for (const c of out) M.detach(c); if (out.length) toast(`${out.length} item(s) no longer had a position on ${o.name} and were moved to the floor: ${out.map(c => c.name).join(', ')}.`, true); }
    else if (k.startsWith('beam:') && v > 0) { const s = [...o.beams].sort((a, b) => a - b); const moved = s[+k.slice(5)]; o.beams[o.beams.indexOf(moved)] = v; }
    else if (k.startsWith('lvl:') && v >= 0) o.levels[+k.slice(4)] = v;
  });
});
$('#panel').addEventListener('input', e => { if (e.target.id === 'fz') { const f = M.byId(pFork.id), b = M.tryPose(f, { forkZ: +e.target.value }); $('#fzv').textContent = fmt(f.forkZ); if (b) toast('Forks blocked by ' + b, true); refresh(true); } });
let fzBefore = null; $('#panel').addEventListener('pointerdown', e => { if (e.target.id === 'fz') fzBefore = snap(); });
$('#panel').addEventListener('change', e => { if (e.target.id === 'fz' && fzBefore) { commit(fzBefore); fzBefore = null; } });
$('#panel').addEventListener('click', e => {
  const t = e.target.closest('button,[data-sel]'); if (!t) return; const d = t.dataset, o = sel && M.byId(sel);
  if (d.sel !== undefined) { if (d.sel) { sel = d.sel; tab = tab === 'chk' || tab === 'inv' ? 'sel' : tab; refresh(); } return; }
  if (d.add) return addItem(d.add);
  if (d.fk) return forkCmd(d.fk);
  if (d.preset) return act(() => { M.setState(M.preset(d.preset)); sel = null; });
  if (d.load) { const s = (LS.get('landrone.layouts') || {})[d.load]; if (s) act(() => { M.setState(M.migrate(JSON.parse(JSON.stringify(s))).state); sel = null; }); return toast('Loaded “' + d.load + '”'); }
  if (d.dellay) { const s = LS.get('landrone.layouts') || {}; delete s[d.dellay]; LS.set('landrone.layouts', s); return renderPanelX(); }
  const a = d.act; if (!a) return;
  if (a === 'save') { const s = LS.get('landrone.layouts') || {}; s[S().name] = JSON.parse(snap()); LS.set('landrone.layouts', s); toast('Saved “' + S().name + '” in this browser'); return renderPanelX(); }
  if (a === 'export') return exportJson(); if (a === 'import') return $('#file').click(); if (a === 'compare') return compare();
  if (a === 'addall') return act(() => { let n = 0, fail = 0; for (const k of Object.keys(S().targets)) { const have = S().objects.filter(q => q.type === k).length; for (let i = have; i < S().targets[k]; i++) { const q = M.make(k); S().objects.push(q); if (!M.freeSpot(q, W / 2, 200)) fail++; n++; } } toast(n ? `Added ${n} item(s) to the floor` + (fail ? ` — ${fail} had no free spot and overlap` : '') : 'Nothing left to add', fail > 0); });
  if (!o) return;
  if (a === 'rot') rotateSel(); else if (a === 'dup') dupSel(); else if (a === 'del') delSel();
  else if (a === 'detach') act(() => M.detach(o));
  else if (a === 'rackput') { const r = M.byId($('#rp').value), b = snap(), res = M.rackPlace(o, r, +$('#rl').value, +$('#rs').value); if (res.err) toast(res.err, true); else { commit(b); toast(res.msg, / Note: /.test(res.msg)); } }
  else if (a === 'loadrr') { if (M.children(o).length) return toast('The bed already has a load on it.', true); act(() => { const free = S().objects.find(q => q.type === 'roadrunner' && !q.at) || (() => { const q = M.make('roadrunner'); S().objects.push(q); return q; })(); free.at = { id: o.id, bed: true }; }); }
  else if (a === 'hand') { const p = M.byId($('#hp').value), li = +$('#hl').value; const b = snap(), err = M.handPlace(o, p, li); if (err) toast(err, true); else { commit(b); toast(`Placed on ${p.name}, level ${li}`); } }
  else if (a === 'addbeam') act(() => { const top = Math.max(0, ...o.beams); o.beams.push(Math.min(o.h - 6, top + 54)); });
  else if (a.startsWith('delbeam:')) act(() => { const s = [...o.beams].sort((x, y) => x - y); o.beams.splice(o.beams.indexOf(s[+a.slice(8)]), 1); });
});
function rotateSel() { const o = sel && M.byId(sel); if (!o || o.at) return; if (o.kind === 'forklift') return forkCmd('tr'); act(() => { o.rot = (o.rot + 90) % 360; M.snapObj(o); }); }
function dupSel() { const o = sel && M.byId(sel); if (!o) return; act(() => { const c = JSON.parse(JSON.stringify(o)); c.id = 'o' + (S().seq++); delete c.at; if (c.kind === 'forklift') c.forkZ = 0; S().objects.push(c); M.freeSpot(c, o.x, o.y); sel = c.id; }); }
function delSel() { const o = sel && M.byId(sel); if (!o) return; act(() => { for (const c of M.children(o)) { delete c.at; M.snapObj(c); } S().objects.splice(S().objects.indexOf(o), 1); sel = null; }); }
function forkCmd(c) {
  const f = M.byId(pFork.id) || S().objects.find(o => o.kind === 'forklift'); if (!f) return; pFork.id = f.id; const b = snap(); let blocked = null, msg = null, bad = false;
  const mv = (lx, ly) => { const v = M.dir(f, lx, ly); blocked = M.tryPose(f, { x: f.x + v[0], y: f.y + v[1] }); };
  if (c === 'fwd') mv(0, -6); else if (c === 'rev') mv(0, 6); else if (c === 'sl') mv(-6, 0); else if (c === 'sr') mv(6, 0);
  else if (c === 'tl' || c === 'tr') blocked = M.tryPose(f, { rot: (((c === 'tr' ? Math.floor(f.rot / 90 + 1e-6) + 1 : Math.ceil(f.rot / 90 - 1e-6) - 1) * 90) % 360 + 360) % 360 });
  else if (c === 'z+' || c === 'z-') blocked = M.tryPose(f, { forkZ: f.forkZ + (c === 'z+' ? 6 : -6) }); else if (c === 'z0') blocked = M.tryPose(f, { forkZ: 0 });
  else if (c === 'pick') { msg = M.pickup(f); bad = !!msg; if (!msg) msg = 'Picked up ' + M.forkLoad(f).name; }
  else if (c === 'drop') { const r = M.setDown(f); msg = r.err || r.msg; bad = !!r.err; }
  else if (c === 'align') { const r = M.byId($('#ar').value); if (!r) return; const n = M.alignTo(f, r, +$('#al').value, +$('#as').value); msg = n.length ? 'Aligned, but: ' + n.join('; ') : 'Aligned to bay (route not checked)'; bad = n.length > 0; sel = f.id; }
  else if (Array.isArray(c)) blocked = M.tryPose(f, { x: f.x + c[0], y: f.y + c[1] });
  if (blocked) return toast('Blocked by ' + blocked, true);
  if (msg) toast(msg, bad); if (snap() !== b) commit(b); else renderPanelX();
}

// ---------- pointer interaction ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function setRay(e) { const r = renderer.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam()); }
function pickAlong(maxDist, skipId) { // first object along the current ray; something stored in/on a rack or shelf wins over the unit holding it
  const ids = [], pts = []; for (const x of ray.intersectObjects(objRoot.children, true)) { if (!x.object.isMesh || x.distance > maxDist) continue; let p = x.object; while (p && !p.userData.id) p = p.parent; if (!p || p.userData.id === skipId || ids.includes(p.userData.id)) continue; ids.push(p.userData.id); pts.push(x.point.y); }
  if (!ids.length) return null; const first = M.byId(ids[0]); let k = 0;
  if (first && ['rack', 'shelf', 'bench', 'truck'].includes(first.kind)) { const j = ids.findIndex(id => { const o = M.byId(id); return o && o.at && o.at.id === first.id; }); if (j > 0) k = j; }
  return { id: ids[k], z: pts[k], parentZ: pts[0], parent: ids[0] };
}
function hit(e) { setRay(e); const r = pickAlong(1e9); return r ? r.id : null; }
function floorPt(e) { setRay(e); const v = new THREE.Vector3(); return ray.ray.intersectPlane(floorPlane, v) ? v : null; }
let drag = null;
renderer.domElement.addEventListener('pointerdown', e => {
  if (sim.mode) return simPointer(e);
  if (e.button !== 0 || e.shiftKey) return; const id = hit(e);
  if (id) { const o = M.byId(id), p = floorPt(e); sel = id; if (o.kind === 'forklift') pFork.id = id; let root = o; while (root.at && !root.at.hand && M.byId(root.at.id)) root = M.byId(root.at.id); // dragging something stored on a rack/shelf moves the whole unit
    drag = p ? { id: root.id, dx: root.x - p.x, dy: root.y - p.z, before: snap(), moved: false, sx: e.clientX, sy: e.clientY } : null; pctl.enabled = octl.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); refresh(); }
  else drag = { empty: true, sx: e.clientX, sy: e.clientY };
}, true);
renderer.domElement.addEventListener('pointermove', e => {
  if (!drag || drag.empty) return; if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 4) return;
  const o = M.byId(drag.id), p = floorPt(e); if (!o || !p) return; const ox = o.x, oy = o.y; o.x = p.x + drag.dx; o.y = p.z + drag.dy; M.snapObj(o);
  if (o.x !== ox || o.y !== oy) { drag.moved = true; sel = o.id; refresh(true); }
});
window.addEventListener('pointerup', e => {
  if (!drag) return; const d = drag; drag = null; pctl.enabled = octl.enabled = true;
  if (d.empty) { if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 4 && sel) { sel = null; refresh(); } return; }
  if (d.moved) { const o = M.byId(d.id), r = o && M.rollIn(o); if (r) toast(r.err || r.msg, !!r.err); commit(d.before); } else renderPanelX();
});
window.addEventListener('keydown', e => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (sim.mode) return simKey(e); const o = sel && M.byId(sel), k = e.key, meta = e.metaKey || e.ctrlKey;
  if (meta && k.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? doRedo() : doUndo(); }
  if (meta && k.toLowerCase() === 'y') { e.preventDefault(); return doRedo(); }
  if (meta && k.toLowerCase() === 'd') { e.preventDefault(); return dupSel(); }
  if (k === 'Escape') { sel = null; return refresh(); }
  if (!o) return;
  const arrows = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] };
  if (arrows[k]) { e.preventDefault(); if (o.at) return; if (o.kind === 'forklift') { pFork.id = o.id; return forkCmd(arrows[k]); } return act(() => { o.x += arrows[k][0]; o.y += arrows[k][1]; }); }
  if (k === 'r' || k === 'R') return rotateSel();
  if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); return delSel(); }
  if (o.kind === 'forklift') { pFork.id = o.id; if (k === ']') forkCmd('z+'); if (k === '[') forkCmd('z-'); if (k === 'p' || k === 'P') forkCmd('pick'); if (k === 'o' || k === 'O') forkCmd('drop'); }
});

// ---------- files, compare, help ----------
function exportJson() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(M.S, null, 1)], { type: 'application/json' })); a.download = S().name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') + '.landrone.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
function importText(txt) { const r = M.migrate(JSON.parse(txt)); act(() => { M.setState(r.state); sel = null; }); toast(r.notes.length ? r.notes.join(' ') : 'Layout imported', r.notes.length > 0); }
$('#file').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { importText(await f.text()); } catch (err) { toast('Import failed: ' + err.message, true); } e.target.value = ''; });
function modal(html) { $('#modalbody').innerHTML = html + '<p style="text-align:right"><button id="mclose">Close</button></p>'; $('#modal').style.display = 'flex'; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.id === 'mclose') $('#modal').style.display = 'none'; });
function compare() {
  const cur = M.S, rows = [['Current: ' + cur.name, cur]]; const saved = LS.get('landrone.layouts') || {}; for (const n in saved) rows.push(['Saved: ' + n, saved[n]]); for (const k of ['A', 'B', 'C']) { const p = M.preset(k); rows.push(['Preset ' + p.name, p]); }
  const out = rows.map(([n, s]) => { M.setState(JSON.parse(JSON.stringify(s))); const m = M.metrics(); return `<tr><td>${esc(n)}</td><td>${m.racks}</td><td>${m.pos}</td><td>${m.occ}</td><td>${m.shelves}</td><td>${m.minAisle === null ? '—' : ftin(m.minAisle)}</td><td>${m.equip.toFixed(0)}</td><td>${m.repair.toFixed(0)}</td><td>${m.placed}/${m.tgt}</td><td>${m.stored}</td><td class="${m.errs ? 'err' : 'ok'}">${m.errs}</td><td class="${m.warns ? 'warn' : 'ok'}">${m.warns}</td></tr>`; }).join(''); M.setState(cur);
  modal(`<h2>Layout comparison</h2><table><tr><th>Layout</th><th>Racks</th><th>Rack positions (theoretical)</th><th>Occupied</th><th>Hand shelves</th><th>Narrowest aisle</th><th>Equip. sq ft</th><th>Repair sq ft</th><th>Major items in scene</th><th>Stored</th><th>Conflicts</th><th>Warnings</th></tr>${out}</table><p class="muted">Theoretical positions = levels × positions per level; whether a T100 crate or a Road Runner actually fits each one is shown per rack under Selection. None of these numbers certify that a layout is safe to operate.</p>`);
}
function help() { modal(`<h2>How to use the planner</h2>
<p><b>View.</b> Drag empty space to orbit, right-drag or ⇧-drag to pan, scroll to zoom. <b>Plan</b> gives a top-down floor plan (rear wall at top); <b>Fit</b> resets the camera.</p>
<p><b>Edit.</b> Click a catalogue item to add it. Click to select; drag to move — everything snaps to the 6″ floor grid by its nearest edge. <kbd>R</kbd> rotates 90°, arrows nudge 6″, <kbd>⌘D</kbd> duplicates, <kbd>⌫</kbd> removes, <kbd>⌘Z</kbd> / <kbd>⇧⌘Z</kbd> undo/redo. Exact sizes, beam heights and positions are typed in the Selection tab and are never rounded.</p>
<p><b>Drone carts under racks.</b> Rack floor levels are kept clear for the drones on rolling carts. Drag a cart onto a rack in the editor, or roll it under one in walk mode and press <kbd>E</kbd>, and it parks in the nearest free floor bay. Untick the option on a rack to use its floor level for pallets.</p><p><b>Racks.</b> Select a rack to edit beam elevations, positions per level, and to see which drone crates fit each level. Green/red floor zones show the access aisle in front of each rack against the required stacking aisle.</p>
<p><b>Putting something on a rack.</b> Quickest way: click the item (a Road Runner, a crated drone), and in the Selection tab use <b>Put on a pallet rack</b> — pick the rack, the level (the last one is the top) and the position, then <b>Place</b>. Something too wide for one position, like a Road Runner, is placed across two positions, so both need to be empty on that level. Or do it the real way with the forklift, below.</p><p><b>Forklift.</b> Open the Forklift tab (or select the forklift and use the keys). Drive the forks under a palletised load, match the fork height, <b>Pick up</b>; drive to a bay, raise above the beam, drive in, <b>Set down</b>. “Align to a rack bay” jumps there for you. Un-palletised cartons and bins are placed by hand from their own Selection panel onto shelves or the workbench.</p>
<p><b>Inventory.</b> Set how many of each drone and Road Runner you need, add them, and watch what is still unplaced.</p>
<p><b>Walk / drive simulation.</b> Click <b>▶ Walk / drive</b> to stand in the room. WASD and the mouse move you around. Look at a carton or bin and press <kbd>E</kbd> to carry it; look at a shelf, the bench or the floor and press <kbd>E</kbd> again to put it down. Look at the forklift and press <kbd>E</kbd> to drive: W/S, A/D steer, <kbd>R</kbd>/<kbd>F</kbd> forks, <kbd>Space</kbd> picks up or sets down a pallet. <kbd>X</kbd> removes whatever you are looking at; <kbd>Q</kbd> frees the mouse so you can add shelving or drones from the left list — they appear in front of you. The forklift’s 80″ turning radius and speeds are assumptions, not Toyota’s figures.</p><p><b>Full screen.</b> Click <b>⛶ Full screen</b> in the top bar to hide the side panels and fill the screen with the view; click it again or press <kbd>Esc</kbd> to bring them back.</p><p><b>Layouts.</b> Auto-saved in this browser. Save named layouts, start from presets A/B/C, compare them side by side, and export/import JSON files.</p>
<p class="note">Amber = estimated or unmeasured. This is a planning aid only; it does not certify any layout as safe. See the Assumptions tab.</p>`); }

// ---------- toolbar ----------
function setPlan(p) { view.plan = p; $('#b3d').classList.toggle('on', !p); $('#bplan').classList.toggle('on', p); pctl.enabled = !p; octl.enabled = p; draw(); }
$('#bsim').onclick = () => sim.mode ? simStop() : simStart();
$('#b3d').onclick = () => { if (sim.mode) simStop(); setPlan(false); }; $('#bplan').onclick = () => { if (sim.mode) simStop(); setPlan(true); }; $('#bfit').onclick = () => { fit(); draw(); };
function setFull(on) { document.body.classList.toggle('full', on); $('#bfull').classList.toggle('on', on); $('#bfull').textContent = on ? '⛶ Exit full screen' : '⛶ Full screen'; size(); }
$('#bfull').onclick = () => { const on = !document.body.classList.contains('full'); setFull(on); try { if (on) document.documentElement.requestFullscreen?.()?.catch?.(() => { }); else if (document.fullscreenElement) document.exitFullscreen?.(); } catch { } };
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('full')) setFull(false); else size(); });
$('#bundo').onclick = doUndo; $('#bredo').onclick = doRedo; $('#bexport').onclick = exportJson; $('#bimport').onclick = () => $('#file').click(); $('#bhelp').onclick = help;
$('#troom').onchange = e => { view.room = e.target.checked; hemi.intensity = view.room ? 1.9 : 0.3; sun.intensity = view.room ? 1.6 : 0.12; scene.background = new THREE.Color(view.room ? 0xdfe5ea : 0x1a1f26); draw(); };
$('#tmezz').onchange = e => act(() => { S().settings.mezz = e.target.checked; });
$('#twalls').onchange = e => { view.walls = e.target.checked; refresh(); }; $('#tover').onchange = e => { view.over = e.target.checked; refresh(); }; $('#tlabels').onchange = e => { view.labels = e.target.checked; refresh(); };

// ---------- simulation: walk around, carry boxes, drive the forklift ----------
const EYE = 66, TURN_R = 80; // eye height; assumed forklift turning radius (in) — not a manufacturer figure
const say = (m, bad) => { sim.msg = m; sim.msgBad = bad; sim.msgT = performance.now() + (bad ? 5000 : 3200); };
const canvas = renderer.domElement, locked = () => document.pointerLockElement === canvas;
function walkFree(x, y, r = 10) {
  if (x < r || y < r || x > W - r || y > D - r) return false; const hit = b => x > b.x0 - r && x < b.x1 + r && y > b.y0 - r && y < b.y1 + r;
  if (SITE.fixed.some(q => hit(q.slope ? { ...q, y0: q.nookH < 74 ? q.y0 : q.nookEnd - 74 * (q.nookEnd - q.y0) / q.nookH } : q))) return false; // you can walk under the stair until headroom drops below about 6 ft
  for (const o of S().objects) if (!o.at && o.kind !== 'zone' && hit(M.aabb(o))) return false; return true;
}
function spawnNear(x, y) { let best = [x, y], bd = 1e9; for (let gx = 12; gx < W; gx += 6) for (let gy = 12; gy < D; gy += 6) { const d = Math.hypot(gx - x, gy - y); if (d < bd && walkFree(gx, gy, 12)) { bd = d; best = [gx, gy]; } } sim.px = best[0]; sim.py = best[1]; }
function simStart() {
  if (sim.mode) return; sim.before = snap(); sel = null; setPlan(false); pctl.enabled = octl.enabled = false;
  sim.save = { pos: pcam.position.clone(), fov: pcam.fov, near: pcam.near }; pcam.fov = 74; pcam.near = 2; pcam.updateProjectionMatrix(); pcam.rotation.order = 'YXZ';
  sim.mode = 'walk'; sim.held = null; sim.v = 0; sim.yaw = 0; sim.pitch = -0.05; sim.keys = {}; spawnNear(120, 640);
  document.body.classList.add('sim'); $('#bsim').textContent = '■ Exit simulation'; $('#bsim').classList.add('on'); $('#b3d').classList.remove('on');
  refresh(); canvas.requestPointerLock?.()?.catch?.(() => { }); sim.last = performance.now(); requestAnimationFrame(simTick);
  say('You are standing by the front door. Click the view to look around with the mouse.');
}
function simStop() {
  if (!sim.mode) return; if (sim.held) { const o = M.byId(sim.held); if (o) M.detach(o); sim.held = null; }
  sim.mode = null; document.exitPointerLock?.(); document.body.classList.remove('sim'); $('#bsim').textContent = '▶ Walk / drive'; $('#bsim').classList.remove('on'); $('#b3d').classList.add('on');
  pcam.fov = sim.save.fov; pcam.near = sim.save.near; pcam.updateProjectionMatrix(); pcam.position.copy(sim.save.pos); pctl.enabled = true; pctl.update();
  const b = sim.before; if (snap() !== b) commit(b); else refresh();
}
function fwdVec() { return [-Math.sin(sim.yaw), -Math.cos(sim.yaw)]; }
function simTarget() { ray.setFromCamera(new THREE.Vector2(0, 0), pcam); const r = pickAlong(120, sim.held); if (!r) return null; const held = sim.held && M.byId(sim.held); if (held && r.id !== r.parent) return { o: M.byId(r.parent), z: r.parentZ }; const o = M.byId(r.id); return o ? { o, z: r.z } : null; } // while carrying something, aim at the shelf itself
function mount(f) { if (sim.held) return say('Put the box down before getting on the forklift.', true); sim.mode = 'drive'; sim.f = f.id; pFork.id = f.id; sim.v = 0; sim.lyaw = 0; say('On the forklift. W/S drive, A/D steer, R/F forks up/down, Space pick up / set down, E get off.'); }
function dismount() { const f = M.byId(sim.f), L = M.forkLength(f); sim.mode = 'walk'; sim.v = 0; let ok = false;
  for (const [lx, ly] of [[-f.w / 2 - 16, 10], [f.w / 2 + 16, 10], [0, L / 2 + 16]]) { const p = M.toWorld(f, lx, ly); if (walkFree(p[0], p[1])) { sim.px = p[0]; sim.py = p[1]; ok = true; break; } }
  if (!ok) spawnNear(f.x, f.y); sim.yaw = -f.rot * Math.PI / 180; sim.pitch = 0; say('Off the forklift.'); }
function simUse() {
  if (sim.mode === 'drive') return dismount(); const t = simTarget(), fw = fwdVec();
  if (sim.held) { const o = M.byId(sim.held), keep = o.at;
    if (!o.cart && !o.portable && t && (t.o.kind === 'shelf' || t.o.kind === 'bench')) { let li = 0; t.o.levels.forEach((z, i) => { if (z <= t.z + 5) li = i; }); delete o.at; const e = M.handPlace(o, t.o, li); if (e) { o.at = keep; say(e, true); } else { sim.held = null; say(`Placed ${o.name} on ${t.o.name}, level ${li}.`); } }
    else { delete o.at; const rd = (o.cart || o.portable) ? 16 + Math.max(o.w, o.d) / 2 : 34; o.x = sim.px + fw[0] * rd; o.y = sim.py + fw[1] * rd; o.rot = Math.round(o.rot / 90) * 90 % 360; M.snapObj(o); const a = M.aabb(o);
      const inRack = o.cart && S().objects.find(q => q.kind === 'rack' && !q.at && M.ov(a, M.aabb(q)));
      if (inRack) { o.x = sim.px + fw[0] * (rd + 14); o.y = sim.py + fw[1] * (rd + 14); const r = M.rollIn(o) || { err: 'Push the cart further under the rack to park it there.' }; if (r.err) { o.at = keep; say(r.err, true); } else { sim.held = null; say(r.msg); } return refresh(true); }
      const bad = a.x0 < 0 || a.y0 < 0 || a.x1 > W || a.y1 > D || M.fixedBlock(a, M.env(o).h) || S().objects.some(q => q !== o && !q.at && q.kind !== 'zone' && M.ov(a, M.aabb(q)));
      if (bad) { o.at = keep; say('No room to put it down there.', true); } else { sim.held = null; say(`Put ${o.name} down.`); } }
    return refresh(true);
  }
  if (!t) return; const o = t.o;
  if (o.kind === 'forklift') return mount(o);
  if (o.kind === 'light') { o.on = !o.on; say(`${o.name} switched ${o.on ? 'on' : 'off'}.`); return refresh(true); }
  if (o.cart && (!o.at || (o.at.level === 0 && M.byId(o.at.id)?.kind === 'rack'))) { if (o.at) delete o.at; return simGrab(o); }
  if (M.isHand(o) && !(o.at && o.at.fork)) { o.at = { hand: true, z: 30 }; sim.held = o.id; say(`Carrying ${o.name}${o.weight ? ' (' + o.weight + ' lb)' : ''}. Look at a shelf or the floor and press E to put it down.`); return refresh(true); }
  if (o.kind === 'load' || o.kind === 'pallet') say(M.isLiftable(o) ? `${o.name} is too heavy to carry — use the forklift.` : `${o.name} must be palletised first (press P), then moved with the forklift.`, true);
}
function simGrab(o) { if (sim.held || sim.mode !== 'walk' || !o || o.at || !(o.cart || o.portable)) return; o.at = { hand: true, z: 0 }; sim.held = o.id; say(`Moving ${o.name}. Walk it where you want it, R turns it 90°, E sets it down.`); refresh(true); }
function simRemove() { const t = simTarget(); if (!t || sim.mode !== 'walk') return; const o = t.o; act(() => { for (const c of M.children(o)) M.detach(c); S().objects.splice(S().objects.indexOf(o), 1); }); say('Removed ' + o.name + '. (⌘Z after leaving the simulation undoes the whole session.)'); }
function simPallet() { const t = simTarget(); if (!t || t.o.kind !== 'load' || t.o.at || t.o.cart) return say('Look at a box standing on the floor to palletise it.', true); const o = t.o; o.pallet = !o.pallet; M.snapObj(o); say(o.pallet ? `${o.name} is now on a pallet — the forklift can lift it.` : `${o.name} taken off its pallet.`); refresh(true); }
function simPointer(e) { if (!locked()) { canvas.requestPointerLock?.()?.catch?.(() => { }); sim.drag = true; return; } if (e.button === 0) sim.mode === 'drive' ? simFork() : simUse(); }
window.addEventListener('pointerup', () => { sim.drag = false; });
document.addEventListener('mousemove', e => { if (!sim.mode || !(locked() || sim.drag)) return; const k = 0.0024; if (sim.mode === 'drive' && sim.chase) return; if (sim.mode === 'drive') { sim.lyaw = Math.max(-2.4, Math.min(2.4, sim.lyaw - e.movementX * k)); } else sim.yaw -= e.movementX * k; sim.pitch = Math.max(-1.35, Math.min(1.35, sim.pitch - e.movementY * k)); });
function simFork() { const f = M.byId(sim.f); if (M.forkLoad(f)) { const r = M.setDown(f); say(r.err || r.msg, !!r.err); } else { const e = M.pickup(f); say(e || 'Picked up ' + M.forkLoad(f).name + '. Raise the forks a little before driving.', !!e); } refresh(true); }
const KEYMAP = { KeyW: 'w', KeyA: 'a', KeyS: 's', KeyD: 'd', ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd', ShiftLeft: 'shift', ShiftRight: 'shift', KeyR: 'r', KeyF: 'f', PageUp: 'r', PageDown: 'f' };
function simKey(e) {
  if (e.metaKey || e.ctrlKey) return;
  if (e.code === 'KeyR' && sim.mode === 'walk' && sim.held) { if (!e.repeat) { const o = M.byId(sim.held); o.rot = (o.rot + 90) % 360; } return; }
  const k = KEYMAP[e.code]; if (k) { sim.keys[k] = true; e.preventDefault(); return; } if (e.repeat) return;
  if (e.code === 'KeyE') simUse(); else if (e.code === 'Space') { e.preventDefault(); sim.mode === 'drive' ? simFork() : simUse(); } else if (e.code === 'KeyC') sim.chase = !sim.chase;
  else if (e.code === 'KeyX' || e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); simRemove(); } else if (e.code === 'KeyP') simPallet(); else if (e.code === 'KeyG') { const t = simTarget(); if (t) simGrab(t.o); } else if (e.code === 'KeyQ') document.exitPointerLock?.(); else if (e.code === 'Escape') simStop();
}
window.addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) sim.keys[k] = false; });
window.addEventListener('blur', () => { sim.keys = {}; });
function simTick(t) {
  if (!sim.mode) return; const dt = Math.min(0.05, (t - sim.last) / 1000); sim.last = t; const k = sim.keys; let prompt = '';
  if (sim.mode === 'walk') {
    const fw = fwdVec(), rt = [Math.cos(sim.yaw), -Math.sin(sim.yaw)], mz = (k.w ? 1 : 0) - (k.s ? 1 : 0), mx = (k.d ? 1 : 0) - (k.a ? 1 : 0), sp = (k.shift ? 110 : 58) * dt / (mz && mx ? 1.414 : 1);
    const nx = sim.px + (fw[0] * mz + rt[0] * mx) * sp, ny = sim.py + (fw[1] * mz + rt[1] * mx) * sp;
    const hc = sim.held && M.byId(sim.held), cartHit = (x, y) => { if (!hc || !(hc.cart || hc.portable)) return false; const rd = 16 + Math.max(hc.w, hc.d) / 2, cx = x + fw[0] * rd, cy = y + fw[1] * rd, ft = M.foot(hc), a = { x0: cx - ft[0] / 2, x1: cx + ft[0] / 2, y0: cy - ft[1] / 2, y1: cy + ft[1] / 2 }; return a.x0 < 0 || a.y0 < 0 || a.x1 > W || a.y1 > D || M.fixedBlock(a, M.env(hc).h) || S().objects.some(q => q !== hc && !q.at && q.kind !== 'zone' && !(hc.cart && q.kind === 'rack' && q.floorClear && M.env(hc).h <= M.clearHeight(q, 0)) && M.ov(a, M.aabb(q))); };
    const stuck = cartHit(sim.px, sim.py);
    if (walkFree(nx, sim.py) && (stuck || !cartHit(nx, sim.py))) sim.px = nx; if (walkFree(sim.px, ny) && (stuck || !cartHit(sim.px, ny))) sim.py = ny;
    pcam.position.set(sim.px, EYE, sim.py); pcam.rotation.set(sim.pitch, sim.yaw, 0);
    if (sim.held) { const o = M.byId(sim.held); const rd = (o.cart || o.portable) ? 16 + Math.max(o.w, o.d) / 2 : 28; o.x = sim.px + fw[0] * rd; o.y = sim.py + fw[1] * rd; o.at.z = (o.cart || o.portable) ? 0 : Math.max(2, EYE - 30 - o.h / 2 + Math.sin(sim.pitch) * 26); syncObj(o); }
    const tg = simTarget();
    if (sim.held && (M.byId(sim.held).cart || M.byId(sim.held).portable)) prompt = 'E — set it down here · R — turn it';
    else if (sim.held) prompt = tg && (tg.o.kind === 'shelf' || tg.o.kind === 'bench') ? `E — place on ${tg.o.name}` : 'E — put down on the floor';
    else if (tg) { const o = tg.o; prompt = o.kind === 'light' ? `E — switch light ${o.on ? 'off' : 'on'} · G — move it · X — remove` : o.portable && !o.at ? `${o.name} · G — move it · X — remove` : o.kind === 'forklift' ? 'E — drive the forklift' : o.cart && (!o.at || o.at.level === 0) ? `E — roll ${o.name} · X — remove` : M.isHand(o) ? `E — pick up ${o.name}` : (o.kind === 'load' && !o.at ? `${o.name} · P — ${o.pallet ? 'remove pallet' : 'palletise'} · ` : `${o.name} · `) + 'X — remove'; }
  } else {
    const f = M.byId(sim.f); if (!f) { sim.mode = 'walk'; return requestAnimationFrame(simTick); }
    const thr = (k.w ? 1 : 0) - (k.s ? 1 : 0), st = (k.a ? 1 : 0) - (k.d ? 1 : 0), vmax = k.shift ? 16 : 62, want = thr > 0 ? vmax : thr < 0 ? -vmax * 0.7 : 0;
    sim.v += Math.max(-140 * dt, Math.min(80 * dt, want - sim.v));
    if (Math.abs(sim.v) > 0.3) { const L = M.forkLength(f), py = -L / 2 + f.forkLen + 10, Pw = M.toWorld(f, 0, py), step = sim.v * dt;
      const nrot = ((f.rot - st * step / TURN_R * 180 / Math.PI) % 360 + 360) % 360, tmp = { rot: nrot }, v = M.dir(tmp, 0, py), fwn = M.dir(tmp, 0, -1);
      let b = M.tryPose(f, { x: Pw[0] - v[0] + fwn[0] * step, y: Pw[1] - v[1] + fwn[1] * step, rot: nrot });
      if (b && st) { const f0 = M.dir(f, 0, -1); b = M.tryPose(f, { x: f.x + f0[0] * step, y: f.y + f0[1] * step }); }
      if (b) { if (Math.abs(sim.v) > 4) say('Blocked by ' + b, true); sim.v = 0; } }
    const up = (k.r ? 1 : 0) - (k.f ? 1 : 0); if (up) { const b = M.tryPose(f, { forkZ: f.forkZ + up * 22 * dt }); if (b) say('Forks blocked by ' + b, true); }
    syncObj(f); const c = M.forkLoad(f); if (c) syncObj(c);
    const fw = M.dir(f, 0, -1), L = M.forkLength(f);
    if (sim.chase) { const cl = (v, a, b) => Math.max(a, Math.min(b, v)); let cx, cy; for (let dist = 175; dist >= 50; dist -= 25) { cx = cl(f.x - fw[0] * dist, 8, W - 8); cy = cl(f.y - fw[1] * dist, 8, D - 8); if (!SITE.fixed.some(r => cx > r.x0 - 6 && cx < r.x1 + 6 && cy > r.y0 - 6 && cy < r.y1 + 6)) break; } const under = S().settings.mezz && cy > REAR; pcam.position.set(cx, under ? 128 : 150, cy); pcam.lookAt(f.x + fw[0] * 50, 30 + f.forkZ * 0.6, f.y + fw[1] * 50); }
    else { const p = M.toWorld(f, 0, -L / 2 + f.forkLen + (L - f.forkLen) * 0.5); pcam.position.set(p[0], 66, p[1]); pcam.rotation.set(sim.pitch, -f.rot * Math.PI / 180 + sim.lyaw, 0); }
    const pc = c ? null : M.pickCandidate(f);
    prompt = `Forks ${fmt(f.forkZ)}″ · ${Math.abs(sim.v / 17.6).toFixed(1)} mph · ` + (c ? `carrying ${c.name} — Space to set down` : pc ? (pc.ok ? `Space — pick up ${pc.o.name}` : `${pc.o.name} sits at ${fmt(pc.base)}″ — ${f.forkZ < pc.base ? 'raise (R)' : 'lower (F)'} forks`) : 'forks empty') + ` · C — ${sim.chase ? 'seat' : 'chase'} view`;
  }
  $('#prompt').textContent = prompt; const m = $('#simmsg'); if (t < sim.msgT) { m.textContent = sim.msg; m.className = sim.msgBad ? 'bad' : ''; m.style.display = 'block'; } else m.style.display = 'none';
  $('#simkeys').innerHTML = sim.mode === 'walk' ? '<b>Walking</b> · WASD move · mouse look · Shift run · <b>E</b> use / pick up / put down · <b>G</b> move lights/backdrops · <b>P</b> palletise · <b>X</b> remove · <b>Q</b> free the mouse (add shelving from the left list) · Esc exit' : '<b>Driving</b> · W/S forward/reverse · A/D steer · Shift creep · <b>R/F</b> forks up/down · <b>Space</b> pick up / set down · <b>C</b> camera · <b>E</b> get off';
  renderer.render(scene, pcam); requestAnimationFrame(simTick);
}

// ---------- boot ----------
const _refresh = refresh; // ensure dependent selects are filled after every full refresh
refresh = function (light) { _refresh(light); if (!light) afterPanel(); $('#tmezz').checked = S().settings.mezz; };
M.setState(M.newState());
let boot = LS.get('landrone.autosave2'); const oldSave = LS.get('landrone.autosave');
if (!boot && oldSave) { const l = LS.get('landrone.layouts') || {}; l['Previous work (auto-saved)'] = oldSave; LS.set('landrone.layouts', l); } // keep work from the earlier version, but open the stocked layout
try { boot = boot ? M.migrate(boot).state : M.preset('A'); } catch { boot = M.preset('A'); }
M.setState(boot); renderCatalog(); fit(); setPlan(false); refresh();
window.app = { sim, simStart, simStop, simUse, simFork, simTick, mount, M, refresh, forkCmd, importText, get sel() { return sel; }, set sel(v) { sel = v; }, snap, undo: doUndo, redo: doRedo, setPlan, cam, compare };
