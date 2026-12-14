// The ear cross-section drawn like a medical illustration: a frontal (coronal) cut through the right ear, seen from the
// front (outside of the head on the left, the middle of the head on the right). Everything is in the old 1024 x 1024
// canvas coordinates (drawn at 2048 for detail), so the animated parts (eardrum, tube, air) keep their places.
//  - outer ear: the auricle with its elastic cartilage (the lobule has none), the S-shaped ear canal: the outer third in
//    cartilage with hairs and wax glands, the inner two thirds in bone; its floor is longer because the eardrum is tilted.
//  - eardrum (animated, in scene.ts) between the annulus knobs; above it the pars flaccida and the scutum.
//  - middle ear: the tall air room lined with mucosa (attic above the drum, hypotympanum below), the medial wall with the
//    promontory, the oval window (stapes footplate) and the round window; chorda tympani crossing; tensor tympani muscle.
//  - ossicles (ossTex, on their own layer that rocks with the drum): malleus, incus, stapes, their tendons and ligament.
//  - inner ear in the dense otic capsule: vestibule with utricle and saccule, the three semicircular canals with ampullae,
//    the cochlea (2.75 turns, scalae + cochlear duct), the vestibulocochlear nerve and the facial nerve in the internal
//    acoustic meatus.
//  - Eustachian tube: bony part from the middle ear, isthmus, cartilaginous part with its cartilage hook and the tensor
//    veli palatini muscle (it opens the tube when you swallow), ending at the torus tubarius in the nasopharynx.
//  - around: the temporal bone (squama, mastoid air cells), temporalis muscle, dura and temporal lobe above the thin roof
//    (tegmen), internal carotid artery and jugular bulb below, neck muscles, skin and fat.
import * as THREE from "three";
import { ctex } from "../bridge/paint";

type P = [number, number];
const LINE = "#4a3326";
type G = CanvasRenderingContext2D;

