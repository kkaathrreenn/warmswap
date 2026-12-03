import { NextResponse } from "next/server";
import { fallbackImageDataUrl } from "@/lib/fallback-image";
import { pickFallbackWish } from "@/lib/fallback-wishes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SYSTEM_PROMPT = `Напиши короткое, тёплое, поэтичное пожелание на русском языке: строго 2 коротких предложения, до 150 символов, чтобы идеально поместилось на открытку. Про свет, уют, спокойствие, людей рядом и тихо сбывающиеся мечты. Категорически запрещено упоминать Новый год, 2027 год, любые другие даты и праздники, писать «С Новым годом», «В новом году», «С праздником». Без банальных стишков, канцелярита и штампов вроде «счастья и здоровья». Если передано имя получателя — органично обратись по имени. Верни только текст пожелания, без кавычек, заголовков и пояснений.`;

const WATERCOLOR_STYLE =
  "traditional hand-painted watercolor illustration on textured white cold-press watercolor paper, airy light composition with plenty of white paper negative space, soft wet-on-wet watercolor washes, delicate fine brush details, soft watercolor edges fading gently into white paper background, winter nature aesthetic, no digital 3D look, strictly no text, no watermark, no signature, no letters";

const WATERCOLOR_SCENES = [
  "a plump red-breasted bullfinch bird sitting on a snow-covered pine branch with pine needles and soft falling snowflakes, watercolor on white paper",
  "a small cozy wooden cabin nestled in deep snowy hills surrounded by tall snow-laden spruce trees under a soft twilight blue-indigo watercolor sky",
  "vintage wooden sleigh carrying a freshly cut green Christmas tree through soft snowdrifts, minimalist airy watercolor on white paper",
  "a small green potted spruce tree in a woven wicker basket with tiny pinecones on white watercolor paper background",
  "starry deep indigo and violet winter night sky with delicate white constellations over a silhouette of snowy fir trees, watercolor wash",
  "an antique turquoise winter lantern glowing softly on a snowy windowsill with white curtains and a snowy village outside, watercolor",
  "a cheerful watercolor snowman in a red knitted scarf next to a cozy red wooden cottage and bare winter trees in soft snow",
  "two snow-dusted pinecones on green fir branches with soft icy blue watercolor splashes on white textured paper",
  "a winding snowy path leading to a tiny warm-lit forest cottage at sunset with pastel peach and lavender winter sky, watercolor",
  "delicate winter composition of snowy rowan berries, frosted spruce twigs and tiny golden light bokeh on white watercolor paper",
];

function sanitizeName(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);
}

function containsBannedWish(text: string): boolean {
  return (
    /с\s+новым\s+годом/i.test(text) ||
    /\bнов\w*\s+год(?:а|у|ом|е)?\b/i.test(text) ||
    /с\s+праздником/i.test(text) ||
    /праздник/i.test(text) ||
    /\b(19|20)\d{2}\b/.test(text)
  );
}

function cleanWish(raw: string): string {
  let text = raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^[\s"'«»“”]+|[\s"'«»“”]+$/g, "")
    .replace(/\*\*|__/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/\s+/g, " ")
    .trim();

  text = text.replace(/^поздравление\s*:\s*/i, "").trim();

  if (text.length > 150) {
    const cut = text.slice(0, 150);
    const lastStop = Math.max(
      cut.lastIndexOf("."),
      cut.lastIndexOf("!"),
      cut.lastIndexOf("?"),
      cut.lastIndexOf("…"),
    );
    if (lastStop >= 84) {
      text = cut.slice(0, lastStop + 1);
    } else {
      text = `${cut.replace(/\s+\S*$/, "").trim()}…`;
    }
  }

  if (!/[.!?…]$/.test(text)) text = `${text}.`;
  return text;
}

function combineSignals(signals: AbortSignal[]): AbortSignal {
  const controller = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      break;
    }
    signal.addEventListener("abort", () => controller.abort(signal.reason), {
      once: true,
    });
  }
  return controller.signal;
}

async function generateWithGemini(
  toName: string,
  outerSignal: AbortSignal,
): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;

  const userPrompt = toName
    ? `Имя получателя: ${toName}. Напиши пожелание для этого человека.`
    : "Получатель — близкий человек, без имени.";

  try {
    const signal = combineSignals([outerSignal, AbortSignal.timeout(15_000)]);
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.95,
            topP: 0.95,
            maxOutputTokens: 512,
            thinkingConfig: { thinkingBudget: 0 },
          },
        }),
        cache: "no-store",
        signal,
      },
    );

    if (!res.ok) {
      console.error("Gemini error", res.status, await res.text().catch(() => ""));
      return null;
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string; thought?: boolean }> };
      }>;
    };
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const text = parts
      .filter((part) => !part.thought)
      .map((part) => part.text ?? "")
      .filter(Boolean)
      .join(" ")
      .trim();

    if (!text) return null;
    const wish = cleanWish(text);
    return containsBannedWish(wish) ? null : wish;
  } catch (error) {
    console.error("Gemini request failed", error);
    return null;
  }
}

