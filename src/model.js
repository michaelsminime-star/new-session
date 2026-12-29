// Landrone planner — data model, geometry and checks (no rendering).
// Units: inches. Origin: inside rear-left corner. X right (0–258), Y toward front (0–720), Z up.
// Object positions are footprint CENTRES; fixed structural rectangles use corner coordinates.

export const W = 258, D = 720, REAR = 310, GRID = 6;
export const PALLET = { w: 40, d: 42, h: 5.5 };
export const BEAM_T = 4;

export const SITE = {
  mezzZ: 144, // provisional, not measured
  ceilZ: 360, // user-reported 'about 30 ft', approximate
  fixed: [
    { id: 'bath', name: 'Bathroom', x0: 174, y0: 310, x1: 258, y1: 406, h: 108, est: false, note: 'Footprint measured; height assumed' },
    { id: 'stair', name: 'Stair wall (est.)', x0: 216, y0: 406, x1: 258, y1: 606, h: 144, est: true, slope: true, nookEnd: 516, nookH: 84, note: 'Flat wall from the bathroom to the entry. Under the stair there is an open nook at the bathroom end whose ceiling slopes down to the floor; past that the wall is solid. Layout from site video; all sizes estimated.' },
    { id: 'entry', name: 'Entry (depth est.)', x0: 174, y0: 606, x1: 258, y1: 720, h: 108, est: true, note: 'Partition aligned with shop-facing bathroom wall (user confirmed); depth and door unmeasured' },
  ],
  zones: [
    { id: 'bathdoor', name: 'Bathroom door approach (door offset/width unmeasured)', x0: 138, y0: 316, x1: 174, y1: 352, est: true },
  ],
  garage: { x0: 24, x1: 168, est: true }, // 12 ft brochure opening, offset unmeasured
};

const ST = 'Photo / video studio';
const R = 'Pallet racks', HS = 'Hand-loaded shelving', WB = 'Workbench & tools', V = 'Vehicles',
  DR = 'Drones (palletisable)', TE = 'Tender equipment', AC = 'Accessories & cartons', SF = 'Site features';

export const CAT = {
  rack96: { name: 'Double-pallet rack · 96″ beam', cat: R, kind: 'rack', w: 102, d: 48, h: 120, beams: [60, 120], slots: 2, est: true, note: 'Provisional footprint: clear beam + assumed 3″ uprights' },
  rack108: { name: 'Double-pallet rack · 108″ beam', cat: R, kind: 'rack', w: 114, d: 48, h: 120, beams: [60, 120], slots: 2, est: true, note: 'Provisional footprint' },
  rack120d: { name: 'Deep rack · 120″ beam × 60″', cat: R, kind: 'rack', w: 126, d: 60, h: 120, beams: [60, 120], slots: 2, est: true, note: 'Provisional alternative for T100 / oversized cargo' },
  rack60: { name: 'Single-pallet rack · 60″ beam', cat: R, kind: 'rack', w: 66, d: 48, h: 120, beams: [56, 112], slots: 1, est: true, note: 'Provisional footprint' },
  ezrect: { name: 'EZ Rect hand shelving', cat: HS, kind: 'shelf', w: 48, d: 24, h: 96, nLevels: 5, note: 'Direct Warehouse advertised example. Hand-load only.' },
  trinity: { name: 'Costco TRINITY 4-tier', cat: HS, kind: 'shelf', w: 48, d: 24, h: 72, nLevels: 4, note: 'Listed 800 lb/shelf on feet. Hand-load only — never forklift-load.' },
  gorilla: { name: 'Costco Gorilla Rack', cat: HS, kind: 'shelf', w: 48, d: 18, h: 72, nLevels: 5, note: 'Advertised 1,000 lb/shelf evenly distributed. Hand-load only.' },
  cat77: { name: 'Costco CAT industrial 77″', cat: HS, kind: 'shelf', w: 77, d: 24, h: 72, nLevels: 4, note: 'Costco.ca CAT 4-level industrial shelving, 77 × 24 × 72 in, listed 2,000 lb per level (evenly distributed), wire decks. Hand-load only — never forklift-load. Confirm stock and price.' },
  atlas77: { name: 'Costco Atlas heavy-duty 77″', cat: HS, kind: 'shelf', w: 77, d: 24, h: 72, nLevels: 4, note: 'Costco.ca Atlas 4-tier heavy-duty industrial/garage shelving, 77 × 24 × 72 in, listed 3,000 lb per tier. Hand-load only — never forklift-load. Was showing unavailable in warehouses; confirm stock.' },
  chrome60: { name: 'Costco TRINITY chrome 5-tier on wheels 60″', cat: HS, kind: 'shelf', w: 60, d: 24, h: 72, nLevels: 5, portable: true, wheels: true, note: 'Costco.ca TRINITY 5-tier chrome wire shelving rack with wheels, 60 × 24 × 72 in, NSF. Load rating on wheels not confirmed here — check the listing. Hand-load only. Rolls: in walk mode press G to move it.' },
  chrome48: { name: 'TRINITY chrome 6-tier on wheels 48″', cat: HS, kind: 'shelf', w: 48, d: 18, h: 72, nLevels: 6, portable: true, wheels: true, note: 'TRINITY 6-tier chrome wire rack with wheels, 48 × 18 × 72 in. Listed on Costco’s US site and at Staples Canada; not found on Costco.ca. A related model is listed at 800 lb total on wheels. Hand-load only. Rolls: in walk mode press G to move it.' },
  partsbin: { name: 'Parts-bin shelf', cat: HS, kind: 'shelf', w: 48, d: 18, h: 60, nLevels: 5, est: true, note: 'Example, editable' },
  repairzone: { name: 'Repair bay (floor zone)', cat: WB, kind: 'zone', w: 144, d: 144, h: 1, est: true, note: 'Marked floor area reserved for working on a drone. Benches, tools, the drone and the forklift may be inside it; racks, the truck and rack access aisles should not. Default 12 × 12 ft is a starting guess — size it to the largest unfolded aircraft plus room to walk around.' },
  repairtable: { name: 'Rolling repair table', cat: WB, kind: 'bench', w: 60, d: 48, h: 30, est: true, note: 'Wooden rolling table seen in the walkthrough video; size estimated.' },
  t100open: { name: 'T100 drone, unfolded', cat: DR, kind: 'custom', w: 127, d: 127, h: 38, est: true, note: 'Approximate arms-and-propellers-unfolded envelope from memory of DJI specs (~3.2 × 3.2 × 1.0 m) — VERIFY against ag.dji.com/t100/specs before relying on it.' },
  foldtable: { name: 'Costco 8-ft folding table · Landrone cloth', cat: WB, kind: 'bench', w: 96, d: 30, h: 29, note: 'Lifetime 8-ft commercial fold-in-half table from Costco.ca (96 × 30 × 29 in, folds to about 49 × 30 × 3.4 in), drawn with a floor-length Landrone table cloth. The logo is a drawn approximation, not your artwork file.' },
  bench: { name: 'CAT 6-ft workbench', cat: WB, kind: 'bench', w: 72, d: 25, h: 42, note: 'Costco adjustable workbench' },
  toolcab: { name: 'Tool cabinet', cat: WB, kind: 'cabinet', w: 48, d: 24, h: 42, est: true, note: 'Example, editable' },
  forklift: { name: 'Forklift (Toyota LPG)', cat: V, kind: 'forklift', w: 36, d: 132, h: 84, forkLen: 42, forksIncluded: true, maxLift: 170, forkZ: 0, note: 'Measured 132 × 36, max lift 170″. Unconfirmed whether 132″ includes forks; fork length 42″, mast/guard height, capacity and turning radius are assumptions/unknown.' },
  truck: { name: 'GMC Sierra SLE', cat: V, kind: 'truck', w: 81, d: 240, h: 78, mirrors: 96, bedZ: 34, loadAcross: true, est: true, note: 'PLACEHOLDER envelope — year/cab/bed not supplied. 81″ body and 96″ across the open mirrors are typical Sierra 1500 figures from memory, not measured. Backs in tail-first, mirrors out, so the nose faces the overhead door.' },
  dronecart: { name: 'Drone on rolling cart', cat: DR, kind: 'load', w: 48, d: 48, h: 48, est: true, cart: true, note: 'Folded drone strapped to a plywood dolly on casters (from your photo). About 4 × 4 × 4 ft — your estimate, not measured. Rolled by hand; not forklift-lifted.' },
  t100: { name: 'DJI T100', cat: DR, kind: 'load', w: 54, d: 48, h: 44, weight: 165, est: true, pallet: true, note: 'Estimated crate envelope. Folded aircraft is 43.5 × 49.8 × 38.4 (DJI), not packaging.' },
  t70p: { name: 'DJI T70P', cat: DR, kind: 'load', w: 50, d: 40, h: 44, weight: 123, est: true, pallet: true, note: 'Estimated crate envelope. Folded w/ DB2160 is 45.7 × 35.4 × 37.8, not packaging.' },
  t50: { name: 'DJI T50', cat: DR, kind: 'load', w: 47.2, d: 37.4, h: 31.5, weight: 176, pallet: true, note: 'Dealer-reported pallet shipment; verify configuration.' },
  t25p: { name: 'DJI T25P', cat: DR, kind: 'load', w: 47.2, d: 31.5, h: 37.4, weight: 106, pallet: true, note: 'Dealer-reported box; verify.' },
  roadrunner: { name: 'Road Runner V1', cat: TE, kind: 'load', w: 93, d: 60, h: 66, weight: 865, est: true, forkPockets: true, unverifiedSupport: true, note: 'About 93″ wide: you reported it sticks out about 6″ past each side of the truck, and the truck body is taken as 81″ (itself an estimate). Depth 60″ and height 66″ are still estimates; ~865 lb dry. Fork-pocket lifting and rack support are ASSUMED — verify on the unit.' },
  pallet: { name: 'Empty pallet 40 × 42', cat: TE, kind: 'pallet', w: 40, d: 42, h: 5.5, weight: 40, note: 'Pallet height 5.5″ assumed' },
  spreader: { name: 'T100 spreader (boxed)', cat: AC, kind: 'load', w: 38.3, d: 36.5, h: 39.2, weight: 57, hand: true, note: 'Dealer-reported boxed' },
  db2160: { name: 'DB2160 battery (boxed)', cat: AC, kind: 'load', w: 18.1, d: 10.9, h: 14.5, weight: 36, hand: true, battery: true, note: 'Dealer-reported boxed. Battery storage needs separate fire/storage review.' },
  c12000: { name: 'C12000 charger (boxed)', cat: AC, kind: 'load', w: 23, d: 19.1, h: 9.3, weight: 39, hand: true, note: 'Dealer-reported boxed' },
  nozzle: { name: 'T100 nozzle kit (boxed)', cat: AC, kind: 'load', w: 41.3, d: 17.9, h: 6.1, weight: 17, hand: true, note: 'Dealer-reported boxed' },
  cooling: { name: 'Battery cooling platform', cat: AC, kind: 'load', w: 23.4, d: 16.9, h: 13.6, weight: 9, hand: true, note: 'Dealer-reported boxed' },
  lifting: { name: 'T100 lifting system (boxed)', cat: AC, kind: 'load', w: 20.3, d: 25.9, h: 36.5, weight: 47, hand: true, note: 'Dealer-reported boxed' },
  carton: { name: 'Medium carton', cat: AC, kind: 'load', w: 24, d: 20, h: 20, hand: true, est: true, note: 'Editable example, not a measured item' },
  bin: { name: 'Small parts bin', cat: AC, kind: 'load', w: 12, d: 10, h: 8, hand: true, est: true, note: 'Editable example' },
  shootzone: { name: 'Shooting area (floor zone)', cat: ST, kind: 'zone', w: 120, d: 120, h: 1, est: true, note: 'Marked floor area for filming and photos. Backdrops, lights, tables and drones may be inside it; racks, the truck and rack access aisles should not. 10 × 10 ft is a starting guess.' },
  backdrop10: { name: 'Landrone backdrop 10 × 10 ft', cat: ST, kind: 'backdrop', w: 120, d: 16, h: 120, portable: true, note: 'Fabric backdrop on a frame, 10 ft wide × 10 ft tall (your figures). 16″ foot depth is assumed. The printed face is the side the arrow/logo is on.' },
  backdrop5: { name: 'DJI Agriculture backdrop 5 × 10 ft', cat: ST, kind: 'backdrop', w: 60, d: 16, h: 120, portable: true, note: 'Fabric backdrop on a frame, 5 ft wide × 10 ft tall (your figures). 16″ foot depth is assumed.' },
  softbox: { name: 'Softbox light on stand', cat: ST, kind: 'light', w: 34, d: 34, h: 92, on: true, portable: true, est: true, note: 'Square softbox on a tripod stand, sizes estimated from your photos (about 28″ panel, 34″ tripod spread, 7½ ft tall). Switches on and off; it lights whatever its white face points at.' },
  elecpanel: { name: 'Electrical panels (position est.)', cat: SF, kind: 'site', w: 72, d: 10, h: 96, keepClear: 36, est: true, note: 'Seen in walkthrough video on plywood backboard. POSITION AND SIZE NOT MEASURED. Working clearance in front commonly 1 m — confirm with electrician/code.' },
  custom: { name: 'Custom box', cat: SF, kind: 'custom', w: 48, d: 48, h: 48, est: true, note: 'Generic editable obstacle' },
};