/** smooth path through points (Catmull-Rom as Bezier) */
const sm = (g: G, pts: P[], close = true) => {
  const n = pts.length, at = (i: number) => (close ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    g.bezierCurveTo(p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6, p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]);
  }
  if (close) g.closePath();
};
const fillS = (g: G, pts: P[], fill: string | CanvasGradient, lw = 2.5, stroke = LINE) => { sm(g, pts); g.fillStyle = fill; g.fill(); if (lw > 0) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } };
const line = (g: G, pts: P[], lw: number, c: string, close = false) => { sm(g, pts, close); g.lineWidth = lw; g.strokeStyle = c; g.stroke(); };
const ell = (g: G, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, lw = 2.5, stroke = LINE, rot = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (lw > 0) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
};
/** draw inside a smooth closed region */
const inside = (g: G, pts: P[], draw: () => void) => { g.save(); sm(g, pts); g.clip(); draw(); g.restore(); };
const rad = (g: G, x: number, y: number, r: number, a: string, b: string) => { const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
/** points along a polyline */
const along = (pts: P[], u: number): P => {
  const L: number[] = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const d = u * L[L.length - 1]; let k = 1; while (k < pts.length - 1 && L[k] < d) k++;
  const f = (d - L[k - 1]) / (L[k] - L[k - 1] || 1); return [pts[k - 1][0] + (pts[k][0] - pts[k - 1][0]) * f, pts[k - 1][1] + (pts[k][1] - pts[k - 1][1]) * f];
};
/** a tube of varying width along a path (outline, fill, optional centre line) */
const tubeStroke = (g: G, pts: P[], w0: number, w1: number, fill: string, edge = LINE, n = 60) => {
  for (const [extra, c] of [[4, edge], [0, fill]] as const) {
    for (let i = 0; i < n; i++) {
      const a = along(pts, i / n), b = along(pts, (i + 1) / n);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineCap = "round"; g.lineWidth = w0 + (w1 - w0) * (i / n) + extra; g.strokeStyle = c; g.stroke();
    }
  }
};

// ---------------- key outlines (canvas px) ----------------
/** lateral skin surface of the head, top to bottom (the auricle hangs off it at y 250..770) */
const SURF: P[] = [[178, 0], [172, 120], [170, 250], [174, 468], [174, 548], [172, 770], [190, 900], [215, 1024]];
/** the floor of the middle cranial fossa (above: dura + temporal lobe) */
const FOSSA: P[] = [[262, 0], [270, 150], [282, 262], [330, 292], [430, 286], [520, 272], [600, 262], [700, 236], [800, 210], [900, 196], [1024, 188]];
const CANAL_UP: P[] = [[174, 468], [230, 458], [290, 470], [350, 468], [410, 458], [470, 445]];
const CANAL_LO: P[] = [[505, 566], [440, 560], [380, 552], [320, 549], [260, 556], [210, 552], [174, 548]];
const CAVITY: P[] = [
  [492, 318], [540, 300], [580, 298], [602, 326], [611, 380], [610, 446], [612, 494], [598, 520], [594, 548], [606, 574],
  [616, 600], [618, 622], [612, 630], [598, 626], [572, 640], [540, 640], [516, 618], [505, 566], [470, 445], [482, 418], [486, 360],
];
const TUBE_PATH: P[] = [[600, 612], [650, 686], [700, 760], [750, 832], [800, 905], [830, 990], [838, 1024]];
const COCH: P = [800, 556];

export const earTex = () => ctex("xear2", 2048, 2048, (g, r) => {
  g.scale(2, 2); g.lineJoin = "round"; g.lineCap = "round";
  const head: P[] = [...SURF, [1024, 1024], [1024, 0]];
  // ---- base: subcutaneous fat / soft tissue over the whole slab
  fillS(g, head, "#f1d79c", 0);
  inside(g, head, () => {
    for (let i = 0; i < 900; i++) { const x = r() * 1024, y = r() * 1024; ell(g, x, y, 5 + 6 * r(), 4 + 5 * r(), "rgba(232,196,120,0.5)", 0.8, "rgba(170,130,70,0.35)"); }
    // ---- neck muscles below the skull base (posterior belly of digastric etc.)
    const neck: P[] = [[200, 860], [380, 900], [560, 840], [690, 800], [760, 860], [790, 1024], [215, 1024]];
    fillS(g, neck, "#b9524b", 2);
    inside(g, neck, () => { for (let i = 0; i < 70; i++) { const y = 840 + i * 3; line(g, [[190, y + 40], [500, y + 8], [800, y + 30]], 1.2, "rgba(120,30,30,0.45)"); } });
    // ---- temporalis muscle on the squama (fibres running down to the jaw)
    const temp: P[] = [[176, 0], [258, 0], [266, 150], [262, 300], [236, 380], [192, 360], [178, 250]];
    fillS(g, temp, "#c0574f", 2);
    inside(g, temp, () => { for (let i = 0; i < 30; i++) line(g, [[180 + i * 3, 0], [190 + i * 2.6, 200], [200 + i * 1.6, 380]], 1.1, "rgba(110,25,25,0.5)"); });
    line(g, [[180, 0], [184, 250], [196, 362]], 3, "#e9e2d6"); // its fascia
    // ---- dura + temporal lobe above the thin roof
    const brainR: P[] = [[262, 0], ...FOSSA, [1024, 0]];
    // temporal lobe cut across: grey matter (cortex) folded into gyri around the white matter
    fillS(g, brainR, "#d6aaa6", 0);
    const fy = (x: number) => { let k = 1; while (k < FOSSA.length - 1 && FOSSA[k][0] < x) k++; const a = FOSSA[k - 1], b = FOSSA[k]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
    const wm: P[] = [[262, -10]]; const sulci: number[] = [];
    for (let x = 290, k = 0; x < 1030; x += 76 + ((k * 37) % 22), k++) {
      const d = 70 + ((k * 13) % 20);
      wm.push([x + 6, fy(x) - 46], [x + 20, fy(x + 20) - 28], [x + 38, fy(x + 38) - 24], [x + 56, fy(x + 56) - 28], [x + 68, fy(x + 68) - d * 0.75], [x + 72, fy(x + 72) - d]);
      sulci.push(x + 72);
    }
    wm.push([1040, -10]);
    inside(g, brainR, () => {
      sm(g, wm); g.fillStyle = "#f2e6df"; g.fill(); g.lineWidth = 1.4; g.strokeStyle = "#b88c88"; g.stroke();
      for (const x of sulci) line(g, [[x - 2, fy(x) + 4], [x, fy(x) - 30], [x + 2, fy(x) - 74]], 2.2, "#8f5a56");
      for (let i = 0; i < 10; i++) { const x = 300 + r() * 700, y = 20 + r() * 70; line(g, [[x, y], [x + 14, y + 6], [x + 24, y + 2]], 1.6, "#c98e88"); } // small vessels
    });
    line(g, FOSSA, 9, "#a9b6c6"); line(g, FOSSA, 2, "#6f7c8c"); // dura
    // ---- temporal bone (squama, petrous part, mastoid, tympanic plate)
    const bone: P[] = [
      [258, 0], [270, 0], [278, 150], [288, 266], [330, 300], [430, 294], [520, 280], [600, 270], [700, 244], [800, 218], [900, 204], [1024, 196],
      [1024, 868], [930, 860], [840, 830], [770, 790], [706, 772], [640, 778], [560, 800], [470, 850], [390, 892], [318, 868], [268, 780],
      [250, 650], [256, 570], [262, 548], [262, 470], [252, 420], [262, 300], [262, 150],
    ];
    const bg = g.createLinearGradient(260, 0, 1024, 900); bg.addColorStop(0, "#efe3c8"); bg.addColorStop(1, "#e3d3b2");
    fillS(g, bone, bg, 3);
    inside(g, bone, () => {
      for (let i = 0; i < 2600; i++) { const x = 250 + r() * 780, y = r() * 900; g.fillStyle = r() < 0.5 ? "rgba(196,172,128,0.35)" : "rgba(255,250,236,0.45)"; g.fillRect(x, y, 1.5 + 2 * r(), 1.5 + 2 * r()); }
      // the dense otic capsule around the inner ear
      ell(g, 730, 470, 175, 165, "rgba(250,245,232,0.75)", 0);
      // mastoid air cells (honeycomb) in the lower outer part, and a few around the tube
      for (let i = 0; i < 70; i++) {
        const x = 285 + r() * 200, y = 600 + r() * 260; if (y > 860 - (x - 285) * 0.2) continue;
        const n = 6, R0 = 8 + r() * 13, pts: P[] = [];
        for (let k = 0; k < n; k++) { const a = (k / n) * 6.28 + r() * 0.4; pts.push([x + R0 * (0.8 + 0.3 * r()) * Math.cos(a), y + R0 * (0.8 + 0.3 * r()) * Math.sin(a)]); }
        fillS(g, pts, "#fbf8f2", 1.6, "#b89a6e");
      }
      // cortical edges
    });
    sm(g, bone); g.lineWidth = 3; g.strokeStyle = LINE; g.stroke();
    // ---- internal carotid artery (carotid canal) and jugular bulb below the middle ear floor
    ell(g, 868, 740, 34, 30, "#f0e6d2", 2.5); ell(g, 868, 740, 28, 24, rad(g, 868, 740, 28, "#e2554c", "#9e1f1d"), 2, "#6e1210");
    ell(g, 560, 718, 40, 32, "#f0e6d2", 2.5); ell(g, 560, 718, 34, 26, rad(g, 560, 718, 34, "#5e82c9", "#25427f"), 2, "#1a2c55");
    g.save(); g.translate(-30, 0);
    // ---- internal acoustic meatus with the facial nerve (VII) and the vestibulocochlear nerve (VIII)
    fillS(g, [[836, 420], [1060, 400], [1060, 520], [836, 506]], "#e9d9c2", 2);
    tubeStroke(g, [[740, 450], [800, 452], [870, 446], [1060, 440]], 18, 30, "#f2d14b"); // vestibular part of VIII
    tubeStroke(g, [[812, 548], [860, 500], [930, 470], [1060, 470]], 20, 30, "#f0c63a"); // cochlear part of VIII
    for (let i = 0; i < 8; i++) line(g, [[850 + i * 20, 444 + (i % 2) * 6], [880 + i * 20, 447]], 1, "rgba(150,110,20,0.6)");
    tubeStroke(g, [[870, 428], [960, 418], [1060, 414]], 10, 12, "#f7e08a"); // facial nerve (VII) above
    g.restore();
    // ---- the middle ear: mucosa-lined air room
    const cg = g.createLinearGradient(480, 300, 640, 640); cg.addColorStop(0, "#fff7f2"); cg.addColorStop(1, "#fbe6e1");
    fillS(g, CAVITY, cg, 0);
    sm(g, CAVITY); g.lineWidth = 7; g.strokeStyle = "#eaa9a3"; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = LINE; g.stroke();
    g.save(); g.translate(-30, 0);
    // promontory (bulge of the cochlea's basal turn) on the medial wall
    fillS(g, [[640, 500], [626, 522], [622, 548], [634, 572], [648, 560], [648, 510]], "#f3d9cf", 2);
    // round window (membrane) at the bottom of its niche
    line(g, [[642, 584], [652, 600], [646, 616]], 3, "#9ec7dd"); line(g, [[642, 584], [652, 600], [646, 616]], 1, LINE);
    // facial nerve (VII) in its canal above the oval window; lateral canal prominence above it
    ell(g, 646, 418, 11, 9, "#f7e08a", 2);
    // tensor tympani muscle in its semicanal above the tube
    ell(g, 664, 634, 16, 11, "#c0574f", 2, LINE, 0.9);
    g.restore();
    // chorda tympani crossing the middle ear (between malleus and incus)
    line(g, [[486, 446], [520, 432], [560, 428], [602, 436]], 3.2, "#f2d14b"); line(g, [[486, 446], [520, 432], [560, 428], [602, 436]], 0.8, "#8a6a12");
    // scutum (bony spur over the attic) and the annulus knobs that hold the eardrum
    fillS(g, [[470, 445], [482, 416], [490, 420], [480, 447]], "#e8d9bb", 2);
    ell(g, 470, 446, 6, 6, "#d8c3a0", 2); ell(g, 505, 566, 6, 6, "#d8c3a0", 2);
    g.save(); g.translate(-30, 0);
    // ---- inner ear: bony labyrinth (perilymph blue) + membranous labyrinth (endolymph, lilac)
    const PERI = "#cfe6f2", MEMB = "#d9a8cf";
    // semicircular canals: posterior (deeper, paler), superior (vertical loop), lateral (seen edge-on)
    const loop = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, alpha = 1): P[] => {
      const pts: P[] = []; for (let k = 0; k <= 40; k++) { const a = a0 + (a1 - a0) * (k / 40); pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
      g.globalAlpha = alpha; tubeStroke(g, pts, w, w, PERI, LINE, 40); line(g, pts, w * 0.35, MEMB); g.globalAlpha = 1; return pts;
    };
    loop(786, 368, 42, 74, 1.2, 1.2 + 5.3, 16, 0.75);
    loop(712, 340, 46, 76, 1.9, 1.9 + 5.5, 18);
    loop(706, 404, 70, 20, 2.2, 2.2 + 5.5, 16);
    // ampullae (swellings where each canal meets the vestibule)
    for (const [x, y] of [[672, 412], [734, 418], [652, 400]] as P[]) ell(g, x, y, 13, 11, PERI, 2.2);
    // vestibule (irregular bony chamber) with the utricle (up, joined to the canals) and the saccule (down, joined to the
    // cochlear duct by the ductus reuniens)
    fillS(g, [[656, 432], [684, 418], [716, 424], [732, 448], [728, 486], [712, 512], [680, 516], [656, 498], [650, 466]], PERI, 2.5);
    // membranous labyrinth as one continuous sac: canal ducts -> utricle -> utriculosaccular duct -> saccule -> ductus
    // reuniens -> cochlear duct
    tubeStroke(g, [[672, 412], [680, 436], [700, 448], [690, 470], [696, 492], [716, 522], [734, 548]], 15, 7, MEMB, "#8a5a7a", 50);
    tubeStroke(g, [[734, 418], [716, 440], [700, 448]], 8, 12, MEMB, "#8a5a7a", 20);
    line(g, [[684, 446], [702, 452]], 2, "#7a3a6a"); line(g, [[690, 488], [702, 500]], 2, "#7a3a6a"); // maculae
    // cochlea: 2.75 turns, scala vestibuli + scala tympani with the cochlear duct between them, the modiolus in the middle
    const turns = 2.75, spiral: P[] = [];
    for (let k = 0; k <= 160; k++) { const u = k / 160, a = Math.PI + u * turns * 2 * Math.PI, rr = 92 * (1 - 0.82 * u); spiral.push([COCH[0] + rr * Math.cos(a), COCH[1] + rr * 0.92 * Math.sin(a)]); }
    line(g, [[650, 600], [690, 575], spiral[0]], 30, LINE); line(g, [[650, 600], [690, 575], spiral[0]], 25, PERI); // basal turn hook to the round window
    const seg = (i: number, ww: number, c: string) => { const a = spiral[i], b = spiral[i + 1]; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineWidth = ww; g.strokeStyle = c; g.stroke(); };
    const cw = (i: number) => 25 * (1 - 0.6 * (i / 160));
    for (let i = 0; i < 160; i++) seg(i, cw(i) + 4, LINE);
    for (let i = 0; i < 160; i++) seg(i, cw(i), "#dcecf5");
    for (let i = 0; i < 160; i++) seg(i, cw(i) * 0.3, "#e2a0c0");     // cochlear duct (scala media) between the two scalae
    for (let i = 0; i < 160; i++) seg(i, 1.1, "#7a4a6a");             // basilar membrane / spiral lamina
    ell(g, COCH[0] + 4, COCH[1] - 2, 12, 9, "#f7ecd8", 1.6); // modiolus core
    line(g, [[COCH[0] + 6, COCH[1] - 4], [812, 548]], 4, "#f0c63a");
    g.restore();
    // ---- Eustachian tube: bony part, isthmus, cartilaginous part with its cartilage and the tensor veli palatini
    const lowT = TUBE_PATH.slice(2);
    // nasopharynx (the back of the nose / top of the throat)
    const naso: P[] = [[770, 900], [880, 870], [1024, 880], [1024, 1024], [780, 1024]];
    fillS(g, naso, "#d98a8f", 3);
    fillS(g, [[790, 920], [900, 900], [1024, 912], [1024, 1024], [800, 1024]], "#8d3b42", 0);
    ell(g, 838, 1000, 34, 22, "#e4a0a3", 2.5); // torus tubarius around the opening
    // tensor veli palatini (lateral/lower side) and the cartilage hook (medial/upper side)
    const off = (pts: P[], d: number): P[] => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [p[0] - (dy / L) * d, p[1] + (dx / L) * d]; });
    tubeStroke(g, off(lowT, 30), 20, 26, "#c0574f"); for (let i = 0; i < 6; i++) line(g, off(lowT, 22 + i * 3), 0.9, "rgba(110,25,25,0.6)");
    tubeStroke(g, off(lowT, -26), 14, 20, "#dfe9ef");
    // the lumen (mucosa) all along, narrowest at the isthmus
    tubeStroke(g, TUBE_PATH, 30, 40, "#f1b9b6", LINE, 80);
    line(g, TUBE_PATH, 8, "#d9878a");
    // ---- the ear canal: lining skin, cartilage around the outer third, hairs and wax glands, bony inner part
    const canal: P[] = [...CANAL_UP, ...CANAL_LO];
    inside(g, [[170, 400], [300, 400], [300, 620], [170, 620]], () => {
      line(g, [[178, 440], [240, 430], [300, 446]], 13, "#dfe9ef"); line(g, [[178, 440], [240, 430], [300, 446]], 2, LINE);
      line(g, [[178, 578], [240, 584], [300, 574]], 13, "#dfe9ef"); line(g, [[178, 578], [240, 584], [300, 574]], 2, LINE);
      for (let i = 0; i < 22; i++) { const x = 185 + r() * 110; ell(g, x, 450 + r() * 8 - (r() < 0.5 ? 0 : -130), 3.5, 2.5, "#c98a35", 0.8); }
    });
    sm(g, canal); g.fillStyle = "#fde9e1"; g.fill();
    sm(g, canal); g.lineWidth = 8; g.strokeStyle = "#e9a495"; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = LINE; g.stroke();
    for (let i = 0; i < 26; i++) { // hairs in the outer third
      const top = i % 2 === 0, x = 186 + (i >> 1) * 9, y = top ? 462 + (x - 174) * 0.02 : 552 - (x - 174) * 0.02;
      line(g, [[x, y], [x + 7, y + (top ? 13 : -13)]], 1.3, "#5a3a26");
    }
    // ---- the auricle (outer ear): skin over elastic cartilage; the lobule (bottom) has only fat
    const pinna: P[] = [[172, 262], [128, 222], [80, 196], [44, 214], [46, 262], [88, 300], [112, 352], [138, 420], [174, 466],
      [174, 550], [140, 576], [116, 626], [96, 690], [82, 752], [104, 790], [146, 790], [172, 768]];
    fillS(g, pinna, "#f2c3a3", 3);
    line(g, [[164, 272], [124, 236], [84, 214], [62, 228], [70, 262], [104, 300], [126, 352], [150, 420], [168, 456]], 8, "#dfe9ef");
    line(g, [[164, 272], [124, 236], [84, 214], [62, 228], [70, 262], [104, 300], [126, 352], [150, 420], [168, 456]], 1.4, LINE);
    line(g, [[168, 560], [140, 590], [124, 640]], 8, "#dfe9ef"); line(g, [[168, 560], [140, 590], [124, 640]], 1.4, LINE);
    inside(g, pinna, () => { for (let i = 0; i < 40; i++) ell(g, 100 + r() * 60, 680 + r() * 100, 4 + 3 * r(), 3 + 3 * r(), "rgba(240,212,140,0.9)", 0.6, "rgba(170,130,70,0.5)"); });
    // ---- skin along the outside of the head
    line(g, SURF, 12, "#eebd9c"); line(g, SURF, 2.5, LINE);
  });
  // cut edge of the slab
  sm(g, head); g.lineWidth = 3; g.strokeStyle = LINE; g.stroke();
});

