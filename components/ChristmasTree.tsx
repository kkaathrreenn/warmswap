"use client";

import { useEffect, useState } from "react";

type ChristmasTreeProps = {
  lit: boolean;
  onToggle: () => void;
  className?: string;
};

function buildGarlandSpiral(): string {
  const points: string[] = [];
  const steps = 168;
  const topY = 470;
  const bottomY = 1280;
  const turns = 4.4;
  const centerX = 512;

  for (let index = 0; index <= steps; index += 1) {
    const t = index / steps;
    const angle = -Math.PI / 2 + t * turns * Math.PI * 2;
    const amplitude = 58 + t * t * 300;
    const x = centerX + Math.cos(angle) * amplitude;
    const y =
      topY + (bottomY - topY) * t + Math.sin(angle) * amplitude * 0.16;
    points.push(`${x.toFixed(1)} ${y.toFixed(1)}`);
  }

  return `M ${points.join(" L ")}`;
}

const GARLAND_SPIRAL = buildGarlandSpiral();

export function ChristmasTree({
  lit,
  onToggle,
  className = "",
}: ChristmasTreeProps) {
  const [showSpark, setShowSpark] = useState(!lit);

  useEffect(() => {
    if (lit) {
      setShowSpark(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShowSpark(true);
    }, 1100);
    return () => window.clearTimeout(timer);
  }, [lit]);

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={lit}
      aria-label={lit ? "Выключить гирлянду" : "Зажечь гирлянду"}
      className={`group relative block h-full w-full cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none ${className}`}
    >
      {/* Выключенная ёлка */}
      <img
        src="/tree-off.png"
        alt=""
        draggable={false}
        style={{
          opacity: lit ? 0 : 1,
          transform: "scale(0.98)",
        }}
        className={`pointer-events-none block h-full w-full select-none object-contain will-change-[opacity] transition-opacity duration-500 ease-in-out ${
          lit ? "delay-200" : "delay-0"
        }`}
      />

      {/* Включённая ёлка */}
      <img
        src="/tree-on.png"
        alt=""
        draggable={false}
        style={{ opacity: lit ? 1 : 0 }}
        className={`pointer-events-none absolute inset-0 block h-full w-full select-none object-contain will-change-[opacity] transition-opacity duration-500 ease-in-out ${
          lit ? "delay-0" : "delay-200"
        }`}
      />

      {/* Огонёк запускается строго после полного затухания гирлянды */}
      {showSpark ? (
        <svg
          viewBox="0 0 1024 1535"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full overflow-visible animate-fade-in motion-reduce:hidden"
          aria-hidden="true"
        >
          <g>
            <animateMotion
              dur="7.5s"
              repeatCount="indefinite"
              path={GARLAND_SPIRAL}
              keyPoints="0;1;1"
              keyTimes="0;0.4;1"
              calcMode="spline"
              keySplines="0.42 0 0.58 1;0 0 1 1"
            />
            <circle r="26" fill="url(#tree-spark-glow)" />
            <circle r="6" fill="#FFD310" />
          </g>

          <defs>
            <radialGradient id="tree-spark-glow" cx=".5" cy=".5" r=".5">
              <stop offset="0" stopColor="#FFD310" stopOpacity="0.98" />
              <stop offset="0.38" stopColor="#FFD310" stopOpacity="0.55" />
              <stop offset="1" stopColor="#FFD310" stopOpacity="0" />
            </radialGradient>
          </defs>
        </svg>
      ) : null}
    </button>
  );
}