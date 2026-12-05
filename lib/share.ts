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

type StoredCardResponse = {
  imageUrl?: unknown;
  text?: unknown;
  to?: unknown;
  from?: unknown;
  toName?: unknown;
  fromName?: unknown;
  seed?: unknown;
  createdAt?: unknown;
};

function storedCardToCardData(data: StoredCardResponse): CardData | null {
  if (typeof data.imageUrl !== "string" || !data.imageUrl) return null;
  if (typeof data.text !== "string" || !data.text.trim()) return null;

  const to =
    typeof data.to === "string" && data.to.trim()
      ? data.to.trim()
      : typeof data.toName === "string" && data.toName.trim()
        ? data.toName.trim()
        : undefined;
  const from =
    typeof data.from === "string" && data.from.trim()
      ? data.from.trim()
      : typeof data.fromName === "string" && data.fromName.trim()
        ? data.fromName.trim()
        : undefined;

  return {
    text: data.text,
    imageUrl: data.imageUrl,
    toName: to,
    fromName: from,
    seed: typeof data.seed === "number" ? data.seed : undefined,
    createdAt:
      typeof data.createdAt === "number" ? data.createdAt : undefined,
  };
}

async function saveCardToServer(card: CardData): Promise<string | null> {
  try {
    const res = await fetch("/api/cards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        imageUrl: card.imageUrl,
        text: card.text,
        to: card.toName,
        from: card.fromName,
        seed: card.seed,
      }),
    });

    if (!res.ok) return null;

    const data = (await res.json()) as { id?: unknown };
    if (typeof data.id !== "string" || !/^[a-z0-9]{8}$/.test(data.id)) {
      return null;
    }
    return data.id;
  } catch {
    return null;
  }
}

export async function createShareUrl(card: CardData): Promise<string> {
  const origin = window.location.origin;

  // Preferred: a short persistent link that returns the exact generated
  // picture (base64 data URL) and text saved on the server.
  const storedId = await saveCardToServer(card);
  if (storedId) {
    return `${origin}/?card=${storedId}`;
  }

  // Legacy compact KV-backed links when KV is configured.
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
  const cardParam = searchParams.get("card");

  // New short links: /?card=abcdef12 -> fetch the exact saved picture + text.
  if (cardParam && /^[a-z0-9]{8}$/.test(cardParam)) {
    try {
      const res = await fetch(`/api/cards/${encodeURIComponent(cardParam)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const stored = storedCardToCardData(
          (await res.json()) as StoredCardResponse,
        );
        if (stored) return stored;
      }
    } catch {
      // Fall through to legacy formats below.
    }
  }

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
