import LZString from "lz-string";
import { fallbackImageDataUrl } from "./fallback-image";
import type { CardData } from "./types";

export function encodeCardToParam(card: CardData): string {
  const payload = JSON.stringify({
    t: card.text,
    i: card.imageUrl || undefined,
    to: card.toName || undefined,
    fr: card.fromName || undefined,
    s: card.seed || undefined,
  });
  return encodeURIComponent(LZString.compressToEncodedURIComponent(payload));
}

export function decodeCardFromParam(param: string): CardData | null {
  try {
    const raw = LZString.decompressFromEncodedURIComponent(param);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      t?: unknown;
      i?: unknown;
      to?: unknown;
      fr?: unknown;
      s?: unknown;
    };

    if (typeof parsed.t !== "string") return null;

    const seed = typeof parsed.s === "number" ? parsed.s : undefined;
    let imageUrl = "";

    if (typeof parsed.i === "string" && parsed.i.startsWith("data:image/")) {
      imageUrl = parsed.i;
    } else if (parsed.i === undefined && typeof seed === "number") {
      // Short links carry only the seed; the scene is fully deterministic.
      imageUrl = fallbackImageDataUrl(seed);
    } else {
      return null;
    }

    return {
      text: parsed.t,
      imageUrl,
      toName: typeof parsed.to === "string" ? parsed.to : undefined,
      fromName: typeof parsed.fr === "string" ? parsed.fr : undefined,
      seed,
    };
  } catch {
    return null;
  }
}

export async function createShareUrl(card: CardData): Promise<string> {
  const origin = window.location.origin;

  // Prefer compact KV-backed links when the app has storage configured.
  // Fall back to a self-contained URL if KV is unavailable.
  try {
    const res = await fetch("/api/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ card }),
    });
    if (res.ok) {
      const data = (await res.json()) as { id?: string | null; stored?: boolean };
      if (data.stored && data.id) {
        return `${origin}/?id=${encodeURIComponent(data.id)}`;
      }
    }
  } catch {
    // Ignore and use URL fallback.
  }

  // Keep URL-fallback links short enough for messengers and proxies. A huge
  // ?card= URL with an embedded picture can even fail with HTTP 431, so the
  // picture is never inlined: the seed redraws the identical winter scene.
  return `${origin}/?card=${encodeCardToParam({ ...card, imageUrl: "" })}`;
}

export async function loadSharedCard(
  searchParams: URLSearchParams,
): Promise<CardData | null> {
  const id = searchParams.get("id");
  if (id && /^[a-f0-9]{16,32}$/.test(id)) {
    try {
      const res = await fetch(`/api/share?id=${encodeURIComponent(id)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { card?: CardData };
        if (data.card?.text && data.card?.imageUrl) return data.card;
      }
    } catch {
      // Fall through to card param.
    }
  }

  const cardParam = searchParams.get("card");
  if (cardParam) {
    return decodeCardFromParam(cardParam);
  }

  return null;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
