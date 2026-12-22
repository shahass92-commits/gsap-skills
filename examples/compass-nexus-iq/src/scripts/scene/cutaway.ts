import {
  BackSide, BufferAttribute, BufferGeometry, Color, Group, IcosahedronGeometry, LineBasicMaterial, LineSegments, Mesh, MeshPhysicalMaterial,
  PlaneGeometry, RingGeometry, ShaderMaterial, SphereGeometry, Vector3, type IUniform,
} from "three";
import * as S from "./shaders";

const clamp = (x: number) => Math.min(1, Math.max(0, x));
/** A share of the opening move, eased, so the layers leave one after another. */
const part = (k: number, a: number, b: number) => {
  const t = clamp((k - a) / (b - a));
  return 1 - (1 - t) ** 3;
};

/** Low-poly rock. The relief fades out at the equator, where the two halves meet. */
function rock() {
  const g = new IcosahedronGeometry(1, 7);
  const p = g.attributes.position as BufferAttribute;
  const v = new Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * 7.1 + v.y * 3.3) * Math.sin(v.y * 6.3 + 1.7) * Math.sin(v.z * 7.7 - v.x * 2.1) + 0.5 * Math.sin(v.x * 13 + v.z * 11) * Math.sin(v.y * 14);
    v.multiplyScalar(1 + n * 0.055 * clamp(Math.abs(v.y) * 5));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** The upper half of a triangle mesh, as lines. */
function mesh(r: number) {
  const src = new IcosahedronGeometry(r, 5).attributes.position as BufferAttribute;
  const out: number[] = [];
  const at = (i: number) => [src.getX(i), src.getY(i), src.getZ(i)] as const;
  for (let i = 0; i < src.count; i += 3) {
    const t = [at(i), at(i + 1), at(i + 2)];
    if (t.some((q) => q[1] < -0.001)) continue;
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]] as const) out.push(...t[a]!, ...t[b]!);
  }
  return new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array(out), 3));
}

/**
 * The planet of the 3D service: a model that opens into its layers. Closed, it
 * is an ordinary planet; `open(k)` slides the layers apart along its own axis.
 */
export function buildCutaway(shared: Record<string, IUniform>, uniforms: Record<string, IUniform>) {
  const root = new Group();
  const spin = new Group();
  root.add(spin);

  const solid = (color: number, glow: number, side?: typeof BackSide) =>
    new MeshPhysicalMaterial({ color, roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.12, emissive: color, emissiveIntensity: glow, ...(side ? { side } : {}) });
  const dome = (r: number) => new SphereGeometry(r, 72, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const rim = (a: number, b: number, color: number, glow = 0.12) => {
    const m = new Mesh(new RingGeometry(a, b, 96), solid(color, glow));
    m.rotation.x = Math.PI / 2;
    return m;
  };
  const stone = rock();
  const wire = mesh(0.82);
  const wireMat = new LineBasicMaterial({ color: new Color(0x2f6bff), transparent: true, opacity: 0.9 });

  const halves = [1, -1].map((sign) => {
    const skin = new Group();
    skin.add(new Mesh(stone, new ShaderMaterial({ vertexShader: S.sphereVert, fragmentShader: S.planetFrag, uniforms: { ...uniforms, uCut: { value: sign } } })));
    const inside = new Group();
    inside.add(new Mesh(dome(0.85), solid(0xd9531f, 0.22, BackSide)), rim(0.85, 0.9, 0x8f2a0a), rim(0.9, 0.955, 0xe8622a), rim(0.955, 1, 0xffc49a));
    skin.add(inside);

    const grid = new LineSegments(wire, wireMat);
    const mantle = new Group();
    mantle.add(new Mesh(dome(0.76), solid(0xf28a3c, 0.1)), new Mesh(dome(0.46), solid(0xffb347, 0.5, BackSide)), rim(0.46, 0.56, 0xffd27a, 0.45), rim(0.56, 0.67, 0xffa53d, 0.28), rim(0.67, 0.76, 0xf07a2c));
    if (sign < 0) for (const g of [inside, grid, mantle]) g.rotation.x = Math.PI;
    spin.add(skin, grid, mantle);
    return { sign, skin, grid, mantle, inside };
  });

  const core = new Mesh(new SphereGeometry(0.42, 64, 42), new ShaderMaterial({ vertexShader: S.sphereVert, fragmentShader: S.sunFrag, uniforms: { ...shared } }));
  const glow = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      vertexShader: S.glowVert, fragmentShader: S.glowFrag, transparent: true, premultipliedAlpha: true, depthWrite: false,
      uniforms: { ...shared, uSize: { value: 1.5 }, uInner: { value: 0.3 }, uPower: { value: 0 }, uColor: { value: new Color(1, 0.52, 0.16) } },
    }),
  );
  root.add(core, glow);

  /** Label positions in the root's frame: x across the axis, y along it. */
  const anchors: Record<string, Vector3> = {
    surface: new Vector3(-0.92, 1.72, 0),
    mesh: new Vector3(-0.82, -1.02, 0),
    mantle: new Vector3(0.74, -0.52, 0),
    core: new Vector3(0.4, 0.06, 0),
  };

  return {
    root,
    spin,
    anchors,
    open(k: number) {
      const apart = k > 0.002;
      core.visible = glow.visible = apart;
      (glow.material as ShaderMaterial).uniforms.uPower!.value = k * 0.8;
      for (const { sign, skin, grid, mantle, inside } of halves) {
        inside.visible = grid.visible = mantle.visible = apart;
        skin.position.y = sign * 1.42 * part(k, 0, 0.72);
        grid.position.y = sign * 0.9 * part(k, 0.14, 0.86);
        mantle.position.y = sign * 0.44 * part(k, 0.3, 1);
      }
    },
  };
}
