import { DICE_SKINS } from '../data/presets';
import type { DiceSkinKey, DieType } from '../types/rpg';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

type Mat3 = [[number, number, number], [number, number, number], [number, number, number]];

interface PolyFace {
  indices: number[];
  normal: Vec3;
  centroid: Vec3;
  tX: Vec3;
  tY: Vec3;
  num: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function buildFacesFromPolygons(
  verts: Vec3[],
  rawFaces: number[][],
  numbers: number[],
): PolyFace[] {
  return rawFaces.map((idxList, fIdx) => {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    idxList.forEach((i) => {
      cx += verts[i].x;
      cy += verts[i].y;
      cz += verts[i].z;
    });
    cx /= idxList.length;
    cy /= idxList.length;
    cz /= idxList.length;
    const centroid = { x: cx, y: cy, z: cz };
    const normal = normalize(centroid);

    const ordered = [...idxList];
    const v0 = verts[ordered[0]];
    const v1 = verts[ordered[1]];
    const v2 = verts[ordered[2]];
    const e1 = { x: v1.x - v0.x, y: v1.y - v0.y, z: v1.z - v0.z };
    const e2 = { x: v2.x - v0.x, y: v2.y - v0.y, z: v2.z - v0.z };
    if (dot(cross(e1, e2), normal) < 0) {
      ordered.reverse();
    }

    const ref = verts[ordered[0]];
    let txRaw = { x: centroid.x - ref.x, y: centroid.y - ref.y, z: centroid.z - ref.z };
    const proj = dot(txRaw, normal);
    txRaw = {
      x: txRaw.x - proj * normal.x,
      y: txRaw.y - proj * normal.y,
      z: txRaw.z - proj * normal.z,
    };
    const tY = normalize(txRaw);
    const tX = cross(tY, normal);

    return {
      indices: ordered,
      normal,
      centroid,
      tX,
      tY,
      num: numbers[fIdx] ?? fIdx + 1,
    };
  });
}

export function buildPolyhedronGeometry(dieType: DieType): { verts: Vec3[]; faces: PolyFace[] } {
  if (dieType === 'd4') {
    const verts: Vec3[] = [
      { x: 1, y: 1, z: 1 },
      { x: -1, y: -1, z: 1 },
      { x: -1, y: 1, z: -1 },
      { x: 1, y: -1, z: -1 },
    ].map(normalize);
    const rawFaces = [
      [0, 1, 2],
      [0, 2, 3],
      [0, 3, 1],
      [1, 3, 2],
    ];
    return { verts, faces: buildFacesFromPolygons(verts, rawFaces, [4, 3, 2, 1]) };
  }

  if (dieType === 'd6') {
    const verts: Vec3[] = [
      { x: -1, y: -1, z: 1 },
      { x: 1, y: -1, z: 1 },
      { x: 1, y: 1, z: 1 },
      { x: -1, y: 1, z: 1 },
      { x: -1, y: -1, z: -1 },
      { x: 1, y: -1, z: -1 },
      { x: 1, y: 1, z: -1 },
      { x: -1, y: 1, z: -1 },
    ].map(normalize);
    const rawFaces = [
      [0, 1, 2, 3],
      [5, 4, 7, 6],
      [4, 0, 3, 7],
      [1, 5, 6, 2],
      [3, 2, 6, 7],
      [4, 5, 1, 0],
    ];
    return { verts, faces: buildFacesFromPolygons(verts, rawFaces, [6, 1, 4, 3, 5, 2]) };
  }

  if (dieType === 'd8') {
    const verts: Vec3[] = [
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: -1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0, y: 0, z: -1 },
    ];
    const rawFaces = [
      [0, 2, 4],
      [2, 1, 4],
      [1, 3, 4],
      [3, 0, 4],
      [2, 0, 5],
      [1, 2, 5],
      [3, 1, 5],
      [0, 3, 5],
    ];
    return { verts, faces: buildFacesFromPolygons(verts, rawFaces, [8, 2, 6, 4, 5, 3, 1, 7]) };
  }

