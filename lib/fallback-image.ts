/**
 * A hand-drawn winter scene used only if the image service is unreachable.
 * It keeps the card experience working instead of showing a broken image.
 *
 * Every seed produces a different arrangement, so "Сгенерировать повторно"
 * always returns a visibly new picture even when the remote service is down.
 * Because it is fully deterministic from the seed, a shared link can carry
 * only the seed and redraw the exact same scene on the recipient's device.
 */

function svgToBase64(svg: string): string {
  if (typeof window === "undefined") {
    return Buffer.from(svg).toString("base64");
  }

  const bytes = new TextEncoder().encode(svg);
  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }
  return btoa(binary);
}
function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SKIES = [
  ["#200045", "#35105F", "#6F3F72"],
  ["#170036", "#2C0B55", "#5E3A72"],
  ["#1B0040", "#331057", "#4E3A6E"],
  ["#22003F", "#3B135C", "#704A6A"],
  ["#150031", "#2A0A4D", "#4B3568"],
];

export function fallbackImageDataUrl(seed = 1): string {
  const rand = mulberry32(Math.abs(Math.floor(seed)) || 1);
  const between = (min: number, max: number) => min + rand() * (max - min);
  const int = (min: number, max: number) =>
    Math.floor(between(min, max + 1));
  const num = (value: number) => Number(value.toFixed(1));

  const [skyTop, skyMid, skyLow] = SKIES[int(0, SKIES.length - 1)];

  const glowX = num(between(420, 640));
  const glowY = num(between(160, 300));
  const glowR = num(between(190, 285));

  const cabinShift = num(between(-78, 78));
  const cabinScale = between(0.92, 1.08);

  const leftBase = num(between(108, 196));
  const leftTop = num(between(392, 466));
  const leftHalf = num(between(52, 68));

  const rightBase = num(between(586, 686));
  const rightTop = num(between(414, 492));
  const rightHalf = num(between(50, 68));

  const hillOne = num(between(546, 578));
  const hillTwo = num(between(590, 624));
  const hillThree = num(between(660, 712));

  const stars: string[] = [];
  const starCount = int(22, 32);
  for (let i = 0; i < starCount; i += 1) {
    const x = num(between(28, 740));
    const y = num(between(26, 318));
    const radius = num(between(0.8, 2.6));
    const opacity = num(between(0.35, 0.9));
    stars.push(
      `<circle cx="${x}" cy="${y}" r="${radius}" opacity="${opacity}"/>`,
    );
  }

  const distantTrees: string[] = [];
  const distantCount = int(3, 5);
  for (let i = 0; i < distantCount; i += 1) {
    const x = num(between(60, 708));
    const base = num(between(596, 630));
    const height = num(between(44, 106));
    const half = num(height * between(0.34, 0.46));
    distantTrees.push(
      `<path d="M${num(x - half)} ${base} L${x} ${num(
        base - height,
      )} L${num(x + half)} ${base} Z" fill="#1A0B33" opacity=".55"/>`,
    );
  }

  const snowflakeDots: string[] = [];
  const flakeCount = int(10, 18);
  for (let i = 0; i < flakeCount; i += 1) {
    const x = num(between(20, 748));
    const y = num(between(340, 600));
    const radius = num(between(1, 2.8));
    snowflakeDots.push(
      `<circle cx="${x}" cy="${y}" r="${radius}" opacity="${num(
        between(0.2, 0.6),
      )}"/>`,
    );
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 768 768">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${skyTop}"/>
      <stop offset=".52" stop-color="${skyMid}"/>
      <stop offset="1" stop-color="${skyLow}"/>
    </linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#FFD310" stop-opacity=".85"/>
      <stop offset=".45" stop-color="#FFD310" stop-opacity=".28"/>
      <stop offset="1" stop-color="#FFD310" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="snow" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFFDF8"/>
      <stop offset="1" stop-color="#DCD1F0"/>
    </linearGradient>
    <linearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFF5E4"/>
      <stop offset="1" stop-color="#D9CDEB"/>
    </linearGradient>
    <filter id="soft"><feGaussianBlur stdDeviation="8"/></filter>
  </defs>
  <rect width="768" height="768" fill="url(#sky)"/>
  <ellipse cx="${glowX}" cy="${glowY}" rx="${num(
    glowR * 1.55,
  )}" ry="${num(glowR * 0.42)}" fill="#8F6BC0" opacity=".1"/>
  <circle cx="${glowX}" cy="${glowY}" r="${glowR}" fill="url(#glow)"/>
  <g fill="#FFF5E4">${stars.join("")}</g>
  ${distantTrees.join("")}
  <g opacity=".95" transform="translate(${cabinShift} 0) translate(378 470) scale(${cabinScale.toFixed(
    2,
  )}) translate(-378 -470)">
    <path d="M260 402 L378 330 L496 402 Z" fill="url(#roof)"/>
    <path d="M232 404 L378 312 L524 404 Z" fill="#2A1740" opacity=".95"/>
    <path d="M254 408 L378 336 L502 408 L502 506 L254 506 Z" fill="#3A2150"/>
    <rect x="276" y="420" width="38" height="42" rx="4" fill="#FFD310"/>
    <rect x="332" y="420" width="38" height="42" rx="4" fill="#FFD310" opacity=".85"/>
    <rect x="408" y="430" width="46" height="76" rx="4" fill="#2A173E"/>
    <rect x="418" y="440" width="26" height="26" rx="3" fill="#FFD310" opacity=".8"/>
    <path d="M254 506 L502 506 L530 540 L226 540 Z" fill="url(#snow)"/>
  </g>
  <g>
    <path d="M${leftBase} ${num(hillOne - 56)} L${num(leftBase + 32)} ${leftTop} L${num(
    leftBase + 64,
  )} ${num(hillOne - 56)} Z" fill="#123B2E"/>
    <path d="M${num(leftBase - 14)} ${num(hillOne - 28)} L${num(
    leftBase + 32,
  )} ${num(leftTop + 10)} L${num(leftBase + 78)} ${num(
    hillOne - 28,
  )} Z" fill="#1B4D3E"/>
    <path d="M${num(leftBase - 26)} ${num(hillOne)} L${num(
    leftBase + 32,
  )} ${num(leftTop + 34)} L${num(leftBase + 90)} ${num(
    hillOne,
  )} Z" fill="#2A634F"/>
    <path d="M${rightBase} ${num(hillTwo - 66)} L${num(
    rightBase + 32,
  )} ${rightTop} L${num(rightBase + 64)} ${num(
    hillTwo - 66,
  )} Z" fill="#123B2E"/>
    <path d="M${num(rightBase - 16)} ${num(hillTwo - 34)} L${num(
    rightBase + 32,
  )} ${num(rightTop + 12)} L${num(rightBase + 80)} ${num(
    hillTwo - 34,
  )} Z" fill="#1B4D3E"/>
    <path d="M${num(rightBase - 32)} ${num(hillTwo)} L${num(
    rightBase + 32,
  )} ${num(rightTop + 38)} L${num(rightBase + 96)} ${num(
    hillTwo,
  )} Z" fill="#2A634F"/>
  </g>
  <g fill="#FFFDF8" opacity=".9">
    <path d="M84 ${num(hillOne - 18)} C${num(between(140, 196))} ${num(
    hillOne - 52,
  )} ${num(between(196, 250))} ${num(hillOne - 34)} ${num(
    between(250, 462),
  )} ${num(hillOne - 18)} C${num(between(330, 400))} ${num(
    hillOne + 8,
  )} ${num(between(400, 462))} ${num(hillOne)} ${num(
    between(462, 540),
  )} ${num(hillOne - 18)} C${num(between(540, 610))} ${num(
    hillOne - 42,
  )} ${num(between(610, 684))} ${num(hillOne - 26)} 684 ${num(
    hillOne + 8,
  )} L684 ${num(hillOne + 54)} L84 ${num(hillOne + 54)} Z" opacity=".55"/>
    <path d="M0 ${hillTwo} C${num(between(120, 240))} ${num(
    hillTwo - 44,
  )} ${num(between(240, 360))} ${num(hillTwo - 20)} ${num(
    between(300, 420),
  )} ${hillTwo} C${num(between(420, 540))} ${num(
    hillTwo + 20,
  )} ${num(between(540, 660))} ${num(hillTwo - 24)} 768 ${num(
    hillTwo + 14,
  )} L768 768 L0 768 Z" fill="url(#snow)"/>
    <path d="M0 ${hillThree} C${num(between(160, 300))} ${num(
    hillThree - 40,
  )} ${num(between(300, 430))} ${num(hillThree - 2)} ${num(
    between(430, 560),
  )} ${num(hillThree + 10)} C${num(between(560, 660))} ${num(
    hillThree + 22,
  )} ${num(between(660, 720))} ${num(hillThree - 14)} 768 ${num(
    hillThree + 10,
  )} L768 768 L0 768 Z" fill="#FFFDF8" opacity=".9"/>
  </g>
  <g fill="#E9E1F7">${snowflakeDots.join("")}</g>
  <g opacity=".35" filter="url(#soft)">
    <ellipse cx="380" cy="530" rx="${num(
      between(170, 210),
    )}" ry="${num(between(22, 34))}" fill="#FFD310"/>
  </g>
</svg>`;
  return `data:image/svg+xml;base64,${svgToBase64(svg)}`;
}
