"use client";

import { useEffect, useId, useRef } from "react";
import { CloseIcon } from "./icons";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  maxWidth?: string;
  className?: string;
  children: React.ReactNode;
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-lg",
  className = "",
  children,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const rawId = useId();
  const titleId = `modal-title-${rawId.replace(/:/g, "")}`;

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }

      if (event.key !== "Tab") return;

      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), textarea, input, select, iframe, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);

      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    const previousPadding = document.body.style.paddingRight;
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const focusTimer = window.setTimeout(() => {
      if (!panelRef.current?.contains(document.activeElement)) {
        panelRef.current?.focus();
      }
    }, 30);

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPadding;
      window.clearTimeout(focusTimer);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        className="absolute inset-0 animate-fade-in bg-[#0B0218]/72 backdrop-blur-md"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : "Окно Warmswap"}
        tabIndex={-1}
        className={`modal-scroll relative z-10 max-h-[92svh] w-full overflow-y-auto overscroll-contain rounded-[24px] border border-[rgba(255,255,255,0.18)] bg-[rgba(32,0,69,0.45)] p-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_24px_60px_rgba(0,0,0,0.5)] backdrop-blur-[24px] backdrop-saturate-[1.4] animate-modal-in focus:outline-none sm:p-8 ${maxWidth} ${className}`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 sm:right-4 sm:top-4"
        >
          <CloseIcon className="h-5 w-5" />
        </button>

        {title ? (
          <h2
            id={titleId}
            className="mb-5 pr-10 text-center text-[21px] font-semibold leading-tight tracking-wide text-gold sm:text-[25px]"
          >
            {title}
          </h2>
        ) : null}

        {subtitle ? (
          <p className="-mt-2 mb-5 text-center text-[12px] leading-relaxed text-cream/55 sm:text-[13px]">
            {subtitle}
          </p>
        ) : null}

        {children}
      </div>
    </div>
  );
}
