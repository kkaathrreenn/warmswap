import { NextResponse } from "next/server";
import { isKvConfigured, readCard, saveCard } from "@/lib/kv";
import type { CardData } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_LENGTH = 1_800_000;
const MAX_TEXT_LENGTH = 400;
const MAX_NAME_LENGTH = 40;

function sanitizeCard(input: unknown): CardData | null {
  if (!input || typeof input !== "object") return null;
  const value = input as Record<string, unknown>;

  if (typeof value.imageUrl !== "string") return null;
  if (!value.imageUrl.startsWith("data:image/")) return null;
  if (value.imageUrl.length > MAX_IMAGE_LENGTH) return null;

  if (typeof value.text !== "string") return null;
  const text = value.text.trim();
  if (!text || text.length > MAX_TEXT_LENGTH) return null;

  const toName =
    typeof value.toName === "string"
      ? value.toName.trim().slice(0, MAX_NAME_LENGTH)
      : "";
  const fromName =
    typeof value.fromName === "string"
      ? value.fromName.trim().slice(0, MAX_NAME_LENGTH)
      : "";

  return {
    text,
    imageUrl: value.imageUrl,
    toName: toName || undefined,
    fromName: fromName || undefined,
    seed: typeof value.seed === "number" ? value.seed : undefined,
    createdAt: Date.now(),
  };
}

export async function POST(request: Request) {
  if (!isKvConfigured) {
    return NextResponse.json({ id: null, stored: false });
  }

  try {
    const body = (await request.json().catch(() => null)) as {
      card?: unknown;
    } | null;
    const card = sanitizeCard(body?.card);

    if (!card) {
      return NextResponse.json(
        { error: "Некорректные данные открытки." },
        { status: 400 },
      );
    }

    const id = crypto.randomUUID().replace(/-/g, "").slice(0, 24);
    await saveCard(id, card);

    return NextResponse.json({ id, stored: true });
  } catch (error) {
    console.error("Share POST failed", error);
    return NextResponse.json({ id: null, stored: false });
  }
}

export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");

  if (!id || !/^[a-f0-9]{16,32}$/.test(id)) {
    return NextResponse.json({ error: "not_found" }, { status: 400 });
  }

  if (!isKvConfigured) {
    return NextResponse.json({ error: "not_configured" }, { status: 503 });
  }

  try {
    const card = await readCard(id);
    if (!card) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json({ card });
  } catch (error) {
    console.error("Share GET failed", error);
    return NextResponse.json({ error: "kv_error" }, { status: 500 });
  }
}
