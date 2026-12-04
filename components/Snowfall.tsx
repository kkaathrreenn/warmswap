"use client";

import { useEffect, useRef } from "react";

type SnowfallProps = {
  boost?: boolean;
};

export function Snowfall({ boost = false }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boostRef = useRef(boost);
  boostRef.current = boost;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId = 0;
    let lastTime = 0;
    const frameInterval = 1000 / 30;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", onResize);

    const flakes = Array.from({ length: 55 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 2.1,
      speed: 0.9 + Math.random() * 1.6,
      drift: (Math.random() - 0.5) * 0.6,
      alpha: 0.35 + Math.random() * 0.5,
    }));

    const render = (now: number) => {
      animationId = requestAnimationFrame(render);
      if (now - lastTime < frameInterval) return;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      const mult = boostRef.current ? 1.5 : 1;

      for (const f of flakes) {
        f.y += f.speed * mult;
        f.x += f.drift;

        if (f.y > height) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width) f.x = 0;
        if (f.x < 0) f.x = width;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
        ctx.fill();
      }
    };

    animationId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[5]"
    />
  );
}