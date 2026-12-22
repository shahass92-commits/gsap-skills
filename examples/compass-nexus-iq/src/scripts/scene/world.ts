import {
  ACESFilmicToneMapping, AmbientLight, BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, DirectionalLight, DoubleSide, Euler, Group,
  LineBasicMaterial, LineLoop, LineSegments, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, Object3D, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, PointLight, Points, Quaternion, RingGeometry, Scene, ShaderMaterial, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer,
  type IUniform,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { state, STATIONS, type Station } from "../state";
import { buildCutaway } from "./cutaway";
import { buildPhone } from "./phone";
import * as S from "./shaders";

const RAD = Math.PI / 180;
const UP = new Vector3(0, 1, 0);
const XAXIS = new Vector3(1, 0, 0);
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const polar = (r: number, deg: number, y = 0) => new Vector3(Math.cos(deg * RAD) * r, y, Math.sin(deg * RAD) * r);
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const at = (s: Station) => STATIONS.indexOf(s);

interface PlanetSpec {
  id: string;
  kind: number;
  orbit: number;
  deg: number;
  r: number;
  a: number;
  b: number;
  c: number;
  /** Tilt of the orbit while the system is whole; steep ones cross the headline. */
  tilt?: number;
  /** Where on its orbit it starts, in degrees. */
  from?: number;
}
/** Station angles run round the sun in page order, so the camera never doubles back. */
const PLANETS: PlanetSpec[] = [
  { id: "ai-agents", kind: 0, orbit: 10, deg: 130, r: 1.5, from: 38, a: 0x7fb6ff, b: 0x1f5cff, c: 0x0b2a96 },
  { id: "saas", kind: 1, orbit: 13, deg: 185, r: 1.05, from: 162, a: 0xfff0d2, b: 0xf0b765, c: 0xa8641f },
  { id: "mobile", kind: 2, orbit: 7.4, deg: 235, r: 0.66, from: 128, a: 0xb9f5ee, b: 0x23b7ae, c: 0x0b625f },
  { id: "immersive", kind: 4, orbit: 17.4, deg: 285.5, r: 1.2, from: 200, a: 0xffd0b0, b: 0xff6a2c, c: 0x9c2c08 },
  { id: "web", kind: 3, orbit: 5.4, deg: 20, r: 0.52, from: 335, a: 0xe2f1ff, b: 0x53a8f2, c: 0x1c5f9e },
  { id: "design", kind: 5, orbit: 9.7, deg: 338, r: 0.6, tilt: 78, from: 238, a: 0xffd3de, b: 0xf0527f, c: 0x8d1840 },
  { id: "data", kind: 6, orbit: 11.6, deg: 60, r: 0.7, tilt: 62, from: 287, a: 0xf1f8d2, b: 0x9dbb3c, c: 0x4c6313 },
  { id: "cloud", kind: 7, orbit: 14.6, deg: 92, r: 0.82, tilt: 14, from: 330, a: 0xffffff, b: 0xa9bfe0, c: 0x566f9c },
];
const SHARED = ["web", "design", "data", "cloud"];
/** Planets that would stand behind the text of another station; they shrink away for it. */
const AWAY: Record<string, Station> = { mobile: "saas", cloud: "ai-agents" };

interface Shot {
  pos: Vector3;
  look: Vector3;
  /** Where the subject sits, as a fraction of the view from its centre. */
  x: number;
  y: number;
}

export interface World {
  start(): void;
  stop(): void;
  resize(): void;
}

export function createWorld(canvas: HTMLCanvasElement, font: string): World {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setClearColor(0, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(34, 1, 0.1, 220);
  const time: IUniform<number> = { value: 0 };
  const day: IUniform<number> = { value: state.day };
  const shared = { uTime: time, uDay: day };

  /* ---------------------------------------------------------- light and reflections */
  const sunLight = new PointLight(0xffe2bd, 3.4, 0, 0);
  const ambient = new AmbientLight(0xbcd0ff, 0.5);
  const fill = new DirectionalLight(0xdfe9ff, 0.9);
  scene.add(sunLight, ambient, fill, fill.target);
  const pmrem = new PMREMGenerator(renderer);
  const envFor = (d: number) => {
    // A studio of soft boxes: this is what glass and polish reflect.
    const s = new Scene();
    const dome = new Mesh(
      new SphereGeometry(20, 32, 16),
      new ShaderMaterial({
        side: DoubleSide,
        uniforms: { d: { value: d } },
        vertexShader: "varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader:
          "varying vec3 p;uniform float d;void main(){float h=p.y*.5+.5;vec3 n=mix(vec3(.02,.035,.1),vec3(.12,.24,.62),smoothstep(.35,1.,h));vec3 l=mix(vec3(.5,.53,.6),vec3(1.05,1.08,1.14),smoothstep(.38,.7,h));gl_FragColor=vec4(mix(n,l,d),1.);}",
      }),
    );
    s.add(dome);
    const box = (w: number, h: number, x: number, y: number, z: number, c: number, k: number) => {
      const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), side: DoubleSide }));
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    box(16, 3, 0, 11, 4, 0xffffff, 5);
    box(16, 1.6, 0, 9, -8, 0xe6efff, 4);
    box(3, 9, 12, 3, 2, 0xffc890, 4.5);
    box(2, 9, -12, 3, 3, 0x9dc0ff, 4);
    box(18, 2, 0, -2.5, 13, 0x0a1530, 1);
    return pmrem.fromScene(s, 0.03).texture;
  };
  const env = { night: envFor(0), day: envFor(1) };

  /* ------------------------------------------------------------------------- sun */
  const ball = (r: number, detail = 64) => new SphereGeometry(r, detail, Math.round(detail * 0.66));
  const sun = new Group();
  const sunBall = new Mesh(ball(2.6, 96), new ShaderMaterial({ vertexShader: S.sphereVert, fragmentShader: S.sunFrag, uniforms: { ...shared } }));
  const glow = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      vertexShader: S.glowVert, fragmentShader: S.glowFrag, transparent: true, premultipliedAlpha: true, depthWrite: false,
      uniforms: { ...shared, uSize: { value: 9 }, uInner: { value: 0.28 }, uPower: { value: 1 }, uColor: { value: new Color(1, 0.5, 0.16) } },
    }),
  );
  glow.renderOrder = -2;
  sun.add(sunBall, glow);

  // The Compass Nexus iQ mark, drawn as one bent glass rod in front of the sun.
  const mark = new Group();
  const rod = new MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.08, clearcoat: 1, emissive: 0xffffff, emissiveIntensity: 0.85, transparent: true });
  const P = { tl: [-0.8, 0.56], tr: [0.8, 0.58], b: [0.06, -0.72], j: [-0.16, 0.05] } as const;
  const strut = (a: readonly [number, number], b: readonly [number, number]) => {
    const p = new Vector3(a[0], a[1], 0);
    const q = new Vector3(b[0], b[1], 0);
    mark.add(new Mesh(new TubeGeometry(new CatmullRomCurve3([p, p.clone().lerp(q, 0.5), q]), 8, 0.075, 14), rod));
    for (const e of [p, q]) {
      const cap = new Mesh(new SphereGeometry(0.075, 16, 12), rod);
      cap.position.copy(e);
      mark.add(cap);
    }
  };
  strut(P.tl, P.tr);
  strut(P.tr, P.b);
  strut(P.b, P.j);
  strut(P.j, P.tl);
  strut(P.j, P.tr);
  scene.add(sun, mark);

  /* --------------------------------------------------------------------- planets */
  /** The 3D service gets a planet that opens. */
  let model!: ReturnType<typeof buildCutaway>;
  const planets = PLANETS.map((s, i) => {
    const uniforms = {
      ...shared, uKind: { value: s.kind }, uGlow: { value: 0 }, uCut: { value: 0 },
      uA: { value: new Color().setHex(s.a, "") }, uB: { value: new Color().setHex(s.b, "") }, uC: { value: new Color().setHex(s.c, "") },
    };
    let mesh: Object3D;
    if (s.id === "immersive") {
      model = buildCutaway(shared, uniforms);
      mesh = model.root;
    } else mesh = new Mesh(ball(1, 72), new ShaderMaterial({ vertexShader: S.sphereVert, fragmentShader: S.planetFrag, uniforms }));
    mesh.scale.setScalar(s.r);
    mesh.rotation.z = 0.12 + i * 0.05;
    scene.add(mesh);
    const pts = Array.from({ length: 220 }, (_, k) => polar(s.orbit, (k / 220) * 360));
    const ring = new LineLoop(new BufferGeometry().setFromPoints(pts), new LineBasicMaterial({ transparent: true, depthWrite: false }));
    ring.renderOrder = -1;
    scene.add(ring);
    return { ...s, mesh, ring, uniforms, home: polar(s.orbit, s.deg), drift: wrap(((s.from ?? s.deg) - s.deg) * RAD), speed: 0.26 / Math.sqrt(s.orbit), pos: new Vector3() };
  });
  const planet = (id: string) => planets.find((p) => p.id === id)!;

  /* SaaS: product modules riding the rings */
  const saas = new Group();
  for (const [a, b, o] of [[1.5, 1.86, 0.5], [1.92, 2.02, 0.35], [2.1, 2.5, 0.26]] as const) {
    const m = new Mesh(new RingGeometry(a, b, 128), new MeshBasicMaterial({ color: 0xf3c98b, transparent: true, opacity: o, side: DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    saas.add(m);
  }
  const blocks = [0xffffff, 0x1f5cff, 0xffffff, 0xff6a2c, 0xffffff].map((c, i) => {
    const m = new Mesh(new RoundedBoxGeometry(0.34, 0.34, 0.34, 5, 0.085), new MeshPhysicalMaterial({ color: c, metalness: 0.05, roughness: 0.16, clearcoat: 1 }));
    m.userData.a = (i / 5) * Math.PI * 2;
    saas.add(m);
    return m;
  });
  saas.rotation.set(0.36, 0, 0.2);
  planet("saas").mesh.rotation.set(0.36, 0, 0.2);
  scene.add(saas);

  /* AI agents: four moons that rearrange for each pattern */
  const agentHome = planet("ai-agents");
  const moons = [0x1f5cff, 0xff8a24, 0x12a594, 0xe5407c].map((c) => {
    const m = new Mesh(ball(0.17, 32), new MeshPhysicalMaterial({ color: c, metalness: 0.05, roughness: 0.12, clearcoat: 1, emissive: c, emissiveIntensity: 0.3 }));
    m.position.copy(agentHome.home);
    scene.add(m);
    return m;
  });
  const PAIRS = [[0, 1], [1, 2], [2, 3], [0, 2], [1, 3], [0, 3]] as const;
  const linkGeo = new BufferGeometry();
  linkGeo.setAttribute("position", new BufferAttribute(new Float32Array(PAIRS.length * 6), 3));
  const links = new LineSegments(linkGeo, new LineBasicMaterial({ color: 0x7fb0ff, transparent: true, opacity: 0 }));
  links.frustumCulled = false;
  const pulses = PAIRS.map(() => {
    const m = new Mesh(new SphereGeometry(0.026, 12, 10), new MeshBasicMaterial({ color: 0x3f7bff, toneMapped: false }));
    scene.add(m);
    return m;
  });
  scene.add(links);

  /* Phone */
  const phone = buildPhone(font);
  phone.scale.setScalar(0.9);
  scene.add(phone);

  /* ----------------------------------------------------------------------- stars */
  const starGeo = new BufferGeometry();
  {
    const n = 1100;
    const p = new Float32Array(n * 3);
    const s = new Float32Array(n);
    const v = new Vector3();
    for (let i = 0; i < n; i++) {
      v.set(Math.random() - 0.5, (Math.random() - 0.5) * 0.9, Math.random() - 0.5).normalize().multiplyScalar(90 + Math.random() * 50);
      p.set([v.x, v.y, v.z], i * 3);
      s[i] = Math.random() ** 3;
    }
    starGeo.setAttribute("position", new BufferAttribute(p, 3));
    starGeo.setAttribute("aS", new BufferAttribute(s, 1));
  }
  const px = { value: 1 };
  const stars = new Points(starGeo, new ShaderMaterial({ vertexShader: S.starVert, fragmentShader: S.starFrag, transparent: true, premultipliedAlpha: true, depthWrite: false, uniforms: { ...shared, uPx: px } }));
  stars.renderOrder = -3;
  scene.add(stars);

  /* ------------------------------------------------------------------ camera shots */
  let wide = true;
  let w = 1;
  let h = 1;
  /** Directions in a planet's own frame: out from the sun, along the orbit, up. */
  const from = (p: Vector3, out: number, along: number, up: number, d: number) => {
    const n = new Vector3(p.x, 0, p.z).normalize();
    const t = new Vector3(-n.z, 0, n.x);
    return n.multiplyScalar(out).addScaledVector(t, along).addScaledVector(UP, up).normalize().multiplyScalar(d).add(p);
  };
  /** On a phone the section is short, so the planet opens sooner. */
  const opened = (l: number) => (wide ? smooth(0.1, 0.72, l) : smooth(0, 0.42, l));
  const shot = (i: number): Shot => {
    const l = state.local;
    const s = STATIONS[clamp(i, 0, STATIONS.length - 1)]!;
    const far = wide ? 1 : 1.42;
    switch (s) {
      case "hero":
        return { pos: new Vector3(0, wide ? 5.2 : 7.6, wide ? 25 : 33), look: new Vector3(0, 0, 0), x: 0, y: wide ? -0.36 : -0.27 };
      case "words":
        // Half circle past the sun: the planets cross between the letters.
        return { pos: polar(wide ? 25 : 34, 74 + mix(-17, 17, l.words), wide ? 0.8 : 1.4), look: new Vector3(0, 0, 0), x: 0, y: wide ? -0.17 : -0.12 };
      case "orbit":
        return { pos: new Vector3(4, 13, wide ? 27 : 38), look: new Vector3(0, 0, 0), x: 0, y: -0.62 };
      case "ai-agents": {
        const p = agentHome.home;
        const a = 0.9 + l["ai-agents"] * 0.5;
        return { pos: from(p, Math.cos(a) * 0.7, -Math.sin(a), 0.2, 11 * far), look: p, x: wide ? 0.18 : 0, y: wide ? 0 : 0.25 };
      }
      case "saas": {
        const p = planet("saas").home;
        return { pos: from(p, -0.35 + l.saas * 0.3, -0.95, 0.42, wide ? 9.4 : 15), look: p, x: wide ? -0.21 : 0, y: wide ? 0.02 : 0.28 };
      }
      case "mobile": {
        const p = planet("mobile").home;
        return { pos: from(p, -0.25, -1, 0.1, wide ? 5.7 : 11), look: p, x: wide ? 0.2 : 0, y: wide ? 0 : 0.255 };
      }
      case "immersive": {
        const p = planet("immersive").home;
        const open = opened(l.immersive);
        return { pos: from(p, -0.3, -1, 0.16, wide ? mix(7.9, 9.8, open) : mix(17, 21.5, open)), look: p, x: wide ? 0.02 : 0, y: wide ? -0.07 : 0.255 };
      }
      case "more":
        return { pos: lineup(1.5).add(new Vector3(0, 0.3, 0)).add(across.clone().multiplyScalar(wide ? ROW : 17)), look: lineup(1.5), x: 0, y: wide ? 0.13 : 0.27 };
      default:
        return { pos: polar(wide ? 19 : 25, 393, wide ? 1.6 : 2), look: new Vector3(0, 0, 0), x: 0, y: wide ? -0.33 : -0.2 };
    }
  };
  /** Where a section scrolls instead of pinning, its picture scrolls away with it, clear of the text. */
  const lift = (i: number) => {
    const s = STATIONS[i]!;
    if (!state.moving || s === "words" || s === "orbit" || s === "hero" || (wide && s !== "contact")) return 0;
    return state.local[s] * state.travel[s] * (s === "immersive" ? 0.5 : 1);
  };
  /** Distance from camera to the row of shared planets. */
  const ROW = 12.4;
  /** The four shared planets leave their orbits and stand in a row, one per card. */
  const lineBase = polar(19, 345, 0.4);
  const along = polar(1, 345).add(polar(1, 75).multiplyScalar(0.42)).normalize();
  const across = along.clone().cross(UP).normalize();
  function lineup(k: number) {
    // On wide screens one step equals the pitch of the cards below, in world units.
    const pitch = (Math.min(1240, w * 0.912) + 14) / 4 / w;
    const spread = wide ? pitch * 2 * ROW * Math.tan(17 * RAD) * (w / h) : 1.08;
    return lineBase.clone().addScaledVector(along, (1.5 - k) * -spread);
  }

  /* ----------------------------------------------------------------- pinned names */
  const labels = [...document.querySelectorAll<HTMLElement>("[data-anchor]")].map((el) => ({ el, key: el.dataset.anchor!, shown: -1 }));
  const v = new Vector3();
  const place = (el: HTMLElement, p: Vector3, dx: number, dy: number) => {
    v.copy(p).project(camera);
    const x = clamp((v.x * 0.5 + 0.5) * w + dx, 24, w - 110);
    el.style.transform = `translate(${x.toFixed(1)}px, ${((-v.y * 0.5 + 0.5) * h + dy).toFixed(1)}px)`;
  };

  /* ----------------------------------------------------------------------- frame */
  let p = state.progress;
  let sunDeg = 999;
  let skyWas = -1;
  let last = 0;
  let raf = 0;
  const look = new Vector3();
  const pose = new Quaternion();
  const upright = new Quaternion().setFromEuler(new Euler(0, 0, 0.27));
  const lean3 = new Euler(0, 0, 0, "ZXY");
  const targets = moons.map(() => new Vector3());
  let linkOn = 0;
  const ptr = { x: 0, y: 0 };

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    render(dt);
  }

  function render(dt: number) {
    const live = state.moving ? 1 : 0;
    const ease = state.moving ? 1 - Math.exp(-dt * 6.5) : 1;
    time.value += dt * live;
    const t = time.value;
    p += (state.progress - p) * ease;
    day.value = state.day;
    const d = state.day;

    if (Math.abs(d - skyWas) > 0.002) {
      skyWas = d;
      scene.environment = d > 0.5 ? env.day : env.night;
      renderer.toneMappingExposure = mix(1, 1.06, d);
      ambient.intensity = mix(0.3, 0.45, d);
      sunLight.intensity = mix(3.4, 2, d);
      fill.intensity = mix(0.5, 0.8, d);
      const ink = new Color().setRGB(mix(0.62, 0.16, d), mix(0.74, 0.3, d), mix(1, 0.7, d));
      for (const q of planets) (q.ring.material as LineBasicMaterial).color.copy(ink);
    }

    const i = Math.min(STATIONS.length - 2, Math.floor(p));
    const f = smooth(0, 1, p - i);
    const A = shot(i);
    const B = shot(i + 1);
    const aLift = A.y + lift(i);
    const bLift = B.y + lift(i + 1);
    camera.position.lerpVectors(A.pos, B.pos, f);
    camera.position.y += Math.sin(f * Math.PI) * 1.5;
    look.lerpVectors(A.look, B.look, f);
    ptr.x += (state.pointer.x * live - ptr.x) * ease * 0.5;
    ptr.y += (state.pointer.y * live - ptr.y) * ease * 0.5;
    camera.lookAt(look);
    camera.translateX(ptr.x * 0.22);
    camera.translateY(-ptr.y * 0.14);
    camera.lookAt(look);
    camera.setViewOffset(w, h, -mix(A.x, B.x, f) * w, mix(aLift, bLift, f) * h, w, h);
    camera.updateMatrixWorld();
    fill.position.copy(camera.position).addScaledVector(UP, 6);
    fill.target.position.copy(look);

    /* planets */
    const parked = smooth(0.35, 1, p) * (1 - smooth(1.05, 1.6, p)) + smooth(2.35, 2.95, p);
    const row = smooth(at("more") - 0.85, at("more") - 0.1, p);
    const orbits = Math.max(1 - smooth(0.3, 0.9, p), smooth(1.2, 1.9, p) * (1 - smooth(2.2, 2.8, p)));
    planets.forEach((q) => {
      if (parked < 0.02) q.drift += q.speed * dt * live;
      if (q.drift > Math.PI) q.drift -= Math.PI * 2;
      // On narrow screens the text fills the width, so every orbit stays low.
      const lean = Math.min(q.tilt ?? 0, wide ? 90 : 12) * (1 - parked);
      q.pos.copy(polar(q.orbit, q.deg + (q.drift * (1 - parked)) / RAD));
      q.ring.rotation.x = lean * RAD;
      // Steep orbits are drawn wider so that they arc through the wordmark.
      const reach = wide && q.tilt && q.tilt > 40 ? 1 + 0.15 * (1 - parked) : 1;
      q.ring.scale.setScalar(reach);
      q.pos.applyAxisAngle(XAXIS, lean * RAD).multiplyScalar(reach);
      let size = q.r;
      const slot = SHARED.indexOf(q.id);
      if (slot >= 0) {
        q.pos.lerp(lineup(slot), row);
        const hot = state.card === slot ? 1 : 0;
        q.uniforms.uGlow.value += (hot - q.uniforms.uGlow.value) * ease;
        size = mix(q.r, (wide ? 0.66 : 0.44) + q.uniforms.uGlow.value * 0.1, row);
      }
      const away = AWAY[q.id];
      if (away) size *= smooth(0.15, 0.8, Math.abs(p - at(away)));
      q.mesh.scale.setScalar(Math.max(0.001, size));
      q.mesh.position.copy(q.pos);
      if (q.id !== "immersive") q.mesh.rotation.y = t * 0.12 + q.deg + (slot >= 0 ? state.local.more * 2 : 0);
      (q.ring.material as LineBasicMaterial).opacity = orbits * mix(0.3, 0.26, d) + 0.05;
    });

    /* sun, its mark and the bearing that lights every glass edge */
    sunBall.rotation.y = t * 0.03;
    const markOn = 1 - smooth(0.12, 0.6, p) + smooth(at("contact") - 0.45, at("contact"), p);
    mark.visible = markOn > 0.01;
    rod.opacity = markOn;
    if (mark.visible) {
      const toCam = camera.position.clone().normalize();
      mark.position.copy(toCam.multiplyScalar(3.1));
      mark.quaternion.copy(camera.quaternion);
      mark.scale.setScalar(1.32);
    }
    glow.visible = true;
    v.set(0, 0, 0).applyMatrix4(camera.matrixWorldInverse);
    const ahead = v.z < 0;
    v.set(0, 0, 0).project(camera);
    const bx = ahead ? v.x * w : -v.x * w;
    const by = ahead ? -v.y * h : v.y * h;
    const deg = Math.round((Math.atan2(by, bx) / RAD + 90 + 360) % 360);
    if (Math.abs(deg - sunDeg) > 1) {
      sunDeg = deg;
      document.documentElement.style.setProperty("--sun", `${deg}deg`);
    }

    /* the planet that opens: it turns its axis to the screen, then comes apart */
    const im = at("immersive");
    const iNear = smooth(im - 0.75, im - 0.05, p) * (1 - smooth(im + 0.3, im + 0.9, p));
    const openness = opened(state.local.immersive) * iNear;
    pose.setFromEuler(lean3.set(0.42, 0, (wide ? -50 : -66) * RAD)).premultiply(camera.quaternion);
    model.root.quaternion.copy(upright).slerp(pose, iNear);
    model.spin.rotation.y = t * 0.12 + state.local.immersive * 2.2;
    model.open(openness);

    /* SaaS modules */
    saas.position.copy(planet("saas").pos);
    const sNear = smooth(at("saas") - 0.8, at("saas") - 0.1, p);
    blocks.forEach((b, n) => {
      const a = b.userData.a + t * 0.14 + state.local.saas * 1.5;
      const r = mix(1.1, 2.06, sNear);
      b.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r);
      b.rotation.set(0, -a, 0);
      b.scale.setScalar(mix(0.001, 1, smooth(n * 0.1, 0.5 + n * 0.1, sNear)));
    });

    /* agents */
    const an = at("ai-agents");
    const aNear = smooth(an - 0.7, an, p) * (1 - smooth(an + 0.25, an + 0.8, p));
    const c = agentHome.pos;
    const mode = state.agent;
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const back = new Vector3().setFromMatrixColumn(camera.matrixWorld, 2);
    moons.forEach((m, n) => {
      const g = targets[n]!;
      let size = 1;
      if (mode === 0) {
        // One agent, close and large, doing one job.
        const a = n === 0 ? 0.6 : 2 + n * 1.1;
        g.copy(c).addScaledVector(right, Math.cos(a) * (n ? 2.3 : 1.55)).addScaledVector(up, Math.sin(a) * (n ? 1.7 : 1.35)).addScaledVector(back, n ? -1.6 : 1.1);
        size = n ? 0.55 : 2.1;
      } else if (mode === 1) {
        // Each keeps its own watch, on its own path.
        const a = t * (0.34 + n * 0.1) + n * 1.7;
        const r = 2 + n * 0.17;
        g.copy(c).addScaledVector(right, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r * (0.35 + n * 0.16)).addScaledVector(back, Math.sin(a + n) * 1.5);
        size = 1.05;
      } else if (mode === 2) {
        // Four roles, all in touch.
        const spots = [[-1.35, 1.5], [1.15, 1.25], [1.05, -1.3], [-1.5, -1.05]] as const;
        g.copy(c).addScaledVector(right, spots[n]![0]).addScaledVector(up, spots[n]![1] + Math.sin(t + n) * 0.05).addScaledVector(back, 1.3);
        size = 1.35;
      } else {
        // A line of work: in one end, out the other.
        g.copy(c).addScaledVector(right, -1.8 + n * 1.2).addScaledVector(up, Math.sin((n / 3) * Math.PI) * 0.55 - 0.1).addScaledVector(back, 1.75);
        size = 1.25;
      }
      m.position.lerp(g, state.moving ? 1 - Math.exp(-dt * 4.2) : 1);
      if (aNear < 0.02) m.position.copy(c);
      const s = m.scale.x + (size * aNear - m.scale.x) * ease;
      m.scale.setScalar(Math.max(0.001, s));
    });
    linkOn += ((mode >= 2 ? 1 : 0) * aNear - linkOn) * ease * 0.7;
    links.visible = linkOn > 0.01;
    (links.material as LineBasicMaterial).opacity = linkOn * 0.75;
    const lp = linkGeo.attributes.position as BufferAttribute;
    PAIRS.forEach(([a, b], n) => {
      const on = mode === 3 ? n < 3 : true;
      const pa = moons[a]!.position;
      const pb = on ? moons[b]!.position : pa;
      lp.setXYZ(n * 2, pa.x, pa.y, pa.z);
      lp.setXYZ(n * 2 + 1, pb.x, pb.y, pb.z);
      const q = pulses[n]!;
      q.visible = links.visible && on;
      // In a workflow one packet travels the whole line; in a team they all talk.
      const u = mode === 3 ? clamp(((t * 0.62) % 3) - n) : (t * (0.32 + n * 0.05) + n * 0.37) % 1;
      if (mode === 3 && (u <= 0 || u >= 1)) q.visible = false;
      q.position.lerpVectors(pa, pb, u);
      q.scale.setScalar(linkOn * 1.5);
    });
    lp.needsUpdate = true;

    /* phone */
    const mo = at("mobile");
    const mNear = smooth(mo - 0.75, mo - 0.05, p) * (1 - smooth(mo + 0.3, mo + 0.85, p));
    phone.visible = mNear > 0.01;
    if (phone.visible) {
      const q = state.local.mobile;
      phone.position.copy(planet("mobile").pos).addScaledVector(back, 1.25).addScaledVector(up, mix(-2.4, -0.1, mNear) + Math.sin(t * 0.8) * 0.03).addScaledVector(right, 0.12);
      phone.quaternion.copy(camera.quaternion);
      phone.rotateY(mix(-0.62, 0.42, q) + (1 - mNear) * 2.2 + ptr.x * 0.12);
      phone.rotateX(mix(-0.1, 0.06, q) + ptr.y * 0.08);
      phone.rotateZ(mix(0.1, -0.06, q));
    }

    /* names */
    const linked = mode === 2 ? smooth(0.6, 1, aNear) : 0;
    for (const L of labels) {
      const [type, key] = L.key.split(":") as [string, string];
      const show = type === "agent" ? linked : smooth(0.8, 0.98, openness);
      if (show > 0.01) {
        if (type === "agent") place(L.el, moons[+key]!.position, 20, -16);
        else place(L.el, model.root.localToWorld(model.anchors[key]!.clone()), key === "surface" ? -92 : key === "mesh" ? -78 : 14, -16);
      }
      if (Math.abs(show - L.shown) > 0.01) {
        L.shown = show;
        L.el.style.opacity = show.toFixed(2);
      }
    }

    renderer.render(scene, camera);
  }

  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    wide = w >= 960 && window.innerHeight >= 640;
    const ratio = Math.min(devicePixelRatio, w < 720 ? 1.6 : 1.75);
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    px.value = ratio * 1.5;
    camera.aspect = w / h;
    camera.fov = 34;
    camera.updateProjectionMatrix();
  }

  resize();
  return {
    start() {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    resize,
  };
}
