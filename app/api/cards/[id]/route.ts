import { NextResponse } from "next/server";
import { isValidCardId, readCardRecord } from "@/lib/card-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  if (!isValidCardId(id)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  try {
    const card = await readCardRecord(id);
    if (!card) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }

    return NextResponse.json(card, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Cards GET failed", error);
    return NextResponse.json({ error: "storage_error" }, { status: 500 });
  }
}