  if (dieType === 'd10') {
    // Pentagonal bipyramid (10 triangular faces)
    const verts: Vec3[] = [{ x: 0, y: 1.05, z: 0 }, { x: 0, y: -1.05, z: 0 }];
    for (let i = 0; i < 5; i++) {
      const a = (Math.PI * 2 * i) / 5;
      verts.push({ x: Math.cos(a), y: 0, z: Math.sin(a) });
    }
    const normVerts = verts.map(normalize);
    const rawFaces: number[][] = [];
    for (let i = 0; i < 5; i++) {
      const cur = 2 + i;
      const nxt = 2 + ((i + 1) % 5);
      rawFaces.push([0, nxt, cur]);
      rawFaces.push([1, cur, nxt]);
    }
    return {
      verts: normVerts,
      faces: buildFacesFromPolygons(normVerts, rawFaces, [10, 1, 8, 3, 6, 5, 4, 7, 2, 9]),
    };
  }

  if (dieType === 'd12') {
    const phi = (1 + Math.sqrt(5)) / 2;
    const inv = 1 / phi;
    const verts: Vec3[] = [
      { x: 1, y: 1, z: 1 },
      { x: 1, y: 1, z: -1 },
      { x: 1, y: -1, z: 1 },
      { x: 1, y: -1, z: -1 },
      { x: -1, y: 1, z: 1 },
      { x: -1, y: 1, z: -1 },
      { x: -1, y: -1, z: 1 },
      { x: -1, y: -1, z: -1 },
      { x: 0, y: inv, z: phi },
      { x: 0, y: inv, z: -phi },
      { x: 0, y: -inv, z: phi },
      { x: 0, y: -inv, z: -phi },
      { x: inv, y: phi, z: 0 },
      { x: inv, y: -phi, z: 0 },
      { x: -inv, y: phi, z: 0 },
      { x: -inv, y: -phi, z: 0 },
      { x: phi, y: 0, z: inv },
      { x: phi, y: 0, z: -inv },
      { x: -phi, y: 0, z: inv },
      { x: -phi, y: 0, z: -inv },
    ].map(normalize);

    const rawFaces = [
      [0, 8, 10, 2, 16],
      [0, 16, 17, 1, 12],
      [0, 12, 14, 4, 8],
      [1, 9, 5, 14, 12],
      [1, 17, 3, 11, 9],
      [2, 10, 6, 15, 13],
      [2, 13, 3, 17, 16],
      [3, 13, 15, 7, 11],
      [4, 14, 5, 19, 18],
      [4, 18, 6, 10, 8],
      [5, 9, 11, 7, 19],
      [6, 18, 19, 7, 15],
    ];
    return {
      verts,
      faces: buildFacesFromPolygons(verts, rawFaces, [12, 2, 10, 4, 8, 6, 7, 5, 9, 3, 11, 1]),
    };
  }

  // Default: D20 regular icosahedron
  const t = (1 + Math.sqrt(5)) / 2;
  const verts: Vec3[] = [
    { x: -1, y: t, z: 0 },
    { x: 1, y: t, z: 0 },
    { x: -1, y: -t, z: 0 },
    { x: 1, y: -t, z: 0 },
    { x: 0, y: -1, z: t },
    { x: 0, y: 1, z: t },
    { x: 0, y: -1, z: -t },
    { x: 0, y: 1, z: -t },
    { x: t, y: 0, z: -1 },
    { x: t, y: 0, z: 1 },
    { x: -t, y: 0, z: -1 },
    { x: -t, y: 0, z: 1 },
  ].map(normalize);

  const rawFaces = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ];
  const numbers = [20, 2, 14, 8, 12, 18, 4, 16, 6, 10, 1, 19, 7, 13, 9, 3, 17, 5, 15, 11];
  return { verts, faces: buildFacesFromPolygons(verts, rawFaces, numbers) };
}

export interface RollOptions {
  durationMs?: number;
  flickX?: number;
  flickY?: number;
  onBounce?: (intensity: number) => void;
  onComplete?: () => void;
}

export class Dice3DRenderer {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
  dpr: number;
  skinKey: DiceSkinKey;
  dieType: DieType;
  verts: Vec3[] = [];
  faces: PolyFace[] = [];
  rot: Mat3;
  isRolling = false;
  glowAlpha = 0;
  glowMode: 'crit' | 'fumble' | 'normal' = 'normal';
  scaleBoost = 1;
  sparks: Spark[] = [];
  rafId: number | null = null;
  private rollToken = 0;
  private currentVal = 20;