export const DEFAULT_SETTINGS = { nookLen: 110, nookH: 84, reqAisle: null, sideClr: 4, liftClr: 4, maxOverhang: 3, mezz: true };
export const DEFAULT_TARGETS = { dronecart: 3, t100: 5, t70p: 5, t50: 5, t25p: 5, roadrunner: 3 };

export function stairClear(r, y) { return y >= r.nookEnd ? 0 : r.nookH * (r.nookEnd - Math.max(y, r.y0)) / (r.nookEnd - r.y0); } // headroom in the under-stair nook at depth y (0 where the wall is solid)
export function applySite() { const r = SITE.fixed.find(q => q.slope), st = S && S.settings; if (r && st) { r.nookEnd = Math.min(r.y1, r.y0 + Math.max(0, st.nookLen)); r.nookH = Math.max(1, st.nookH); } }
export function fixedBlock(a, h) { // name of a fixed structure that a box (footprint a, height h) collides with; the under-stair nook admits low items
  for (const r of SITE.fixed) { if (!ov(a, r)) continue; if (r.slope && h <= stairClear(r, a.y1) - 1) continue; return r.slope && a.y0 < r.nookEnd ? `${r.name} — only ${fmt(stairClear(r, a.y1))}″ of headroom under the stair there` : r.name; }
  return null;
}
export let S = null;
export function setState(s) { S = s; resolve(); }
export function newState(name = 'Untitled') {
  return { format: 'landrone-warehouse-v2', rev: 5, name, seq: 1, objects: [], targets: { ...DEFAULT_TARGETS }, settings: { ...DEFAULT_SETTINGS } };
}

export function make(type, props = {}) {
  const c = CAT[type] || CAT.custom;
  const o = { id: 'o' + (S.seq++), type: CAT[type] ? type : 'custom', name: c.name, kind: c.kind, x: 0, y: 0, rot: 0, w: c.w, d: c.d, h: c.h };
  for (const k of ['weight', 'est', 'mirrors', 'bedZ', 'loadAcross', 'cart', 'portable', 'wheels', 'on', 'hand', 'battery', 'forkPockets', 'unverifiedSupport', 'slots', 'forkLen', 'forksIncluded', 'maxLift', 'forkZ', 'keepClear']) if (c[k] !== undefined) o[k] = c[k];
  if (c.pallet) o.pallet = true;
  if (c.kind === 'rack') { o.beams = [...c.beams]; o.upright = 3; o.floorClear = true; }
  if (c.kind === 'shelf') o.levels = shelfLevels(c.h, c.nLevels);
  if (c.kind === 'bench') o.levels = [c.h];
  Object.assign(o, props);
  return o;
}
export function shelfLevels(h, n) { const a = []; for (let i = 0; i < n; i++) a.push(Math.round((4 + i * (h - 6) / Math.max(1, n - 1)) * 10) / 10); return a; }

