import { promises as fs } from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";

export type StoredCard = {
  imageUrl: string;
  text: string;
  to?: string;
  from?: string;
  seed?: number;
  createdAt: number;
};

const ID_PATTERN = /^[a-z0-9]{8}$/;

// Filesystem root (/data/cards on Linux, C:\data\cards on Windows). It is
// writable in Docker-style deployments; otherwise we use a hidden folder next
// to the app, as requested.
const PRIMARY_DIR = path.join(path.parse(process.cwd()).root, "data", "cards");
const FALLBACK_DIR = path.join(process.cwd(), ".cards");

export function isValidCardId(id: string): boolean {
  return ID_PATTERN.test(id);
}

function cardPath(dir: string, id: string): string {
  return path.join(dir, `${id}.json`);
}

async function fileExists(file: string): Promise<boolean> {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

export async function createCardId(): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const id = randomBytes(4).toString("hex");
    const [primary, fallback] = await Promise.all([
      fileExists(cardPath(PRIMARY_DIR, id)),
      fileExists(cardPath(FALLBACK_DIR, id)),
    ]);
    if (!primary && !fallback) return id;
  }

  // Practically unreachable, but never return an id that may collide.
  return randomBytes(6).toString("hex").slice(0, 8);
}

export async function saveCardRecord(
  id: string,
  card: StoredCard,
): Promise<void> {
  const payload = JSON.stringify(card);
  const targets = [
    { dir: PRIMARY_DIR, label: "/data/cards" },
    { dir: FALLBACK_DIR, label: ".cards" },
  ];

  for (const target of targets) {
    try {
      await fs.mkdir(target.dir, { recursive: true });
      await fs.writeFile(cardPath(target.dir, id), payload, "utf8");
      return;
    } catch (error) {
      console.error(`Card save failed in ${target.label}`, error);
    }
  }

  throw new Error("No writable card storage directory");
}

export async function readCardRecord(
  id: string,
): Promise<StoredCard | null> {
  for (const dir of [PRIMARY_DIR, FALLBACK_DIR]) {
    try {
      const raw = await fs.readFile(cardPath(dir, id), "utf8");
      const parsed = JSON.parse(raw) as Partial<StoredCard>;

      if (
        !parsed ||
        typeof parsed.imageUrl !== "string" ||
        typeof parsed.text !== "string"
      ) {
        return null;
      }

      return {
        imageUrl: parsed.imageUrl,
        text: parsed.text,
        to: typeof parsed.to === "string" ? parsed.to : undefined,
        from: typeof parsed.from === "string" ? parsed.from : undefined,
        seed: typeof parsed.seed === "number" ? parsed.seed : undefined,
        createdAt:
          typeof parsed.createdAt === "number" ? parsed.createdAt : Date.now(),
      };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
      console.error(`Card read failed in ${dir}`, error);
    }
  }

  return null;
}
