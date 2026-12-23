/** Small isometric scenes drawn from real 3D coordinates. */
const iso = (x: number, y: number, z: number) =>
  `${((x - y) * 0.866).toFixed(1)},${((x + y) * 0.5 - z).toFixed(1)}`;

interface BoxProps {
  at: [number, number, number];
  size: [number, number, number];
  top: string;
  left: string;
  right: string;
}

function IsoBox({ at: [x, y, z], size: [w, d, h], top, left, right }: BoxProps) {
  const t = z + h;
  return (
    <g strokeLinejoin="round" strokeWidth="1">
      <polygon fill={left} stroke={left} points={[iso(x, y + d, t), iso(x + w, y + d, t), iso(x + w, y + d, z), iso(x, y + d, z)].join(" ")} />
      <polygon fill={right} stroke={right} points={[iso(x + w, y, t), iso(x + w, y + d, t), iso(x + w, y + d, z), iso(x + w, y, z)].join(" ")} />
      <polygon fill={top} stroke={top} points={[iso(x, y, t), iso(x + w, y, t), iso(x + w, y + d, t), iso(x, y + d, t)].join(" ")} />
    </g>
  );
}

const flat = (x: number, y: number, w: number, d: number, z: number) =>
  [iso(x, y, z), iso(x + w, y, z), iso(x + w, y + d, z), iso(x, y + d, z)].join(" ");

const METAL = { top: "#2c3d66", left: "#131d36", right: "#1c2a4b" };
const PALETTE = {
  cyan: { top: "#8be9ff", left: "#1787c4", right: "#33b9ec" },
  violet: { top: "#c9b8ff", left: "#5a3fd0", right: "#8464f5" },
};

/** A device with data packets landing on it, or leaving it. */
export function TransferScene({ up = false }: { up?: boolean }) {
  const c = up ? PALETTE.violet : PALETTE.cyan;
  const columns = [
    { x: -36, y: -10, s: 20, delay: 0 },
    { x: 4, y: -34, s: 20, delay: -0.9 },
    { x: 8, y: 12, s: 20, delay: -1.8 },
  ];
  return (
    <svg viewBox="-150 -118 300 212" className="h-full w-full" aria-hidden="true">
      <IsoBox at={[-66, -66, -18]} size={[132, 132, 12]} {...METAL} />
      <polygon points={flat(-56, -56, 112, 112, -6)} fill="#0b1328" />
      <polygon points={flat(-56, -56, 112, 112, -6)} fill={c.right} opacity=".14" />
      {columns.map((p) => (
        <g key={p.x}>
          <polygon points={flat(p.x, p.y, p.s, p.s, -6)} fill={c.top} opacity=".55" />
          <polygon
            points={[iso(p.x, p.y + p.s, -6), iso(p.x + p.s, p.y, -6), iso(p.x + p.s, p.y, 96), iso(p.x, p.y + p.s, 96)].join(" ")}
            fill={c.right}
            opacity=".1"
          />
          <g className={`packet ${up ? "packet-up" : ""}`} style={{ animationDelay: `${p.delay}s` }}>
            <IsoBox at={[p.x, p.y, 34]} size={[p.s, p.s, p.s * 0.8]} {...c} />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** Two devices with a signal travelling between them and back. */
export function PingScene() {
  const arc = (h: number) => {
    const [ax, ay] = iso(-60, 40, 8).split(",").map(Number);
    const [bx, by] = iso(40, -60, 8).split(",").map(Number);
    return `M${ax} ${ay} Q${(ax + bx) / 2} ${(ay + by) / 2 - h} ${bx} ${by}`;
  };
  return (
    <svg viewBox="-150 -118 300 212" className="h-full w-full" aria-hidden="true">
      <path d="M-60 26H60" stroke="#2f6bff" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" opacity=".7" />
      <IsoBox at={[14, -86, -18]} size={[52, 52, 26]} {...METAL} />
      <polygon points={flat(22, -78, 36, 36, 8)} fill="#7ea4ff" opacity=".9" />
      <IsoBox at={[-86, 14, -18]} size={[52, 52, 26]} {...METAL} />
      <polygon points={flat(-78, 22, 36, 36, 8)} fill="#8be9ff" opacity=".9" />
      {[50, 90, 130].map((h, i) => (
        <path
          key={h}
          className="echo"
          style={{ animationDelay: `${i * 0.28}s` }}
          d={arc(h)}
          fill="none"
          stroke={["#3fd5ff", "#5c93ff", "#9a7bff"][i]}
          strokeWidth="3"
          strokeLinecap="round"
        />
      ))}
    </svg>
  );
}