export const byId = id => S.objects.find(o => o.id === id);
const mod = (a, n) => ((a % n) + n) % n;
export const fmt = v => (Math.round(v * 10) / 10).toString();
export function ftin(v) { const s = v < 0 ? '−' : ''; v = Math.abs(v); let f = Math.floor(v / 12), i = Math.round((v - f * 12) * 10) / 10; if (i >= 12) { f++; i = 0; } return `${s}${f}′ ${i}″`; }

// ---- geometry -------------------------------------------------------------
export function palletDims(o) { // orientation of the 40×42 pallet under the item that minimises overhang
  const a = Math.max(0, o.w - 40) + Math.max(0, o.d - 42), b = Math.max(0, o.w - 42) + Math.max(0, o.d - 40);
  return a <= b ? { w: 40, d: 42 } : { w: 42, d: 40 };
}
export function forkLength(f) { return f.forksIncluded ? f.d : f.d + f.forkLen; }
export function env(o) { // occupied envelope in the object's own (unrotated) frame
  if (o.kind === 'forklift') return { w: o.w, d: forkLength(o), h: o.h };
  if (o.pallet) { const p = palletDims(o); return { w: Math.max(o.w, p.w), d: Math.max(o.d, p.d), h: o.h + PALLET.h }; }
  return { w: o.w, d: o.d, h: o.h };
}
export function overhang(o) { if (!o.pallet) return null; const p = palletDims(o); return { w: Math.max(0, o.w - p.w) / 2, d: Math.max(0, o.d - p.d) / 2 }; }
export function foot(o) { const e = env(o), q = mod(o.rot, 180); if (q === 0) return [e.w, e.d]; if (q === 90) return [e.d, e.w]; const t = q * Math.PI / 180, c = Math.abs(Math.cos(t)), n = Math.abs(Math.sin(t)); return [e.w * c + e.d * n, e.w * n + e.d * c]; }
export function aabb(o) { const [fw, fd] = foot(o); return { x0: o.x - fw / 2, x1: o.x + fw / 2, y0: o.y - fd / 2, y1: o.y + fd / 2 }; }
export function dir(o, lx, ly) { const q = mod(o.rot, 360); let c, n; if (q % 90 === 0) { c = [1, 0, -1, 0][q / 90]; n = [0, 1, 0, -1][q / 90]; } else { const t = q * Math.PI / 180; c = Math.cos(t); n = Math.sin(t); } return [lx * c - ly * n, lx * n + ly * c]; }
export function toLocal(o, x, y) { return dir({ rot: -o.rot }, x - o.x, y - o.y); }
export function poly(o, lx0, ly0, lx1, ly1) { return [[lx0, ly0], [lx1, ly0], [lx1, ly1], [lx0, ly1]].map(p => toWorld(o, p[0], p[1])); }
export function envPoly(o) { const e = env(o); return poly(o, -e.w / 2, -e.d / 2, e.w / 2, e.d / 2); }
export function pbox(P) { const xs = P.map(p => p[0]), ys = P.map(p => p[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; }
export function polyOv(P, r, tol = 0.25) { // convex polygon vs axis-aligned rect (separating axes)
  const b = pbox(P); if (Math.min(b.x1, r.x1) - Math.max(b.x0, r.x0) <= tol || Math.min(b.y1, r.y1) - Math.max(b.y0, r.y0) <= tol) return false;
  const R = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];
  for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], nx = -(c[1] - a[1]), ny = c[0] - a[0], len = Math.hypot(nx, ny) || 1, pr = q => (q[0] * nx + q[1] * ny) / len, p1 = P.map(pr), p2 = R.map(pr);
    if (Math.min(Math.max(...p1), Math.max(...p2)) - Math.max(Math.min(...p1), Math.min(...p2)) <= tol) return false; }
  return true;
}
export function toWorld(o, lx, ly) { const v = dir(o, lx, ly); return [o.x + v[0], o.y + v[1]]; }
export function rectLocal(o, lx0, ly0, lx1, ly1) { const a = toWorld(o, lx0, ly0), b = toWorld(o, lx1, ly1); return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), y0: Math.min(a[1], b[1]), y1: Math.max(a[1], b[1]) }; }
export function ov(a, b, tol = 0.25) { return Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > tol && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > tol; }
const snapv = v => Math.round(v / GRID) * GRID;
export function snapObj(o) { // snap whichever footprint edge is nearer a grid line (so objects can sit flush to either wall)
  const [fw, fd] = foot(o);
  const f = (c, half) => { const a = snapv(c - half) + half, b = snapv(c + half) - half; return Math.abs(a - c) <= Math.abs(b - c) ? a : b; };
  o.x = f(o.x, fw / 2); o.y = f(o.y, fd / 2);
}
export function isLiftable(o) { return (o.kind === 'load' && (o.pallet || o.forkPockets)) || o.kind === 'pallet'; }
export function isHand(o) { return o.kind === 'load' && o.hand && !o.pallet; }

// ---- racks, shelves, attachment -------------------------------------------
export function rackLevels(r) { return [0, ...[...r.beams].sort((a, b) => a - b)]; }
export function rackClear(r) { return r.w - 2 * r.upright; }
export function slotLx(r, i) { const c = rackClear(r); return -c / 2 + (i + 0.5) * c / r.slots; }
export function clearHeight(r, li) { const L = rackLevels(r); return li + 1 < L.length ? L[li + 1] - BEAM_T - L[li] : Infinity; }
export function children(p) { return S.objects.filter(o => o.at && o.at.id === p.id); }
export function slotLoad(r, li, si) { return S.objects.find(o => o.at && o.at.id === r.id && o.at.level === li && si >= o.at.slot && si < o.at.slot + (o.at.span || 1)); } // a wide load can span several positions
export function spanLx(r, si, span) { return (slotLx(r, si) + slotLx(r, Math.min(r.slots - 1, si + (span || 1) - 1))) / 2; }
export function findSpan(r, li, load, lx) { // narrowest run of free positions on a level that the load fits across, nearest to local x = lx
  let last = null, anyFree = false;
  for (let span = 1; span <= r.slots; span++) { let best = null;
    for (let s0 = 0; s0 + span <= r.slots; s0++) { let free = true; for (let i = s0; i < s0 + span; i++) if (slotLoad(r, li, i)) free = false; if (!free) continue; anyFree = true;
      const fit = slotFit(r, li, load, span); last = fit; if (fit.lvl === 'no') continue; const dist = Math.abs(spanLx(r, s0, span) - lx); if (!best || dist < best.dist) best = { si: s0, span, fit, dist }; }
    if (best) return best; }
  const hint = ' Click a crate on that level and use “Take down to floor” to clear it.';
  return { err: !anyFree ? `${r.name} level ${li} is full.${hint}` : last && /too wide/.test(last.msgs[0]) ? `${load.name} is too wide for one position, so it needs two empty positions side by side on ${r.name} level ${li}, and only one is empty.${hint}` : `Won't fit: ${last ? last.msgs[0] : 'no room'}.` };
}
export function baseZ(o) {
  if (!o.at) return 0; if (o.at.hand) return o.at.z || 0; const p = byId(o.at.id); if (!p) return 0;
  if (o.at.fork) return p.forkZ;
  if (p.kind === 'truck') return p.bedZ ?? 34;
  if (p.kind === 'rack') return rackLevels(p)[o.at.level] ?? 0;
  return p.levels[o.at.level] ?? 0;
}
function alongAcross(o, p) { const e = env(o); return mod(Math.round((o.rot - p.rot) / 90), 2) === 0 ? [e.w, e.d] : [e.d, e.w]; } // [dim along p's local x, along p's local y]
export function forkLoad(f) { return S.objects.find(o => o.at && o.at.fork && o.at.id === f.id); }
export function carriedLy(f, c) { const L = forkLength(f); const ld = c ? alongAcross(c, f)[1] : f.forkLen; return -L / 2 + f.forkLen - ld / 2; }

