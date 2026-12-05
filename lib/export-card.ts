import type { CardData, CardMode } from "./types";

const W = 900;
const H = 1200;
const IMAGE_H = 900;
const TEXT_H = 300;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Не удалось загрузить изображение открытки"));
    img.src = src;
  });
}

let projectFontCache: string | null = null;

function resolveCssVars(value: string): string {
  if (typeof document === "undefined") return value;

  let result = value.trim();
  for (let pass = 0; pass < 3 && result.includes("var("); pass += 1) {
    result = result.replace(
      /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]*))?\)/g,
      (_match: string, name: string, fallback: string | undefined) => {
        const resolved = getComputedStyle(document.documentElement)
          .getPropertyValue(name)
          .trim();
        return resolved || fallback?.trim() || "";
      },
    );
  }

  return result.trim();
}

function loadedFontFamily(): string {
  if (typeof document === "undefined" || !document.fonts) return "";

  const fonts = Array.from(document.fonts);
  const montserrat = fonts.find(
    (font) => /montserrat/i.test(font.family) && font.status !== "error",
  );
  const loaded = fonts.find((font) => font.status === "loaded");
  return (montserrat ?? loaded)?.family.trim() ?? "";
}

function projectFontFamily(): string {
  if (typeof document === "undefined") {
    return '"Montserrat", sans-serif';
  }

  if (!projectFontCache) {
    // Read the font from the actual postcard DOM, not from a CSS variable in
    // ctx.font: canvas does not understand var(--font-*).
    const source =
      document.querySelector<HTMLElement>("[data-postcard-names] p") ??
      document.querySelector<HTMLElement>("[data-postcard-names]") ??
      document.querySelector<HTMLElement>(".postcard-wish") ??
      document.querySelector<HTMLElement>("article") ??
      document.body;

    const computed = source ? getComputedStyle(source).fontFamily : "";
    let family = resolveCssVars(computed);

    if (!family || family.includes("var(")) {
      family = loadedFontFamily();
    }

    if (!family || family.includes("var(")) {
      family = '"Montserrat", sans-serif';
    }

    projectFontCache = family;
  }

  return projectFontCache;
}

function canvasFont(spec: string): string {
  // Last line of defence: canvas silently ignores a font containing var().
  return resolveCssVars(spec).replace(/var\([^)]*\)/g, '"Montserrat"');
}

function nameFontSpec(): { style: string; weight: string } {
  if (typeof document === "undefined") {
    return { style: "italic", weight: "600" };
  }

  const element =
    document.querySelector<HTMLElement>("[data-postcard-names] p") ??
    document.querySelector<HTMLElement>("[data-postcard-names]");

  if (!element) return { style: "italic", weight: "600" };

  const computed = getComputedStyle(element);
  return {
    style: computed.fontStyle === "italic" ? "italic" : "normal",
    weight: computed.fontWeight || "600",
  };
}

async function ensureFonts() {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    // Wait for the project's self-hosted fonts before measuring or drawing any
    // canvas text, otherwise the PNG silently falls back to a system font.
    await document.fonts.ready;

    const stack = projectFontFamily();
    const name = nameFontSpec();

    await Promise.all([
      document.fonts.load(`500 36px ${stack}`),
      document.fonts.load(`${name.style} ${name.weight} 32px ${stack}`),
    ]);
    await document.fonts.ready;
  } catch {
    // Fallback to system fonts if font loading fails.
  }
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const srcRatio = img.width / img.height;
  const dstRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (srcRatio > dstRatio) {
    sh = img.height;
    sw = sh * dstRatio;
    sx = (img.width - sw) / 2;
  } else {
    sw = img.width;
    sh = sw / dstRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth || !current) {
      current = test;
    } else {
      lines.push(current);
      current = word;
    }
  }

  if (current) lines.push(current);
  return lines;
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxHeight: number,
) {
  let fontSize = 38;
  let lines: string[] = [];
  let lineHeight = fontSize * 1.45;

  while (fontSize >= 24) {
    ctx.font = canvasFont(`500 ${fontSize}px ${projectFontFamily()}`);
    lines = wrapText(ctx, text, maxWidth);
    lineHeight = fontSize * 1.45;
    if (lines.length * lineHeight <= maxHeight) break;
    fontSize -= 1;
  }

  return { fontSize, lines, lineHeight };
}

