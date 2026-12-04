"use client";

import { useEffect, useState } from "react";
import type { CardData, CardMode } from "@/lib/types";
import { exportCardAsPng } from "@/lib/export-card";
import { copyToClipboard, createShareUrl } from "@/lib/share";
import { Modal } from "./Modal";
import { Postcard } from "./Postcard";
import { RefreshIcon } from "./icons";

type CardModalProps = {
  open: boolean;
  onClose: () => void;
  card: CardData | null;
  mode: CardMode;
  onRegenerate?: () => void;
};

export function CardModal({
  open,
  onClose,
  card,
  mode,
  onRegenerate,
}: CardModalProps) {
  const [exporting, setExporting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (open) {
      setToast("");
    }
  }, [open, card?.text, card?.imageUrl]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2200);
  };

  const handleDownload = async () => {
    if (!card || exporting) return;
    setExporting(true);
    try {
      await exportCardAsPng(card, mode);
    } catch (error) {
      console.error("Card export failed", error);
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    if (!card || sharing) return;
    setSharing(true);
    try {
      const url = await createShareUrl(card);
      await copyToClipboard(url);
      showToast("Ссылка скопирована!");

      if (navigator.share) {
        try {
          await navigator.share({
            title: "Тёплая открытка от Warmswap",
            text: card.toName
              ? `${card.fromName ? `${card.fromName} отправил(а)` : "Вам отправили"} тёплую новогоднюю открытку`
              : "Тёплая новогодняя открытка",
            url,
          });
        } catch {
          // User cancelled the native share sheet; the copy toast is enough.
        }
      }
    } catch (error) {
      console.error("Share link creation failed", error);
    } finally {
      setSharing(false);
    }
  };

  return (
    <Modal
      open={open && Boolean(card)}
      onClose={onClose}
      title={mode === "received" ? "С Вами поделились теплом!" : undefined}
      maxWidth="max-w-[400px]"
      className={
        mode === "received"
          ? "!px-4 !pb-4 !pt-5 sm:!px-5 sm:!pb-5"
          : "!px-4 !pb-3.5 !pt-11 sm:!px-5 sm:!pb-4 sm:!pt-11"
      }
    >
      {card ? (
        <div className="relative flex flex-col items-center">
          <Postcard
            card={card}
            mode={mode}
            onDownload={mode !== "send" ? handleDownload : undefined}
            onShare={mode === "send" ? handleShare : undefined}
            exporting={exporting}
          />

          {mode !== "received" && onRegenerate ? (
            <button
              type="button"
              onClick={onRegenerate}
              className="mt-3 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[13px] text-cream/65 transition hover:bg-white/5 hover:text-cream/95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
            >
              <RefreshIcon className="h-4 w-4" />
              Сгенерировать повторно
            </button>
          ) : null}

          {toast ? (
            <div
              className="pointer-events-none absolute bottom-12 left-1/2 z-20 -translate-x-1/2 rounded-full border border-gold/30 bg-[#200045]/95 px-4 py-2 text-[13px] text-cream shadow-lg animate-toast-in"
              aria-live="polite"
            >
              {toast}
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  );
}