export function packLevel(shelf, items) { // simple row packing on one shelf level; returns [{lx,ly,turn}] or null
  const out = []; let cx = 0, cy = 0, rowD = 0;
  for (const it of items) {
    let w = it.w, d = it.d, turn = false;
    if (d > shelf.d + 0.01 || (w > d && w <= shelf.d && d <= shelf.w && w > shelf.w - cx)) { [w, d] = [d, w]; turn = true; }
    if (w > shelf.w + 0.01 || d > shelf.d + 0.01) return null;
    if (cx + w > shelf.w + 0.01) { cx = 0; cy += rowD; rowD = 0; }
    if (cy + d > shelf.d + 0.01) return null;
    out.push({ lx: -shelf.w / 2 + cx + w / 2, ly: shelf.d / 2 - cy - d / 2, turn });
    cx += w; rowD = Math.max(rowD, d);
  }
  return out;
}
export function resolve() { // derive world positions of attached objects from their parents
  applySite();
  for (const o of S.objects) if (o.at && !o.at.hand && !byId(o.at.id)) delete o.at;
  for (const p of S.objects) {
    if (p.kind === 'rack') for (const o of children(p)) { const c = toWorld(p, spanLx(p, Math.min(o.at.slot, p.slots - 1), o.at.span), o.at.ly || 0); o.x = c[0]; o.y = c[1]; }
    else if (p.kind === 'shelf' || p.kind === 'bench') {
      const ch = children(p);
      p.levels.forEach((z, li) => { const it = ch.filter(o => o.at.level === li); const pk = packLevel(p, it) || it.map(() => ({ lx: 0, ly: 0 }));
        it.forEach((o, i) => { const c = toWorld(p, pk[i].lx, pk[i].ly); o.x = c[0]; o.y = c[1]; o.rot = mod(p.rot + (pk[i].turn ? 90 : 0), 360); }); });
    } else if (p.kind === 'truck') { for (const o of children(p)) { const across = !!p.loadAcross, e = env(o), len = across ? e.d : e.w; const q = toWorld(p, 0, -p.d / 2 - (p.bedOver || 0) + len / 2); o.x = q[0]; o.y = q[1]; o.rot = mod(p.rot + (across ? 0 : 90), 360); } // load's rear end sits bedOver inches past the tailgate
    } else if (p.kind === 'forklift') { const c = forkLoad(p); if (c) { if (c.at.rel === undefined) c.at.rel = mod(Math.round((c.rot - p.rot) / 90) * 90, 360); c.rot = mod(p.rot + c.at.rel, 360); const q = toWorld(p, 0, carriedLy(p, c)); c.x = q[0]; c.y = q[1]; } }
  }
}
export function minLift() { const f = S.objects.filter(o => o.kind === 'forklift'); return f.length ? Math.min(...f.map(o => o.maxLift)) : 170; }

export function slotFit(r, li, load, span) {
  span = span || (load.at && load.at.id === r.id && load.at.span) || 1;
  const st = S.settings, msgs = []; let lvl = 'ok'; const bad = m => { lvl = 'no'; msgs.push(m); }, warn = m => { if (lvl === 'ok') lvl = 'warn'; msgs.push(m); };
  const [lw, ld] = alongAcross(load, r), e = env(load), sw = rackClear(r) / r.slots * span, z = rackLevels(r)[li], ch = clearHeight(r, li);
  if (lw + st.sideClr > sw + 0.01) bad(`too wide: ${fmt(lw)}″ + ${st.sideClr}″ clearance > ${fmt(sw)}″ slot`);
  if (e.h + st.liftClr > ch + 0.01) bad(`too tall: ${fmt(e.h)}″ + ${st.liftClr}″ lift clearance > ${fmt(ch)}″ clear height`);
  if (li > 0 && z + st.liftClr > minLift()) bad(`beam at ${fmt(z)}″ is above forklift reach (${minLift()}″ max lift)`);
  if (ld - r.d > 2 * st.maxOverhang) warn(`overhangs rack depth by ${fmt((ld - r.d) / 2)}″ per side — unverified support`);
  if (li > 0 && ld < r.d - 1) warn(`load ${fmt(ld)}″ deep is shorter than ${fmt(r.d)}″ beam spacing — needs wire deck / pallet supports (assumed)`);
  if (load.unverifiedSupport) warn('oversized/heavy unit — rack support, beam rating and lifting points unverified');
  const oh = overhang(load); if (oh && (oh.w > 0 || oh.d > 0)) warn(`cargo overhangs pallet (${fmt(oh.w)}″ / ${fmt(oh.d)}″ per side)`);
  if (load.est) warn('load dimensions are estimates');
  if (z + e.h + 18 > SITE.ceilZ) warn(`top of load within 18″ of the ~${SITE.ceilZ / 12} ft ceiling (approximate; sprinkler clearance not modelled)`);
  if (st.mezz && aabb(r).y1 > REAR && z + e.h > SITE.mezzZ) warn('top of load above provisional mezzanine underside');
  return { lvl, msgs };
}

// ---- aisle analysis ---------------------------------------------------------
function obstacles(except, noLoads) {
  const a = SITE.fixed.map(f => ({ ...f }));
  for (const o of S.objects) if (!o.at && o !== except && o.kind !== 'forklift' && o.kind !== 'zone' && !(noLoads && (o.kind === 'load' || o.kind === 'pallet'))) a.push({ ...aabb(o), name: o.name, id: o.id });
  return a;
}
export function gap(a, n, obs) { // clear distance from rect a in axis direction n=[±1,0]|[0,±1] across a's full lateral extent
  const ax = n[0] !== 0 ? 'x' : 'y', lat = ax === 'x' ? 'y' : 'x', sg = n[0] + n[1];
  const face = sg > 0 ? a[ax + '1'] : a[ax + '0'];
  let best = sg > 0 ? (ax === 'x' ? W : D) - face : face, what = 'wall';
  for (const b of obs) if (Math.min(a[lat + '1'], b[lat + '1']) - Math.max(a[lat + '0'], b[lat + '0']) > 0.5) {
    const near = sg > 0 ? b[ax + '0'] - face : face - b[ax + '1'], far = sg > 0 ? b[ax + '1'] - face : face - b[ax + '0'];
    if (far > 0.5 && Math.max(0, near) < best) { best = Math.max(0, near); what = b.name; }
  }
  return { dist: best, what };
}
export function gaps(o) { const a = aabb(o), obs = obstacles(o); return { left: gap(a, [-1, 0], obs), right: gap(a, [1, 0], obs), rear: gap(a, [0, -1], obs), front: gap(a, [0, 1], obs) }; }
export function rackAisle(r, noLoads) {
  const a = aabb(r), obs = obstacles(r, noLoads); const sides = [1, -1].map(s => { const n = dir(r, 0, s); return { s, n, ...gap(a, n, obs) }; });
  const best = sides[0].dist >= sides[1].dist ? sides[0] : sides[1];
  return { sides, best };
}
export function naiveAisle() { // NOT a manufacturer figure
  const f = S.objects.find(o => o.kind === 'forklift'); const body = f ? forkLength(f) - f.forkLen : 90;
  return body + 48 + 12;
}
export function reqAisle() { return S.settings.reqAisle || naiveAisle(); }
export function accessZone(r) { const A = rackAisle(r), a = aabb(r), n = A.best.n, q = reqAisle();
  return { x0: n[0] > 0 ? a.x1 : n[0] < 0 ? a.x0 - q : a.x0, x1: n[0] > 0 ? a.x1 + q : n[0] < 0 ? a.x0 : a.x1, y0: n[1] > 0 ? a.y1 : n[1] < 0 ? a.y0 - q : a.y0, y1: n[1] > 0 ? a.y1 + q : n[1] < 0 ? a.y0 : a.y1, ok: A.best.dist >= q - 0.01, dist: A.best.dist, n };
}
export function mirrorRect(t) { return rectLocal(t, -t.mirrors / 2, t.d * 0.17, t.mirrors / 2, t.d * 0.25); }
export function backInPath(t) { // strip the truck (mirrors out) sweeps between its parked spot and the wall its nose faces
  const n = dir(t, 0, 1), dist = n[1] > 0 ? D - t.y : n[1] < 0 ? t.y : n[0] > 0 ? W - t.x : t.x;
  return { mirror: rectLocal(t, -t.mirrors / 2, t.d * 0.25, t.mirrors / 2, dist), body: rectLocal(t, -t.w / 2, t.d / 2, t.w / 2, dist), noseFront: n[1] > 0 };
}
export function keepZone(o) { return rectLocal(o, -o.w / 2, o.d / 2, o.w / 2, o.d / 2 + o.keepClear); }

