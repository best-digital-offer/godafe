import { useEffect, useRef } from "react";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  AmbientLight,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ConeGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  InstancedMesh,
  LatheGeometry,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Points,
  PointsMaterial,
  Quaternion,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { Phase } from "@/engine/types";
import { SPEED_STOPS } from "@/lib/quality";

interface Props {
  /** Needle position, 0 to 1. */
  fraction: number;
  phase: Phase;
  reducedMotion: boolean;
  onReady: () => void;
  onFail: () => void;
}

const SWEEP = Math.PI * 1.5;
const START = Math.PI * 1.25;
const RING = 1.98;
const TICKS = 109;
const CYAN = new Color("#3fd5ff");
const BLUE = new Color("#2f6bff");
const VIOLET = new Color("#a06bff");

const angleAt = (f: number) => START - SWEEP * f;
const colorAt = (f: number, out = new Color()) =>
  f < 0.5 ? out.lerpColors(CYAN, BLUE, f * 2) : out.lerpColors(BLUE, VIOLET, f * 2 - 1);

const RING_GLSL = /* glsl */ `
  const float PI = 3.14159265;
  uniform float uFill; uniform float uSpin; uniform float uTime; uniform float uPower;
  vec3 ramp(float f) {
    vec3 c = vec3(0.05, 0.66, 1.0), b = vec3(0.03, 0.15, 1.0), v = vec3(0.35, 0.15, 1.0);
    return f < 0.5 ? mix(c, b, f * 2.0) : mix(b, v, f * 2.0 - 1.0);
  }
  // 0 to 1 along the dial, above 1 in the open gap at the bottom
  float along(vec2 p) { return mod(PI * 1.25 - atan(p.y, p.x), PI * 2.0) / (PI * 1.5); }
  float comet(float f) { return pow(fract(f * 0.75 - uTime * 0.7), 5.0) * uSpin; }
`;
const VERT = /* glsl */ `
  varying vec2 vP;
  void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

function dialTexture() {
  const size = 1024;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  const unit = size / 4.4; // the plane is 4.4 world units wide
  g.translate(size / 2, size / 2);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = '600 40px "Archivo Variable", Arial, sans-serif';
  const steps = (SPEED_STOPS.length - 1) * 5;
  for (let i = 0; i <= steps; i++) {
    const a = angleAt(i / steps);
    const major = i % 5 === 0;
    const from = 1.8 * unit;
    const to = (major ? 1.7 : 1.75) * unit;
    g.strokeStyle = major ? "rgba(214,228,255,.9)" : "rgba(150,175,225,.42)";
    g.lineWidth = major ? 4.5 : 2.5;
    g.beginPath();
    g.moveTo(Math.cos(a) * from, -Math.sin(a) * from);
    g.lineTo(Math.cos(a) * to, -Math.sin(a) * to);
    g.stroke();
    if (major) {
      g.fillStyle = "#d3e0fb";
      g.fillText(String(SPEED_STOPS[i / 5]), Math.cos(a) * 1.48 * unit, -Math.sin(a) * 1.48 * unit);
    }
  }
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** A small studio of coloured light panels, used only for reflections. */
function buildEnvironment(renderer: WebGLRenderer) {
  const studio = new Scene();
  const panel = (color: string, power: number, w: number, h: number, pos: [number, number, number]) => {
    const m = new Mesh(
      new PlaneGeometry(w, h),
      new MeshBasicMaterial({ color: new Color(color).multiplyScalar(power), side: DoubleSide }),
    );
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    studio.add(m);
  };
  studio.background = new Color("#060a14");
  panel("#dfeaff", 9, 7, 1.6, [0, 7, 4]);
  panel("#2a7dff", 9, 2.5, 8, [-7, 0, 3]);
  panel("#7a4dff", 8, 2.5, 8, [7, -1, 3]);
  panel("#2bc8ff", 4, 8, 1.2, [0, -7, 2]);
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio, 0.03);
  pmrem.dispose();
  disposeTree(studio);
  return env;
}

function disposeTree(root: Object3D) {
  root.traverse((o) => {
    const mesh = o as Mesh;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    mats.forEach((m) => {
      (m as MeshBasicMaterial).map?.dispose();
      m.dispose();
    });
  });
}

const lathe = (points: [number, number][], material: MeshStandardMaterial) => {
  const mesh = new Mesh(new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), 128), material);
  mesh.rotation.x = Math.PI / 2; // lathe spins around Y, the dial faces Z
  return mesh;
};

function buildDial() {
  const dial = new Group();
  const shell = new MeshStandardMaterial({ color: "#26334f", metalness: 0.95, roughness: 0.3, side: DoubleSide });
  const face = new MeshStandardMaterial({ color: "#070d1d", metalness: 0.35, roughness: 0.62, envMapIntensity: 0.4, side: DoubleSide });
  const cap = new MeshStandardMaterial({ color: "#111c36", metalness: 0.75, roughness: 0.32, side: DoubleSide });

  // Outer body, bevelled lip, inner wall, then the recessed face.
  dial.add(lathe([[2.2, -0.75], [2.42, -0.68], [2.54, -0.5], [2.58, -0.2], [2.56, 0.02]], shell));
  dial.add(lathe([[2.56, 0.02], [2.5, 0.13], [2.4, 0.17], [2.28, 0.15], [2.22, 0.08]], shell));
  dial.add(lathe([[2.22, 0.08], [2.17, -0.16]], face));
  dial.add(lathe([[2.17, -0.16], [1.3, -0.2], [0, -0.2]], face));
  // Raised hub that carries the readout.
  dial.add(lathe([[1.16, -0.2], [1.13, 0.08], [1.09, 0.13]], shell));
  dial.add(lathe([[1.09, 0.13], [1.02, 0.14], [0.98, 0.1], [0, 0.07]], cap));

  const labels = new Mesh(
    new PlaneGeometry(4.4, 4.4),
    new MeshBasicMaterial({ map: dialTexture(), transparent: true, depthWrite: false }),
  );
  labels.position.z = -0.14;
  dial.add(labels);

  const uniforms = {
    uFill: { value: 0 },
    uSpin: { value: 0 },
    uTime: { value: 0 },
    uPower: { value: 1 },
  };

  // Light line set into the lip.
  const rim = new Mesh(
    new TorusGeometry(2.4, 0.022, 10, 200),
    new ShaderMaterial({
      uniforms,
      vertexShader: VERT,
      fragmentShader: `${RING_GLSL} varying vec2 vP;
        void main() {
          float f = along(vP);
          float gap = 1.0 - smoothstep(1.0, 1.05, f) * (1.0 - smoothstep(1.28, 1.333, f));
          vec3 col = ramp(clamp(f, 0.0, 1.0)) * (0.9 + 0.7 * uPower) * mix(0.12, 1.0, gap);
          gl_FragColor = vec4(col + vec3(0.7, 0.95, 1.0) * comet(f) * 1.6, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  rim.position.z = 0.175;
  dial.add(rim);

  // Light spilled on the face by the ring, up to the current reading.
  const spill = new Mesh(
    new PlaneGeometry(6.6, 6.6),
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: VERT,
      fragmentShader: `${RING_GLSL} varying vec2 vP;
        void main() {
          float r = length(vP), f = along(vP);
          float lit = 1.0 - smoothstep(uFill - 0.02, uFill + 0.03, f);
          lit *= step(0.004, uFill);
          float ring = exp(-abs(r - ${RING}) * 4.2);
          float halo = exp(-abs(r - 2.42) * 7.0) * smoothstep(3.2, 2.6, r);
          vec3 col = ramp(clamp(f, 0.0, 1.0));
          float a = ring * (0.1 + 0.62 * lit) + halo * 0.28 + (ring + halo) * comet(f) * 0.7;
          a *= smoothstep(3.25, 2.7, r);
          gl_FragColor = vec4(col * a, a * 0.6);
          #include <colorspace_fragment>
        }`,
    }),
  );
  spill.position.z = -0.1;
  dial.add(spill);

  // Tick blocks: a dark metal set, and a lit set that is revealed by the reading.
  const block = new BoxGeometry(0.21, 0.05, 0.11);
  const dark = new InstancedMesh(
    block,
    new MeshStandardMaterial({ color: "#1f2d4e", metalness: 0.6, roughness: 0.45 }),
    TICKS,
  );
  const lit = new InstancedMesh(block.clone(), new MeshBasicMaterial({ toneMapped: false }), TICKS);
  const placed: Matrix4[] = [];
  const zAxis = new Vector3(0, 0, 1);
  for (let i = 0; i < TICKS; i++) {
    const f = i / (TICKS - 1);
    const a = angleAt(f);
    const m = new Matrix4().compose(
      new Vector3(Math.cos(a) * RING, Math.sin(a) * RING, -0.1),
      new Quaternion().setFromAxisAngle(zAxis, a),
      new Vector3(1, 1, 1),
    );
    placed.push(m);
    dark.setMatrixAt(i, m);
    lit.setColorAt(i, colorAt(f));
  }
  dial.add(dark, lit);

  const hidden = new Matrix4().makeScale(0, 0, 0);
  const grown = new Matrix4();
  let shown = -1;
  const setLit = (f: number) => {
    const count = f < 0.004 ? 0 : Math.round(f * (TICKS - 1)) + 1;
    if (count === shown) return;
    shown = count;
    for (let i = 0; i < TICKS; i++) {
      lit.setMatrixAt(i, i < count ? grown.copy(placed[i]).scale(new Vector3(1.04, 1.1, 1.25)) : hidden);
    }
    lit.instanceMatrix.needsUpdate = true;
  };

  // Needle: a faceted blade that rides on the hub, with its own light and shadow.
  const needle = new Group();
  const bladeGeo = new ConeGeometry(0.075, 0.86, 4).rotateY(Math.PI / 4);
  bladeGeo.scale(1, 1, 0.6).rotateZ(-Math.PI / 2).translate(1.45, 0, 0);
  const blade = new Mesh(
    bladeGeo,
    new MeshStandardMaterial({
      color: "#ffffff",
      emissive: "#9fe6ff",
      emissiveIntensity: 1.1,
      metalness: 0.1,
      roughness: 0.3,
      flatShading: true,
    }),
  );
  blade.position.z = 0.15;
  const shadow = new Mesh(
    bladeGeo.clone(),
    new MeshBasicMaterial({ color: "#000", transparent: true, opacity: 0.5, depthWrite: false }),
  );
  shadow.scale.z = 0.01;
  shadow.position.set(0.02, -0.07, -0.12);
  const clamp = new Mesh(new BoxGeometry(0.2, 0.24, 0.1), shell);
  clamp.position.set(1.08, 0, 0.13);
  const glow = new PointLight("#58d5ff", 2.2, 1.8, 1.6);
  glow.position.set(1.75, 0, 0.4);
  needle.add(blade, shadow, clamp, glow);
  dial.add(needle);

  return { dial, needle, uniforms, setLit };
}

