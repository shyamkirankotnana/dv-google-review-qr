import QRCode from 'qrcode';
import { pixelSize, TEMPLATES } from './logic.js';

const INK = '#170B26';
const CREAM = '#FFF3DC';
const MANGO = '#FFC93C';

const FONT_DISPLAY = '"Bungee", "Space Grotesk", sans-serif';
const FONT_UI = '"Space Grotesk", "Noto Sans Devanagari", sans-serif';
const FONT_DEVA = '"Noto Sans Devanagari", "Space Grotesk", sans-serif';

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function textOn(bg) {
  const l = luminance(bg);
  const contrastInk = (l + 0.05) / (luminance(INK) + 0.05);
  const contrastCream = (luminance(CREAM) + 0.05) / (l + 0.05);
  return contrastInk >= contrastCream ? { fill: INK, shadow: CREAM } : { fill: CREAM, shadow: INK };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function stickerBox(ctx, x, y, w, h, r, fill, u) {
  ctx.fillStyle = INK;
  roundRect(ctx, x + u * 1.2, y + u * 1.2, w, h, r);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.lineWidth = u * 0.6;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

function starPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.48;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
}

function drawStars(ctx, cx, cy, h, u) {
  const r = h / 2;
  const gap = r * 2.35;
  for (let i = 0; i < 5; i++) {
    const x = cx + (i - 2) * gap;
    starPath(ctx, x, cy, r);
    ctx.fillStyle = MANGO;
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = u * 0.5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (ctx.measureText(next).width <= maxW || !cur) cur = next;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function fitText(ctx, text, maxW, maxH, font, maxLines) {
  let size = maxH;
  while (size > 4) {
    ctx.font = font(size);
    const lines = wrapLines(ctx, text, maxW);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (lines.length <= maxLines && lines.length * size * 1.2 <= maxH && widest <= maxW) {
      return { size, lines };
    }
    size *= 0.94;
  }
  ctx.font = font(size);
  return { size, lines: wrapLines(ctx, text, maxW) };
}

function drawText(ctx, text, cx, top, maxW, maxH, { font, fill, shadow, shadowOffset = 0, maxLines = 2, align = 'center' }) {
  if (!text) return 0;
  const { size, lines } = fitText(ctx, text, maxW, maxH, font, maxLines);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const lh = size * 1.2;
  const blockH = lines.length * lh;
  let y = top + (maxH - blockH) / 2 + lh / 2;
  for (const line of lines) {
    if (shadow) {
      ctx.fillStyle = shadow;
      ctx.fillText(line, cx + shadowOffset, y + shadowOffset);
    }
    ctx.fillStyle = fill;
    ctx.fillText(line, cx, y);
    y += lh;
  }
  return blockH;
}

function drawQR(ctx, qr, x, y, size, u) {
  stickerBox(ctx, x, y, size, size, u * 3, '#FFFFFF', u);
  if (!qr) return;
  const count = qr.modules.size;
  const quiet = 2;
  const inner = size - u * 3;
  const cell = Math.max(1, Math.floor(inner / (count + quiet * 2)));
  const ox = Math.round(x + (size - cell * count) / 2);
  const oy = Math.round(y + (size - cell * count) / 2);
  ctx.fillStyle = INK;
  for (let r = 0; r < count; r++) {
    for (let c = 0; c < count; c++) {
      if (qr.modules.data[r * count + c]) {
        ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
      }
    }
  }
}

function drawLogo(ctx, img, x, y, size, u) {
  stickerBox(ctx, x, y, size, size, u * 2, '#FFFFFF', u * 0.6);
  const pad = size * 0.1;
  const box = size - pad * 2;
  const ratio = Math.min(box / img.width, box / img.height);
  const w = img.width * ratio;
  const h = img.height * ratio;
  ctx.save();
  roundRect(ctx, x, y, size, size, u * 2);
  ctx.clip();
  ctx.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h);
  ctx.restore();
}

function drawBackground(ctx, x, y, w, h, u, accent) {
  ctx.fillStyle = CREAM;
  ctx.fillRect(x, y, w, h);
  const step = u * 3.2;
  ctx.fillStyle = 'rgba(23, 11, 38, 0.07)';
  for (let yy = y + step / 2; yy < y + h; yy += step) {
    for (let xx = x + step / 2; xx < x + w; xx += step) {
      ctx.beginPath();
      ctx.arc(xx, yy, u * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const sunR = Math.min(w, h) * 0.34;
  const sx = x + w - sunR * 0.55;
  const sy = y + h - sunR * 0.45;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = accent;
  const stripes = 6;
  for (let i = 0; i < stripes; i++) {
    const top = sy - sunR + (i * 2 * sunR) / stripes;
    const bandH = ((2 * sunR) / stripes) * (1 - i * 0.1);
    ctx.save();
    ctx.beginPath();
    ctx.rect(sx - sunR, top, sunR * 2, bandH);
    ctx.clip();
    ctx.beginPath();
    ctx.arc(sx, sy, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawFrame(ctx, x, y, w, h, u) {
  const inset = u * 2.4;
  ctx.lineWidth = u * 0.9;
  ctx.strokeStyle = INK;
  roundRect(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, u * 4);
  ctx.stroke();
}

function fonts(lang) {
  const deva = lang !== 'en';
  return {
    headline: (s) => (deva ? `800 ${s}px ${FONT_DEVA}` : `400 ${s}px ${FONT_DISPLAY}`),
    bold: (s) => `700 ${s}px ${deva ? FONT_DEVA : FONT_UI}`,
    body: (s) => `500 ${s}px ${deva ? FONT_DEVA : FONT_UI}`,
    name: (s) => `700 ${s}px ${FONT_UI}`,
  };
}

function headlineText(state) {
  return state.lang === 'en' ? state.headline.toUpperCase() : state.headline;
}

function drawPortraitPanel(ctx, x, y, w, h, state, qr) {
  const u = Math.min(w, h) / 100;
  const f = fonts(state.lang);
  const on = textOn(state.accent);
  drawBackground(ctx, x, y, w, h, u, state.accent);

  const pad = u * 7;
  const innerW = w - pad * 2;
  const cx = x + w / 2;
  const ratio = h / w;
  const p =
    ratio > 1.6
      ? { band: 0.15, id: 0.055, stars: 0.032, line: 0.075, small: 0.04, gap: 0.028, qrW: 0.8 }
      : ratio > 1.2
        ? { band: 0.18, id: 0.07, stars: 0.042, line: 0.09, small: 0.042, gap: 0.03, qrW: 0.72 }
        : { band: 0.16, id: 0.065, stars: 0.04, line: 0.08, small: 0.04, gap: 0.02, qrW: 0.62 };

  const bandH = h * p.band;
  const bandY = y + pad;
  stickerBox(ctx, x + pad, bandY, innerW, bandH, u * 4, state.accent, u);
  drawText(ctx, headlineText(state), cx, bandY + bandH * 0.12, innerW * 0.88, bandH * 0.76, {
    font: f.headline,
    fill: on.fill,
    shadow: on.shadow,
    shadowOffset: u * 0.7,
    maxLines: 2,
  });

  const gap = h * p.gap;
  const hasName = Boolean(state.name.trim());
  const idH = hasName || state.logo ? h * p.id : 0;
  const starsH = h * p.stars;
  const lineH = h * p.line;
  const smallH = h * p.small;
  const top = bandY + bandH + gap;
  const bottom = y + h - pad - gap * 0.5;
  const fixed = (idH ? idH + gap : 0) + gap + starsH + gap * 0.5 + lineH + smallH;
  const qrSize = Math.min(innerW * p.qrW, bottom - top - fixed);
  let cursor = top + Math.max(0, (bottom - top - fixed - qrSize) / 2);

  if (idH) {
    const logoSize = state.logo ? idH : 0;
    const gap = state.logo && hasName ? u * 3 : 0;
    ctx.font = f.name(idH * 0.6);
    const nameW = hasName ? Math.min(ctx.measureText(state.name).width, innerW - logoSize - gap) : 0;
    const total = logoSize + gap + nameW;
    let lx = cx - total / 2;
    if (state.logo) {
      drawLogo(ctx, state.logo, lx, cursor, logoSize, u);
      lx += logoSize + gap;
    }
    if (hasName) {
      drawText(ctx, state.name, lx + nameW / 2, cursor, nameW + 1, idH, {
        font: f.name,
        fill: INK,
        maxLines: 1,
      });
    }
    cursor += idH + gap;
  }

  drawQR(ctx, qr, cx - qrSize / 2, cursor, qrSize, u);
  cursor += qrSize + gap;

  drawStars(ctx, cx, cursor + starsH / 2, starsH, u);
  cursor += starsH + gap * 0.5;

  drawText(ctx, state.line, cx, cursor, innerW, lineH, { font: f.bold, fill: INK, maxLines: 2 });
  cursor += lineH;
  drawText(ctx, state.small, cx, cursor, innerW, smallH, { font: f.body, fill: '#4A3A5E', maxLines: 1 });

  drawFrame(ctx, x, y, w, h, u);
}

function drawLandscapePanel(ctx, x, y, w, h, state, qr) {
  const u = Math.min(w, h) / 100;
  const f = fonts(state.lang);
  const on = textOn(state.accent);
  drawBackground(ctx, x, y, w, h, u, state.accent);

  const pad = u * 9;
  const qrSize = h - pad * 2 - u * 2;
  drawQR(ctx, qr, x + pad, y + pad, qrSize, u);

  const colX = x + pad + qrSize + u * 8;
  const colW = x + w - pad - colX;
  const colCx = colX + colW / 2;
  let cursor = y + pad;
  const innerH = h - pad * 2;

  const bandH = innerH * 0.32;
  stickerBox(ctx, colX, cursor, colW, bandH, u * 4, state.accent, u * 0.8);
  drawText(ctx, headlineText(state), colCx, cursor + bandH * 0.1, colW * 0.9, bandH * 0.8, {
    font: f.headline,
    fill: on.fill,
    shadow: on.shadow,
    shadowOffset: u * 0.6,
    maxLines: 2,
  });
  cursor += bandH + innerH * 0.05;

  const hasName = Boolean(state.name.trim());
  if (hasName || state.logo) {
    const idH = innerH * 0.13;
    const logoSize = state.logo ? idH : 0;
    const gap = state.logo && hasName ? u * 2.5 : 0;
    ctx.font = f.name(idH * 0.62);
    const nameW = hasName ? Math.min(ctx.measureText(state.name).width, colW - logoSize - gap) : 0;
    let lx = colCx - (logoSize + gap + nameW) / 2;
    if (state.logo) {
      drawLogo(ctx, state.logo, lx, cursor, logoSize, u * 0.8);
      lx += logoSize + gap;
    }
    if (hasName) drawText(ctx, state.name, lx + nameW / 2, cursor, nameW + 1, idH, { font: f.name, fill: INK, maxLines: 1 });
    cursor += idH + innerH * 0.04;
  }

  const starsH = innerH * 0.09;
  drawStars(ctx, colCx, cursor + starsH / 2, starsH, u * 0.8);
  cursor += starsH + innerH * 0.04;

  const remaining = y + h - pad - cursor;
  drawText(ctx, state.line, colCx, cursor, colW, remaining * 0.66, { font: f.bold, fill: INK, maxLines: 2 });
  drawText(ctx, state.small, colCx, cursor + remaining * 0.66, colW, remaining * 0.34, { font: f.body, fill: '#4A3A5E', maxLines: 1 });

  drawFrame(ctx, x, y, w, h, u);
}

function drawPanel(ctx, x, y, w, h, state, qr) {
  if (w / h > 1.25) drawLandscapePanel(ctx, x, y, w, h, state, qr);
  else drawPortraitPanel(ctx, x, y, w, h, state, qr);
}

export function makeQR(text) {
  return QRCode.create(text, { errorCorrectionLevel: 'Q' });
}

export function renderPoster(canvas, state, qr, width) {
  const [fullW, fullH] = pixelSize(state.template);
  const W = width ?? fullW;
  const H = Math.round((W * fullH) / fullW);
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  if (TEMPLATES[state.template].folded) {
    const half = H / 2;
    ctx.save();
    ctx.translate(W, half);
    ctx.rotate(Math.PI);
    drawPanel(ctx, 0, 0, W, half, state, qr);
    ctx.restore();
    drawPanel(ctx, 0, half, W, half, state, qr);
    const u = Math.min(W, half) / 100;
    ctx.save();
    ctx.setLineDash([u * 2, u * 1.5]);
    ctx.lineWidth = u * 0.4;
    ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(0, half);
    ctx.lineTo(W, half);
    ctx.stroke();
    ctx.restore();
  } else {
    drawPanel(ctx, 0, 0, W, H, state, qr);
  }
  return canvas;
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

async function withDpi(blob, dpi) {
  const buf = new Uint8Array(await blob.arrayBuffer());
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4);
  view.setUint32(8, ppm);
  view.setUint32(12, ppm);
  chunk[16] = 1;
  view.setUint32(17, crc32(chunk.subarray(4, 17)));
  const ihdrEnd = 8 + 25;
  const out = new Uint8Array(buf.length + chunk.length);
  out.set(buf.subarray(0, ihdrEnd), 0);
  out.set(chunk, ihdrEnd);
  out.set(buf.subarray(ihdrEnd), ihdrEnd + chunk.length);
  return new Blob([out], { type: 'image/png' });
}

function canvasBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not create image'))), 'image/png');
  });
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function fileBase(state) {
  const slug = state.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug || 'review'}-${state.template}-${state.lang}`;
}

export async function exportPNG(state, qr) {
  const canvas = renderPoster(document.createElement('canvas'), state, qr);
  let blob = await canvasBlob(canvas);
  if (!TEMPLATES[state.template].px) blob = await withDpi(blob, 300);
  downloadBlob(blob, fileBase(state) + '.png');
}

export async function exportPDF(state, qr) {
  const { jsPDF } = await import('jspdf');
  const t = TEMPLATES[state.template];
  const canvas = renderPoster(document.createElement('canvas'), state, qr);
  const data = canvas.toDataURL('image/png');
  const [w, h] = t.px ?? t.mm;
  const doc = new jsPDF({
    unit: t.px ? 'px' : 'mm',
    format: [w, h],
    orientation: w > h ? 'landscape' : 'portrait',
    hotfixes: ['px_scaling'],
    compress: true,
  });
  doc.addImage(data, 'PNG', 0, 0, w, h, undefined, 'FAST');
  doc.save(fileBase(state) + '.pdf');
}

export function preparePrint(state, qr, img, styleEl) {
  const t = TEMPLATES[state.template];
  const canvas = renderPoster(document.createElement('canvas'), state, qr);
  img.src = canvas.toDataURL('image/png');
  const [w, h] = t.mm ?? [108, 192];
  styleEl.textContent = `@page { size: ${w}mm ${h}mm; margin: 0; } @media print { #print-area img { width: ${w}mm; height: ${h}mm; } }`;
  return new Promise((resolve) => {
    if (img.complete) resolve();
    else img.onload = () => resolve();
  });
}