// ---- forklift ---------------------------------------------------------------
export function bodyPoly(f) { const L = forkLength(f); return poly(f, -f.w / 2, -L / 2 + f.forkLen, f.w / 2, L / 2); }
export function forkPoly(f) { const L = forkLength(f); return poly(f, -12, -L / 2, 12, -L / 2 + f.forkLen); }
export function bodyRect(f) { return pbox(bodyPoly(f)); }
export function forkRect(f) { return pbox(forkPoly(f)); }
const inside = a => a.x0 > -0.3 && a.y0 > -0.3 && a.x1 < W + 0.3 && a.y1 < D + 0.3;
export function forkBlock(f) { // returns reason string if the forklift's current pose is physically blocked, else null
  const c = forkLoad(f), body = bodyPoly(f);
  if (!inside(pbox(body))) return 'the wall';
  for (const r of SITE.fixed) if (polyOv(body, r)) return r.name;
  const others = S.objects.filter(o => o !== f && o !== c && o.kind !== 'zone' && !(o.at && o.at.hand));
  for (const o of others) if (!o.at && polyOv(body, aabb(o))) return o.name;
  const probes = [{ P: forkPoly(f), z0: f.forkZ, z1: f.forkZ + 2, forks: true }];
  if (c) probes.push({ P: envPoly(c), z0: f.forkZ, z1: f.forkZ + env(c).h });
  for (const p of probes) {
    if (!inside(pbox(p.P))) return 'the wall';
    for (const r of SITE.fixed) if (polyOv(p.P, r) && p.z0 < r.h) return r.name;
    for (const o of others) {
      if (!polyOv(p.P, aabb(o))) continue;
      if (o.kind === 'rack') { for (const b of o.beams) if (p.z0 < b - 0.01 && p.z1 > b - BEAM_T + 0.01) return `${o.name} beam at ${fmt(b)}″ (${c ? 'load' : 'forks'} at ${fmt(p.z0)}–${fmt(p.z1)}″)`; continue; }
      if (p.forks && !c && isLiftable(o)) continue; // forks may slide under a liftable load
      const z0 = baseZ(o), z1 = z0 + env(o).h;
      if (p.z0 < z1 - 0.01 && p.z1 > z0 + 0.01) return o.name;
    }
  }
  return null;
}
export function tryPose(f, ch) { // apply a pose change if not blocked; returns null or reason
  const old = { x: f.x, y: f.y, rot: f.rot, forkZ: f.forkZ }; Object.assign(f, ch); f.forkZ = Math.max(0, Math.min(f.maxLift, f.forkZ)); resolve();
  const b = forkBlock(f); if (b) { Object.assign(f, old); resolve(); } return b;
}
export function pickCandidate(f) { // nearest liftable load in the fork zone, or null
  const L = forkLength(f);
  const cand = S.objects.filter(o => { if (!isLiftable(o) || (o.at && (o.at.fork || o.at.hand || byId(o.at.id).kind !== 'rack'))) return false; const l = toLocal(f, o.x, o.y); return Math.abs(l[0]) < 26 && l[1] > -L / 2 - 14 && l[1] < -L / 2 + f.forkLen + 14; });
  if (!cand.length) return null;
  cand.sort((a, b) => Math.abs(baseZ(a) - f.forkZ) - Math.abs(baseZ(b) - f.forkZ)); const o = cand[0], base = baseZ(o);
  return { o, base, ok: f.forkZ >= base - 1 && f.forkZ <= base + 6 };
}
export function pickup(f) {
  if (forkLoad(f)) return 'Already carrying a load.';
  const k = pickCandidate(f);
  if (!k) return 'No palletised load or fork-pocket equipment at the forks. Drive the forks under a load first.';
  if (!k.ok) return `Forks are at ${fmt(f.forkZ)}″ but ${k.o.name} sits at ${fmt(k.base)}″ — set fork height to about ${fmt(k.base)}″ first.`;
  k.o.at = { id: f.id, fork: true, rel: mod(Math.round((k.o.rot - f.rot) / 90) * 90, 360) }; resolve(); return null;
}
export function setDown(f) { // returns {err} or {msg}
  const c = forkLoad(f); if (!c) return { err: 'Not carrying anything.' };
  const others = S.objects.filter(o => o !== f && o !== c && o.kind !== 'zone' && !(o.at && o.at.hand)), keepAt = c.at;
  const rack = others.find(o => o.kind === 'rack' && !o.at && c.x > aabb(o).x0 && c.x < aabb(o).x1 && c.y > aabb(o).y0 && c.y < aabb(o).y1);
  const sq = mod(Math.round(c.rot / 90) * 90, 360);
  if (rack) {
    const da = mod(f.rot - rack.rot, 180); if (Math.min(da, 180 - da) > 20) return { err: 'Square the forklift up to the rack before releasing.' };
    const L = rackLevels(rack); let li = -1; for (let i = 0; i < L.length; i++) if (L[i] <= f.forkZ + 0.01) li = i;
    if (li < 0 || f.forkZ - L[li] > 12) return { err: `Forks at ${fmt(f.forkZ)}″: lower to within 12″ above a level (${L.map(fmt).join('″, ')}″) before releasing.` };
    const lv = toLocal(rack, c.x, c.y), lx = lv[0];
    const probe = { ...c, rot: sq, at: undefined }, fs = findSpan(rack, li, probe, lx); if (fs.err) return { err: fs.err };
    if (fs.dist > rackClear(rack) / rack.slots / 2 + 10) return { err: `Load is ${fmt(fs.dist)}″ off the nearest free spot it fits — line up with it first.` };
    const fit = fs.fit, si = fs.si;
    c.rot = sq; const lim = Math.abs(rack.d - alongAcross(c, rack)[1]) / 2 + 1; c.at = { id: rack.id, level: li, slot: si, ly: Math.round(Math.max(-lim, Math.min(lim, lv[1])) * 10) / 10 }; if (fs.span > 1) c.at.span = fs.span; resolve();
    return { msg: `Placed ${c.name} on ${rack.name}, level ${li} (${fmt(L[li])}″), position ${si + 1}${fs.span > 1 ? '–' + (si + fs.span) + ' (across ' + fs.span + ' positions)' : ''}.` + (fit.msgs.length ? ' Note: ' + fit.msgs.join('; ') + '.' : '') };
  }
  if (f.forkZ > 6) return { err: `Forks are at ${fmt(f.forkZ)}″ — lower to 6″ or less to set down on the floor.` };
  delete c.at; c.rot = sq; snapObj(c); const fw = dir(f, 0, -1);
  for (let i = 0; i < 20 && polyOv(bodyPoly(f), aabb(c)); i++) { c.x += fw[0] * 3; c.y += fw[1] * 3; snapObj(c); } // squaring the load to the grid must not push it into the truck
  const a = aabb(c); let hit = null;
  if (!inside(a)) hit = 'the wall';
  hit = hit || fixedBlock(a, env(c).h);
  for (const o of others) if (!o.at && o.kind !== 'forklift' && ov(a, aabb(o))) hit = o.name;
  if (hit) { c.at = keepAt; resolve(); return { err: `No room to set it down here — blocked by ${hit}.` }; }
  return { msg: `Set ${c.name} down on the floor.` };
}
export function alignTo(f, rack, li, si) { // geometric shortcut: does NOT check a traversable route
  const A = rackAisle(rack), s = rackAisle(rack, true).best.s, c = forkLoad(f), z = rackLevels(rack)[li]; // pick the open side by the building and equipment, not by loose pallets standing in the aisle
  f.rot = mod(rack.rot + (s > 0 ? 0 : 180), 360);
  const stored = slotLoad(rack, li, si), ref = c || stored;
  const ly = (() => { const L = forkLength(f); const ld = ref ? alongAcross(ref, f)[1] : f.forkLen; return -L / 2 + f.forkLen - ld / 2; })();
  const ld = ref ? alongAcross(ref, rack)[1] : f.forkLen;
  const fsA = c && !stored ? findSpan(rack, li, { ...c, rot: mod(Math.round(c.rot / 90) * 90, 360), at: undefined }, slotLx(rack, si)) : null;
  const t = toWorld(rack, stored && !c ? spanLx(rack, stored.at.slot, stored.at.span) : fsA && !fsA.err ? spanLx(rack, fsA.si, fsA.span) : slotLx(rack, si), stored && !c ? (stored.at.ly || 0) : s * (rack.d / 2 + 1 - ld / 2)), v = dir(f, 0, ly); f.x = t[0] - v[0]; f.y = t[1] - v[1];
  const bk = dir(f, 0, 1); for (let i = 0; i < 16 && polyOv(bodyPoly(f), aabb(rack)); i++) { f.x += bk[0]; f.y += bk[1]; } // never park the truck body inside the rack
  const want = c ? z + (li > 0 ? S.settings.liftClr + 2 : 0) : z; f.forkZ = Math.min(f.maxLift, want); resolve();
  const notes = []; if (want > f.maxLift) notes.push(`level needs forks at ${fmt(want)}″ but max lift is ${f.maxLift}″`);
  const b = forkBlock(f); if (b) notes.push(`this pose collides with ${b}`);
  if (A.best.dist < reqAisle()) notes.push(`only ${fmt(A.best.dist)}″ of aisle on that side`);
  return notes;
}

