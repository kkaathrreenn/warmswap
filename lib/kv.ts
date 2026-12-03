import type { CardData } from "./types";

const KV_URL =
  process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || "";
const KV_TOKEN =
  process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || "";

export const isKvConfigured = Boolean(KV_URL && KV_TOKEN);

async function kvCommand(command: (string | number)[]) {
  if (!isKvConfigured) throw new Error("KV is not configured");

  const res = await fetch(KV_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`KV request failed: ${res.status}`);
  }

  return (await res.json()) as { result?: unknown; error?: string };
}

export async function saveCard(
  id: string,
  card: CardData,
  ttlSeconds = 60 * 60 * 24 * 30,
) {
  await kvCommand([
    "SET",
    `warmswap:card:${id}`,
    JSON.stringify(card),
    "EX",
    ttlSeconds,
  ]);
}

export async function readCard(id: string): Promise<CardData | null> {
  const data = await kvCommand(["GET", `warmswap:card:${id}`]);
  if (typeof data.result !== "string" || !data.result) return null;

  try {
    return JSON.parse(data.result) as CardData;
  } catch {
    return null;
  }
}
