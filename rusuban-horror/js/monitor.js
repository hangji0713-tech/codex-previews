// Intercom camera look. Final art will already be degraded, so `strength`
// stays light: a little green, a little noise, and a horizontal tear only
// while `glitch` is on. Raise `strength` only for clean source photos.
// 0 shows the file almost as-is. 1 is the heavy cheap-camera treatment.

export const MONITOR = { green: true, strength: 0.2 };

const MID_W = 256;
const MID_H = 192;

let scratch = null;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function ease(t) {
  const x = clamp(t, 0, 1);
  return 1 - (1 - x) * (1 - x) * (1 - x);
}

function scratchCanvas() {
  if (!scratch) {
    scratch = document.createElement("canvas");
    scratch.width = MID_W;
    scratch.height = MID_H;
  }
  return scratch;
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("load"));
    img.src = src;
  });
}

async function loadMany(list) {
  const images = [];
  for (const path of list || []) {
    try {
      images.push(await loadImage(path));
    } catch (err) {
      /* a missing frame is skipped; the base image remains */
    }
  }
  return images;
}

export async function loadVisitorClip(person, drawVisitor) {
  const base = await loadVisitorSource(person, drawVisitor);
  const frames = await loadMany(person.frames);
  const flash = await loadMany(person.flash);
  return { base, frames, flash };
}

export async function loadVisitorSource(person, drawVisitor) {
  if (person.image) {
    try {
      return await loadImage(person.image);
    } catch (err) {
      /* fall back to the drawing */
    }
  }
  const svg = drawVisitor(person.picture || {}).replace("<svg ", '<svg width="400" height="300" ');
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    return await loadImage(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function paintStatic(canvas) {
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  const frame = ctx.createImageData(w, h);
  const px = frame.data;
  for (let i = 0; i < px.length; i += 4) {
    const n = 40 + Math.random() * 50;
    px[i] = n * 0.6;
    px[i + 1] = n;
    px[i + 2] = n * 0.55;
    px[i + 3] = 255;
  }
  ctx.putImageData(frame, 0, 0);
}

export function paintMonitor(canvas, image, view = {}, leanT = 1, glitch = 0, darken = 0) {
  if (!image) {
    paintStatic(canvas);
    return;
  }
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const w = canvas.width;
  const h = canvas.height;
  const zoom = (view.zoom || 1) * (1 + ((view.lean || 1) - 1) * ease(leanT));
  const srcW = image.naturalWidth || image.width;
  const srcH = image.naturalHeight || image.height;
  const aspect = w / h;
  let viewH = srcW / aspect / zoom;
  let viewW = viewH * aspect;
  if (viewH > srcH) {
    viewH = srcH;
    viewW = viewH * aspect;
  }
  if (viewW > srcW) {
    viewW = srcW;
    viewH = viewW / aspect;
  }
  let sx = (srcW - viewW) / 2 + (view.panX || 0) * srcW;
  let sy = (view.y || 0) * srcH;
  sx = clamp(sx, 0, Math.max(0, srcW - viewW));
  sy = clamp(sy, 0, Math.max(0, srcH - viewH));

  const mid = scratchCanvas();
  const mctx = mid.getContext("2d", { willReadFrequently: true });
  mctx.imageSmoothingEnabled = true;
  mctx.drawImage(image, sx, sy, viewW, viewH, 0, 0, MID_W, MID_H);
  const src = mctx.getImageData(0, 0, MID_W, MID_H).data;
  const dst = ctx.createImageData(w, h);
  const out = dst.data;
  const strength = clamp(MONITOR.strength, 0, 1);
  const barrel = 0.015 + strength * 0.08;
  const green = MONITOR.green;
  const glitchAmt = clamp(glitch, 0, 1);
  const bands = [];
  if (glitchAmt > 0) {
    const bandCount = Math.max(1, Math.round(glitchAmt * 4));
    for (let i = 0; i < bandCount; i += 1) {
      const y0 = Math.floor(Math.random() * h);
      bands.push({
        y0,
        y1: y0 + 2 + Math.floor(Math.random() * 7),
        dx: (Math.random() < 0.5 ? -1 : 1) * (4 + Math.random() * 28) * (0.4 + 0.6 * glitchAmt),
      });
    }
  }
  const darkenAmt = clamp(darken, 0, 1);

  for (let y = 0; y < h; y += 1) {
    let dx = 0;
    for (const band of bands) {
      if (y >= band.y0 && y < band.y1) dx = band.dx;
    }
    const ny = (y / (h - 1) - 0.5) * 2;
    for (let x = 0; x < w; x += 1) {
      const sx = clamp(x + dx, 0, w - 1);
      const nx = (sx / (w - 1) - 0.5) * 2;
      const r2 = nx * nx + ny * ny;
      const f = 1 + barrel * r2;
      const u = clamp((nx * f * 0.5 + 0.5) * (MID_W - 1), 0, MID_W - 1);
      const v = clamp((ny * f * 0.5 + 0.5) * (MID_H - 1), 0, MID_H - 1);
      const x0 = u | 0;
      const y0 = v | 0;
      const x1 = Math.min(MID_W - 1, x0 + 1);
      const y1 = Math.min(MID_H - 1, y0 + 1);
      const tx = u - x0;
      const ty = v - y0;
      const i00 = (y0 * MID_W + x0) * 4;
      const i10 = (y0 * MID_W + x1) * 4;
      const i01 = (y1 * MID_W + x0) * 4;
      const i11 = (y1 * MID_W + x1) * 4;
      let r = src[i00] * (1 - tx) * (1 - ty) + src[i10] * tx * (1 - ty) + src[i01] * (1 - tx) * ty + src[i11] * tx * ty;
      let g = src[i00 + 1] * (1 - tx) * (1 - ty) + src[i10 + 1] * tx * (1 - ty) + src[i01 + 1] * (1 - tx) * ty + src[i11 + 1] * tx * ty;
      let b = src[i00 + 2] * (1 - tx) * (1 - ty) + src[i10 + 2] * tx * (1 - ty) + src[i01 + 2] * (1 - tx) * ty + src[i11 + 2] * tx * ty;
      if (green) {
        r = r * (1 - 0.38 * strength) + 4;
        g = g * (1 - 0.04 * strength) + 5;
        b = b * (1 - 0.42 * strength) + 3;
      }
      const lum = (r + g + b) / 3;
      if (lum > 168) {
        const blow = Math.min(1, (lum - 168) / 90) * strength;
        r += (255 - r) * blow;
        g += (255 - g) * blow * 0.9;
        b += (255 - b) * blow * 0.75;
      }
      const hi = Math.max(0, (1 - y / h) * 0.5 - 0.34) * strength;
      r += hi * 70;
      g += hi * 80;
      b += hi * 50;
      if (darkenAmt > 0) {
        const keep = 1 - Math.min(0.72, darkenAmt * 0.72);
        r *= keep;
        g *= keep;
        b *= keep;
      }
      if (dx !== 0 && (y === bands[0].y0)) {
        r = 220;
        g = 255;
        b = 210;
      }
      const n = (Math.random() - 0.5) * (8 + 26 * strength + 46 * glitchAmt);
      const o = (y * w + x) * 4;
      out[o] = clamp(r + n, 0, 255);
      out[o + 1] = clamp(g + n * 0.85, 0, 255);
      out[o + 2] = clamp(b + n * 0.55, 0, 255);
      out[o + 3] = 255;
    }
  }
  ctx.putImageData(dst, 0, 0);
}
