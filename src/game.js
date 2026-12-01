import { confettiBurst, popStar, tickCounter } from './motion.js';

const STEPS = ['link', 'qr', 'styled', 'downloaded', 'message'];
const LABELS = {
  link: 'Link found',
  qr: 'QR made',
  styled: 'Poster styled',
  downloaded: 'Poster downloaded',
  message: 'Message copied',
};

export function createGame({ meter, count, fxLayer, toast }) {
  const done = new Set();

  function award(step) {
    if (!STEPS.includes(step) || done.has(step)) return;
    done.add(step);
    const star = meter.querySelector(`[data-step="${step}"]`);
    star.classList.add('is-on');
    popStar(star);
    tickCounter(count, done.size - 1, done.size);
    meter.setAttribute('aria-label', `Progress: ${done.size} of 5 stars`);

    if (done.size === STEPS.length) {
      const r = meter.getBoundingClientRect();
      confettiBurst(fxLayer, r.left + r.width / 2, r.bottom, 48);
      confettiBurst(fxLayer, window.innerWidth / 2, window.innerHeight / 3, 40);
      toast('Five stars! Your review kit is complete.');
    } else {
      toast(`Star ${done.size}/5: ${LABELS[step]}`);
    }
  }

  return { award };
}