// ---------------- the ossicles: their own layer, rocking about PIVOT with the eardrum ----------------
/** layer region (canvas px) and the rotation axis (between the malleus head and the incus body) */
export const OSS = { x0: 440, y0: 300, size: 256, pivot: [522, 374] as P, umboR: 137 };
export const ossTex = () => {
  const t = ctex("xoss", 512, 512, (g) => {
    g.scale(2, 2); g.translate(-OSS.x0, -OSS.y0); g.lineJoin = "round"; g.lineCap = "round";
    const BONE = (x: number, y: number, rr: number) => rad(g, x, y, rr, "#fffdf6", "#dccfb2");
    // ligament + tendons (fixed to the walls; drawn here so they follow the bones)
    line(g, [[505, 354], [506, 304]], 2.4, "#efe6d6"); line(g, [[505, 354], [506, 304]], 0.7, LINE);           // superior malleal ligament
    line(g, [[494, 428], [550, 436], [606, 442]], 3, "#f3ece0"); line(g, [[494, 428], [550, 436], [606, 442]], 0.8, LINE); // tensor tympani tendon
    line(g, [[586, 484], [592, 506], [596, 528]], 3, "#f3ece0"); line(g, [[586, 484], [592, 506], [596, 528]], 0.8, LINE); // stapedius tendon
    // MALLEUS: head in the attic, neck, lateral process, handle (manubrium) down the drum to the umbo
    fillS(g, [[489, 428], [486, 452], [488, 480], [491, 507], [497, 508], [497, 480], [496, 452], [499, 428]], BONE(492, 470, 40), 2);
    fillS(g, [[497, 396], [486, 428], [478, 452], [488, 456], [500, 430], [512, 400]], BONE(495, 420, 30), 2);
    ell(g, 505, 374, 18, 21, BONE(505, 374, 22), 2.2);
    // INCUS: body (joint with the malleus head), short process back, long process down, lenticular process
    ell(g, 541, 380, 19, 22, BONE(541, 380, 22), 2.2);
    fillS(g, [[556, 366], [576, 365], [577, 370], [558, 380]], BONE(566, 370, 12), 2);
    fillS(g, [[538, 396], [548, 396], [562, 466], [556, 470]], BONE(550, 430, 30), 2);
    ell(g, 566, 474, 6, 5, BONE(566, 474, 6), 1.8);
    line(g, [[523, 362], [524, 394]], 1.2, LINE); // incudomalleolar joint line
    // STAPES: head, two crura around the obturator foramen, footplate in the oval window
    ell(g, 578, 478, 7, 6, BONE(578, 478, 7), 1.8);
    fillS(g, [[583, 474], [602, 457], [602, 463], [586, 478]], BONE(594, 466, 12), 1.6);
    fillS(g, [[583, 482], [602, 499], [602, 493], [586, 478]], BONE(594, 490, 12), 1.6);
    fillS(g, [[600, 455], [607, 455], [607, 501], [600, 501]], BONE(603, 478, 20), 1.8);
    line(g, [[609, 453], [609, 503]], 2.2, "#b8a88a"); // annular ligament
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
};
