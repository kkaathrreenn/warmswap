"use client";

import { useEffect } from "react";
import { CloseIcon } from "./icons";

type SupportModalProps = {
  open: boolean;
  onClose: () => void;
};

const TRANSFER_URL =
  "https://yoomoney.ru/transfer/quickpay?requestId=353734333239383530375f64646634663962633635663966323639613230653139613762643666343633643632666136333163";

export function SupportModal({ open, onClose }: SupportModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0218]/80 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Поддержать проект"
    >
      <div
        className="relative w-full max-w-[360px] rounded-[24px] border border-white/15 bg-[#25074B] px-4 pb-4 pt-10 text-center text-white shadow-[0_24px_60px_rgba(0,0,0,0.75)] sm:max-w-[420px] sm:px-5 sm:pb-5 sm:pt-11"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="sr-only">Поддержать проект</h2>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute right-3 top-2.5 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD310]"
        >
          <CloseIcon className="h-4 w-4" />
        </button>

        <img
          src="/support.png"
          alt="Поддержать проект"
          className="block w-full rounded-[16px] object-cover"
        />

        <a
          href={TRANSFER_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center justify-center gap-1 text-[13px] font-medium text-cream/80 transition hover:text-[#FFD310] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD310]"
        >
          Открыть в ЮMoney <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  );
}