async function generateWithGroq(
  toName: string,
  outerSignal: AbortSignal,
): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  const userPrompt = toName
    ? `Имя получателя: ${toName}. Напиши пожелание для этого человека.`
    : "Получатель — близкий человек, без имени.";

  try {
    const signal = combineSignals([outerSignal, AbortSignal.timeout(15_000)]);
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        temperature: 0.95,
        max_tokens: 220,
      }),
      cache: "no-store",
      signal,
    });

    if (!res.ok) {
      console.error("Groq error", res.status, await res.text().catch(() => ""));
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) return null;
    const wish = cleanWish(text);
    return containsBannedWish(wish) ? null : wish;
  } catch (error) {
    console.error("Groq request failed", error);
    return null;
  }
}

async function generateText(
  toName: string,
  signal: AbortSignal,
): Promise<string> {
  const gemini = await generateWithGemini(toName, signal);
  if (gemini) return gemini;

  const groq = await generateWithGroq(toName, signal);
  if (groq) return groq;

  return cleanWish(pickFallbackWish(toName));
}

function buildImagePrompt(): string {
  const scene =
    WATERCOLOR_SCENES[Math.floor(Math.random() * WATERCOLOR_SCENES.length)];
  return `${scene}, ${WATERCOLOR_STYLE}`;
}

type RemoteImage = { buffer: Buffer; mime: string };

const POLLINATIONS_TOKEN =
  process.env.POLLINATIONS_TOKEN || process.env.POLLINATIONS_API_KEY || "";

async function fetchPollinations(
  prompt: string,
  seed: number,
  signal: AbortSignal,
  useToken: boolean,
): Promise<RemoteImage> {
  const params = new URLSearchParams({
    width: "768",
    height: "768",
    seed: String(seed),
    model: process.env.POLLINATIONS_MODEL || "flux",
  });

  const encodedPrompt = encodeURIComponent(prompt);
  const url = useToken
    ? `https://gen.pollinations.ai/image/${encodedPrompt}?${params.toString()}`
    : `https://image.pollinations.ai/prompt/${encodedPrompt}?${params.toString()}&nologo=true`;

  const headers: Record<string, string> = {
    Accept: "image/jpeg,image/png,image/webp,image/*",
  };
  if (useToken) headers.Authorization = `Bearer ${POLLINATIONS_TOKEN}`;

  const res = await fetch(url, {
    headers,
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    throw new Error(
      `Pollinations ${useToken ? "API" : "classic"} responded with ${res.status}`,
    );
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.startsWith("image/")) {
    throw new Error(`Pollinations returned non-image content: ${contentType}`);
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 1_000) {
    throw new Error("Pollinations returned an empty image");
  }

  return { buffer, mime: contentType.split(";")[0].trim() || "image/jpeg" };
}

async function optimizeImage(buffer: Buffer): Promise<Buffer | null> {
  try {
    const sharpModule = await import("sharp");
    const sharp = sharpModule.default;
    const resized = await sharp(buffer)
      .rotate()
      .resize(640, 640, { fit: "cover", position: "centre" })
      .toBuffer({ resolveWithObject: true });

    const { width, height } = resized.info;
    // Pollinations places its mark at the very bottom. Cut the bottom 9% so
    // no logo or text artefact can survive into the postcard.
    const croppedHeight = Math.max(1, Math.round(height * 0.91));

    return await sharp(resized.data)
      .extract({ left: 0, top: 0, width, height: croppedHeight })
      .flatten({ background: "#FFFFFF" })
      .jpeg({ quality: 72, mozjpeg: true, progressive: true })
      .toBuffer();
  } catch (error) {
    console.error("Image optimization failed", error);
    return null;
  }
}

async function generateImage(signal: AbortSignal): Promise<{
  imageUrl: string;
  seed: number;
}> {
  const seed = Math.floor(Math.random() * 1_000_000_000);
  const prompt = buildImagePrompt();
  const sources = POLLINATIONS_TOKEN ? [true, false] : [false, false];

  for (let attempt = 0; attempt < sources.length; attempt += 1) {
    try {
      const attemptSignal = combineSignals([
        signal,
        AbortSignal.timeout(24_000),
      ]);
      const remote = await fetchPollinations(
        prompt,
        seed + attempt,
        attemptSignal,
        sources[attempt],
      );
      const optimized = await optimizeImage(remote.buffer);
      const imageUrl = optimized
        ? `data:image/jpeg;base64,${optimized.toString("base64")}`
        : `data:${remote.mime};base64,${remote.buffer.toString("base64")}`;

      return { imageUrl, seed: seed + attempt };
    } catch (error) {
      console.error(`Pollinations attempt ${attempt + 1} failed`, error);
    }
  }

  // Never reuse a previous picture: a regenerate request must always return a
  // fresh scene. If the service is unavailable, fall back to the local SVG.
  return { imageUrl: fallbackImageDataUrl(seed), seed };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as {
      toName?: unknown;
      fromName?: unknown;
    };

    const toName = sanitizeName(body?.toName);
    const fromName = sanitizeName(body?.fromName);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55_000);

    try {
      const [text, image] = await Promise.all([
        generateText(toName, controller.signal),
        generateImage(controller.signal),
      ]);

      return NextResponse.json(
        { text, imageUrl: image.imageUrl, seed: image.seed },
        { headers: { "Cache-Control": "no-store" } },
      );
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    console.error("Generate route failed", error);
    return NextResponse.json(
      { error: "Не удалось создать открытку. Попробуйте ещё раз." },
      { status: 500 },
    );
  }
}
