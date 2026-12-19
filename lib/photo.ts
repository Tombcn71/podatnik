/**
 * Verbetert een foto van een papieren brief op de telefoon vóór het uploaden:
 * goed draaien, terug naar een handige maat, contrast zoals een scanner, en een controle
 * op grootte en scherpte. pdf's gaan ongewijzigd door.
 */
export type PhotoProblem = "small" | "blurry" | "unreadable";
export type PhotoResult = { file: File; problem?: PhotoProblem };

const MAX_SIDE = 2400;
const MIN_SIDE = 1200;
const BLUR_LIMIT = 40; // variantie van de Laplace-filter; lager = onscherp

function blurScore(src: CanvasImageSource, w: number, h: number) {
  const scale = Math.min(1, 800 / Math.max(w, h));
  const cw = Math.round(w * scale);
  const ch = Math.round(h * scale);
  const c = document.createElement("canvas");
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  if (!ctx) return Infinity;
  ctx.drawImage(src, 0, 0, cw, ch);
  const d = ctx.getImageData(0, 0, cw, ch).data;
  const g = new Float32Array(cw * ch);
  for (let i = 0; i < g.length; i++) g[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  let sum = 0;
  let sum2 = 0;
  let n = 0;
  for (let y = 1; y < ch - 1; y++) {
    for (let x = 1; x < cw - 1; x++) {
      const i = y * cw + x;
      const l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - cw] - g[i + cw];
      sum += l;
      sum2 += l * l;
      n++;
    }
  }
  const mean = sum / n;
  return sum2 / n - mean * mean;
}

/** Contrast uitrekken: donkerste 1% wordt zwart, lichtste 1% wordt wit (zoals een scanner). */
function stretch(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) hist[Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2])]++;
  const total = w * h;
  let lo = 0;
  let acc = 0;
  while (lo < 255 && acc + hist[lo] < total * 0.01) acc += hist[lo++];
  let hi = 255;
  acc = 0;
  while (hi > 0 && acc + hist[hi] < total * 0.01) acc += hist[hi--];
  if (hi - lo < 40) return;
  const k = 255 / (hi - lo);
  for (let i = 0; i < d.length; i += 4) {
    d[i] = Math.max(0, Math.min(255, (d[i] - lo) * k));
    d[i + 1] = Math.max(0, Math.min(255, (d[i + 1] - lo) * k));
    d[i + 2] = Math.max(0, Math.min(255, (d[i + 2] - lo) * k));
  }
  ctx.putImageData(img, 0, 0);
}

export async function improvePhoto(file: File): Promise<PhotoResult> {
  if (file.type === "application/pdf" || !file.type.startsWith("image/")) return { file };
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const longSide = Math.max(bmp.width, bmp.height);
    if (longSide < MIN_SIDE) return { file, problem: "small" };
    if (blurScore(bmp, bmp.width, bmp.height) < BLUR_LIMIT) return { file, problem: "blurry" };
    const scale = Math.min(1, MAX_SIDE / longSide);
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    if (!ctx) return { file };
    ctx.drawImage(bmp, 0, 0, w, h);
    stretch(ctx, w, h);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.88));
    if (!blob) return { file };
    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return { file: new File([blob], name, { type: "image/jpeg" }) };
  } catch {
    return { file, problem: "unreadable" };
  }
}
