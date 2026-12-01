import './style.css';
import QRCode from 'qrcode';
import { parseInput, runSelfTest, POSTER_COPY, TEMPLATES, pixelSize, fullMessage, messageText, waLink } from './logic.js';
import { makeQR, renderPoster, exportPNG, exportPDF, preparePrint, downloadBlob } from './poster.js';
import { initScroll, initPressFeedback, scrollToEl, refreshScroll, shake, stampSlam, flip, reduceMotion } from './motion.js';
import { createGame } from './game.js';

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const EXAMPLE_ID = 'ChIJN1t_tDeuEmsRUsoyG83frY4';
const QR_COLORS = { dark: '#170B26', light: '#FFFFFF' };

const params = new URLSearchParams(window.location.search);
if (params.get('selftest') === '1') {
  const result = runSelfTest();
  const box = $('#selftest');
  box.hidden = false;
  box.textContent = result.summary;
  box.classList.toggle('is-fail', result.failures.length > 0);
  console[result.failures.length ? 'error' : 'log'](result.summary);
}

if (!reduceMotion) document.documentElement.classList.add('motion');

const toastEl = $('#toast');
let toastTimer;
function toast(text, isError = false) {
  toastEl.textContent = text;
  toastEl.classList.toggle('is-error', isError);
  toastEl.classList.add('is-shown');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 2200);
}

const game = createGame({ meter: $('#star-meter'), count: $('#star-count'), fxLayer: $('#fx-layer'), toast });
const lenis = initScroll();
initPressFeedback();

const state = {
  link: null,
  template: 'standee',
  name: '',
  logo: null,
  accent: '#FF3D81',
  lang: 'en',
  ...POSTER_COPY.en,
};
let qr = null;

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/* ---------- Step 1 ---------- */

const input = $('#biz-input');
const findMsg = $('#find-msg');

$('#find-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const result = parseInput(input.value);
  if (!result.ok) {
    findMsg.textContent = result.error;
    findMsg.className = 'form-msg is-error';
    input.classList.add('is-error');
    shake(input);
    return;
  }
  input.classList.remove('is-error');
  findMsg.textContent = result.type === 'placeId' ? 'Found it! Your review link is ready below.' : 'Nice, that review link works as-is.';
  findMsg.className = 'form-msg is-ok';
  setLink(result.reviewUrl);
});

input.addEventListener('input', () => {
  if (input.classList.contains('is-error')) {
    input.classList.remove('is-error');
    findMsg.textContent = '';
  }
});

$('#demo-btn').addEventListener('click', () => {
  input.value = EXAMPLE_ID;
  $('#find-form').requestSubmit();
});

/* ---------- Steps 2 + 3 ---------- */

const tool = $('#tool');
const linkOut = $('#review-link');
const testLink = $('#test-link');
const qrCanvas = $('#qr-canvas');

function setLink(link) {
  const firstTime = !state.link;
  state.link = link;
  qr = makeQR(link);
  linkOut.textContent = link;
  testLink.href = link;
  tool.dataset.locked = 'false';
  QRCode.toCanvas(qrCanvas, link, { errorCorrectionLevel: 'Q', margin: 1, width: 400, color: QR_COLORS });
  qrCanvas.style.width = '';
  qrCanvas.style.height = '';
  renderMessages();
  renderPreview();
  refreshScroll();

  scrollToEl(lenis, $('#step2'));
  setTimeout(() => stampSlam($('#fx-layer'), linkOut, firstTime ? 'LINK FOUND!' : 'UPDATED!'), reduceMotion ? 0 : 1150);
  game.award('link');
  setTimeout(() => game.award('qr'), reduceMotion ? 0 : 1500);
}

$('#copy-link').addEventListener('click', async () => {
  if (!state.link) return;
  toast((await copyText(state.link)) ? 'Link copied. Paste it anywhere.' : 'Could not copy. Long-press the link to copy.', false);
});

testLink.addEventListener('click', (e) => {
  if (!state.link) e.preventDefault();
});

$('#qr-png').addEventListener('click', async () => {
  if (!state.link) return;
  try {
    const url = await QRCode.toDataURL(state.link, { errorCorrectionLevel: 'Q', margin: 2, width: 1200, color: QR_COLORS });
    const blob = await (await fetch(url)).blob();
    downloadBlob(blob, 'google-review-qr.png');
    toast('QR saved as PNG.');
  } catch {
    toast('Could not create the QR image. Please try again.', true);
  }
});

$('#qr-svg').addEventListener('click', async () => {
  if (!state.link) return;
  try {
    const svg = await QRCode.toString(state.link, { type: 'svg', errorCorrectionLevel: 'Q', margin: 2, color: QR_COLORS });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'google-review-qr.svg');
    toast('QR saved as SVG. Perfect for printers.');
  } catch {
    toast('Could not create the QR file. Please try again.', true);
  }
});

/* ---------- Step 4: poster studio ---------- */

const posterCanvas = $('#poster-canvas');
const meta = $('#preview-meta');
const fields = { headline: $('#f-headline'), line: $('#f-line'), small: $('#f-small') };
let renderQueued = false;

function renderPreview() {
  const t = TEMPLATES[state.template];
  const [fullW, fullH] = pixelSize(state.template);
  renderPoster(posterCanvas, state, qr, Math.round(fullW * Math.min(1, 1000 / Math.max(fullW, fullH))));
  meta.textContent = t.px ? `${t.size} · ready for your status` : `${t.size} · prints sharp at 300 dpi`;
}

