"use client";

import { useEffect, useRef } from "react";

type Flake = {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
  layer: number;
  blur: number;
};

const LAYERS = [
  { count: 70, minR: 0.55, maxR: 1.4, minSpeed: 7, maxSpeed: 15, blur: 0.7, alpha: 0.42 },
  { count: 46, minR: 1.1, maxR: 2.4, minSpeed: 15, maxSpeed: 28, blur: 0.25, alpha: 0.68 },
  { count: 24, minR: 2.2, maxR: 4.1, minSpeed: 27, maxSpeed: 46, blur: 0, alpha: 0.95 },
];

function makeFlake(width: number, height: number, layer: number): Flake {
  const conf = LAYERS[layer];
  return {
    x: Math.random() * width,
    y: Math.random() * height,
    r: conf.minR + Math.random() * (conf.maxR - conf.minR),
    speed: conf.minSpeed + Math.random() * (conf.maxSpeed - conf.minSpeed),
    drift: (Math.random() - 0.5) * 18,
    phase: Math.random() * Math.PI * 2,
    alpha: conf.alpha * (0.72 + Math.random() * 0.35),
    layer,
    blur: conf.blur,
  };
}

export function Snowfall({ boost = false }: { boost?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boostRef = useRef(boost);
  const boostAmountRef = useRef(boost ? 1 : 0);

  useEffect(() => {
    boostRef.current = boost;
  }, [boost]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Flake[] = [];
    let extraFlakes: Flake[] = [];
    let frame = 0;
    let last = performance.now();
    let running = true;

    const build = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const density = Math.min(1.35, Math.max(0.58, width / 1180));
      flakes = [];
      LAYERS.forEach((conf, layer) => {
        const count = Math.max(8, Math.round(conf.count * density));
        for (let i = 0; i < count; i += 1) {
          flakes.push(makeFlake(width, height, layer));
        }
      });
      extraFlakes = Array.from({ length: Math.round(34 * density) }, () =>
        makeFlake(width, height, 2),
      );
    };

    const draw = (dt: number, time: number) => {
      ctx.clearRect(0, 0, width, height);
      const targetBoost = boostRef.current ? 1 : 0;
      boostAmountRef.current +=
        (targetBoost - boostAmountRef.current) * Math.min(1, dt * 2.2);
      const boostAmount = boostAmountRef.current;
      const speedFactor = 1 + boostAmount * 0.38;

      for (let layer = 0; layer < LAYERS.length; layer += 1) {
        const conf = LAYERS[layer];
        ctx.save();
        if (conf.blur > 0) ctx.filter = `blur(${conf.blur}px)`;
        ctx.fillStyle = "#fff8ea";

        for (const flake of flakes) {
          if (flake.layer !== layer) continue;
          flake.y += flake.speed * speedFactor * dt;
          flake.x +=
            (flake.drift + Math.sin(time * 0.0007 + flake.phase) * 7) * dt;

          if (flake.y > height + flake.r) {
            flake.y = -flake.r - Math.random() * 60;
            flake.x = Math.random() * width;
          }
          if (flake.x < -flake.r) flake.x = width + flake.r;
          if (flake.x > width + flake.r) flake.x = -flake.r;

          ctx.globalAlpha = flake.alpha;
          ctx.beginPath();
          ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
          ctx.fill();
        }

        if (layer === 2 && boostAmount > 0.01) {
          ctx.globalAlpha = boostAmount * 0.9;
          for (const flake of extraFlakes) {
            flake.y += flake.speed * 1.5 * dt;
            flake.x +=
              (flake.drift + Math.sin(time * 0.001 + flake.phase) * 9) * dt;
            if (flake.y > height + flake.r) {
              flake.y = -flake.r - Math.random() * 40;
              flake.x = Math.random() * width;
            }
            ctx.beginPath();
            ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
      }
    };

    const loop = (now: number) => {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      draw(dt, now);
      frame = requestAnimationFrame(loop);
    };

    build();

    if (reducedMotion) {
      draw(0, 0);
    } else {
      frame = requestAnimationFrame(loop);
    }

    const onResize = () => {
      build();
      if (reducedMotion) draw(0, 0);
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(frame);
      } else if (!reducedMotion) {
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(loop);
      }
    };

    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[2]"
      aria-hidden="true"
    />
  );
}
