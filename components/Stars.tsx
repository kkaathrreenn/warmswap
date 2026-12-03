"use client";

import { useMemo } from "react";

type Star = {
  left: number;
  top: number;
  size: number;
  opacity: number;
  duration: number;
  delay: number;
  glow: boolean;
};

function createStars(count: number, seed: number): Star[] {
  let state = seed;
  const random = () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };

  return Array.from({ length: count }, () => {
    const size = 0.7 + random() * 2.6;
    return {
      left: random() * 100,
      top: random() * 82,
      size,
      opacity: 0.18 + random() * 0.72,
      duration: 3.2 + random() * 5.5,
      delay: random() * 6,
      glow: size > 2.3,
    };
  });
}

export function Stars() {
  const stars = useMemo(() => createStars(150, 2027), []);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-[1] overflow-hidden"
      aria-hidden="true"
    >
      {stars.map((star, index) => (
        <span
          key={index}
          className="absolute rounded-full bg-cream animate-twinkle"
          style={{
            left: `${star.left}%`,
            top: `${star.top}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            opacity: star.opacity,
            animationDuration: `${star.duration}s`,
            animationDelay: `${star.delay}s`,
            boxShadow: star.glow
              ? "0 0 7px 1px rgba(255,245,228,0.55)"
              : undefined,
          }}
        />
      ))}

      {[
        { left: "14%", top: "18%", size: 18, delay: "0s" },
        { left: "74%", top: "12%", size: 14, delay: "1.8s" },
        { left: "88%", top: "44%", size: 20, delay: "3.1s" },
        { left: "38%", top: "8%", size: 12, delay: "2.4s" },
      ].map((sparkle, index) => (
        <svg
          key={`sparkle-${index}`}
          viewBox="0 0 24 24"
          className="absolute animate-twinkle text-cream/70"
          style={{
            left: sparkle.left,
            top: sparkle.top,
            width: sparkle.size,
            height: sparkle.size,
            animationDelay: sparkle.delay,
            animationDuration: "5.5s",
          }}
          fill="currentColor"
        >
          <path d="M12 0l1.7 10.3L24 12l-10.3 1.7L12 24l-1.7-10.3L0 12l10.3-1.7L12 0z" />
        </svg>
      ))}
    </div>
  );
}
