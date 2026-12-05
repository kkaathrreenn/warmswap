import { NextResponse } from "next/server";
import { fallbackImageDataUrl } from "@/lib/fallback-image";
import { pickFallbackWish } from "@/lib/fallback-wishes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SYSTEM_PROMPT = `Напиши короткое, искреннее и живое пожелание на русском языке: строго 2 коротких предложения, до 130 символов, чтобы оно идеально поместилось на открытку. Раскрой предложенный зимний или душевный мотив своими словами, не копируй готовые формулировки. Категорически запрещено упоминать Новый год, 2027 год, любые другие даты и праздники, писать «С Новым годом», «В новом году», «С праздником». Без банальных стишков, канцелярита, штампов вроде «счастья и здоровья» и без фраз «тёплый свет» и «тихо сбываются мечты». Если передано имя получателя — органично обратись по имени. Верни только текст пожелания, без кавычек, заголовков и пояснений.`;

const WISH_MOTIVES = [
  "аромат мандаринов и свежей хвои",
  "вечер под пледом с горячим какао",
  "смех близких за общим столом",
  "неожиданные добрые сюрпризы",
  "смелые мечты и вдохновение",
  "уютный свет гирлянд",
  "звонкий хруст снега под ногами",
  "новые путешествия и открытия",
  "спокойствие и гармония в душе",
  "тепло объятий",
  "чудеса в обычных днях",
  "вера в себя",
  "уютные зимние прогулки",
  "искренние разговоры до утра",
  "маленькие радости каждый день",
];

const WATERCOLOR_STYLE =
  "traditional hand-painted watercolor illustration on textured white cold-press watercolor paper, airy light composition with plenty of white paper negative space, soft wet-on-wet watercolor washes, delicate fine brush details, soft watercolor edges fading gently into white paper background, winter nature aesthetic, no digital 3D look, strictly no text, no watermark, no signature, no letters";

// YandexART 2.0 accepts prompts up to 500 characters; keep a small margin and
// a compact style tail so the key watercolor keywords are never truncated.
const YANDEX_PROMPT_LIMIT = 480;
const YANDEX_WATERCOLOR_STYLE =
  "delicate winter New Year watercolor illustration, hand-painted on white textured watercolor paper, airy light composition, soft wet-on-wet washes, fine brush details, winter nature aesthetic, strictly no text, no watermark, no letters";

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
    /\b(19|20)\d{2}\b/.test(text) ||
    /т[её]пл\w*\s+свет/i.test(text) ||
    /тихо\s+сбыва\w*\s+мечт/i.test(text)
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

function buildUserPrompt(toName: string, motif: string): string {
  const recipient = toName
    ? `Имя получателя: ${toName}. Органично обратись к этому человеку по имени.`
    : "Получатель — близкий человек, имя не указано.";
  return `Мотив для этого пожелания: ${motif}. ${recipient}`;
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
  motif: string,
  outerSignal: AbortSignal,
): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;

  const userPrompt = buildUserPrompt(toName, motif);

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
  motif: string,
  outerSignal: AbortSignal,
): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  const userPrompt = buildUserPrompt(toName, motif);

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

async function generateWithCloudflare(
  toName: string,
  motif: string,
  outerSignal: AbortSignal,
): Promise<string | null> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) return null;

  const userPrompt = buildUserPrompt(toName, motif);
  const textPrompt = `${SYSTEM_PROMPT}\n\n${userPrompt}`;

  try {
    const signal = combineSignals([outerSignal, AbortSignal.timeout(20_000)]);
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/meta/llama-3.3-70b-instruct-fp8-fast`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: [{ role: "user", content: textPrompt }],
          temperature: 1.0,
        }),
        cache: "no-store",
        signal,
      },
    );

    if (!res.ok) {
      console.error(
        "Cloudflare text error",
        res.status,
        await res.text().catch(() => ""),
      );
      return null;
    }

    const data = (await res.json()) as { result?: { response?: string } };
    const text = data.result?.response?.trim();
    if (!text) return null;
    const wish = cleanWish(text);
    return containsBannedWish(wish) ? null : wish;
  } catch (error) {
    console.error("Cloudflare text request failed", error);
    return null;
  }
}

async function generateWithYandex(
  toName: string,
  motif: string,
  outerSignal: AbortSignal,
): Promise<string | null> {
  const folderId = process.env.YANDEX_FOLDER_ID;
  const apiKey = process.env.YANDEX_API_KEY;
  if (!folderId || !apiKey) return null;

  const userPrompt = buildUserPrompt(toName, motif);
  const textPrompt = `${SYSTEM_PROMPT}\n\n${userPrompt}`;

  try {
    const signal = combineSignals([outerSignal, AbortSignal.timeout(20_000)]);
    const res = await fetch(
      "https://llm.api.cloud.yandex.net/foundationModels/v1/completion",
      {
        method: "POST",
        headers: {
          Authorization: `Api-Key ${apiKey}`,
          "x-folder-id": folderId,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          modelUri: `gpt://${folderId}/yandexgpt/latest`,
          completionOptions: {
            stream: false,
            temperature: 1.0,
            maxTokens: "250",
          },
          messages: [{ role: "user", text: textPrompt }],
        }),
        cache: "no-store",
        signal,
      },
    );

    if (!res.ok) {
      console.error(
        "Yandex text error",
        res.status,
        await res.text().catch(() => ""),
      );
      return null;
    }

    const data = (await res.json()) as {
      result?: { alternatives?: Array<{ message?: { text?: string } }> };
    };
    const text = data.result?.alternatives?.[0]?.message?.text?.trim();
    if (!text) return null;
    const wish = cleanWish(text);
    return containsBannedWish(wish) ? null : wish;
  } catch (error) {
    console.error("Yandex text request failed", error);
    return null;
  }
}