function buildNetwork() {
  const count = 96;
  const group = new Group();
  const pos: Vector3[] = [];
  // Golden-angle spread keeps the nodes even without looking gridded.
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996;
    const r = 2.72 + ((i * 0.7549) % 1) * 1.15;
    pos.push(new Vector3(Math.cos(a) * r, Math.sin(a) * r, ((i * 0.5698) % 1) * 1.6 - 1.4));
  }
  const links: Vector3[] = [];
  pos.forEach((p, i) =>
    pos.slice(i + 1).forEach((q) => p.distanceTo(q) < 0.72 && links.push(p, q)),
  );
  const nodes = new Points(
    new BufferGeometry().setFromPoints(pos),
    new PointsMaterial({ color: "#8fc8ff", size: 0.06, transparent: true, opacity: 0.75 }),
  );
  const lines = new LineSegments(
    new BufferGeometry().setFromPoints(links),
    new LineBasicMaterial({ color: "#4a83ff", transparent: true, opacity: 0.22 }),
  );
  group.add(nodes, lines);

  // Packets that stream towards the dial on download and away from it on upload.
  const total = 70;
  const data = new Float32Array(total * 3);
  const flow = new Points(
    new BufferGeometry().setAttribute("position", new BufferAttribute(data, 3)),
    new PointsMaterial({ color: "#6fe0ff", size: 0.055, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false }),
  );
  flow.frustumCulled = false;
  const travel = Array.from({ length: total }, (_, i) => (i * 0.7549) % 1);
  const step = (dt: number, direction: number, speed: number) => {
    const mat = flow.material;
    mat.opacity += ((direction ? 0.9 : 0) - mat.opacity) * Math.min(dt * 4, 1);
    if (mat.opacity < 0.01) return;
    for (let i = 0; i < total; i++) {
      travel[i] = (travel[i] + direction * dt * (0.25 + speed * 0.7) + 1) % 1;
      const r = 3.9 - travel[i] * 1.3;
      const a = i * 2.39996;
      data[i * 3] = Math.cos(a) * r;
      data[i * 3 + 1] = Math.sin(a) * r;
      data[i * 3 + 2] = -0.4;
    }
    flow.geometry.attributes.position.needsUpdate = true;
  };
  return { group, flow, step };
}

