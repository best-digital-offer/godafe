/** The mark is a G drawn as a gauge, with the needle as its crossbar. */
export function Logo({ className = "h-8" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 40 40" className="h-full w-auto" aria-hidden="true">
        <defs>
          <linearGradient id="logo-g" x1="0" y1="1" x2="1" y2="0">
            <stop stopColor="#3fd5ff" />
            <stop offset=".55" stopColor="#2f6bff" />
            <stop offset="1" stopColor="#9a7bff" />
          </linearGradient>
        </defs>
        <path
          d="M31.7 8.3A16.5 16.5 0 1 0 36.5 20"
          fill="none"
          stroke="url(#logo-g)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="M18 17.2 37.5 18a2 2 0 0 1 0 4L18 22.8a2.8 2.8 0 0 1 0-5.6Z" fill="#fff" />
      </svg>
      <span className="wide text-[1.3rem] leading-none tracking-[0.02em]">GODAFE</span>
    </span>
  );
}