// ---- hand placement ---------------------------------------------------------
export function handPlace(o, p, li) {
  if (!isHand(o)) return 'Only un-palletised hand-loadable cartons/bins can be placed by hand.';
  const z = p.levels[li], next = p.levels[li + 1], clear = next === undefined ? Infinity : next - z - 1.5;
  if (o.h > clear) return `Too tall: ${fmt(o.h)}″ vs ${fmt(clear)}″ clear above this shelf.`;
  const items = children(p).filter(c => c.at.level === li);
  if (!packLevel(p, [...items, o])) return 'No room left on that shelf level.';
  o.at = { id: p.id, level: li }; S.objects.splice(S.objects.indexOf(o), 1); S.objects.push(o); resolve(); return null;
}
export function rackPlace(o, r, li, si) { // editor shortcut: put a liftable load straight onto a rack position (no forklift driving); wide loads take two or more positions
  if (!isLiftable(o)) return { err: `${o.name} has to be on a pallet (tick “On a 40 × 42 pallet”) before it can go on a pallet rack.` };
  const keepRot = o.rot; let best = null;
  for (const rot of [r.rot, mod(r.rot + 90, 360)]) { o.rot = rot; const fs = findSpan(r, li, o, slotLx(r, si)); if (fs.err) { best = best || fs; continue; } if (!best || best.err || fs.span < best.span || (fs.span === best.span && best.fit.lvl !== 'ok' && fs.fit.lvl === 'ok')) best = { ...fs, rot }; }
  if (best.err) { o.rot = keepRot; return { err: best.err }; }
  o.rot = best.rot; o.at = { id: r.id, level: li, slot: best.si }; if (best.span > 1) o.at.span = best.span; resolve();
  return { msg: `Placed ${o.name} on ${r.name}, level ${li}, position ${best.si + 1}${best.span > 1 ? '–' + (best.si + best.span) + ' (across ' + best.span + ' positions)' : ''}.` + (best.fit.msgs.length ? ' Note: ' + best.fit.msgs.join('; ') + '.' : '') };
}
export function rollIn(o) { // park a rolling cart in a free floor-level bay of the rack it was left in; returns {msg}|{err}|null
  if (!o.cart || o.at) return null; const r = S.objects.find(q => q.kind === 'rack' && !q.at && o.x > aabb(q).x0 && o.x < aabb(q).x1 && o.y > aabb(q).y0 && o.y < aabb(q).y1); if (!r) return null;
  const lx = toLocal(r, o.x, o.y)[0], order = [...Array(r.slots).keys()].sort((a, b) => Math.abs(slotLx(r, a) - lx) - Math.abs(slotLx(r, b) - lx));
  o.rot = mod(Math.round((o.rot - r.rot) / 90) * 90 + r.rot, 360);
  for (const si of order) { if (slotLoad(r, 0, si)) continue; const f = slotFit(r, 0, o); if (f.lvl === 'no') return { err: `${o.name} does not fit under ${r.name}: ${f.msgs[0]}.` }; o.at = { id: r.id, level: 0, slot: si }; resolve(); return { msg: `Rolled ${o.name} into ${r.name}, floor bay ${si + 1}.` }; }
  return { err: `No free floor bay in ${r.name}.` };
}
export function freeSpot(o, px, py) {
  const [fw, fd] = foot(o); let best = null, bd = 1e9;
  const blocks = [...SITE.fixed, ...S.objects.filter(q => q !== o && !q.at).map(aabb)];
  for (let x0 = 0; x0 + fw <= W; x0 += GRID) for (let y0 = 0; y0 + fd <= D; y0 += GRID) {
    const d = Math.hypot(x0 + fw / 2 - px, y0 + fd / 2 - py); if (d >= bd) continue;
    const a = { x0, x1: x0 + fw, y0, y1: y0 + fd }; if (blocks.some(b => ov(a, b))) continue; bd = d; best = a;
  }
  if (best) { o.x = best.x0 + fw / 2; o.y = best.y0 + fd / 2; return true; }
  o.x = px; o.y = py; snapObj(o); return false;
}
export function detach(o) { // take off rack/shelf/forks to a free floor spot nearby
  if (!o.at) return; const p = byId(o.at.id); delete o.at; freeSpot(o, p ? p.x : o.x, p ? p.y : o.y);
}