export default function Gauge3D(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  const requestFrame = useRef<() => void>(() => {});

  useEffect(() => {
    latest.current = props;
    requestFrame.current();
  });

  useEffect(() => {
    const el = host.current!;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      latest.current.onFail();
      return;
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
    renderer.setClearAlpha(0);
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    el.appendChild(renderer.domElement);

    const scene = new Scene();
    const env = buildEnvironment(renderer);
    scene.environment = env.texture;
    scene.environmentIntensity = 0.85;
    const camera = new PerspectiveCamera(32, 1, 1, 30);
    camera.position.z = 11.4;
    scene.add(new AmbientLight("#8aa8ff", 0.35));
    const sun = new DirectionalLight("#e6efff", 1.6);
    sun.position.set(-2, 5, 6);
    scene.add(sun);

    const { dial, needle, uniforms, setLit } = buildDial();
    const network = buildNetwork();
    scene.add(dial, network.group, network.flow);

    const pointer = { x: 0, y: 0 };
    let shown = 0;
    let last = 0;
    let raf = 0;
    let visible = true;

    const frame = (now: number) => {
      raf = 0;
      const { fraction, phase, reducedMotion } = latest.current;
      const dt = Math.min((now - (last || now)) / 1000, 0.05);
      last = now;

      shown = reducedMotion ? fraction : shown + (fraction - shown) * (1 - Math.exp(-dt * 5.5));
      needle.rotation.z = angleAt(shown);
      setLit(shown);
      uniforms.uFill.value = shown;

      if (!reducedMotion) {
        uniforms.uTime.value += dt;
        const spin = phase === "connecting" || phase === "latency" ? 1 : 0;
        uniforms.uSpin.value += (spin - uniforms.uSpin.value) * Math.min(dt * 5, 1);
        network.group.rotation.z += dt * 0.018;
        network.step(dt, phase === "download" ? 1 : phase === "upload" ? -1 : 0, shown);
      }
      const ease = reducedMotion ? 1 : Math.min(dt * 4, 1);
      dial.rotation.x += (-0.42 + pointer.y * 0.13 - dial.rotation.x) * ease;
      dial.rotation.y += (pointer.x * 0.2 - dial.rotation.y) * ease;

      renderer.render(scene, camera);
      // With reduced motion a frame is drawn only when something changes.
      if (!reducedMotion) schedule();
    };
    const schedule = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame);
    };
    requestFrame.current = schedule;

    const resize = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      schedule();
    });
    resize.observe(el);

    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      last = 0;
      schedule();
    });
    seen.observe(el);

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || latest.current.reducedMotion) return;
      pointer.x = (e.clientX / innerWidth) * 2 - 1;
      pointer.y = (e.clientY / innerHeight) * 2 - 1;
    };
    const onVisibility = () => {
      last = 0;
      schedule();
    };
    const onLost = (e: Event) => {
      e.preventDefault();
      latest.current.onFail();
    };
    addEventListener("pointermove", onPointer, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    renderer.domElement.addEventListener("webglcontextlost", onLost);
    dial.rotation.x = -0.42;
    latest.current.onReady();

    return () => {
      requestFrame.current = () => {};
      cancelAnimationFrame(raf);
      resize.disconnect();
      seen.disconnect();
      removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.domElement.removeEventListener("webglcontextlost", onLost);
      disposeTree(scene);
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={host} className="absolute inset-0 [mask-image:radial-gradient(closest-side,#000_86%,transparent)]" aria-hidden="true" />;
}
