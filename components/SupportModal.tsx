"use client";

import { useEffect, useState } from "react";
import { Modal } from "./Modal";

type SupportModalProps = {
  open: boolean;
  onClose: () => void;
};

const WIDGET_SRC =
  "https://yoomoney.ru/quickpay/fundraise/widget?billNumber=1LTJ44UOVHD.261202&";
const BASE_WIDTH = 500;
const BASE_HEIGHT = 390;

export function SupportModal({ open, onClose }: SupportModalProps) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!open) return;

    const update = () => {
      const viewportWidth = window.innerWidth;
      const available = Math.min(viewportWidth - 72, BASE_WIDTH);
      const nextScale = available < BASE_WIDTH ? available / BASE_WIDTH : 1;
      setScale(nextScale);
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [open]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="max-w-[560px]"
      className="!p-5 sm:!p-6"
    >
      <div className="flex w-full flex-col items-center">
        <div
          className="relative w-full overflow-hidden"
          style={{ height: `${Math.round(BASE_HEIGHT * scale)}px` }}
        >
          <div
            className="absolute left-1/2 top-0 overflow-hidden bg-white"
            style={{
              width: BASE_WIDTH,
              height: BASE_HEIGHT,
              borderRadius: 16,
              transform: `translateX(-50%) scale(${scale})`,
              transformOrigin: "top center",
            }}
          >
            <iframe
              src={WIDGET_SRC}
              width={BASE_WIDTH}
              height={BASE_HEIGHT}
              frameBorder={0}
              // YooMoney's legacy widget looks for the lowercase attribute.
              {...{ allowtransparency: "true" }}
              scrolling="no"
              referrerPolicy="origin-when-cross-origin"
              title="Поддержать проект Warmswap через YooMoney"
              className="block h-full w-full bg-white"
            />
          </div>
        </div>

        <a
          href={WIDGET_SRC}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 text-[12px] text-cream/60 underline decoration-cream/25 underline-offset-4 transition hover:text-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
        >
          Открыть в ЮMoney ↗
        </a>
      </div>
    </Modal>
  );
}