  constructor(
    canvas: HTMLCanvasElement,
    size = 180,
    skinKey: DiceSkinKey = 'obsidian',
    dieType: DieType = 'd20',
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const dpr = Math.min(2, typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    this.dpr = dpr;
    this.skinKey = skinKey;
    this.dieType = dieType;
    const geom = buildPolyhedronGeometry(dieType);
    this.verts = geom.verts;
    this.faces = geom.faces;
    this.currentVal = dieType === 'd20' ? 20 : Number(dieType.slice(1));
    this.rot = this.alignFaceMatrix(this.faceIndexForValue(this.currentVal));
    this.draw();
  }

  destroy(): void {
    this.cancelRoll();
  }

  cancelRoll(): void {
    this.rollToken += 1;
    this.isRolling = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  setDieType(dieType: DieType): void {
    if (this.dieType === dieType) return;
    this.dieType = dieType;
    const geom = buildPolyhedronGeometry(dieType);
    this.verts = geom.verts;
    this.faces = geom.faces;
    const maxVal = Number(dieType.slice(1));
    this.currentVal = Math.min(this.currentVal, maxVal);
    this.rot = this.alignFaceMatrix(this.faceIndexForValue(this.currentVal));
    this.draw();
  }

  setSkin(skinKey: DiceSkinKey): void {
    if (DICE_SKINS[skinKey]) {
      this.skinKey = skinKey;
      this.draw();
    }
  }

  faceIndexForValue(value: number): number {
    const idx = this.faces.findIndex((f) => f.num === value);
    return idx >= 0 ? idx : 0;
  }

  alignFaceMatrix(faceIdx: number): Mat3 {
    const f = this.faces[faceIdx];
    return [
      [f.tX.x, f.tX.y, f.tX.z],
      [f.tY.x, f.tY.y, f.tY.z],
      [f.normal.x, f.normal.y, f.normal.z],
    ];
  }

  mulMat(a: Mat3, b: Mat3): Mat3 {
    const out: Mat3 = [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        out[r][c] = a[r][0] * b[0][c] + a[r][1] * b[1][c] + a[r][2] * b[2][c];
      }
    }
    return out;
  }

  rotEuler(rx: number, ry: number, rz: number): Mat3 {
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const cy = Math.cos(ry);
    const sy = Math.sin(ry);
    const cz = Math.cos(rz);
    const sz = Math.sin(rz);
    return this.mulMat(
      [
        [cz, -sz, 0],
        [sz, cz, 0],
        [0, 0, 1],
      ],
      this.mulMat(
        [
          [cy, 0, sy],
          [0, 1, 0],
          [-sy, 0, cy],
        ],
        [
          [1, 0, 0],
          [0, cx, -sx],
          [0, sx, cx],
        ],
      ),
    );
  }

  applyMat(m: Mat3, v: Vec3): Vec3 {
    return {
      x: m[0][0] * v.x + m[0][1] * v.y + m[0][2] * v.z,
      y: m[1][0] * v.x + m[1][1] * v.y + m[1][2] * v.z,
      z: m[2][0] * v.x + m[2][1] * v.y + m[2][2] * v.z,
    };
  }

  setValueImmediate(value: number): void {
    this.currentVal = value;
    this.rot = this.alignFaceMatrix(this.faceIndexForValue(value));
    this.draw();
  }

  finishImmediate(targetValue: number): void {
    this.cancelRoll();
    this.currentVal = targetValue;
    this.rot = this.alignFaceMatrix(this.faceIndexForValue(targetValue));
    this.scaleBoost = 1;
    const maxFace = Number(this.dieType.slice(1));
    this.glowMode =
      this.dieType === 'd20' && targetValue === 20
        ? 'crit'
        : this.dieType === 'd20' && targetValue === 1
          ? 'fumble'
          : targetValue === maxFace
            ? 'crit'
            : 'normal';
    this.glowAlpha = this.glowMode !== 'normal' ? 1 : 0.55;
    if (this.glowMode === 'crit') {
      this.spawnCritSparks();
    }
    this.draw();
  }

  private spawnCritSparks(): void {
    const count = 48;
    const colorsBySkin: Record<string, string[]> = {
      obsidian: ['#fff5cc', '#f8d476'],
      ruby: ['#ffd180', '#ff5722'],
      ivory: ['#ffffff', '#f4dc96'],
      emerald: ['#e8f5e9', '#69f0ae'],
      steel: ['#ffffff', '#b0bec5'],
      arcane: ['#e0f7fa', '#40c4ff'],
      bone: ['#f5efe6', '#d7ccc8'],
      celestial: ['#fffde7', '#ffd54f', '#80d8ff', '#ea80fc'],
      shattered: ['#ffcdd2', '#e53935'],
      luckyGold: ['#fff9c4', '#ffd740', '#ffb300'],
    };
    const palette = colorsBySkin[this.skinKey] || colorsBySkin.obsidian;
    this.sparks = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.15;
      const speed = 1.8 + Math.random() * 2.4;
      return {
        x: 0,
        y: 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color: palette[i % palette.length],
      };
    });
  }

  rollTo(
    targetValue: number,
    durationMs = 1750,
    onComplete?: () => void,
    options?: Omit<RollOptions, 'durationMs' | 'onComplete'>,
  ): void {
    this.cancelRoll();
    const myToken = this.rollToken;
    this.currentVal = targetValue;

    const targetRot = this.alignFaceMatrix(this.faceIndexForValue(targetValue));
    const flickBiasX = options?.flickY ? Math.sign(options.flickY) * Math.min(3, Math.abs(options.flickY)) : 0;
    const flickBiasY = options?.flickX ? Math.sign(options.flickX) * Math.min(3, Math.abs(options.flickX)) : 0;

    const spinX = (4 + Math.floor(Math.random() * 2) + Math.abs(flickBiasX)) * Math.PI * 2 * (flickBiasX < 0 ? -1 : 1);
    const spinY = (4 + Math.floor(Math.random() * 2) + Math.abs(flickBiasY)) * Math.PI * 2 * (flickBiasY < 0 ? -1 : 1);
    const spinZ = 3 * Math.PI * 2;
    const startTime = performance.now();
    this.isRolling = true;
    this.glowAlpha = 0;

    let nextBounceT = 0.08;
    let bounceInterval = 0.08;

    const step = (now: number) => {
      if (this.rollToken !== myToken) return;
      const t = Math.min(1, (now - startTime) / Math.max(120, durationMs));
      const ease = Math.pow(1 - t, 4);

      if (options?.onBounce && t >= nextBounceT && t < 0.94) {
        options.onBounce(Math.max(0.25, 1 - t));
        bounceInterval = 0.08 + t * 0.2;
        nextBounceT = t + bounceInterval;
      }

      this.rot = this.mulMat(this.rotEuler(spinX * ease, spinY * ease, spinZ * ease), targetRot);
      this.scaleBoost =
        t < 0.35
          ? 1 + 0.14 * Math.sin((t / 0.35) * Math.PI)
          : 1 - 0.03 * Math.sin(((t - 0.35) / 0.65) * Math.PI);

      this.draw();

      if (t < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        this.rot = targetRot;
        this.scaleBoost = 1;
        this.isRolling = false;
        const isCrit = this.dieType === 'd20' && targetValue === 20;
        const isFumble = this.dieType === 'd20' && targetValue === 1;
        this.glowMode = isCrit ? 'crit' : isFumble ? 'fumble' : 'normal';
        this.glowAlpha = isCrit || isFumble ? 1 : 0.55;
        if (isCrit) {
          this.spawnCritSparks();
        }
        this.animateSettle(myToken);
        onComplete?.();
      }
    };

    this.rafId = requestAnimationFrame(step);
  }

  private animateSettle(token: number): void {
    if (this.rollToken !== token) return;
    if (this.glowAlpha <= 0.02 && this.sparks.length === 0) {
      this.glowAlpha = 0;
      this.draw();
      this.rafId = null;
      return;
    }
    this.glowAlpha *= 0.93;
    this.sparks.forEach((s) => {
      s.x += s.vx;
      s.y += s.vy;
      s.vx *= 0.97;
      s.vy *= 0.97;
      s.life -= 0.032;
    });
    this.sparks = this.sparks.filter((s) => s.life > 0);
    this.draw();
    if (!this.isRolling && this.rollToken === token) {
      this.rafId = requestAnimationFrame(() => this.animateSettle(token));
    }
  }

  draw(): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = Math.min(w, h) * 0.39 * this.scaleBoost;
    const skin = DICE_SKINS[this.skinKey] || DICE_SKINS.obsidian;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (this.glowAlpha > 0.01) {
      const grad = ctx.createRadialGradient(cx, cy, radius * 0.2, cx, cy, radius * 1.28);
      const glowColor = this.glowMode === 'fumble' ? skin.fumbleGlow : skin.critGlow;
      grad.addColorStop(0, glowColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.28, 0, Math.PI * 2);
      ctx.fill();
    }

    const projected = this.verts
      .map((v) => this.applyMat(this.rot, v))
      .map((v) => {
        const p = 3.4 / (3.4 - v.z);
        return { x: cx + v.x * radius * p, y: cy + v.y * radius * p };
      });

    const visible: Array<{ f: PolyFace; pts: Array<{ x: number; y: number }>; rn: Vec3; rc: Vec3 }> =
      [];

    this.faces.forEach((f) => {
      const pts = f.indices.map((i) => projected[i]);
      const p0 = pts[0];
      const p1 = pts[1];
      const p2 = pts[2];
      const area = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
      if (area > 0) {
        visible.push({
          f,
          pts,
          rn: this.applyMat(this.rot, f.normal),
          rc: this.applyMat(this.rot, f.centroid),
        });
      }
    });

    visible.sort((a, b) => a.rc.z - b.rc.z);

    const fontScale =
      this.dieType === 'd4'
        ? 0.42
        : this.dieType === 'd6'
          ? 0.52
          : this.dieType === 'd8'
            ? 0.42
            : this.dieType === 'd10'
              ? 0.36
              : this.dieType === 'd12'
                ? 0.42
                : 0.34;

    visible.forEach(({ f, pts, rn, rc }) => {
      const diff = Math.max(0, rn.x * -0.42 + rn.y * -0.58 + rn.z * 0.7);
      const spec = Math.pow(Math.max(0, rn.x * -0.25 + rn.y * -0.35 + rn.z * 0.9), 10) * 0.55;
      const rim = Math.pow(Math.max(0, 1 - Math.abs(rn.z)), 2.5) * 0.18;
      const shade = Math.min(1, diff * 0.8 + spec + rim);
      const r = Math.round(skin.baseRGB[0] + (skin.highlightRGB[0] - skin.baseRGB[0]) * shade);
      const g = Math.round(skin.baseRGB[1] + (skin.highlightRGB[1] - skin.baseRGB[1]) * shade);
      const b = Math.round(skin.baseRGB[2] + (skin.highlightRGB[2] - skin.baseRGB[2]) * shade);

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
      }
      ctx.closePath();

      // Subtle beveled face gradient for metallic studio depth
      const pMinY = Math.min(...pts.map((pt) => pt.y));
      const pMaxY = Math.max(...pts.map((pt) => pt.y));
      const faceGrad = ctx.createLinearGradient(0, pMinY, 0, Math.max(pMinY + 1, pMaxY));
      faceGrad.addColorStop(0, `rgb(${Math.min(255, r + 24)},${Math.min(255, g + 22)},${Math.min(255, b + 18)})`);
      faceGrad.addColorStop(0.55, `rgb(${r},${g},${b})`);
      faceGrad.addColorStop(1, `rgb(${Math.max(0, r - 22)},${Math.max(0, g - 20)},${Math.max(0, b - 18)})`);
      ctx.fillStyle = faceGrad;
      ctx.fill();

      // Inner chamfer line
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(1.8, radius * 0.036);
      ctx.strokeStyle = this.glowMode === 'fumble' && this.glowAlpha > 0.3 ? '#f0645a' : skin.edge;
      ctx.stroke();

      if (rn.z > 0.08) {
        const p = 3.4 / (3.4 - rc.z);
        const fx = cx + rc.x * radius * p;
        const fy = cy + rc.y * radius * p;
        const tX = this.applyMat(this.rot, f.tX);
        const tY = this.applyMat(this.rot, f.tY);
        const size = radius * p * fontScale;
        ctx.save();
        ctx.setTransform(tX.x * size, tX.y * size, tY.x * size, tY.y * size, fx, fy);
        ctx.font = '700 1px "Cinzel", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const label = f.num === 6 || f.num === 9 ? `${f.num}.` : `${f.num}`;
        // Engraved dark drop shadow for metallic numeral legibility
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillText(label, 0.04, 0.1);
        ctx.fillStyle = skin.num;
        ctx.fillText(label, 0, 0.05);
        ctx.restore();
      }
    });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.sparks.forEach((s) => {
      ctx.fillStyle = s.color;
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.beginPath();
      ctx.arc(cx + s.x * 10 * this.dpr, cy + s.y * 10 * this.dpr, 2.5 * this.dpr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
}
