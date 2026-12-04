"use client";

import { useEffect } from "react";
import { CloseIcon, ExternalLinkIcon, HeartIcon } from "./icons";

type SupportModalProps = {
  open: boolean;
  onClose: () => void;
};

const YOOMONEY_URL =
  "https://yoomoney.ru/transfer/quickpay?requestId=353734333239363134325f65346532643936363130616665376533373266646437323465643135306232663763303731646330";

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#14002E]/80 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Поддержать проект"
    >
      <div
        className="relative w-full max-w-[380px] rounded-[28px] border border-[#FFD310]/30 bg-[#25074B] p-6 text-center text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD310]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-auto mt-1 flex h-12 w-12 items-center justify-center rounded-full bg-[#FFD310]/15 text-[#FFD310]">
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
          <ExternalLinkIcon className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}