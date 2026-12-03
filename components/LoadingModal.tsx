"use client";

import { useEffect, useState } from "react";
import { Modal } from "./Modal";

const LABELS = [
  "Рисуем зимнюю сказку...",
  "Собираем тепло...",
  "Пишем тёплое пожелание...",
];

type LoadingModalProps = {
  open: boolean;
  onClose: () => void;
};

export function LoadingModal({ open, onClose }: LoadingModalProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!open) return;
    setIndex(0);
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % LABELS.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [open]);

  return (
    <Modal open={open} onClose={onClose} maxWidth="max-w-md">
      <div className="flex flex-col items-center px-2 py-4 text-center sm:py-6">
        <div className="relative mb-7 flex h-24 w-24 items-center justify-center">
          <div className="absolute inset-0 rounded-full border border-gold/15" />
          <div className="absolute inset-0 animate-spin-slow rounded-full border-2 border-transparent border-t-gold border-r-gold/60" />
          <div className="absolute inset-3 animate-pulse-soft rounded-full bg-gold/10 blur-md" />
          <svg
            viewBox="0 0 24 24"
            className="relative h-10 w-10 text-gold"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2.5 13.9 9l6.6 2-6.6 2L12 19.5 10.1 13 3.5 11l6.6-2L12 2.5Z" />
          </svg>
        </div>

        <p
          key={index}
          className="min-h-[3.5rem] max-w-[18rem] animate-fade-in text-[15px] font-medium leading-relaxed text-cream/90 sm:text-base"
        >
          {LABELS[index]}
        </p>

        <div className="mt-6 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-gold to-transparent"
            style={{ animation: "loadingBar 1.8s ease-in-out infinite" }}
          />
        </div>
      </div>
    </Modal>
  );
}