function sanitizeFilePart(value: string): string {
  return value
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 32);
}

export async function exportCardAsPng(
  card: CardData,
  mode: CardMode,
): Promise<void> {
  await ensureFonts();
  const img = await loadImage(card.imageUrl);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas недоступен");

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, W, H);

  drawCover(ctx, img, 0, 0, W, IMAGE_H);

  // Fade the lower quarter of the image into the white card body so there is
  // no hard horizontal divider between the illustration and the wish.
  const fadeStart = Math.round(IMAGE_H * 0.75);
  const fade = ctx.createLinearGradient(0, fadeStart, 0, IMAGE_H);
  fade.addColorStop(0, "rgba(255,255,255,0)");
  fade.addColorStop(0.75, "rgba(255,255,255,0.88)");
  fade.addColorStop(1, "#FFFFFF");
  ctx.fillStyle = fade;
  ctx.fillRect(0, fadeStart, W, IMAGE_H - fadeStart);

  const showNames = mode !== "self" && Boolean(card.toName || card.fromName);
  if (showNames) {
    // #43127A is a dark plum, so use a soft white wash over the illustration
    // instead of the old dark scrim; the names stay readable on every scene.
    const grad = ctx.createLinearGradient(0, 0, 0, 250);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.86)");
    grad.addColorStop(0.55, "rgba(255, 255, 255, 0.4)");
    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 250);

    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillStyle = "#43127A";

    const x = 48;
    let y = 42;
    const nameStyle = nameFontSpec();
    const nameFont = canvasFont(
      `${nameStyle.style} ${nameStyle.weight} 32px ${projectFontFamily()}`,
    );
    const nameLineHeight = 32 * 1.45;

    const drawLine = (label: string, value: string) => {
      ctx.font = nameFont;
      const labelText = `${label} `;
      const labelWidth = ctx.measureText(labelText).width;
      const maxValueWidth = W - x - 48 - labelWidth;
      let display = value;
      while (display && ctx.measureText(display).width > maxValueWidth) {
        display = display.slice(0, -1);
      }
      if (display !== value) {
        display = `${display.replace(/\s*\S*$/, "").trim()}…`;
      }

      ctx.fillText(labelText, x, y);
      ctx.fillText(display, x + labelWidth, y);
      y += nameLineHeight;
    };

    if (card.toName) drawLine("Кому:", card.toName);
    if (card.fromName) drawLine("От:", card.fromName);
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, IMAGE_H, W, TEXT_H);

  const textPaddingX = 72;
  const textMaxWidth = W - textPaddingX * 2;
  const textMaxHeight = TEXT_H - 90;
  ctx.font = canvasFont(`500 36px ${projectFontFamily()}`);
  const { fontSize, lines, lineHeight } = fitText(
    ctx,
    card.text,
    textMaxWidth,
    textMaxHeight,
  );

  ctx.fillStyle = "#200045";
  ctx.font = canvasFont(`500 ${fontSize}px ${projectFontFamily()}`);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const totalHeight = lines.length * lineHeight;
  const startY = IMAGE_H + TEXT_H / 2 - totalHeight / 2 + lineHeight / 2;
  lines.forEach((line, index) => {
    ctx.fillText(line, W / 2, startY + index * lineHeight);
  });

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!blob) throw new Error("Не удалось создать файл открытки");

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const suffix = card.toName ? `-${sanitizeFilePart(card.toName)}` : "";
  a.href = url;
  a.download = `warmswap-2027${suffix || ""}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a moment to start the download before releasing the blob.
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