async function generateWithHuggingFace(
  toName: string,
  motif: string,
  outerSignal: AbortSignal,
): Promise<string | null> {
  const key = process.env.HF_TOKEN;
  if (!key) return null;

  // Gemini / OpenRouter take precedence for text when configured.
  if (process.env.OPENROUTER_API_KEY || process.env.GEMINI_API_KEY) return null;

  const userPrompt = buildUserPrompt(toName, motif);
  const textPrompt = `${SYSTEM_PROMPT}\n\n${userPrompt}`;

  try {
    const signal = combineSignals([outerSignal, AbortSignal.timeout(20_000)]);
    const res = await fetch("https://router.huggingface.co/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "Qwen/Qwen2.5-72B-Instruct",
        messages: [{ role: "user", content: textPrompt }],
        max_tokens: 180,
        temperature: 0.9,
      }),
      cache: "no-store",
      signal,
    });

    if (!res.ok) {
      console.error(
        "Hugging Face text error",
        res.status,
        await res.text().catch(() => ""),
      );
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
    console.error("Hugging Face text request failed", error);
    return null;
  }
}

async function generateText(
  toName: string,
  signal: AbortSignal,
): Promise<string> {
  const motif =
    WISH_MOTIVES[Math.floor(Math.random() * WISH_MOTIVES.length)];

  const cloudflare = await generateWithCloudflare(toName, motif, signal);
  if (cloudflare) return cloudflare;

  const yandex = await generateWithYandex(toName, motif, signal);
  if (yandex) return yandex;

  const huggingFace = await generateWithHuggingFace(toName, motif, signal);
  if (huggingFace) return huggingFace;

  const gemini = await generateWithGemini(toName, motif, signal);
  if (gemini) return gemini;

  const groq = await generateWithGroq(toName, motif, signal);
  if (groq) return groq;

  return cleanWish(pickFallbackWish(toName));
}

function buildImagePrompt(): string {
  const scene =
    WATERCOLOR_SCENES[Math.floor(Math.random() * WATERCOLOR_SCENES.length)];
  return `${scene}, ${WATERCOLOR_STYLE}`;
}

function buildYandexImagePrompt(prompt: string): string {
  const scene = prompt.includes(WATERCOLOR_STYLE)
    ? prompt.slice(0, prompt.indexOf(WATERCOLOR_STYLE)).replace(/,\s*$/, "")
    : prompt;
  const suffix = `, ${YANDEX_WATERCOLOR_STYLE}`;
  const room = Math.max(0, YANDEX_PROMPT_LIMIT - suffix.length);
  const trimmedScene =
    scene.length > room
      ? scene.slice(0, room).replace(/\s+\S*$/, "").trim()
      : scene;

  // Hard limit for YandexART 2.0: never send more than 480 characters.
  return `${trimmedScene}${suffix}`.slice(0, YANDEX_PROMPT_LIMIT);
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

async function fetchCloudflareImage(
  prompt: string,
  outerSignal: AbortSignal,
): Promise<{ imageUrl: string }> {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!accountId || !token) {
    throw new Error("Cloudflare Workers AI is not configured");
  }

  const trimmedPrompt = prompt.slice(0, 1800);

  const signal = combineSignals([outerSignal, AbortSignal.timeout(30_000)]);
  const res = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt: trimmedPrompt }),
      cache: "no-store",
      signal,
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(
      `Cloudflare image responded with ${res.status}: ${errText}`,
    );
  }

  const contentType = res.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const data = (await res.json()) as { result?: { image?: string } };
    const base64 = data.result?.image?.trim();
    if (!base64) throw new Error("Cloudflare returned no image");
    return { imageUrl: `data:image/png;base64,${base64}` };
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 1_000) {
    throw new Error("Cloudflare returned an empty image");
  }

  const mime = contentType.split(";")[0].trim() || "image/png";
  return { imageUrl: `data:${mime};base64,${buffer.toString("base64")}` };
}

