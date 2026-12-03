import type { ReactNode } from "react";

export function Snowdrifts({ children }: { children?: ReactNode }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 w-full">
      <div className="relative w-full">
        {children}

        {/* Мягкий дальний холм справа — закрывает пустоту под ёлкой, не трогая левый край */}
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-0 z-[5] h-[36vw] w-[75%] select-none sm:h-[29vw]"
        >
          <defs>
            <linearGradient id="right-drift-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D6DFF7" />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
          </defs>
          <path
            d="M0,290 C360,260 720,165 1120,125 C1280,108 1380,115 1440,122 L1440,320 L0,320 Z"
            fill="url(#right-drift-grad)"
          />
        </svg>

        {/* Основной слой snow.png целиком без обрезания верхушки */}
        <img
          src="/snow.png"
          alt=""
          draggable={false}
          aria-hidden="true"
          className="pointer-events-none relative z-10 block h-auto w-[112%] max-w-none -ml-[6%] select-none sm:-mb-[3.5vw] sm:w-[104%] sm:-ml-[2%]"
        />
      </div>
    </div>
  );
}