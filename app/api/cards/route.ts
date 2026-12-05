import { NextResponse } from "next/server";
import {
  createCardId,
  saveCardRecord,
  type StoredCard,
} from "@/lib/card-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_IMAGE_LENGTH = 4_000_000;
const MAX_TEXT_LENGTH = 400;
const MAX_NAME_LENGTH = 40;

function sanitizeName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_NAME_LENGTH);
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as {
      imageUrl?: unknown;
      text?: unknown;
      to?: unknown;
      from?: unknown;
      toName?: unknown;
      fromName?: unknown;
      seed?: unknown;
    } | null;

    if (!body) {
      return NextResponse.json(
        { error: "Некорректные данные открытки." },
        { status: 400 },
      );
    }

    const imageUrl =
      typeof body.imageUrl === "string" ? body.imageUrl : "";
    if (
      !imageUrl.startsWith("data:image/") ||
      imageUrl.length > MAX_IMAGE_LENGTH
    ) {
      return NextResponse.json(
        { error: "Некорректное изображение открытки." },
        { status: 400 },
      );
    }

    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text || text.length > MAX_TEXT_LENGTH) {
      return NextResponse.json(
        { error: "Некорректный текст открытки." },
        { status: 400 },
      );
    }

    const to = sanitizeName(body.to ?? body.toName);
    const from = sanitizeName(body.from ?? body.fromName);

    const card: StoredCard = {
      imageUrl,
      text,
      to: to || undefined,
      from: from || undefined,
      seed:
        typeof body.seed === "number" && Number.isFinite(body.seed)
          ? body.seed
          : undefined,
      createdAt: Date.now(),
    };

    const id = await createCardId();
    await saveCardRecord(id, card);

    return NextResponse.json(
      { id },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Cards POST failed", error);
    return NextResponse.json(
      { error: "Не удалось сохранить открытку." },
      { status: 500 },
    );
  }
}
