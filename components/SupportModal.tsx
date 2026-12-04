"use client";

import { useEffect } from "react";
import { CloseIcon, HeartIcon } from "./icons";

type SupportModalProps = {
  open: boolean;
  onClose: () => void;
};

const YOOMONEY_URL =
  "https://yoomoney.ru";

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14002E]/85 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Поддержать проект"
    >
      <div
        className="relative w-full max-w-[360px] rounded-[28px] border border-[#FFD310]/35 bg-[#25074B] p-6 text-center text-white shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD310]"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        <div className="mx-auto mt-2 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD310]/15 text-[#FFD310]">
          <HeartIcon className="h-6 w-6" />
        </div>

        <h2 className="mt-4 text-xl font-medium text-[#FFD310]">
          Поддержать Warmswap
        </h2>

        <p className="mt-2.5 text-sm leading-relaxed text-white/80">
          Спасибо, что делишься зимним теплом! Любая поддержка помогает
          оплачивать сервер и нейросети для новых открыток.
        </p>

        <a
          href={YOOMONEY_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border-[1.5px] border-[#FFD310] bg-[#FFD310] px-6 text-sm font-medium text-[#200045] transition hover:brightness-105 active:scale-[0.99]"
        >
          <span>Открыть в ЮMoney</span>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden="true"
          >
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
            <polyline points="15 3 21 3 21 9" />
            <line x1="10" y1="14" x2="21" y2="3" />
          </svg>
        </a>
      </div>
    </div>
  );
}