// ---- checks -----------------------------------------------------------------
export function conflicts() {
  const out = [], st = S.settings, fl = S.objects.filter(o => !o.at), P = (sev, msg, ...ids) => out.push({ sev, msg, ids });
  const rectOf = o => o.kind === 'forklift' ? bodyRect(o) : aabb(o);
  for (const o of fl) {
    const a = aabb(o);
    if (!inside(a)) P('err', `${o.name} extends outside the measured shell`, o.id);
    const hitR = r => o.kind === 'forklift' ? polyOv(envPoly(o), r) : ov(a, r);
    for (const r of SITE.fixed) if (r.slope && o.kind !== 'forklift' && ov(a, r)) { const cl = stairClear(r, a.y1); if (env(o).h > cl - 1) P('warn', a.y0 >= r.nookEnd ? `${o.name} overlaps the solid part of the stair wall (position estimated)` : `${o.name} (${fmt(env(o).h)}″ tall) does not fit in the under-stair nook there — about ${fmt(cl)}″ of headroom (nook size is estimated)`, o.id); }
    for (const r of SITE.fixed) if (!(r.slope && o.kind !== 'forklift') && hitR(r)) P(r.est ? 'warn' : 'err', `${o.name} overlaps ${r.name}${r.est ? ' — that geometry is provisional' : ''}`, o.id);
    for (const z of SITE.zones) if (hitR(z)) P('warn', `${o.name} sits in: ${z.name}`, o.id);
    if (st.mezz && a.y1 > REAR + 0.5 && env(o).h > SITE.mezzZ) P('warn', `${o.name} (${fmt(env(o).h)}″ tall) is under the provisional mezzanine (${SITE.mezzZ}″ est., unmeasured)`, o.id);
    if (env(o).h > SITE.ceilZ) P('err', `${o.name} (${fmt(env(o).h)}″) is taller than the ~${SITE.ceilZ / 12} ft ceiling (approximate)`, o.id);
    if (o.kind === 'site' && o.keepClear) { const k = keepZone(o); for (const q of fl) if (q !== o && ov(k, aabb(q))) P('warn', `${q.name} is inside the ${o.keepClear}″ keep-clear zone of ${o.name}`, q.id, o.id); }
  }
  for (let i = 0; i < fl.length; i++) for (let j = i + 1; j < fl.length; j++) {
    const a = fl[i], b = fl[j];
    if (a.kind === 'zone' || b.kind === 'zone') { const [z, o] = a.kind === 'zone' ? [a, b] : [b, a]; if (['rack', 'truck', 'site'].includes(o.kind) && ov(aabb(z), aabb(o))) P('warn', `${o.name} intrudes into ${z.name}`, o.id, z.id); continue; }
    const hit = a.kind === 'forklift' ? polyOv(bodyPoly(a), rectOf(b)) : b.kind === 'forklift' ? polyOv(bodyPoly(b), rectOf(a)) : ov(aabb(a), aabb(b));
    if (hit) { P('err', `${a.name} overlaps ${b.name}`, a.id, b.id); continue; }
    for (const [f, o] of [[a, b], [b, a]]) if (f.kind === 'forklift' && polyOv(forkPoly(f), aabb(o)) && !isLiftable(o) && o.kind !== 'rack' && f.forkZ < env(o).h) P('err', `${f.name} forks run into ${o.name}`, f.id, o.id);
  }
  for (const t of fl.filter(o => o.kind === 'truck' && o.mirrors > o.w)) {
    const mr = mirrorRect(t), bp = backInPath(t), tall = o => env(o).h >= 40;
    if (!inside(mr)) P('err', `${t.name}: open mirrors (${fmt(t.mirrors)}″ across) hit the wall where it is parked`, t.id);
    for (const r of SITE.fixed) if (ov(mr, r) || ov(bp.mirror, r)) P('warn', `${t.name}: mirrors would clip ${r.name} backing in (${fmt(t.mirrors)}″ wide with mirrors out)`, t.id);
    for (const o of fl) { if (o === t || o.kind === 'zone') continue; const a = o.kind === 'forklift' ? pbox(bodyPoly(o)) : aabb(o);
      if (ov(bp.body, a)) P('warn', `${o.name} is in the path ${t.name} backs in along`, o.id, t.id);
      else if (tall(o) && ov(mr, a)) P('err', `${t.name}: open mirror hits ${o.name}`, t.id, o.id);
      else if (tall(o) && ov(bp.mirror, a)) P('warn', `${t.name}: mirrors would clip ${o.name} while backing in (${fmt(t.mirrors)}″ wide with mirrors out)`, t.id, o.id); }
    if (bp.noseFront && (mr.x0 < SITE.garage.x0 || mr.x1 > SITE.garage.x1)) P('warn', `${t.name}: with mirrors out it is not lined up inside the overhead-door opening (opening position is estimated)`, t.id);
    for (const c of children(t)) { const a = aabb(c), b = aabb(t), side = Math.max(b.x0 - a.x0, a.x1 - b.x1, 0), sideY = Math.max(b.y0 - a.y0, a.y1 - b.y1, 0); if (!inside(a)) P('err', `${c.name} on ${t.name} sticks out through the wall`, c.id, t.id);
      for (const o of fl) if (o !== t && o.kind !== 'zone' && env(o).h > baseZ(c) && ov(a, o.kind === 'forklift' ? pbox(bodyPoly(o)) : aabb(o))) P('err', `${c.name} on ${t.name} overhangs into ${o.name}`, c.id, o.id); }
    for (const c of children(t)) if (st.mezz && aabb(t).y1 > REAR && baseZ(c) + env(c).h > SITE.mezzZ) P('warn', `${c.name} on ${t.name} stands ${fmt(baseZ(c) + env(c).h)}″ high — above the provisional mezzanine underside`, c.id, t.id);
  }
  for (const f of fl.filter(o => o.kind === 'forklift')) { const c = forkLoad(f); if (c && st.mezz && aabb(c).y1 > REAR && f.forkZ + env(c).h > SITE.mezzZ) P('warn', `Raised load on ${f.name} is above the provisional mezzanine underside`, f.id); }
  const q = reqAisle(), src = st.reqAisle ? 'your required stacking aisle' : 'naive lower bound (not a forklift spec)';
  for (const r of fl.filter(o => o.kind === 'rack')) {
    const A = rackAisle(r);
    for (const z of fl.filter(o => o.kind === 'zone')) if (ov(accessZone(r), aabb(z))) P('warn', `${z.name} lies inside the forklift access zone of ${r.name} — repair work and rack loading would share the same floor`, z.id, r.id);
    if (A.best.dist < q - 0.01) P('warn', `${r.name}: clear aisle ${fmt(A.best.dist)}″ (${ftin(A.best.dist)}) to ${A.best.what} is below ${fmt(q)}″ — ${src}`, r.id);
    rackLevels(r).forEach((z, li) => { for (let si = 0; si < r.slots; si++) { const l = slotLoad(r, li, si); if (!l || l.at.slot !== si) continue; const ft = slotFit(r, li, l);
      if (r.floorClear && li === 0 && !l.cart) P('warn', `${l.name} is on the floor level of ${r.name}, which is meant to stay clear for rolling drone carts`, l.id, r.id);
      if (ft.lvl === 'no') P('err', `${l.name} in ${r.name} L${li}/P${si + 1}: ${ft.msgs[0]}`, l.id, r.id); else if (ft.msgs.length) P('warn', `${l.name} in ${r.name} L${li}/P${si + 1}: ${ft.msgs.join('; ')}`, l.id); } });
    for (const l of children(r)) if (l.at.slot + (l.at.span || 1) - 1 >= r.slots || l.at.level >= rackLevels(r).length) P('err', `${l.name} is assigned to a rack position that no longer exists`, l.id, r.id);
  }
  const nb = S.objects.filter(o => o.battery).length; if (nb) P('info', `${nb} battery carton(s) in the layout — battery storage needs a separate fire/storage review`);
  return out;
}

export function metrics() {
  const fl = S.objects.filter(o => !o.at), racks = fl.filter(o => o.kind === 'rack'); const area = o => { const [a, b] = foot(o); return a * b / 144; };
  let pos = 0, occ = 0, bays = 0, inBays = 0; for (const r of racks) { const ch = children(r); pos += (rackLevels(r).length - (r.floorClear ? 1 : 0)) * r.slots; occ += ch.filter(c => !(r.floorClear && c.at.level === 0)).reduce((n, c) => n + (c.at.span || 1), 0); if (r.floorClear) { bays += r.slots; inBays += ch.filter(c => c.at.level === 0).length; } }
  const c = conflicts(), aisles = racks.map(r => rackAisle(r).best.dist);
  const inv = {}; for (const o of S.objects) if (o.kind === 'load' || o.kind === 'pallet') { const k = inv[o.type] || (inv[o.type] = { scene: 0, stored: 0 }); k.scene++; if (o.at && !o.at.fork && !o.at.hand) k.stored++; }
  const major = ['dronecart', 't100', 't70p', 't50', 't25p', 'roadrunner']; let tgt = 0, placed = 0, stored = 0;
  for (const k of major) { tgt += S.targets[k] || 0; placed += Math.min(S.targets[k] || 0, inv[k]?.scene || 0); stored += inv[k]?.stored || 0; }
  return {
    floor: W * D / 144, repair: fl.filter(o => o.type === 'repairzone').reduce((s, o) => s + area(o), 0), shoot: fl.filter(o => o.type === 'shootzone').reduce((s, o) => s + area(o), 0), equip: fl.filter(o => !['load', 'pallet', 'forklift', 'truck', 'zone'].includes(o.kind)).reduce((s, o) => s + area(o), 0),
    vehicles: fl.filter(o => ['forklift', 'truck'].includes(o.kind)).reduce((s, o) => s + area(o), 0),
    loads: fl.filter(o => ['load', 'pallet'].includes(o.kind)).reduce((s, o) => s + area(o), 0),
    racks: racks.length, pos, occ, bays, inBays, shelves: fl.filter(o => o.kind === 'shelf').length,
    minAisle: aisles.length ? Math.min(...aisles) : null, errs: c.filter(x => x.sev === 'err').length, warns: c.filter(x => x.sev === 'warn').length,
    inv, tgt, placed, stored, conflicts: c,
  };
}

