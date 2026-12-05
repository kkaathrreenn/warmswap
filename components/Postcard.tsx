"use client";

import type { CardMode, CardData } from "@/lib/types";
import { DownloadIcon, ShareIcon } from "./icons";

type PostcardProps = {
  card: CardData;
  mode: CardMode;
  onDownload?: () => void;
  onShare?: () => void;
  exporting?: boolean;
};

export function Postcard({
  card,
  mode,
  onDownload,
  onShare,
  exporting = false,
}: PostcardProps) {
  const showNames = mode !== "self" && Boolean(card.toName || card.fromName);
  const lengthClass =
    card.text.length > 155
      ? "text-[10.5px] sm:text-[12px]"
      : card.text.length > 125
        ? "text-[11.5px] sm:text-[13px]"
        : "text-[12.5px] sm:text-[14px]";

  return (
    <article className="relative mx-auto aspect-[3/4] w-full max-w-[340px] select-none overflow-hidden rounded-[20px] bg-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.82)] ring-1 ring-black/5 sm:max-w-[360px]">
      <div className="relative h-[75%] w-full overflow-hidden bg-[#200045]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.imageUrl}
          alt="Новогодняя иллюстрация, созданная ИИ"
          className="h-full w-full object-cover"
          draggable={false}
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[34%] bg-[linear-gradient(to_bottom,rgba(255,255,255,0)_0%,rgba(255,255,255,0.88)_75%,#FFFFFF_100%)]" />

        {showNames ? (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#0B0218]/85 via-[#0B0218]/35 to-transparent" />
            <div
              data-postcard-names
              className="absolute left-4 right-16 top-4 space-y-1.5 text-white"
            >
              {card.toName ? (
                <p className="truncate text-[16px] font-semibold italic leading-snug drop-shadow-[0_1px_5px_rgba(0,0,0,0.7)] sm:text-[17px]">
                  <span className="text-[#FFD310]">Кому:</span>{" "}
                  <span className="text-white">{card.toName}</span>
                </p>
              ) : null}
              {card.fromName ? (
                <p className="truncate text-[16px] font-semibold italic leading-snug drop-shadow-[0_1px_5px_rgba(0,0,0,0.7)] sm:text-[17px]">
                  <span className="text-[#FFD310]">От:</span>{" "}
                  <span className="text-white">{card.fromName}</span>
                </p>
              ) : null}
            </div>
          </>
        ) : null}

        {mode === "send" && onShare ? (
          <button
            type="button"
            onClick={onShare}
            aria-label="Поделиться открыткой"
            className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white transition hover:scale-105 hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold active:scale-95"
          >
            <ShareIcon className="h-5 w-5" />
          </button>
        ) : null}

        {mode !== "send" && onDownload ? (
          <button
            type="button"
            onClick={onDownload}
            aria-label="Скачать открытку"
            className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-black/55 text-white transition hover:scale-105 hover:bg-black/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold active:scale-95 ${
              exporting ? "pointer-events-none opacity-0" : ""
            }`}
          >
            <DownloadIcon className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <div className="flex h-[25%] w-full items-center justify-center bg-white px-5 py-4">
        <p
          className={`postcard-wish text-center font-medium leading-[1.45] text-[#200045] ${lengthClass}`}
        >
          {card.text}
        </p>
      </div>
    </article>
  );
}
