import type { Phase } from "@/engine/types";
import { SPEED_STOPS } from "@/lib/quality";

const point = (f: number, r: number) => {
  const a = Math.PI * 1.25 - Math.PI * 1.5 * f;
  return [200 + Math.cos(a) * r, 200 - Math.sin(a) * r] as const;
};
const [x0, y0] = point(0, 152);
const [x1, y1] = point(1, 152);
const ARC = `M${x0} ${y0} A152 152 0 1 1 ${x1} ${y1}`;

/** Flat gauge with the same scale. Shown before 3D loads, without WebGL, or by choice. */
export function GaugeSvg({ fraction, phase }: { fraction: number; phase: Phase }) {
  const busy = phase === "connecting" || phase === "latency";
  return (
    <svg viewBox="0 0 400 400" className="absolute inset-[9%] h-[82%] w-[82%]" aria-hidden="true">
      <defs>
        <linearGradient id="g-arc" x1="0" y1="1" x2="1" y2="1">
          <stop offset="0" stopColor="#3fd5ff" />
          <stop offset=".5" stopColor="#2f6bff" />
          <stop offset="1" stopColor="#9a6bff" />
        </linearGradient>
        <linearGradient id="g-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b3b60" />
          <stop offset="1" stopColor="#0c1427" />
        </linearGradient>
      </defs>
      <circle cx="200" cy="200" r="194" fill="url(#g-body)" />
      <circle cx="200" cy="200" r="176" fill="#0a1122" />
      <circle cx="200" cy="200" r="184" fill="none" stroke="url(#g-arc)" strokeWidth="2.5" />
      {busy && (
        <circle
          className="gauge-spin"
          cx="200"
          cy="200"
          r="184"
          fill="none"
          stroke="#c9f3ff"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="140 1020"
        />
      )}
      <path d={ARC} fill="none" stroke="#1a2745" strokeWidth="16" />
      <path
        d={ARC}
        fill="none"
        stroke="url(#g-arc)"
        strokeWidth="16"
        pathLength={1}
        strokeDasharray={`${fraction} 1.1`}
        opacity={fraction > 0.004 ? 1 : 0}
      />
      {SPEED_STOPS.map((stop, i) => {
        const [x, y] = point(i / (SPEED_STOPS.length - 1), 118);
        return (
          <text key={stop} x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="600" fill="#d3e0fb">
            {stop}
          </text>
        );
      })}
      <circle cx="200" cy="200" r="88" fill="url(#g-body)" />
      <g
        style={{
          transform: `rotate(${-135 + 270 * fraction}deg)`,
          transformOrigin: "200px 200px",
          transition: "transform 250ms ease-out",
        }}
      >
        <path d="M195 112 L200 50 L205 112Z" fill="#e8fbff" />
      </g>
    </svg>
  );
}