// ---- presets & migration ------------------------------------------------------
function P(type, x0, y0, rot = 0, props = {}) { const o = make(type, { rot, ...props }); const [fw, fd] = foot(o); o.x = x0 + fw / 2; o.y = y0 + fd / 2; S.objects.push(o); return o; }
function stock() { // fill racks/shelves so the layout starts with realistic contents
  const racks = S.objects.filter(o => o.kind === 'rack');
  for (const k of ['roadrunner', 't100', 't70p', 't50', 't25p']) { let n = (S.targets[k] || 0) - S.objects.filter(o => o.type === k).length;
    for (const r of racks) rackLevels(r).forEach((z, li) => { for (let si = 0; si < r.slots && n > 0; si++) { if (slotLoad(r, li, si)) continue; const o = make(k, { rot: r.rot }); if ((r.floorClear && li === 0) || slotFit(r, li, o).lvl === 'no' || (k === 'roadrunner' && li > 0)) { S.seq--; continue; } o.at = { id: r.id, level: li, slot: si }; S.objects.push(o); n--; } }); }
  const put = (type, p, li) => { const o = make(type); S.objects.push(o); if (handPlace(o, p, li)) { S.objects.splice(S.objects.indexOf(o), 1); S.seq--; } };
  S.objects.filter(o => ['ezrect', 'cat77', 'atlas77'].includes(o.type)).forEach((p, i) => { put('carton', p, 1); put('carton', p, 1); put('c12000', p, 2); put(i ? 'cooling' : 'nozzle', p, 3); put('db2160', p, 0); put('db2160', p, 0); });
  for (const p of S.objects.filter(o => o.type === 'partsbin')) for (let li = 0; li < 4; li++) for (let i = 0; i < 3; i++) put('bin', p, li);
  const ft = S.objects.find(o => o.type === 'foldtable'); if (ft) { put('c12000', ft, 0); put('bin', ft, 0); }
  const b = S.objects.find(o => o.type === 'bench'); if (b) { put('bin', b, 0); put('carton', b, 0); }
  resolve();
}
export function preset(key) {
  const prev = S; S = newState(); const common = () => { P('elecpanel', 120, 0); const t = P('truck', 36, 444); const rr = make('roadrunner', { at: { id: t.id, bed: true } }); S.objects.push(rr); resolve(); };
  const park = () => P('forklift', 126, 432), bay = (x0, y0) => P('repairzone', x0, y0, 0, { name: 'Repair bay' });
  const floorStuff = (dx, dy) => { P('t100open', dx, dy); P('t50', 120, 378); for (const [x, y] of [[36, 300], [66, 294], [36, 330]]) P('carton', x, y); stock(); };
  const service = () => { // rear zone: shelving on the left wall, repair bay centre-left, shooting corner beside the bathroom
    P('repairzone', 24, 138, 0, { w: 114, d: 144, name: 'Repair bay' }); P('cat77', 0, 138, 90); P('atlas77', 0, 215, 90); P('partsbin', 0, 292, 90);
    P('shootzone', 138, 190, 0, { name: 'Shooting area' }); P('backdrop10', 242, 190, 90); P('backdrop5', 180, 294, 180); P('softbox', 155, 192, 270); P('softbox', 155, 250, 270); P('foldtable', 196, 194, 90);
    P('bench', 174, 406); P('toolcab', 168, 576); park(); common(); for (const y of [432, 480, 528]) P('dronecart', 168, y); floorStuff(24, 146); };
  if (key === 'A') { S.name = 'A · Rear racks + separate repair bay';
    P('rack108', 6, 12, 90, { name: 'Rack L1' }); P('rack108', 204, 12, 90, { name: 'Rack R1' }); service();
  } else if (key === 'B') { S.name = 'B · Deep Road Runner bay + rack + repair bay';
    P('rack120d', 6, 12, 90, { name: 'Deep rack L1' }); P('rack108', 204, 12, 90, { name: 'Rack R1' }); service();
  } else if (key === 'C') { S.name = 'C · Maximum racks, repair bay shares the aisle';
    P('rack108', 6, 12, 90, { name: 'Rack L1' }); P('rack108', 6, 126, 90, { name: 'Rack L2' }); P('rack108', 204, 12, 90, { name: 'Rack R1' }); P('rack108', 204, 126, 90, { name: 'Rack R2' });
    bay(57, 150); P('ezrect', 234, 246, 90); P('cat77', 0, 246, 90); P('atlas77', 0, 323, 90); P('foldtable', 66, 324, 90); P('bench', 186, 438, 90); P('toolcab', 192, 510, 90); P('partsbin', 198, 558, 90); park(); common(); P('dronecart', 126, 570); P('dronecart', 126, 618); P('dronecart', 126, 666); floorStuff(66, 158);
  } else { S.name = 'Empty shell'; P('forklift', 126, 432); common(); }
  const s = S; S = prev; return s;
}
export function migrate(j) { // returns {state, notes}
  if (j && j.format === 'landrone-warehouse-v2' && Array.isArray(j.objects)) {
    if ((j.rev || 0) < 5) { for (const o of j.objects) if (o.type === 'rack120d' && Array.isArray(o.beams) && o.beams.length === 1 && o.beams[0] === 78 && !j.objects.some(c => c.at && c.at.id === o.id && c.at.level === 1)) o.beams = [60, 120]; }
    if ((j.rev || 0) < 4) { for (const o of j.objects) if (o.kind === 'rack' && o.floorClear === undefined) o.floorClear = true; }
    if ((j.rev || 0) < 3) { for (const o of j.objects) if (o.kind === 'truck' && o.mirrors === undefined) { o.mirrors = Math.max(96, o.w + 12); o.bedZ = 34; } }
    if (!j.rev) { for (const o of j.objects) if (o.kind === 'rack' && (o.h === 168 || o.h === 144) && Math.max(0, ...(o.beams || [])) <= 120) o.h = 120; } j.rev = 5; // racks switched to 10 ft frames at the owner's request
    j.settings = { ...DEFAULT_SETTINGS, ...(j.settings || {}) }; j.targets = { ...DEFAULT_TARGETS, ...(j.targets || {}) }; return { state: j, notes: [] };
  }
  const list = j && (j.scene || j.objects || j.items); if (!Array.isArray(list)) throw new Error('Not a recognised Landrone layout file.');
  // Best-effort v1 import: the original starter file was not available when this was written, so field names are guessed.
  const prev = S; S = newState(j.name || 'Imported v1 layout'); const notes = ['Imported from v1 with a best-effort mapping — check positions, rack levels and loads.']; let skipped = 0;
  const guess = t => { t = String(t || '').toLowerCase(); const m = [['road', 'roadrunner'], ['t100 sp', 'spreader'], ['spreader', 'spreader'], ['t100', 't100'], ['t70', 't70p'], ['t50', 't50'], ['t25', 't25p'], ['fork', 'forklift'], ['truck', 'truck'], ['gmc', 'truck'], ['sierra', 'truck'], ['120', 'rack120d'], ['108', 'rack108'], ['96', 'rack96'], ['single', 'rack60'], ['rack60', 'rack60'], ['trinity', 'trinity'], ['gorilla', 'gorilla'], ['ez', 'ezrect'], ['bin shelf', 'partsbin'], ['parts-bin', 'partsbin'], ['partsbin', 'partsbin'], ['bench', 'bench'], ['tool', 'toolcab'], ['db2160', 'db2160'], ['battery', 'db2160'], ['charger', 'c12000'], ['nozzle', 'nozzle'], ['cool', 'cooling'], ['lift', 'lifting'], ['carton', 'carton'], ['bin', 'bin'], ['pallet rack', 'rack108'], ['rack', 'rack108'], ['pallet', 'pallet'], ['shelf', 'ezrect']]; for (const [k, v] of m) if (t.includes(k)) return v; return null; };
  for (const it of list) {
    if (!it || typeof it !== 'object') { skipped++; continue; }
    const type = guess(it.type) || guess(it.key) || guess(it.name) || 'custom', n = v => (typeof v === 'number' && isFinite(v) ? v : undefined);
    const o = make(type); if (it.name) o.name = String(it.name);
    for (const k of ['x', 'y', 'w', 'd', 'h']) if (n(it[k]) !== undefined) o[k] = it[k];
    const r = n(it.rot ?? it.rotation ?? it.r); if (r !== undefined) o.rot = mod(Math.round(r / 90) * 90, 360);
    if (o.kind === 'rack') { const b = it.beams || it.levels; if (Array.isArray(b) && b.every(v => typeof v === 'number')) o.beams = b.filter(v => v > 0); }
    if (o.kind === 'load' && (it.pallet || it.palletized)) o.pallet = true;
    if (o.kind === 'forklift' && n(it.forkZ) !== undefined) o.forkZ = it.forkZ;
    S.objects.push(o);
  }
  if (skipped) notes.push(`${skipped} entries could not be read.`);
  notes.push('Rack/shelf attachments from v1 are not carried over: loads are imported at their saved floor coordinates.');
  const s = S; S = prev; return { state: s, notes };
}
