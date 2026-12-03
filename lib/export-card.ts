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

function montserratStack(): string {
  if (typeof document === "undefined") {
    return '"Montserrat", sans-serif';
  }
  const family = getComputedStyle(document.body)
    .getPropertyValue("--font-montserrat")
    .trim();
  return family ? `${family}, "Montserrat", sans-serif` : '"Montserrat", sans-serif';
}

async function ensureFonts() {
  if (typeof document === "undefined" || !("fonts" in document)) return;
  try {
    const stack = montserratStack();
    await document.fonts.ready;
    await Promise.all([
      document.fonts.load(`600 36px ${stack}`),
      document.fonts.load(`italic 600 32px ${stack}`),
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
    ctx.font = `600 ${fontSize}px ${montserratStack()}`;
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
    const grad = ctx.createLinearGradient(0, 0, 0, 240);
    grad.addColorStop(0, "rgba(11, 2, 24, 0.82)");
    grad.addColorStop(0.55, "rgba(11, 2, 24, 0.28)");
    grad.addColorStop(1, "rgba(11, 2, 24, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, 240);

    ctx.textBaseline = "top";
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;

    let y = 42;
    const x = 48;
    const labelFont = `italic 600 32px ${montserratStack()}`;
    const valueFont = `italic 600 32px ${montserratStack()}`;

    const drawLine = (label: string, value: string) => {
      ctx.font = labelFont;
      ctx.fillStyle = "#FFD310";
      const labelText = `${label} `;
      ctx.fillText(labelText, x, y);
      const labelWidth = ctx.measureText(labelText).width;
      ctx.font = valueFont;
      ctx.fillStyle = "#FFFFFF";
      const maxValueWidth = W - x - 48 - labelWidth;
      let display = value;
      while (display && ctx.measureText(display).width > maxValueWidth) {
        display = `${display.slice(0, -1)}`;
      }
      if (display !== value) display = `${display.replace(/\s*\S*$/, "")}…`;
      ctx.fillText(display, x + labelWidth, y);
      y += 44;
    };

    if (card.toName) drawLine("Кому:", card.toName);
    if (card.fromName) drawLine("От:", card.fromName);

    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  }

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, IMAGE_H, W, TEXT_H);

  const textPaddingX = 72;
  const textMaxWidth = W - textPaddingX * 2;
  const textMaxHeight = TEXT_H - 90;
  ctx.font = '600 36px "Montserrat", sans-serif';
  const { fontSize, lines, lineHeight } = fitText(
    ctx,
    card.text,
    textMaxWidth,
    textMaxHeight,
  );

  ctx.fillStyle = "#200045";
  ctx.font = `600 ${fontSize}px ${montserratStack()}`;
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