function queueRender() {
  if (renderQueued) return;
  renderQueued = true;
  requestAnimationFrame(() => {
    renderQueued = false;
    renderPreview();
  });
}

function styled() {
  queueRender();
  if (state.link) game.award('styled');
}

function setActive(buttons, active) {
  for (const b of buttons) {
    const on = b === active;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-checked', String(on));
  }
}

function fillCopyFields() {
  for (const key of Object.keys(fields)) fields[key].value = state[key];
  for (const el of Object.values(fields)) el.lang = state.lang;
}

const tplCards = $$('.tpl-card');
for (const card of tplCards) {
  card.addEventListener('click', () => {
    if (card.dataset.template === state.template) return;
    setActive(tplCards, card);
    card.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
    flip(posterCanvas, () => {
      state.template = card.dataset.template;
      renderPreview();
    });
    if (state.link) game.award('styled');
  });
}

$('#f-name').addEventListener('input', (e) => {
  state.name = e.target.value;
  styled();
  renderMessages();
});

const langBtns = $$('.segmented button');
for (const btn of langBtns) {
  btn.addEventListener('click', () => {
    setActive(langBtns, btn);
    state.lang = btn.dataset.lang;
    Object.assign(state, POSTER_COPY[state.lang]);
    fillCopyFields();
    styled();
  });
}

const swatches = $$('.swatch');
for (const sw of swatches) {
  sw.addEventListener('click', () => {
    setActive(swatches, sw);
    state.accent = sw.dataset.color;
    styled();
  });
}

for (const [key, el] of Object.entries(fields)) {
  el.addEventListener('input', () => {
    state[key] = el.value;
    styled();
  });
}

$('#copy-reset').addEventListener('click', () => {
  Object.assign(state, POSTER_COPY[state.lang]);
  fillCopyFields();
  queueRender();
});

const logoInput = $('#f-logo');
const logoRemove = $('#logo-remove');

logoInput.addEventListener('change', () => {
  const file = logoInput.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) {
    toast('Please pick an image under 8 MB.', true);
    logoInput.value = '';
    return;
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    state.logo = img;
    logoRemove.hidden = false;
    styled();
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    toast("That image couldn't be opened. Try a PNG or JPG.", true);
  };
  img.src = url;
});

logoRemove.addEventListener('click', () => {
  if (state.logo) URL.revokeObjectURL(state.logo.src);
  state.logo = null;
  logoInput.value = '';
  logoRemove.hidden = true;
  queueRender();
});

async function runExport(btn, job, doneText) {
  if (!state.link) return;
  btn.disabled = true;
  const label = btn.innerHTML;
  btn.textContent = 'Working...';
  try {
    await job();
    game.award('downloaded');
    if (doneText) toast(doneText);
  } catch {
    toast('Something went wrong making your file. Please try again.', true);
  } finally {
    btn.disabled = false;
    btn.innerHTML = label;
  }
}

const printStyle = document.createElement('style');
document.head.appendChild(printStyle);

$('#dl-png').addEventListener('click', (e) =>
  runExport(e.currentTarget, () => exportPNG(state, qr), 'Poster saved as PNG.'),
);
$('#dl-pdf').addEventListener('click', (e) =>
  runExport(e.currentTarget, () => exportPDF(state, qr), 'Poster saved as PDF. Print at 100% size.'),
);
$('#dl-print').addEventListener('click', (e) =>
  runExport(e.currentTarget, async () => {
    await preparePrint(state, qr, $('#print-img'), printStyle);
    window.print();
  }),
);

/* ---------- Step 5: messages ---------- */

function renderMessages() {
  for (const card of $$('.msg-card')) {
    const lang = card.dataset.lang;
    const link = state.link ?? '[your link]';
    card.querySelector('.msg-text').textContent = fullMessage(lang, state.name, link);
    card.querySelector('.msg-wa').href = state.link ? waLink(messageText(lang, state.name), state.link) : '#';
  }
}

for (const card of $$('.msg-card')) {
  card.querySelector('.msg-copy').addEventListener('click', async () => {
    if (!state.link) return;
    const ok = await copyText(fullMessage(card.dataset.lang, state.name, state.link));
    if (ok) {
      toast('Message copied. Paste it in WhatsApp or SMS.');
      game.award('message');
    } else {
      toast('Could not copy. Long-press the text to copy.', true);
    }
  });
  card.querySelector('.msg-wa').addEventListener('click', (e) => {
    if (!state.link) {
      e.preventDefault();
      return;
    }
    game.award('message');
  });
}

/* ---------- Boot ---------- */

fillCopyFields();
renderMessages();
renderPreview();

Promise.all([
  document.fonts.load('400 40px "Bungee"'),
  document.fonts.load('700 40px "Space Grotesk"'),
  document.fonts.load('500 40px "Space Grotesk"'),
  document.fonts.load('800 40px "Noto Sans Devanagari"', 'हिन्दी मराठी'),
  document.fonts.load('700 40px "Noto Sans Devanagari"', 'हिन्दी मराठी'),
  document.fonts.load('500 40px "Noto Sans Devanagari"', 'हिन्दी मराठी'),
])
  .catch(() => null)
  .then(() => {
    renderPreview();
    refreshScroll();
  });
