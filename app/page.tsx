"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChristmasTree } from "@/components/ChristmasTree";
import { Snowdrifts } from "@/components/Snowdrifts";
import { Snowfall } from "@/components/Snowfall";
import { Stars } from "@/components/Stars";
import { SendModal } from "@/components/SendModal";
import { LoadingModal } from "@/components/LoadingModal";
import { CardModal } from "@/components/CardModal";
import { SupportModal } from "@/components/SupportModal";
import { loadSharedCard } from "@/lib/share";
import type { CardData, CardMode, GenerateResponse } from "@/lib/types";

type ModalState =
  | { kind: "none" }
  | { kind: "send" }

  | { kind: "loading"; mode: "self" | "send"; toName?: string; fromName?: string }
  | { kind: "card"; mode: CardMode; card: CardData }
  | { kind: "support" };

function HomeContent() {
  const searchParams = useSearchParams();
  const [modal, setModal] = useState<ModalState>({ kind: "none" });
  const [treeLit, setTreeLit] = useState(false);
  const handledShareRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);

  const closeModal = useCallback(() => {
    if (modal.kind === "loading") {
      abortRef.current?.abort();
    }
    setModal({ kind: "none" });
  }, [modal.kind]);

  const generate = useCallback(
    async (mode: "self" | "send", toName?: string, fromName?: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setModal({ kind: "loading", mode, toName, fromName });

      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toName, fromName }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const data = (await res.json().catch(() => null)) as
            | { error?: string }
            | null;
          throw new Error(data?.error || "Не удалось создать открытку.");
        }

        const data = (await res.json()) as GenerateResponse;
        const card: CardData = {
          text: data.text,
          imageUrl: data.imageUrl,
          toName: toName?.trim() || undefined,
          fromName: fromName?.trim() || undefined,
          seed: data.seed,
        };
        setModal({ kind: "card", mode, card });
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        console.error("Card generation failed", error);
        setModal({ kind: "none" });
      }
    },
    [],
  );

  useEffect(() => {
    if (handledShareRef.current) return;
    const hasShare = searchParams.get("id") || searchParams.get("card");
    if (!hasShare) return;
    handledShareRef.current = true;

    let cancelled = false;
    (async () => {
      const card = await loadSharedCard(
        new URLSearchParams(searchParams.toString()),
      );
      if (cancelled) return;

      if (!card) {
        console.error("Shared card could not be opened");
        return;
      }

      setModal({ kind: "card", mode: "received", card });
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams]);

  const handleRegenerate = useCallback(() => {
    if (modal.kind !== "card" || modal.mode === "received") return;
    void generate(modal.mode, modal.card.toName, modal.card.fromName);
  }, [generate, modal]);

  return (
    <main className="relative min-h-[100svh] overflow-hidden bg-[#200045] text-cream">
      <Stars />
      <Snowfall boost={treeLit} />

      {/* Ёлка: на мобилке крупная, стоит справа на глубоком снегу */}
      <div className="pointer-events-auto fixed bottom-[13svh] right-[-1%] z-[15] aspect-[1024/1535] h-[64svh] sm:bottom-[6vh] sm:right-[9vw] sm:z-30 sm:h-[82svh] sm:max-h-[880px]">
        <ChristmasTree
          lit={treeLit}
          onToggle={() => setTreeLit((value) => !value)}
          className="h-full w-full"
        />
      </div>

      <Snowdrifts />

      {/* Контент с логотипом и кнопками: pointer-events-none на обёртке, auto только на кнопках */}
      <div className="pointer-events-none relative z-20 flex min-h-[100svh] w-full flex-col px-5 pb-28 pt-11 sm:px-0 sm:pb-0 sm:pt-0">
        <section className="flex w-full flex-col items-center sm:h-[59svh] sm:w-[60vw] sm:justify-between sm:px-[4vw] sm:pt-[7vh]">
          <h1 className="logo-outline whitespace-nowrap text-center text-[clamp(3.8rem,15.5vw,8.5rem)] leading-none tracking-[0.01em] sm:text-[clamp(3.1rem,8.4vw,8.5rem)]">
            Warmswap
          </h1>

          <div className="pointer-events-auto mt-12 flex w-full flex-col items-start gap-3.5 sm:my-auto sm:items-center sm:gap-5">
            <button
              type="button"
              onClick={() => void generate("self")}
              className="group relative flex h-[48px] w-[228px] max-w-full items-center justify-center whitespace-nowrap rounded-full border-[1.5px] border-[#FFD310] bg-[#2D1054]/95 px-6 text-[15.5px] font-medium text-[#FFD310] transition duration-200 hover:bg-[#3A166A] hover:shadow-[0_0_32px_-10px_rgba(255,211,16,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD310]/70 active:scale-[0.99] sm:h-[66px] sm:w-[350px] sm:text-[18px]"
            >
              <span className="relative z-10">Получить открытку</span>
            </button>

            <button
              type="button"
              onClick={() => setModal({ kind: "send" })}
              className="flex h-[48px] w-[228px] max-w-full items-center justify-center whitespace-nowrap rounded-full border-[1.5px] border-[#FFD310] bg-[#280B4D]/90 px-6 text-[15.5px] font-medium text-white transition duration-200 hover:bg-[#351163] hover:shadow-[0_0_32px_-12px_rgba(255,255,255,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD310]/70 active:scale-[0.99] sm:h-[66px] sm:w-[350px] sm:text-[18px]"
            >
              Отправить открытку
            </button>
          </div>
        </section>
      </div>

      <button
        type="button"
        onClick={() => setModal({ kind: "support" })}
        className="fixed bottom-5 left-1/2 z-30 inline-flex -translate-x-1/2 items-center justify-center rounded-full border border-[#200045] bg-white px-6 py-2.5 text-[13px] font-medium text-[#200045] shadow-[0_12px_30px_-12px_rgba(0,0,0,0.55)] transition hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD310] active:scale-[0.99] sm:bottom-6 sm:left-6 sm:translate-x-0 sm:px-6 sm:py-3 sm:text-sm"
      >
        Поддержать проект
      </button>

      <SendModal
        open={modal.kind === "send"}
        onClose={() => setModal({ kind: "none" })}
        onSubmit={({ toName, fromName }) => void generate("send", toName, fromName)}
      />

      <LoadingModal
        open={modal.kind === "loading"}
        onClose={closeModal}
      />

      <CardModal
        open={modal.kind === "card"}
        onClose={() => setModal({ kind: "none" })}
        card={modal.kind === "card" ? modal.card : null}
        mode={modal.kind === "card" ? modal.mode : "self"}
        onRegenerate={modal.kind === "card" && modal.mode !== "received" ? handleRegenerate : undefined}
      />

      <SupportModal
        open={modal.kind === "support"}
        onClose={() => setModal({ kind: "none" })}
      />
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-[100svh] bg-[#200045]" aria-busy="true" />
      }
    >
      <HomeContent />
    </Suspense>
  );
}