async function fetchYandexImage(
  prompt: string,
  seed: number,
  outerSignal: AbortSignal,
): Promise<{ imageUrl: string }> {
  const folderId = process.env.YANDEX_FOLDER_ID;
  const apiKey = process.env.YANDEX_API_KEY;
  if (!folderId || !apiKey) {
    throw new Error("Yandex Cloud is not configured");
  }

  const yandexPrompt = buildYandexImagePrompt(prompt);

  const res = await fetch(
    "https://llm.api.cloud.yandex.net/foundationModels/v1/imageGenerationAsync",
    {
      method: "POST",
      headers: {
        Authorization: `Api-Key ${apiKey}`,
        "x-folder-id": folderId,
        "x-data-logging-enabled": "true",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        modelUri: `art://${folderId}/aliceai-image-art-3.0/latest`,
        generationOptions: {
          seed: Number(seed),
          aspectRatio: { widthRatio: 3, heightRatio: 4 },
        },
        messages: [{ weight: "1", text: yandexPrompt }],
      }),
      cache: "no-store",
      signal: combineSignals([outerSignal, AbortSignal.timeout(20_000)]),
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Yandex image responded with ${res.status}: ${errText}`);
  }

  const data = (await res.json()) as { id?: string };
  const operationId = data.id;
  if (!operationId) throw new Error("Yandex returned no operation id");

  for (let attempt = 0; attempt < 30; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    if (outerSignal.aborted) {
      throw new Error("Yandex image request was aborted");
    }

    const opRes = await fetch(
      `https://operation.api.cloud.yandex.net/operations/${operationId}`,
      {
        headers: { Authorization: `Api-Key ${apiKey}` },
        cache: "no-store",
        signal: outerSignal,
      },
    );

    if (!opRes.ok) {
      const errText = await opRes.text();
      throw new Error(
        `Yandex operation responded with ${opRes.status}: ${errText}`,
      );
    }

    const op = (await opRes.json()) as {
      done?: boolean;
      error?: unknown;
      response?: { image?: string; images?: string[] };
    };

    if (op.error) {
      throw new Error(`Yandex operation error: ${JSON.stringify(op.error)}`);
    }

    if (op.done === true) {
      const image = op.response?.image ?? op.response?.images?.[0];
      if (!image) {
        throw new Error(`Yandex returned no image: ${JSON.stringify(op)}`);
      }
      return { imageUrl: `data:image/jpeg;base64,${image}` };
    }
  }

  throw new Error("Yandex image generation timed out");
}

async function fetchHuggingFaceImage(
  prompt: string,
  outerSignal: AbortSignal,
): Promise<RemoteImage> {
  const key = process.env.HF_TOKEN;
  if (!key) throw new Error("Hugging Face token is not configured");

  const signal = combineSignals([outerSignal, AbortSignal.timeout(30_000)]);
  const res = await fetch(
    "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ inputs: prompt }),
      cache: "no-store",
      signal,
    },
  );

  if (!res.ok) {
    throw new Error(`Hugging Face image responded with ${res.status}`);
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.startsWith("image/")) {
    throw new Error(
      `Hugging Face returned non-image content: ${contentType}`,
    );
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length < 1_000) {
    throw new Error("Hugging Face returned an empty image");
  }

  return { buffer, mime: contentType.split(";")[0].trim() || "image/png" };
}

async function generateImage(signal: AbortSignal): Promise<{
  imageUrl: string;
  seed: number;
}> {
  const seed = Math.floor(Math.random() * 1_000_000_000);
  const prompt = buildImagePrompt();

  if (process.env.CLOUDFLARE_ACCOUNT_ID && process.env.CLOUDFLARE_API_TOKEN) {
    try {
      const remote = await fetchCloudflareImage(prompt, signal);
      return { imageUrl: remote.imageUrl, seed };
    } catch (error) {
      console.error("Cloudflare image generation failed", error);
    }
  }

  if (process.env.YANDEX_FOLDER_ID && process.env.YANDEX_API_KEY) {
    try {
      const remote = await fetchYandexImage(prompt, seed, signal);
      return { imageUrl: remote.imageUrl, seed };
    } catch (error) {
      console.error("Yandex image generation failed", error);
    }
  }

  if (process.env.HF_TOKEN) {
    try {
      const remote = await fetchHuggingFaceImage(prompt, signal);
      const imageUrl = `data:${remote.mime};base64,${remote.buffer.toString(
        "base64",
      )}`;
      return { imageUrl, seed };
    } catch (error) {
      console.error("Hugging Face image generation failed", error);
    }
  }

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
