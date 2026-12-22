import { CanvasTexture, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Shape, ShapeGeometry, SRGBColorSpace, CylinderGeometry } from "three";

const W = 1;
const H = 2.08;

function outline(w: number, h: number, r: number) {
  const s = new Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y).lineTo(x + w - r, y).quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r).quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h).quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r).quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** A flat rounded screen, with a texture mapped to fill it. */
function roundRect(w: number, h: number, r: number) {
  const s = outline(w, h, r);
  const g = new ShapeGeometry(s, 16);
  const p = g.attributes.position!;
  const uv = g.attributes.uv!;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}

/** A sample field-service screen. Marked as a sample; it shows no real data. */
function screen(font: string) {
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 1330;
  const x = c.getContext("2d")!;
  const text = (t: string, px: number, py: number, size: number, fill: string, weight = 600, align: CanvasTextAlign = "left") => {
    x.font = `${weight} ${size}px ${font}`;
    x.fillStyle = fill;
    x.textAlign = align;
    x.fillText(t, px, py);
  };
  const box = (px: number, py: number, w: number, h: number, r: number, fill: string | CanvasGradient) => {
    x.fillStyle = fill;
    x.beginPath();
    x.roundRect(px, py, w, h, r);
    x.fill();
  };
  box(0, 0, 640, 1330, 0, "#f5f8ff");
  const sky = x.createLinearGradient(0, 0, 0, 620);
  sky.addColorStop(0, "#1a4fe6");
  sky.addColorStop(1, "#6fa3ff");
  box(0, 0, 640, 600, 0, sky);
  box(230, 26, 180, 50, 25, "#050a18");
  text("9:41", 64, 64, 28, "#fff");
  text("Today", 44, 168, 60, "#fff", 700);
  text("Sample screen", 44, 212, 26, "rgba(255,255,255,.88)", 500);
  x.lineWidth = 2;
  for (const r of [90, 142, 194]) {
    x.strokeStyle = "rgba(255,255,255,.4)";
    x.beginPath();
    x.ellipse(320, 410, r * 1.3, r * 0.62, -0.18, 0, 7);
    x.stroke();
  }
  const orb = (px: number, py: number, r: number, a: string, b: string) => {
    const g = x.createRadialGradient(px - r * 0.35, py - r * 0.4, r * 0.1, px, py, r);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    x.fillStyle = g;
    x.beginPath();
    x.arc(px, py, r, 0, 7);
    x.fill();
  };
  orb(320, 410, 52, "#fff2d4", "#ff9a3c");
  orb(436, 366, 20, "#c9fff8", "#1aa79e");
  orb(152, 452, 26, "#ffd6c0", "#ff6a2c");
  orb(498, 470, 16, "#fff", "#a9bfe0");
  const rows: [string, string, string, string][] = [
    ["Site visit", "10:30", "#d9e8ff", "#1f5cff"],
    ["Approve order", "12:00", "#c9fff8", "#1aa79e"],
    ["Handover call", "16:15", "#ffd6c0", "#ff6a2c"],
  ];
  rows.forEach(([a, b, c1, c2], i) => {
    const y = 560 + i * 158;
    x.shadowColor = "rgba(20,40,90,.14)";
    x.shadowBlur = 34;
    x.shadowOffsetY = 14;
    box(32, y, 576, 136, 40, "#fff");
    x.shadowColor = "transparent";
    orb(96, y + 68, 30, c1, c2);
    text(a, 152, y + 80, 34, "#0a1020");
    text(b, 574, y + 80, 30, "#4b556b", 500, "right");
  });
  box(32, 1064, 576, 116, 58, "#1f5cff");
  text("Start visit", 320, 1136, 36, "#fff", 650, "center");
  text("Saved on this phone, syncs later", 320, 1236, 26, "#4b556b", 500, "center");
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function buildPhone(font: string) {
  const root = new Group();
  const frame = new MeshStandardMaterial({ color: 0xd5dbe6, metalness: 0.95, roughness: 0.24 });
  const back = new MeshPhysicalMaterial({ color: 0x2f66f0, metalness: 0.2, roughness: 0.22, clearcoat: 1 });
  const lens = new MeshPhysicalMaterial({ color: 0x05070d, metalness: 0.4, roughness: 0.05, clearcoat: 1 });
  const shell = new ExtrudeGeometry(outline(W + 0.02, H + 0.02, 0.16), { depth: 0.06, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.02, bevelSegments: 6, curveSegments: 20 });
  shell.translate(0, 0, -0.03);
  root.add(new Mesh(shell, frame));
  const plate = new Mesh(roundRect(W - 0.01, H - 0.01, 0.15), back);
  plate.rotation.y = Math.PI;
  plate.position.z = -0.0508;
  const bezel = new Mesh(roundRect(W + 0.016, H + 0.016, 0.158), new MeshBasicMaterial({ color: 0x05070d }));
  bezel.position.z = 0.0508;
  const glass = new Mesh(roundRect(W - 0.044, H - 0.044, 0.135), new MeshBasicMaterial({ map: screen(font), toneMapped: false }));
  glass.position.z = 0.052;
  root.add(plate, bezel, glass);
  for (const [x, y] of [[0.26, 0.78], [0.26, 0.48]] as const) {
    const l = new Mesh(new CylinderGeometry(0.115, 0.125, 0.05, 40), lens);
    l.rotation.x = Math.PI / 2;
    l.position.set(x, y, -0.075);
    root.add(l);
  }
  return root;
}
